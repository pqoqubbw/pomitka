import {
  conditionsHold,
  cssIndexOf,
  prepareCss,
  subjectMatches,
  triggeredIn,
  viewOf,
} from "../core/css-index";
import type { CssEntry, State } from "../core/css-index";
import { styleOf } from "../core/dom";
import { nextSiblingOf } from "../core/el";
import { hasPrefix } from "../core/native";
import { code, note } from "../core/sheet";
import { truncate } from "../core/text";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const VALUE_MAX = 48;

const EMPTY_CONTENT = new Set(['""', "''", "none", "normal"]);

const KEYWORDS = /^(?:inherit|initial|unset|revert|revert-layer)$/iu;

const HIDDEN_SIZE = new Set(["0", "0px", "0%"]);

const SKIP_TRIGGERS = new Set(["body", "html"]);

const RULE_ID = ["sticky", "hover"].join("-");

const DESKTOP_MIN = 1024;

const ROOT_FONT = 16;

const MIN_WIDTH =
  /(?:min-width\s*:|width\s*>=?)\s*(?<amount>\d+(?:\.\d+)?)(?<unit>px|r?em)\b/giu;

const widthOf = (amount: string, unit: string): number =>
  Number(amount) * (unit.toLowerCase() === "px" ? 1 : ROOT_FONT);

const desktopQuery = (query: string): boolean => {
  const text = query.trim().toLowerCase();

  if (hasPrefix(text, "not ")) {
    return false;
  }

  return [...text.matchAll(MIN_WIDTH)].some(
    (match) =>
      widthOf(match.groups?.amount ?? "0", match.groups?.unit ?? "px") >=
      DESKTOP_MIN
  );
};

const desktopOnly = (entry: CssEntry): boolean =>
  entry.conditions.some(
    (condition) =>
      condition.kind === "media" &&
      condition.text.split(",").every(desktopQuery)
  );

const amount = (value: string): number => Number(value.replace(/%$/u, ""));

const onlyHover = (states: ReadonlySet<State>): boolean =>
  states.size === 1 && states.has("hover");

const concrete = (value: string | undefined): value is string =>
  value !== undefined &&
  value !== "" &&
  !value.includes("var(") &&
  !KEYWORDS.test(value);

const shown = (entry: CssEntry, name: string): string | null => {
  const value = entry.props.get(name);

  return concrete(value) ? value.toLowerCase() : null;
};

const opensSize = (value: string | null): boolean =>
  value !== null && !HIDDEN_SIZE.has(value) && value !== "none";

const reveals = (entry: CssEntry): boolean => {
  const display = shown(entry, "display");
  const visibility = shown(entry, "visibility");
  const opacity = shown(entry, "opacity");
  const content = shown(entry, "content");

  return (
    (display !== null && display !== "none") ||
    visibility === "visible" ||
    (opacity !== null && amount(opacity) > 0) ||
    opensSize(shown(entry, "height")) ||
    opensSize(shown(entry, "max-height")) ||
    (entry.pseudo !== "" &&
      content !== null &&
      content !== "none" &&
      content !== "normal")
  );
};

const keep = (entry: CssEntry): boolean =>
  entry.trigger !== null &&
  entry.subject !== null &&
  onlyHover(entry.triggerStates) &&
  onlyHover(entry.states) &&
  !entry.mentions.hover &&
  !desktopOnly(entry) &&
  reveals(entry);

const hasContent = (el: Element): boolean =>
  el.firstElementChild !== null || (el.textContent ?? "").trim() !== "";

const zero = (value: string): boolean => Number(value) === 0;

const pseudoHidden = (target: Element, entry: CssEntry): boolean => {
  const style = getComputedStyle(target, `::${entry.pseudo}`);
  const content = shown(entry, "content");

  return (
    content !== null &&
    !EMPTY_CONTENT.has(content) &&
    (style.content === "none" || style.content === "normal")
  );
};

const boxHidden = (style: CSSStyleDeclaration, entry: CssEntry): boolean => {
  const display = shown(entry, "display");

  return (
    (display !== null && display !== "none" && style.display === "none") ||
    (shown(entry, "visibility") === "visible" &&
      style.visibility === "hidden") ||
    (opensSize(shown(entry, "height")) && style.height === "0px") ||
    (opensSize(shown(entry, "max-height")) && style.maxHeight === "0px")
  );
};

const hiddenBy = (target: Element, entry: CssEntry, self: boolean): boolean => {
  if (entry.pseudo !== "") {
    return pseudoHidden(target, entry);
  }

  if (!hasContent(target)) {
    return false;
  }

  const style = styleOf(target);
  const opacity = shown(entry, "opacity");

  if (opacity !== null && amount(opacity) > 0 && zero(style.opacity)) {
    return true;
  }

  return !self && boxHidden(style, entry);
};

const LIMIT = 64;

const targetsOf = (el: Element, entry: CssEntry): Element[] => {
  const rest = entry.rest.trimStart();
  const comb = hasPrefix(entry.rest, " ") ? " " : rest[0];

  if (comb === "+" || comb === "~") {
    const out: Element[] = [];

    for (
      let next = nextSiblingOf(el);
      next && out.length < LIMIT;
      next = nextSiblingOf(next)
    ) {
      out.push(next);

      if (comb === "+") {
        break;
      }
    }

    return out;
  }

  try {
    return [...el.querySelectorAll(`:scope ${rest}`)].slice(0, LIMIT);
  } catch {
    return [];
  }
};

const revealed = (el: Element, entry: CssEntry, ctx: RuleContext): boolean => {
  if (!conditionsHold(entry, ctx)) {
    return false;
  }

  const self = entry.rest === "";
  const targets = self ? [el] : targetsOf(el, entry);

  return targets.some(
    (target) =>
      (self || subjectMatches(target, entry)) && hiddenBy(target, entry, self)
  );
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (SKIP_TRIGGERS.has(el.localName)) {
    return null;
  }

  const view = viewOf(cssIndexOf(el, ctx), RULE_ID, keep);

  if (view.size === 0) {
    return null;
  }

  const entry = triggeredIn(el, view).find((candidate) =>
    revealed(el, candidate, ctx)
  );

  if (!entry) {
    return null;
  }

  return {
    data: { selector: truncate(entry.selector, VALUE_MAX) },
    rule: RULE_ID,
    tier: "improve",
  };
};

const value = (): string => "sticky hover";

const headline = (): string => "hover state sticks after a tap";

const card = (issue: Issue): CardCopy => ({
  line: "Kept to devices that can hover",
  sheet: [
    code("+", "@media (hover: hover) {"),
    code("+", `  ${String(issue.data?.selector ?? ":hover")} {…}`),
    code("+", "}"),
    note("open it on tap or focus too"),
  ],
});

const fix = (): Fix => ({
  code: "@media (hover: hover) { … }",
  text: "wrap the :hover rule in @media (hover: hover), and open the content on tap or focus instead",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "text",
  text: `${String(issue.data?.selector ?? ":hover")} isn't inside @media (hover: hover), so it stays after a tap`,
});

const stickyHover: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "improve-touch",
    help: ":hover shows content outside (hover: hover), so on a phone it stays open after a tap.",
    id: RULE_ID,
    label: "sticky hover",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "hover sticks after a tap",
    wcag: "",
  },
  prepare: prepareCss,
  scope: "element",
  value,
};

export { stickyHover };
