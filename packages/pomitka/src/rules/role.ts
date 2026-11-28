import { ROLES, implicitRole, isValidRole, roleTokens } from "../core/aria";
import { closest } from "../core/closest";
import { describe, isAriaHidden, isInert } from "../core/dom";
import { attrOf } from "../core/el";
import type { CardCopy, Evidence, Finding, Issue, Fix, Rule } from "../types";

const RULE_ID = "role";

const WHITESPACE = /\s+/u;

const SHORT_MAX = 20;

const SHORT_HEAD = 8;

const SHORT_TAIL = 7;

const VOWEL = /^[aeiou]/u;

const KNOWN_EXTRA = new Set(["text", "image"]);

const KNOWN_EXTRA_REASON =
  "not in wai-aria 1.2, but some screen readers and newer drafts know it";

const HIDDEN_REASON =
  "it's hidden from screen readers now, so the role matters only once it shows";

const check = (el: Element): Finding | null => {
  const raw = attrOf(el, "role")?.trim() ?? "";

  if (raw === "") {
    return null;
  }

  const tokens = roleTokens(el);

  if (tokens.some(isValidRole)) {
    return null;
  }

  if (tokens.some((token) => KNOWN_EXTRA.has(token))) {
    return {
      data: { value: raw },
      reason: KNOWN_EXTRA_REASON,
      rule: RULE_ID,
      source: "ARIA 1.3 ED",
      tier: "review",
    };
  }

  return isAriaHidden(el) || isInert(el)
    ? {
        data: { value: raw },
        reason: HIDDEN_REASON,
        rule: RULE_ID,
        tier: "review",
      }
    : { data: { value: raw }, rule: RULE_ID, tier: "certain" };
};

const value = (): string => "invalid role";

const shortOf = (text: string): string =>
  text.length > SHORT_MAX
    ? `${text.slice(0, SHORT_HEAD)}…${text.slice(-SHORT_TAIL)}`
    : text;

const headline = (issue: Issue): string =>
  `unknown role "${shortOf(String(issue.data?.value))}"`;

const readAs = (issue: Issue): string => {
  if (issue.reason === HIDDEN_REASON) {
    return "Hidden now, matters once it shows";
  }

  if (issue.reason === KNOWN_EXTRA_REASON) {
    return "Newer drafts know it, ARIA 1.2 doesn't";
  }

  const native = implicitRole(issue.el);

  return native === "" || native === "generic"
    ? "Read as plain text for now"
    : `Read as ${VOWEL.test(native) ? "an" : "a"} ${native} for now`;
};

const card = (issue: Issue): CardCopy => {
  const raw = String(issue.data?.value);
  const tokens = raw.toLowerCase().split(WHITESPACE);
  const guesses = tokens.flatMap((token) => {
    const guess = closest(token, ROLES);

    return guess === null ? [] : [{ guess, token }];
  });
  const [first] = guesses;

  if (tokens.length > 1) {
    return {
      line: "No word in it is an ARIA role",
      sheet: [
        { kind: "code", sign: "", text: raw },
        {
          kind: "note",
          text:
            first === undefined
              ? "or use the native element"
              : `${first.token} may be ${first.guess} misspelled`,
        },
      ],
    };
  }

  return {
    line: readAs(issue),
    sheet: [
      { kind: "code", sign: "-", text: `role="${raw}"` },
      first === undefined
        ? { kind: "note", text: "or use the native element" }
        : { kind: "code", sign: "+", text: `role="${first.guess}"` },
    ],
  };
};

const fix = (issue: Issue): Fix => {
  const [first = ""] = String(issue.data?.value)
    .toLowerCase()
    .split(WHITESPACE);
  const guess = closest(first, ROLES);
  const text = "use a role from the aria spec or the native element";

  return guess === null ? { text } : { code: `role="${guess}"`, text };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", `role="${issue.data?.value}"`],
    ["where", describe(issue.el)],
  ],
});

const role: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Role?",
    family: "aria",
    gate: { attrs: ["role"] },
    help: "use a role from the aria spec, or remove it and use the native element.",
    id: RULE_ID,
    inputs: "dom",
    label: "role",
    level: "a",
    local: true,
    shadow: true,
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "role is not a valid aria role",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { role };
