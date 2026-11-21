import { describe, isAriaHidden, isRendered } from "../core/dom";
import { attrOf, closestOf, hasAttrOf, matchesOf } from "../core/el";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

type Verdict = {
  problem: string;
  suggestion: string;
  tier: "certain" | "review";
  mismatch?: boolean;
};

const RULE_ID = "autocomplete";

const FIELDS: ReadonlySet<string> = new Set(
  (
    "name honorific-prefix given-name additional-name family-name honorific-suffix nickname username " +
    "new-password current-password one-time-code organization-title organization street-address " +
    "address-line1 address-line2 address-line3 address-level4 address-level3 address-level2 address-level1 " +
    "country country-name postal-code cc-name cc-given-name cc-additional-name cc-family-name cc-number " +
    "cc-exp cc-exp-month cc-exp-year cc-csc cc-type transaction-currency transaction-amount language bday " +
    "bday-day bday-month bday-year sex url photo"
  ).split(" ")
);

const CONTACT_FIELDS: ReadonlySet<string> = new Set(
  "tel tel-country-code tel-national tel-area-code tel-local tel-local-prefix tel-local-suffix tel-extension email impp".split(
    " "
  )
);

const ALL_FIELDS: readonly string[] = [...FIELDS, ...CONTACT_FIELDS];

const MODES = new Set(["shipping", "billing"]);

const CONTACTS = new Set(["home", "work", "mobile", "fax", "pager"]);

const SWITCHES = new Set(["on", "off"]);

const WEBAUTHN = "webauthn";

const SECTION = "section-";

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
  token.startsWith(SECTION) ||
  MODES.has(token) ||
  CONTACTS.has(token) ||
  SWITCHES.has(token) ||
  token === WEBAUTHN ||
  FIELDS.has(token) ||
  CONTACT_FIELDS.has(token);

const isField = (token: string): boolean =>
  FIELDS.has(token) || CONTACT_FIELDS.has(token);

const isOffLike = (token: string): boolean =>
  OFF_LIKE.has(token) ||
  token.includes("off") ||
  token.startsWith("new-") ||
  token.startsWith("no-") ||
  token.startsWith("disable");

const damerau = (a: string, b: string): number => {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const table: number[][] = Array.from({ length: rows }, (_row, i) =>
    Array.from(
      { length: cols },
      (_col, j) => Math.max(i, j) * Number(i * j === 0)
    )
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

const squash = (token: string): string => token.replaceAll(SEPARATORS, "");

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
  const section = tokens.filter((token) => token.startsWith(SECTION));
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

const grammarProblem = (tokens: readonly string[]): string | null => {
  let index = 0;
  const at = (): string => tokens[index] ?? "";

  if (at().startsWith(SECTION)) {
    index += 1;
  }

  if (MODES.has(at())) {
    index += 1;
  }

  const contact = CONTACTS.has(at());

  if (contact) {
    index += 1;
  }

  const field = at();
  const fieldOk = contact ? CONTACT_FIELDS.has(field) : isField(field);

  if (fieldOk) {
    index += 1;

    if (at() === WEBAUTHN) {
      index += 1;
    }

    if (index === tokens.length) {
      return null;
    }
  }

  const fields = tokens.filter(isField);

  if (fields.length > 1) {
    return `two field names: ${fields.join(", ")}`;
  }

  if (tokens.some((token) => SWITCHES.has(token))) {
    return "on and off cannot be combined with other tokens";
  }

  if (tokens.includes(WEBAUTHN) && fields.length === 0) {
    return "webauthn needs a field name before it";
  }

  if (tokens.includes(WEBAUTHN) && tokens.at(-1) !== WEBAUTHN) {
    return "webauthn must come last";
  }

  const sectionAt = tokens.findIndex((token) => token.startsWith(SECTION));

  if (sectionAt > 0) {
    return "section- must come first";
  }

  const [only = ""] = fields;
  const qualifier = tokens.find((token) => CONTACTS.has(token));

  if (qualifier !== undefined && FIELDS.has(only)) {
    return `${qualifier} only works with tel, email and impp`;
  }

  return "tokens are in the wrong order";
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
      };
    }

    return {
      problem: `${unknown.join(", ")} is not a field name`,
      suggestion: "",
      tier: "review",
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
    !isAriaHidden(el) &&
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
      value: raw,
    },
    ...(verdict.tier === "review"
      ? {
          reason:
            "the token is not in the html list, it may be a deliberate custom value",
        }
      : {}),
    rule: RULE_ID,
    tier: verdict.tier,
  };
};

const headline = (issue: Issue): string =>
  `autocomplete="${issue.data?.value}" is not valid`;

const value = (issue: Issue): string => String(issue.data?.value);

const fix = (issue: Issue): Fix => {
  if (issue.data?.kind === "type") {
    return {
      text: "use a field name that fits the input type, or change the type",
    };
  }

  const suggestion = String(issue.data?.suggestion ?? "");

  return suggestion === ""
    ? {
        text: "use field names from the html autofill list, in the order section, shipping or billing, home or work, field, webauthn",
      }
    : {
        code: `autocomplete="${suggestion}"`,
        text: "use the field name from the html autofill list",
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
  check,
  evidence,
  fix,
  headline,
  meta: {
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
    title: "autocomplete value is not valid",
    wcag: "1.3.5",
  },
  scope: "element",
  value,
};

export { autocomplete };
