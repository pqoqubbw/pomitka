import { DOC } from "../core/doc";
import {
  describe,
  isAriaHidden,
  isRendered,
  styleOf,
  textOf,
} from "../core/dom";
import { closestOf, parentOf } from "../core/el";
import { leadingNumber } from "../core/number";
import type {
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

type Kind = "ellipsis" | "clamp" | "cut";

type Box = { el: Element; style: CSSStyleDeclaration };

const RULE_ID = "clipped-text";

const CLIPS = new Set(["hidden", "clip"]);

const INLINE = new Set(["inline", "contents"]);

const SKIPPED = new Set([
  "input",
  "option",
  "script",
  "select",
  "style",
  "textarea",
  "title",
]);

const REACHABLE =
  'a[href], button, summary, label, [title], [aria-describedby], [aria-expanded], [data-tooltip], [data-tip], [role~="button" i], [role~="link" i], [role~="tab" i], [role~="menuitem" i], [role~="option" i], [role~="treeitem" i], [role~="tooltip" i], [contenteditable="true" i], [contenteditable=""]';

const TOGGLES =
  'button, summary, a[href], [aria-expanded], [role~="button" i], [role~="link" i]';

const LETTERS = /\p{L}/gu;

const MIN_LETTERS = 3;

const SLACK = 2;

const LINE_PART = 0.5;

const MIN_BOX = 2;

const letters = (text: string): number => text.match(LETTERS)?.length ?? 0;

const clampOf = (style: CSSStyleDeclaration): string =>
  style.getPropertyValue("-webkit-line-clamp") ||
  style.getPropertyValue("line-clamp");

const clips = (style: CSSStyleDeclaration): boolean =>
  CLIPS.has(style.overflowX) || CLIPS.has(style.overflowY);

const boxOf = (el: Element): Box | null => {
  const style = styleOf(el);

  if (clips(style)) {
    return { el, style };
  }

  if (!INLINE.has(style.display)) {
    return null;
  }

  const parent = parentOf(el);

  if (parent === null) {
    return null;
  }

  const outer = getComputedStyle(parent);

  return clips(outer) ? { el: parent, style: outer } : null;
};

const textRect = (el: Element): DOMRect => {
  const range = DOC.createRange(el.ownerDocument);

  range.selectNodeContents(el);

  return range.getBoundingClientRect();
};

const kindOf = (box: Box, text: Element): Kind | null => {
  const { el, style } = box;

  if (
    style.textOverflow === "ellipsis" &&
    el.scrollWidth > el.clientWidth + 1
  ) {
    return "ellipsis";
  }

  const outer = el.getBoundingClientRect();
  const top = outer.top + el.clientTop;
  const left = outer.left + el.clientLeft;
  const rect = textRect(text);
  const line = leadingNumber(style.fontSize) * LINE_PART;
  const below = rect.bottom - (top + el.clientHeight);
  const beside = rect.right - (left + el.clientWidth);

  if (CLIPS.has(style.overflowY) && below > Math.max(line, SLACK)) {
    const clamp = clampOf(style);

    return clamp !== "" && clamp !== "none" ? "clamp" : "cut";
  }

  return CLIPS.has(style.overflowX) &&
    style.whiteSpace.startsWith("nowrap") &&
    beside > SLACK
    ? "cut"
    : null;
};

const tiny = (box: Box): boolean =>
  box.el.clientWidth < MIN_BOX ||
  box.el.clientHeight < MIN_BOX ||
  box.style.getPropertyValue("clip") !== "auto" ||
  (box.style.position === "absolute" && box.el.clientWidth <= 1);

const reachable = (text: Element, box: Box): boolean => {
  if (
    closestOf(text, REACHABLE) !== null ||
    closestOf(box.el, REACHABLE) !== null
  ) {
    return true;
  }

  const around = parentOf(box.el);

  return around !== null && around.querySelector(TOGGLES) !== null;
};

const animated = (box: Box): boolean => box.style.animationName !== "none";

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (SKIPPED.has(el.localName) || !(el instanceof HTMLElement)) {
    return null;
  }

  const box = boxOf(el);

  if (box === null || tiny(box) || animated(box)) {
    return null;
  }

  const text = textOf(el, 80);

  if (
    letters(text) < MIN_LETTERS ||
    isAriaHidden(el) ||
    !isRendered(el) ||
    reachable(el, box)
  ) {
    return null;
  }

  const seen = ctx.pass(`${RULE_ID}:boxes`, () => new Set<Element>());

  if (seen.has(box.el)) {
    return null;
  }

  const kind = kindOf(box, el);

  if (kind === null) {
    return null;
  }

  seen.add(box.el);

  return {
    data: { kind, text, where: describe(box.el) },
    reason:
      "the cut part is not in a title, tooltip, link or expand control, so people who see the page cannot read it",
    rule: RULE_ID,
    tier: "review",
  };
};

const HEADLINES: Record<string, string> = {
  clamp: "text is cut after a few lines",
  cut: "text is cut off by its box",
  ellipsis: "text is cut with an ellipsis",
};

const headline = (issue: Issue): string =>
  HEADLINES[String(issue.data?.kind)] ?? "text is cut off";

const value = (issue: Issue): string => String(issue.data?.kind);

const fix = (): Fix => ({
  code: 'title="full text" or a "show more" button',
  text: "let the box grow with its text, or give the full text another way: a title, a tooltip, an expand control or a link to the full item",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["text", String(issue.data?.text)],
    ["cut by", String(issue.data?.where)],
    ["how", String(issue.data?.kind)],
  ],
});

const clippedText: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "text",
    gate: { text: true },
    help: "text cut off by a fixed box is lost for everyone, and more of it is lost when people enlarge text or spacing.",
    id: RULE_ID,
    label: "clipped text",
    level: "aa",
    title: "text is cut off with no other way to read it",
    wcag: "1.4.4",
  },
  scope: "element",
  value,
};

export { clippedText };
