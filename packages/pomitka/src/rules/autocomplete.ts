import { hasPrefix } from "../core/affix";
import {
  CONTACT_FIELDS,
  CONTACTS,
  FIELDS,
  grammarProblem,
  isField,
  MODES,
  SECTION,
  SWITCHES,
  WEBAUTHN,
} from "../core/autofill";
import { describe, isRendered, isUnexposed } from "../core/dom";
import { attrOf, closestOf, hasAttrOf, matchesOf } from "../core/el";
import { times } from "../core/native";
import { code, note, replaced } from "../core/sheet";
import { capitalize } from "../core/text";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  SheetRow,
} from "../types";

type Verdict = {
  problem: string;
  suggestion: string;
  tier: "certain" | "review";
  mismatch?: boolean;
  unknown?: string;
};

const RULE_ID = "autocomplete";

const ALL_FIELDS: readonly string[] = [...FIELDS, ...CONTACT_FIELDS];

const OFF_LIKE = new Set(
  "none false true no nope disabled disable enabled undefined null xoff xon chrome-off nofill noautofill".split(
    " "
  )
);

const SKIPPED_TYPES = new Set(
  "hidden button submit reset image checkbox radio file".split(" ")
);

const DIGIT_FIELDS: ReadonlySet<string> = new Set(
  (
    "cc-number cc-csc cc-exp-month cc-exp-year bday-day bday-month bday-year transaction-amount " +
    "postal-code one-time-code tel tel-country-code tel-national tel-area-code tel-local " +
    "tel-local-prefix tel-local-suffix tel-extension"
  ).split(" ")
);

const TYPE_FIELDS: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ["number", DIGIT_FIELDS],
  ["email", new Set(["email", "username"])],
  ["url", new Set(["url", "photo", "impp"])],
  ["date", new Set(["bday"])],
  ["month", new Set(["cc-exp"])],
]);

const NEAR_LENGTH = 6;

const SEPARATORS = /[-_.\s]/gu;

const isKnown = (token: string): boolean =>
  hasPrefix(token, SECTION) ||
  MODES.has(token) ||
  CONTACTS.has(token) ||
  SWITCHES.has(token) ||
  token === WEBAUTHN ||
  FIELDS.has(token) ||
  CONTACT_FIELDS.has(token);

const isOffLike = (token: string): boolean =>
  OFF_LIKE.has(token) ||
  token.includes("off") ||
  hasPrefix(token, "new-") ||
  hasPrefix(token, "no-") ||
  hasPrefix(token, "disable");

const damerau = (a: string, b: string): number => {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const table: number[][] = times(rows, (i) =>
    times(cols, (j) => Math.max(i, j) * Number(i * j === 0))
  );
  const cell = (i: number, j: number): number => table[i]?.[j] ?? 0;

  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(
        cell(i - 1, j) + 1,
        cell(i, j - 1) + 1,
        cell(i - 1, j - 1) + cost
      );

      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, cell(i - 2, j - 2) + 1);
      }

      const row = table[i];

      if (row) {
        row[j] = best;
      }
    }
  }

  return cell(a.length, b.length);
};

const squash = (token: string): string => token.replace(SEPARATORS, "");

const nearMiss = (raw: string): string | null => {
  const token = raw.toLowerCase();
  const flat = squash(token);
  const bySeparator = ALL_FIELDS.filter((field) => squash(field) === flat);

  if (bySeparator.length === 1) {
    return bySeparator[0] ?? null;
  }

  if (token.length < NEAR_LENGTH) {
    return null;
  }

  const byEdit = ALL_FIELDS.filter((field) => damerau(token, field) === 1);

  return byEdit.length === 1 ? (byEdit[0] ?? null) : null;
};

const canonical = (tokens: readonly string[]): string => {
  const fields = tokens.filter(isField);
  const [field = ""] = fields;
  const section = tokens.filter((token) => hasPrefix(token, SECTION));
  const mode = tokens.filter((token) => MODES.has(token));
  const contact = CONTACT_FIELDS.has(field)
    ? tokens.filter((token) => CONTACTS.has(token))
    : [];
  const webauthn = tokens.includes(WEBAUTHN) ? [WEBAUTHN] : [];

  if (
    fields.length !== 1 ||
    section.length > 1 ||
    mode.length > 1 ||
    contact.length > 1
  ) {
    return "";
  }

  return [...section, ...mode, ...contact, field, ...webauthn].join(" ");
};

const classify = (tokens: readonly string[]): Verdict | null => {
  if (tokens.includes("off") || (tokens.length === 1 && tokens[0] === "on")) {
    return null;
  }

  const unknown = tokens.filter((token) => !isKnown(token));

  if (unknown.length > 0) {
    if (unknown.some(isOffLike)) {
      return null;
    }

    const fixes = unknown.map(nearMiss);

    if (fixes.every((item) => item !== null)) {
      const fixed = tokens.map((token) => {
        const at = unknown.indexOf(token);

        return at === -1 ? token : (fixes[at] ?? token);
      });

      return {
        problem: `${unknown.join(", ")} is not a field name`,
        suggestion: (grammarProblem(fixed) === null ? fixed : []).join(" "),
        tier: "certain",
        unknown: unknown.join(" "),
      };
    }

    return {
      problem: `${unknown.join(", ")} is not a field name`,
      suggestion: "",
      tier: "review",
      unknown: unknown.join(" "),
    };
  }

  const problem = grammarProblem(tokens);

  if (problem === null) {
    return null;
  }

  const anchored = tokens.some(isField) || tokens.includes(WEBAUTHN);

  return {
    problem,
    suggestion: canonical(tokens),
    tier: anchored ? "certain" : "review",
  };
};

const typeOf = (el: Element): string =>
  el.localName === "input"
    ? (attrOf(el, "type") ?? "text").trim().toLowerCase()
    : el.localName;

const typeProblem = (el: Element, tokens: readonly string[]): string | null => {
  const field = tokens.find(isField);
  const type = typeOf(el);
  const allowed = TYPE_FIELDS.get(type);

  if (field === undefined || allowed === undefined || allowed.has(field)) {
    return null;
  }

  return `${field} does not fit a type=${type} field`;
};

const isApplicable = (el: Element): boolean => {
  const tag = el.localName;

  if (tag === "input") {
    const type = (attrOf(el, "type") ?? "text").trim().toLowerCase();

    if (SKIPPED_TYPES.has(type)) {
      return false;
    }
  } else if (tag !== "select" && tag !== "textarea") {
    return false;
  }

  return (
    !matchesOf(el, ":disabled") &&
    !hasAttrOf(el, "readonly") &&
    closestOf(el, '[aria-disabled="true" i]') === null &&
    !isUnexposed(el) &&
    isRendered(el)
  );
};

const check = (el: Element): Finding | null => {
  const raw = attrOf(el, "autocomplete")?.trim() ?? "";

  if (raw === "" || !isApplicable(el)) {
    return null;
  }

  const tokens = raw.toLowerCase().split(/\s+/u);
  const problem = typeProblem(el, tokens);
  const verdict: Verdict | null =
    classify(tokens) ??
    (problem === null
      ? null
      : { mismatch: true, problem, suggestion: "", tier: "certain" });

  if (verdict === null) {
    return null;
  }

  return {
    data: {
      kind: verdict.mismatch === true ? "type" : "token",
      problem: verdict.problem,
      suggestion: verdict.suggestion,
      ...(verdict.unknown === undefined ? {} : { unknown: verdict.unknown }),
      value: raw,
    },
    ...(verdict.tier === "review"
      ? {
          reason:
            "the token isn't in the HTML autofill list, but it may be a deliberate custom value",
        }
      : {}),
    rule: RULE_ID,
    tier: verdict.tier,
  };
};

const COUNTS = ["", "one", "two", "three", "four"];

const TYPE_NOUNS: Readonly<Record<string, string>> = {
  date: "a date",
  email: "an email",
  month: "a month",
  number: "a number",
  url: "a URL",
};

const TYPE_TOKENS: Readonly<Record<string, string>> = {
  email: "email",
  url: "url",
};

const TYPE_IN = /type=(?<type>\S+)/u;

const tokensIn = (value: string): string[] =>
  value.trim().toLowerCase().split(/\s+/u);

const fieldsIn = (issue: Issue): string[] =>
  tokensIn(String(issue.data?.value)).filter(isField);

const isReorder = (issue: Issue): boolean => {
  const suggestion = String(issue.data?.suggestion ?? "");

  return (
    suggestion !== "" &&
    typeof issue.data?.unknown !== "string" &&
    tokensIn(suggestion).toSorted().join(" ") ===
      tokensIn(String(issue.data?.value)).toSorted().join(" ")
  );
};

const typeIn = (issue: Issue): string =>
  TYPE_IN.exec(String(issue.data?.problem))?.groups?.type ?? "text";

const typeFix = (issue: Issue): string => {
  const token = TYPE_TOKENS[typeIn(issue)];

  return token === undefined
    ? ""
    : tokensIn(String(issue.data?.value))
        .map((item) => (isField(item) ? token : item))
        .join(" ");
};

const fallbackOf = (
  tokens: readonly string[]
): { line: string; hint: string } => {
  const count = (test: (token: string) => boolean): number =>
    tokens.filter(test).length;

  if (count((token) => SWITCHES.has(token)) > 0) {
    return {
      hint: "use on alone, or a field name",
      line: "On or off must stand alone",
    };
  }

  if (count(isField) === 0) {
    return { hint: "add one, like email", line: "Has no field name" };
  }

  if (count((token) => hasPrefix(token, SECTION)) > 1) {
    return { hint: "keep one section- token", line: "Names two sections" };
  }

  if (count((token) => MODES.has(token)) > 1) {
    return {
      hint: "keep shipping or billing",
      line: "Names both shipping and billing",
    };
  }

  if (count((token) => CONTACTS.has(token)) > 1) {
    return { hint: "keep one of them", line: "Names two kinds of contact" };
  }

  return {
    hint: "follow the autofill token order",
    line: "Tokens are in the wrong order",
  };
};

const headline = (issue: Issue): string => {
  if (typeof issue.data?.unknown === "string") {
    return `unknown autocomplete "${issue.data.unknown}"`;
  }

  if (issue.data?.kind === "type") {
    const type = typeIn(issue);

    return `autocomplete "${fieldsIn(issue)[0] ?? ""}" on ${TYPE_NOUNS[type] ?? `a ${type}`} field`;
  }

  if (fieldsIn(issue).length > 1) {
    const count = fieldsIn(issue).length;

    return `autocomplete names ${COUNTS[count] ?? count} fields`;
  }

  return isReorder(issue)
    ? "autocomplete tokens out of order"
    : `autocomplete="${issue.data?.value}" is not valid`;
};

const card = (issue: Issue): CardCopy => {
  const found = `autocomplete="${issue.data?.value}"`;
  const suggestion = String(issue.data?.suggestion ?? "");
  const fields = fieldsIn(issue);

  if (issue.data?.kind === "type") {
    const fixed = typeFix(issue);

    return {
      line: "The input type asks for other data",
      sheet:
        fixed === ""
          ? [note("pick a name that fits the type")]
          : replaced(found, `autocomplete="${fixed}"`),
    };
  }

  if (typeof issue.data?.unknown === "string") {
    return suggestion === ""
      ? {
          line: "Not in the HTML autofill list",
          sheet: [note("fine if it's a custom value")],
        }
      : {
          line: "Fixed to the closest field name",
          sheet: replaced(found, `autocomplete="${suggestion}"`),
        };
  }

  if (fields.length > 1) {
    const tokens = tokensIn(String(issue.data?.value));

    return {
      line: "Split, one name per input",
      sheet: [
        code("-", tokens.join(" ")),
        ...fields.map((field): SheetRow =>
          code(
            "+",
            tokens
              .filter((token) => !isField(token) || token === field)
              .join(" ")
          )
        ),
        note("one token per input"),
      ],
    };
  }

  const dropped = tokensIn(String(issue.data?.value)).find(
    (token) => CONTACTS.has(token) && !tokensIn(suggestion).includes(token)
  );

  if (suggestion !== "" && dropped !== undefined) {
    return {
      line: `${capitalize(dropped)} fits only tel, email or impp`,
      sheet: replaced(found, `autocomplete="${suggestion}"`),
    };
  }

  if (suggestion !== "") {
    return {
      line: isReorder(issue)
        ? "Reordered so browsers accept it"
        : "Rewritten in the order browsers read",
      sheet: replaced(found, `autocomplete="${suggestion}"`),
    };
  }

  const { hint, line } = fallbackOf(tokensIn(String(issue.data?.value)));

  return { line, sheet: [note(hint)] };
};

const value = (): string => "invalid value";

const fix = (issue: Issue): Fix => {
  if (issue.data?.kind === "type") {
    const fixed = typeFix(issue);

    return fixed === ""
      ? {
          text: "use a field name that fits the input type, or change the type",
        }
      : {
          code: `autocomplete="${fixed}"`,
          text: "use a field name that fits the input type, or change the type",
        };
  }

  const suggestion = String(issue.data?.suggestion ?? "");

  return suggestion === ""
    ? {
        text: "use field names from the HTML autofill list, in the order section, shipping or billing, home or work, field, webauthn",
      }
    : {
        code: `autocomplete="${suggestion}"`,
        text: "use the field name from the HTML autofill list",
      };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", `autocomplete="${issue.data?.value}"`],
    ["problem", String(issue.data?.problem)],
    ["where", describe(issue.el)],
  ],
});

const autocomplete: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Autocomplete?",
    family: "forms",
    gate: { attrs: ["autocomplete"] },
    help: "a valid autocomplete value tells browsers and assistive tools what a field asks for, so they can fill it in or show an icon.",
    id: RULE_ID,
    label: "autocomplete",
    level: "aa",
    local: true,
    shadow: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "autocomplete value is invalid",
    wcag: "1.3.5",
  },
  scope: "element",
  value,
};

export { autocomplete };
