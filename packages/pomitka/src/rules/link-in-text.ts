import { contrastRatio, deltaE2000, parseColor, toHex } from "../core/color";
import type { Rgba } from "../core/color";
import { DOC } from "../core/doc";
import { describe, styleOf } from "../core/dom";
import { closestOf, matchesOf, parentOf } from "../core/el";
import { leadingNumber } from "../core/number";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const LINK = "a[href]";

const SKIPPED_PLACES =
  'nav, menu, [role="navigation"], [role="menu"], [role="menubar"], [role="toolbar"], [role="tablist"], [aria-label*="breadcrumb" i], [class*="breadcrumb" i]';

const EMBEDDED =
  "img, svg, picture, video, canvas, object, embed, iframe, input, button, select, textarea, math";

const FONT_PROPERTIES = [
  "fontFamily",
  "fontSize",
  "fontStyle",
  "fontWeight",
  "fontVariant",
  "fontStretch",
  "textTransform",
  "letterSpacing",
  "wordSpacing",
] as const;

const SIDES = ["Top", "Right", "Bottom", "Left"] as const;

const WORD = /\p{L}{2,}/u;

const LETTER = /\p{L}/u;

const MIN_CONTRAST = 3;

const MIN_DELTA_E = 10;

const LINE_SLACK = 1;

const RATIO_DIGITS = 2;

const opaque = (value: string): Rgba | null => {
  const color = parseColor(value)?.rgba;

  return color !== undefined && color.a === 1 ? color : null;
};

const visibleColor = (value: string): boolean =>
  (parseColor(value)?.rgba.a ?? 1) > 0;

const hasPseudo = (el: Element, pseudo: string): boolean => {
  const style = getComputedStyle(el, pseudo);

  return style.content !== "none" && style.content !== "normal";
};

const hasBorder = (style: CSSStyleDeclaration): boolean =>
  SIDES.some(
    (side) =>
      leadingNumber(
        style.getPropertyValue(`border-${side.toLowerCase()}-width`)
      ) > 0 &&
      !["none", "hidden"].includes(
        style.getPropertyValue(`border-${side.toLowerCase()}-style`)
      ) &&
      visibleColor(style.getPropertyValue(`border-${side.toLowerCase()}-color`))
  );

const fontDiffers = (
  style: CSSStyleDeclaration,
  text: CSSStyleDeclaration
): boolean => FONT_PROPERTIES.some((name) => style[name] !== text[name]);

const hasCue = (
  el: Element,
  style: CSSStyleDeclaration,
  text: CSSStyleDeclaration
): boolean =>
  matchesOf(el, EMBEDDED) ||
  style.textDecorationLine !== "none" ||
  hasBorder(style) ||
  (style.outlineStyle !== "none" && leadingNumber(style.outlineWidth) > 0) ||
  style.boxShadow !== "none" ||
  style.textShadow !== "none" ||
  style.backgroundImage !== "none" ||
  visibleColor(style.backgroundColor) ||
  hasPseudo(el, "::before") ||
  hasPseudo(el, "::after") ||
  fontDiffers(style, text);

const paintedPlainly = (style: CSSStyleDeclaration): boolean =>
  style.opacity === "1" &&
  style.filter === "none" &&
  style.mixBlendMode === "normal" &&
  style.getPropertyValue("-webkit-text-fill-color") ===
    style.getPropertyValue("color");

const linkColor = (el: Element, text: CSSStyleDeclaration): Rgba | null => {
  const { color } = getComputedStyle(el);

  for (const node of [el, ...el.querySelectorAll("*")]) {
    const style = getComputedStyle(node);

    if (hasCue(node, style, text) || !paintedPlainly(style)) {
      return null;
    }

    if (style.color !== color) {
      return null;
    }
  }

  return opaque(color);
};

const decoratedAbove = (el: Element): boolean => {
  for (let parent = parentOf(el); parent !== null; parent = parentOf(parent)) {
    if (getComputedStyle(parent).textDecorationLine !== "none") {
      return true;
    }
  }

  return false;
};

const overlaps = (rect: DOMRect, rects: readonly DOMRect[]): boolean =>
  rects.some(
    (line) =>
      rect.top < line.bottom - LINE_SLACK && rect.bottom > line.top + LINE_SLACK
  );

const sameLine = (node: Text, lines: readonly DOMRect[]): boolean => {
  const range = DOC.createRange(node.ownerDocument);

  range.selectNodeContents(node);

  return [...range.getClientRects()].some(
    (rect) => rect.width > 0 && overlaps(rect, lines)
  );
};

const isText = (node: Node | null): node is Text =>
  node !== null && node.nodeType === Node.TEXT_NODE;

const labelOnly = (el: Element): boolean => {
  const before = el.previousSibling;
  const after = el.nextSibling;

  return (
    isText(before) &&
    before.data.trim().endsWith(":") &&
    !(isText(after) && WORD.test(after.data))
  );
};

const besideText = (el: Element): boolean => {
  const parent = parentOf(el);

  if (parent === null || labelOnly(el)) {
    return false;
  }

  const lines = [...el.getClientRects()].filter((rect) => rect.width > 0);

  return (
    lines.length > 0 &&
    [...parent.childNodes].some(
      (node) => isText(node) && WORD.test(node.data) && sameLine(node, lines)
    )
  );
};

const format = (ratio: number): string =>
  `${(Math.floor(ratio * 10 ** RATIO_DIGITS) / 10 ** RATIO_DIGITS).toFixed(RATIO_DIGITS)}:1`;

const check = (el: Element): Finding | null => {
  if (!matchesOf(el, LINK) || !LETTER.test(el.textContent ?? "")) {
    return null;
  }

  const parent = parentOf(el);
  const style = styleOf(el);

  if (
    parent === null ||
    style.display !== "inline" ||
    style.textDecorationLine !== "none" ||
    closestOf(el, SKIPPED_PLACES) !== null
  ) {
    return null;
  }

  const text = getComputedStyle(parent);

  if (
    text.display.includes("flex") ||
    text.display.includes("grid") ||
    !paintedPlainly(text) ||
    decoratedAbove(el) ||
    !besideText(el)
  ) {
    return null;
  }

  const link = linkColor(el, text);
  const around = opaque(text.color);

  if (link === null || around === null) {
    return null;
  }

  const ratio = contrastRatio(link, around);

  if (ratio >= MIN_CONTRAST || deltaE2000(link, around) < MIN_DELTA_E) {
    return null;
  }

  return {
    data: { link: toHex(link), ratio: format(ratio), text: toHex(around) },
    rule: "link-in-text",
    tier: "certain",
  };
};

const headline = (): string => "link differs from the text only by colour";

const value = (issue: Issue): string => String(issue.data?.ratio);

const fix = (): Fix => ({
  code: "text-decoration-line: underline;",
  text: "underline links inside text, or give them another cue that is not colour",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["link", String(issue.data?.link)],
    ["text", String(issue.data?.text)],
    ["contrast", `${issue.data?.ratio}, needs 3:1 or a cue`],
    ["where", describe(issue.el)],
  ],
});

const linkInText: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "contrast",
    gate: { tags: ["a"] },
    help: "people who cannot tell the colours apart miss the link. underline it, or reach 3:1 against the text and add a cue.",
    id: "link-in-text",
    label: "link in text",
    level: "a",
    title: "link in text is marked by colour alone",
    wcag: "1.4.1",
  },
  scope: "element",
  value,
};

export { linkInText };
