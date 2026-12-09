type Accepted = { why: string; link: string };

const HTML_BUTTON =
  "https://html.spec.whatwg.org/multipage/form-elements.html#the-button-element";

const HTML_A =
  "https://html.spec.whatwg.org/multipage/text-level-semantics.html#the-a-element";

const ARIA_NAMING = "https://www.w3.org/TR/wai-aria-1.2/#namefromprohibited";

const ARIA_ROLES = "https://www.w3.org/TR/wai-aria-1.2/#role_definitions";

const ARIA_TERM = "https://www.w3.org/TR/wai-aria-1.2/#term";

const ARIA_ABSTRACT = "https://www.w3.org/TR/wai-aria-1.2/#abstract_roles";

const ACT_307 = "https://www.w3.org/WAI/standards-guidelines/act/rules/307n5z/";

const NAMING_PROHIBITED: Accepted = {
  link: ARIA_NAMING,
  why: "ARIA 1.2 prohibits naming this role; the axe fixture follows a later draft that allows it",
};

const NOT_A_ROLE: Accepted = {
  link: ARIA_ROLES,
  why: "the fixture passes axe's deprecated-role check only; the value is not an ARIA 1.2 role, which the mapped role rule reports",
};

const ABSTRACT_ROLE: Accepted = {
  link: ARIA_ABSTRACT,
  why: "the fixture passes axe's deprecated-role check only; ARIA 1.2 forbids abstract roles in content, which the mapped role rule reports",
};

const ACT_ACCEPTED: Readonly<Record<string, Accepted>> = {
  "307n5z Inapplicable Example 2": {
    link: HTML_A,
    why: "ACT 307n5z only covers roles with presentational children, but HTML forbids a descendant with tabindex inside an a element, which the nested rule reports",
  },
};

const AXE_ACCEPTED: Readonly<Record<string, Accepted>> = {
  "rules/aria-allowed-attr/passes.html #pass65": {
    link: ARIA_TERM,
    why: "ARIA 1.2 does not support aria-expanded on term; the axe fixture follows a later draft",
  },
  "rules/aria-allowed-attr/passes.html #pass66": {
    link: ARIA_ROLES,
    why: "text is not an ARIA 1.2 role, so its attributes are judged against the element's own role",
  },
  "rules/aria-allowed-attr/passes.html #pass92": NAMING_PROHIBITED,
  "rules/aria-allowed-attr/passes.html #pass93": NAMING_PROHIBITED,
  "rules/aria-allowed-attr/passes.html #pass94": NAMING_PROHIBITED,
  "rules/aria-allowed-attr/passes.html #pass95": NAMING_PROHIBITED,
  "rules/aria-deprecated-role/aria-deprecated-role.html #pass5": ABSTRACT_ROLE,
  "rules/aria-deprecated-role/aria-deprecated-role.html #pass6": ABSTRACT_ROLE,
  "rules/aria-deprecated-role/aria-deprecated-role.html #pass7": NOT_A_ROLE,
  "rules/nested-interactive/nested-interactive.html #pass8": {
    link: HTML_BUTTON,
    why: "HTML forbids a descendant with tabindex inside a button, which the nested rule reports",
  },
  "rules/nested-interactive/nested-interactive.html #pass10": {
    link: ACT_307,
    why: "ACT 307n5z fails a focusable element inside a role with presentational children; the axe fixture passes it",
  },
};

export type { Accepted };
export { ACT_ACCEPTED, AXE_ACCEPTED };
