import {
  conditionsHold,
  cssIndexOf,
  matchingIn,
  prepareCss,
  viewOf,
} from "../core/css-index";
import type { CssEntry, CssView } from "../core/css-index";
import { isFocusable, styleOf } from "../core/dom";
import { hasAttrOf } from "../core/el";
import { code, note } from "../core/sheet";
import type { CardCopy, Finding, Fix, Rule, RuleContext } from "../types";

const RULE_ID = "forced-focus";

const HIDE_VIEW = `${RULE_ID}:hide`;

const OWN_FOCUS = new Set(["focus", "focus-visible"]);

const NO_STYLE = new Set(["hidden", "initial", "none", "unset"]);

const NO_WIDTH = /^(?:0|0px|0em|0rem)$/u;

const NO_SHADOW = new Set(["", "initial", "none", "unset"]);

const TAGS = ["a", "area", "button", "input", "select", "summary", "textarea"];

const ownFocus = (entry: CssEntry): boolean =>
  entry.states.size > 0 &&
  entry.rest === "" &&
  [...entry.states].every((name) => OWN_FOCUS.has(name));

const hidesOutline = (entry: CssEntry): boolean => {
  const style = entry.props.get("outline-style");
  const width = entry.props.get("outline-width");

  return (
    (style !== undefined && NO_STYLE.has(style.toLowerCase())) ||
    (width !== undefined && NO_WIDTH.test(width))
  );
};

const keepsOutline = (entry: CssEntry): boolean => {
  const style = entry.props.get("outline-style");
  const width = entry.props.get("outline-width");

  return (
    style !== undefined &&
    !NO_STYLE.has(style.toLowerCase()) &&
    (width === undefined || !NO_WIDTH.test(width))
  );
};

const drawsShadow = (entry: CssEntry): boolean =>
  !NO_SHADOW.has((entry.props.get("box-shadow") ?? "").toLowerCase());

const keep = (entry: CssEntry): boolean =>
  entry.pseudo === "" &&
  (entry.mentions.forced ||
    entry.props.has("outline-style") ||
    entry.props.has("outline-width") ||
    entry.props.has("forced-color-adjust") ||
    (ownFocus(entry) && entry.props.has("box-shadow")));

const relevant = (entry: CssEntry): boolean =>
  entry.states.size === 0 || ownFocus(entry);

const outsideScope = (el: Element, ctx: RuleContext): boolean =>
  ctx.shadowRootOf(el) !== null ||
  hasAttrOf(el, "part") ||
  (el instanceof HTMLElement && el.assignedSlot !== null);

const inlineOutline = (el: Element): boolean =>
  el instanceof HTMLElement &&
  (el.style.outlineStyle !== "" || el.style.outlineWidth !== "");

const SUPPORTED = { known: false, value: false };

const forcedColorsKnown = (): boolean => {
  if (!SUPPORTED.known) {
    SUPPORTED.known = true;
    SUPPORTED.value = CSS.supports("forced-color-adjust", "none");
  }

  return SUPPORTED.value;
};

const keepHiding = (entry: CssEntry): boolean =>
  entry.pseudo === "" && relevant(entry) && hidesOutline(entry);

const hidingView = (el: Element, ctx: RuleContext): CssView | null => {
  const index = cssIndexOf(el, ctx);
  const view = viewOf(index, HIDE_VIEW, keepHiding);

  return view.size > 0 && index.complete ? view : null;
};

const removed = (el: Element, view: CssView, ctx: RuleContext): boolean =>
  matchingIn(el, view).hits.some((entry) => conditionsHold(entry, ctx));

const check = (el: Element, ctx: RuleContext): Finding | null => {
  const view = forcedColorsKnown() ? hidingView(el, ctx) : null;

  if (view === null || inlineOutline(el)) {
    return null;
  }

  const style = styleOf(el);

  if (
    style.forcedColorAdjust === "none" ||
    style.outlineStyle !== "none" ||
    !removed(el, view, ctx) ||
    !isFocusable(el) ||
    outsideScope(el, ctx)
  ) {
    return null;
  }

  const { hits, unsure } = matchingIn(
    el,
    viewOf(cssIndexOf(el, ctx), RULE_ID, keep)
  );

  if (
    unsure.length > 0 ||
    hits.some(
      (entry) =>
        entry.mentions.forced ||
        entry.props.has("forced-color-adjust") ||
        (relevant(entry) && keepsOutline(entry))
    )
  ) {
    return null;
  }

  const shadow = hits.some(
    (entry) =>
      ownFocus(entry) && drawsShadow(entry) && conditionsHold(entry, ctx)
  );

  return shadow ? { rule: RULE_ID, tier: "improve" } : null;
};

const headline = (): string => "focus disappears in high contrast mode";

const value = (): string => "shadow focus";

const fix = (): Fix => ({
  code: "outline: 2px solid transparent;",
  text: "add a transparent outline on focus, which high contrast mode paints and other modes hide",
});

const card = (): CardCopy => ({
  line: "Focus ring is only a box-shadow",
  sheet: [
    code("+", "outline: 2px solid transparent;"),
    note("add it next to the box-shadow"),
  ],
});

const forcedFocus: Rule = {
  card,
  check,
  fix,
  headline,
  meta: {
    family: "improve-modes",
    gate: { attrs: ["contenteditable", "tabindex"], tags: TAGS },
    help: "focus is drawn with box-shadow only, and Windows high contrast removes shadows.",
    id: RULE_ID,
    label: "forced colors focus",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "focus vanishes in high contrast",
    wcag: "",
  },
  prepare: prepareCss,
  scope: "element",
  value,
};

export { forcedFocus };
