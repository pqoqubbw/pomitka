type Accepted = { why: string; link: string };

const HTML_BUTTON =
  "https://html.spec.whatwg.org/multipage/form-elements.html#the-button-element";

const ARIA_NAMING = "https://www.w3.org/TR/wai-aria-1.2/#namefromprohibited";

const ARIA_ROLES = "https://www.w3.org/TR/wai-aria-1.2/#role_definitions";

const ARIA_ABSTRACT = "https://www.w3.org/TR/wai-aria-1.2/#abstract_roles";

const ACT_307 = "https://www.w3.org/WAI/standards-guidelines/act/rules/307n5z/";

const NAMING_PROHIBITED: Accepted = {
  link: ARIA_NAMING,
  why: "WAI-ARIA 1.2 prohibits naming caption, paragraph and strong, the axe fixture lets them have a name",
};

const NOT_A_ROLE: Accepted = {
  link: ARIA_ROLES,
  why: "the fixture passes axe's deprecated-role check only; the value is not an ARIA 1.2 role, which the mapped role rule reports",
};

const ABSTRACT_ROLE: Accepted = {
  link: ARIA_ABSTRACT,
  why: "the fixture passes axe's deprecated-role check only; ARIA 1.2 forbids abstract roles in content, which the mapped role rule reports",
};

const ACT_ACCEPTED: Readonly<Record<string, Accepted>> = {};

const APG_2814: Accepted = {
  link: "https://github.com/w3c/aria-practices/issues/2814",
  why: "the assistive technology support iframe has no title or label, so it has no accessible name (WCAG 4.1.2, ACT cae760)",
};

const APG_SUPPORT_FRAMES: readonly (readonly [string, string])[] = [
  ["accordion/examples/accordion.html", "accordion"],
  ["alert/examples/alert.html", "alert"],
  ["button/examples/button.html", "command-button"],
  ["button/examples/button.html", "toggle-button"],
  ["dialog-modal/examples/dialog.html", "modal-dialog"],
  ["disclosure/examples/disclosure-faq.html", "disclosure-faq"],
  ["disclosure/examples/disclosure-navigation.html", "disclosure-navigation"],
  ["link/examples/link.html", "link-span-text"],
  ["link/examples/link.html", "link-img-alt"],
  ["link/examples/link.html", "link-css"],
  [
    "menu-button/examples/menu-button-actions-active-descendant.html",
    "menu-button-actions-active-descendant",
  ],
  ["menu-button/examples/menu-button-actions.html", "menu-button-actions"],
  ["menu-button/examples/menu-button-links.html", "menu-button-navigation"],
  [
    "radio/examples/radio-activedescendant.html",
    "radiogroup-aria-activedescendant",
  ],
  ["radio/examples/radio.html", "radiogroup-roving-tabindex"],
  ["slider/examples/slider-color-viewer.html", "horizontal-slider"],
  ["slider/examples/slider-seek.html", "seek-slider"],
  ["slider/examples/slider-temperature.html", "vertical-temperature-slider"],
  ["switch/examples/switch-button.html", "switch-button"],
  ["switch/examples/switch.html", "switch"],
  ["tabs/examples/tabs-manual.html", "tabs-manual-activation"],
];

const APG_ACCEPTED: Readonly<Record<string, Accepted>> = Object.fromEntries(
  APG_SUPPORT_FRAMES.map(([page, name]) => [
    `patterns/${page} name iframe.support-levels-${name}`,
    APG_2814,
  ])
);

const AXE_ACCEPTED: Readonly<Record<string, Accepted>> = {
  "rules/aria-allowed-attr/passes.html #pass66 aria-prohibited:certain": {
    link: ARIA_ROLES,
    why: "text is not an ARIA 1.2 role, so the div stays generic, and ARIA 1.2 prohibits naming generic",
  },
  "rules/aria-allowed-attr/passes.html #pass92 aria-prohibited:certain":
    NAMING_PROHIBITED,
  "rules/aria-allowed-attr/passes.html #pass93 aria-prohibited:certain":
    NAMING_PROHIBITED,
  "rules/aria-allowed-attr/passes.html #pass94 aria-prohibited:certain":
    NAMING_PROHIBITED,
  "rules/aria-allowed-attr/passes.html #pass95 aria-prohibited:certain":
    NAMING_PROHIBITED,
  "rules/aria-deprecated-role/aria-deprecated-role.html #pass5 role:certain":
    ABSTRACT_ROLE,
  "rules/aria-deprecated-role/aria-deprecated-role.html #pass6 role:certain":
    ABSTRACT_ROLE,
  "rules/aria-deprecated-role/aria-deprecated-role.html #pass7 role:certain":
    NOT_A_ROLE,
  "rules/nested-interactive/nested-interactive.html #pass8 nested:certain": {
    link: HTML_BUTTON,
    why: "HTML forbids a descendant with tabindex inside a button, which the nested rule reports",
  },
  "rules/nested-interactive/nested-interactive.html #pass10 nested:certain": {
    link: ACT_307,
    why: "ACT 307n5z fails a focusable element inside a role with presentational children; the axe fixture passes it",
  },
};

export type { Accepted };
export { ACT_ACCEPTED, APG_ACCEPTED, AXE_ACCEPTED };
