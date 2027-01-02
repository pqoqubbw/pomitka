import { hasSuffix } from "../core/affix";
import { shutFor } from "../core/closed";
import {
  blend,
  contrastRatio,
  deltaE2000,
  parseColor,
  ratioText,
  toHex,
  WHITE,
} from "../core/color";
import type { Rgba } from "../core/color";
import { besideVeils, mightBeCovered, paintedPseudos } from "../core/cover";
import { DOC } from "../core/doc";
import {
  cutAway,
  describe,
  isUnexposed,
  styleOf,
  visuallyHidden,
} from "../core/dom";
import {
  attrOf,
  closestOf,
  flatParentOf,
  isTextNode,
  matchesOf,
  nodeAfter,
  nodeBefore,
  parentOf,
} from "../core/el";
import { inertFilter, SHADOW_SPLIT, visibleShadow } from "../core/fills";
import { BORDER_SIDES, HUMAN_TEXT } from "../core/keywords";
import { leadingNumber } from "../core/number";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "link-in-text";

const LINK = "a[href]";

const BACKDROPS = "link-in-text:backdrops";

const SCHEME = 'meta[name="color-scheme" i]';

const SKIPPED = "link-in-text:skipped";

const DECORATED = "link-in-text:decorated";

const TINTED = "link-in-text:tinted";

const PLAIN = "link-in-text:plain";

const RECTS = "link-in-text:rects";

const TRAILS = "link-in-text:trails";

const SKIPPED_PLACES =
  'nav, menu, [role="navigation"], [role="menu"], [role="menubar"], [role="toolbar"], [role="tablist"], [aria-label*="breadcrumb" i]';

const CRUMBS = '[class*="breadcrumb" i]:not(html, body)';

const PAGE_PART = 'main, article, [role="main"]';

const CRUMB_SWITCH =
  /(?:^|[-_])(?:has|hide|no|show|with|without)[-_]?breadcrumb/iu;

const PROSE = "p, h1, h2, h3, section";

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

const WORD = /\p{L}{2,}/u;

const WORDS =
  /[\u3040-\u30FF\u3400-\u9FFF]{1,4}|[^\s\u3040-\u30FF\u3400-\u9FFF]+/gu;

const ARROW = /^\s*[←‹«]|[→➔➜➝➞⟶⇒↗›»▸▶►>]\s*$/u;

const BRACKETED = /[«‹<].*[»›>]/su;

const STEP = "\u0000";

const TRAIL =
  /^(?:[^\0]*:\s*)?(?<links>\0(?:\s*[>›»→▸▶►❯/]\s*\0)*)(?:\s*[>›»→▸▶►❯/]\s*(?<last>[^\0]*))?$/u;

const JOINED = /^[^\0]*\0\/\S/u;

const SENTENCE_END = /[^.][.!?。！？]\s*$/u;

const TRAIL_REASON =
  "the text may be a trail of steps, where the sign between the steps marks the link";

const MAX_LAST_STEP = 4;

const MAX_LONG_STEP = 12;

const MIN_CONTRAST = 3;

const MIN_DELTA_E = 10;

const LINE_SLACK = 1;

const SAME_COLOR_DELTA = 2;

const translucent = (...styles: readonly CSSStyleDeclaration[]): boolean =>
  styles.some((style) => parseColor(style.color)?.rgba.a !== 1);

const LINK_DISPLAYS = new Set(["inline", "inline-block"]);

const paintedOn = (value: string, backdrop: Rgba | null): Rgba | null => {
  const color = parseColor(value)?.rgba;

  if (color === undefined || color.a === 0) {
    return null;
  }

  if (color.a === 1) {
    return color;
  }

  return backdrop === null ? null : blend(color, backdrop);
};

const visibleColor = (value: string): boolean =>
  (parseColor(value)?.rgba.a ?? 1) > 0;

const decorated = (style: CSSStyleDeclaration): boolean =>
  style.textDecorationLine !== "none" &&
  visibleColor(style.textDecorationColor);

const differs = (value: string, backdrop: Rgba | null): boolean => {
  const color = parseColor(value)?.rgba;

  if (color === undefined) {
    return true;
  }

  if (color.a === 0) {
    return false;
  }

  return (
    backdrop === null ||
    color.a < 1 ||
    deltaE2000(color, backdrop) >= SAME_COLOR_DELTA
  );
};

const upward = <T>(
  memo: Map<Element, T>,
  from: Element | null,
  decide: (node: Element) => T | undefined,
  end: T
): T => {
  const line: Element[] = [];
  let result = end;

  for (let node = from; node; node = flatParentOf(node)) {
    const known = memo.get(node);

    if (known !== undefined) {
      result = known;

      break;
    }

    line.push(node);

    const decided = decide(node);

    if (decided !== undefined) {
      result = decided;

      break;
    }
  }

  for (const node of line) {
    memo.set(node, result);
  }

  return result;
};

const DARK = /dark/iu;

const plainCanvas = (): Rgba | null => {
  const html = DOC.documentElement(document);
  const schemes = [...DOC.querySelectorAll(document, SCHEME)].map((meta) =>
    attrOf(meta, "content")
  );

  return window.top === window &&
    !DARK.test(`${getComputedStyle(html).colorScheme} ${schemes.join(" ")}`)
    ? WHITE
    : null;
};

const LENGTHS = /-?[\d.]+(?=px)/gu;

const MAX_RING = 4;

const shadesInside = (shadow: string): boolean =>
  shadow
    .split(SHADOW_SPLIT)
    .some(
      (part) =>
        part.includes("inset") &&
        visibleShadow(part) &&
        (part.match(LENGTHS) ?? []).some(
          (length) => Math.abs(Number(length)) > MAX_RING
        )
    );

const backdropAt = (
  node: Element | null,
  memo: Map<Element, Rgba | null>
): Rgba | null => {
  if (node === null) {
    return plainCanvas();
  }

  const known = memo.get(node);

  if (known !== undefined) {
    return known;
  }

  const style = getComputedStyle(node);
  const color = parseColor(style.backgroundColor)?.rgba;
  let found: Rgba | null = null;

  if (
    style.backgroundImage === "none" &&
    color !== undefined &&
    !shadesInside(style.boxShadow) &&
    paintedPseudos(node).length === 0
  ) {
    const under = color.a === 1 ? color : backdropAt(flatParentOf(node), memo);

    found = under && (color.a === 0 ? under : blend(color, under));
  }

  memo.set(node, found);

  return found;
};

const backdropOf = (el: Element, ctx: RuleContext): Rgba | null =>
  backdropAt(
    el,
    ctx.pass(BACKDROPS, () => new Map<Element, Rgba | null>())
  );

const UNMOVED: ReadonlySet<string> = new Set([
  "none",
  "matrix(1, 0, 0, 1, 0, 0)",
]);

const CUTS: ReadonlySet<string> = new Set(["hidden", "clip"]);

const SCROLLS: ReadonlySet<string> = new Set(["auto", "scroll"]);

const atRest = (block: Element): boolean => {
  const rect = block.getBoundingClientRect();
  let across = true;
  let down = true;

  for (let at: Element | null = block; at; at = flatParentOf(at)) {
    const style = getComputedStyle(at);
    const box = at.getBoundingClientRect();

    if (!UNMOVED.has(style.transform) || style.translate !== "none") {
      return false;
    }

    across &&= !SCROLLS.has(style.overflowX);
    down &&= !SCROLLS.has(style.overflowY);

    if (
      (across &&
        CUTS.has(style.overflowX) &&
        (rect.left < box.left - 1 || rect.right > box.right + 1)) ||
      (down &&
        CUTS.has(style.overflowY) &&
        (rect.top < box.top - 1 || rect.bottom > box.bottom + 1))
    ) {
      return false;
    }
  }

  return true;
};

const holdsCrumbs = (node: Element): boolean =>
  matchesOf(node, CRUMBS) &&
  !matchesOf(node, PAGE_PART) &&
  node.querySelector(PAGE_PART) === null &&
  (attrOf(node, "class") ?? "")
    .split(/\s+/u)
    .some(
      (name) =>
        /breadcrumb/iu.test(name) &&
        (!CRUMB_SWITCH.test(name) || node.querySelector(PROSE) === null)
    );

const skippedPlace = (node: Element): true | undefined =>
  matchesOf(node, SKIPPED_PLACES) || holdsCrumbs(node) ? true : undefined;

const inSkippedPlace = (el: Element, ctx: RuleContext): boolean =>
  upward(
    ctx.pass(SKIPPED, () => new Map<Element, boolean>()),
    el,
    skippedPlace,
    false
  );

const hasPseudo = (el: Element, pseudo: string): boolean => {
  const style = getComputedStyle(el, pseudo);

  return style.content !== "none" && style.content !== "normal";
};

const hasBorder = (
  style: CSSStyleDeclaration,
  backdrop: Rgba | null
): boolean =>
  BORDER_SIDES.some(
    (side) =>
      leadingNumber(
        style.getPropertyValue(`border-${side.toLowerCase()}-width`)
      ) > 0 &&
      !["none", "hidden"].includes(
        style.getPropertyValue(`border-${side.toLowerCase()}-style`)
      ) &&
      differs(
        style.getPropertyValue(`border-${side.toLowerCase()}-color`),
        backdrop
      )
  );

const fontDiffers = (
  style: CSSStyleDeclaration,
  text: CSSStyleDeclaration
): boolean => FONT_PROPERTIES.some((name) => style[name] !== text[name]);

const hasCue = (
  el: Element,
  style: CSSStyleDeclaration,
  text: CSSStyleDeclaration,
  backdrop: Rgba | null
): boolean =>
  matchesOf(el, EMBEDDED) ||
  decorated(style) ||
  hasBorder(style, backdrop) ||
  (style.outlineStyle !== "none" && leadingNumber(style.outlineWidth) > 0) ||
  visibleShadow(style.boxShadow) ||
  (style.textShadow !== text.textShadow && visibleShadow(style.textShadow)) ||
  style.backgroundImage !== "none" ||
  differs(style.backgroundColor, backdrop) ||
  hasPseudo(el, "::before") ||
  hasPseudo(el, "::after") ||
  fontDiffers(style, text);

const blendsIn = (
  el: Element,
  wrappers: readonly Element[],
  text: CSSStyleDeclaration
): boolean =>
  [...wrappers, el, ...el.querySelectorAll("*")].some((node) =>
    hasCue(node, getComputedStyle(node), text, null)
  );

const paintedPlainly = (style: CSSStyleDeclaration): boolean =>
  style.opacity === "1" &&
  style.filter === "none" &&
  style.mixBlendMode === "normal" &&
  style.getPropertyValue("-webkit-text-fill-color") ===
    style.getPropertyValue("color");

const linkColor = (
  el: Element,
  text: CSSStyleDeclaration,
  backdrop: Rgba | null
): Rgba | null => {
  const { color } = getComputedStyle(el);

  for (const node of [el, ...el.querySelectorAll("*")]) {
    const style = getComputedStyle(node);

    if (hasCue(node, style, text, backdrop) || !paintedPlainly(style)) {
      return null;
    }

    if (style.color !== color) {
      return null;
    }
  }

  return paintedOn(color, backdrop);
};

const decoratedHere = (node: Element): true | undefined =>
  decorated(getComputedStyle(node)) ? true : undefined;

const decoratedAbove = (el: Element, ctx: RuleContext): boolean =>
  upward(
    ctx.pass(DECORATED, () => new Map<Element, boolean>()),
    flatParentOf(el),
    decoratedHere,
    false
  );

const DROPS = /^(?:\s*drop-shadow\((?:[^()]|\([^()]*\))*\))+$/u;

const onlyDrops = ({ backgroundColor, filter }: CSSStyleDeclaration): boolean =>
  DROPS.test(filter) && parseColor(backgroundColor)?.rgba.a === 1;

const tintedHere = (node: Element): true | undefined => {
  const style = getComputedStyle(node);

  return style.mixBlendMode === "normal" &&
    (inertFilter(style.filter) || onlyDrops(style))
    ? undefined
    : true;
};

const tintedAbove = (el: Element, ctx: RuleContext): boolean =>
  upward(
    ctx.pass(TINTED, () => new Map<Element, boolean>()),
    flatParentOf(el),
    tintedHere,
    false
  );

const overlaps = (rect: DOMRect, rects: readonly DOMRect[]): boolean =>
  rects.some(
    (line) =>
      rect.top < line.bottom - LINE_SLACK && rect.bottom > line.top + LINE_SLACK
  );

const rectsOf = (node: Text, ctx: RuleContext): DOMRect[] => {
  const memo = ctx.slice(RECTS, () => new Map<Text, DOMRect[]>());
  let rects = memo.get(node);

  if (rects === undefined) {
    const range = DOC.createRange(node.ownerDocument);

    range.selectNodeContents(node);
    rects = [...range.getClientRects()];
    memo.set(node, rects);
  }

  return rects;
};

const sameLine = (
  node: Text,
  lines: readonly DOMRect[],
  ctx: RuleContext
): boolean =>
  rectsOf(node, ctx).some((rect) => rect.width > 0 && overlaps(rect, lines));

const isText = (node: Node | null): node is Text =>
  node !== null && isTextNode(node);

const labelOnly = (el: Element): boolean => {
  const before = nodeBefore(el);
  const after = nodeAfter(el);

  return (
    isText(before) &&
    hasSuffix(before.data.trim(), ":") &&
    !(isText(after) && WORD.test(after.data))
  );
};

const PASS_THROUGH = new Set(["inline", "contents"]);

const containerOf = (
  el: Element
): { block: Element; wrappers: Element[] } | null => {
  const wrappers: Element[] = [];

  for (let node = parentOf(el); node; node = parentOf(node)) {
    if (!PASS_THROUGH.has(getComputedStyle(node).display)) {
      return { block: node, wrappers };
    }

    wrappers.push(node);
  }

  return null;
};

const plainTextIn = (
  node: Text,
  block: Element,
  text: CSSStyleDeclaration
): boolean => {
  const holder = parentOf(node);

  if (holder === null) {
    return false;
  }

  for (let up: Element | null = holder; up && up !== block; up = parentOf(up)) {
    if (
      matchesOf(up, `${LINK}, ${EMBEDDED}, [role]`) ||
      !PASS_THROUGH.has(getComputedStyle(up).display)
    ) {
      return false;
    }
  }

  const style = getComputedStyle(holder);

  return style.color === text.color && !fontDiffers(style, text);
};

const plainWordIn = (
  node: Text,
  block: Element,
  text: CSSStyleDeclaration,
  ctx: RuleContext
): boolean => {
  const blocks = ctx.pass(PLAIN, () => new Map<Element, Map<Text, boolean>>());
  let memo = blocks.get(block);

  if (memo === undefined) {
    memo = new Map();
    blocks.set(block, memo);
  }

  let plain = memo.get(node);

  if (plain === undefined) {
    plain = WORD.test(node.data) && plainTextIn(node, block, text);
    memo.set(node, plain);
  }

  return plain;
};

const stepsIn = (block: Element): string => {
  const walker = DOC.createTreeWalker(
    block.ownerDocument,
    block,
    NodeFilter.SHOW_TEXT
  );
  let steps = "";
  let last: Element | null = null;

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const holder = parentOf(node);
    const link = holder === null ? null : closestOf(holder, LINK);

    if (link === null) {
      steps += isText(node) ? node.data : "";
    } else if (link !== last) {
      steps += STEP;
    }

    last = link ?? last;
  }

  return steps.trim();
};

type Trail = "yes" | "maybe" | "no";

const trailOf = (block: Element): Trail => {
  const steps = stepsIn(block);
  const { last, links = "" } = TRAIL.exec(steps)?.groups ?? {};

  if (last === undefined) {
    return links.length > STEP.length ? "yes" : "no";
  }

  const words = (last.match(WORDS) ?? []).filter((word) =>
    WORD.test(word)
  ).length;

  if (
    links === "" ||
    (links === STEP && JOINED.test(steps)) ||
    SENTENCE_END.test(last)
  ) {
    return "no";
  }

  if (words <= (links === STEP ? MAX_LAST_STEP : MAX_LONG_STEP)) {
    return "yes";
  }

  return "maybe";
};

const inTrail = (block: Element, ctx: RuleContext): Trail => {
  const trails = ctx.pass(TRAILS, () => new Map<Element, Trail>());
  const known = trails.get(block) ?? trailOf(block);

  trails.set(block, known);

  return known;
};

const BREAKS = /[\n\r]/u;

const KEEPS_BREAKS = /^(?:pre|break-spaces)/u;

const flowsInto = (
  node: Node | null,
  block: Element,
  text: CSSStyleDeclaration,
  ctx: RuleContext
): boolean =>
  isText(node) &&
  plainWordIn(node, block, text, ctx) &&
  !(KEEPS_BREAKS.test(text.whiteSpace) && BREAKS.test(node.data));

const flowsInline = (el: Element): boolean =>
  [el, ...el.querySelectorAll("*")].every((node) => {
    const { display } = getComputedStyle(node);

    return display === "inline" || display === "none";
  });

const besideText = (
  el: Element,
  block: Element,
  text: CSSStyleDeclaration,
  ctx: RuleContext
): boolean => {
  if (labelOnly(el) || inTrail(block, ctx) === "yes") {
    return false;
  }

  const lines = [...el.getClientRects()].filter((rect) => rect.width > 0);

  if (lines.length === 0) {
    return false;
  }

  if (
    (flowsInto(nodeBefore(el), block, text, ctx) ||
      flowsInto(nodeAfter(el), block, text, ctx)) &&
    flowsInline(el)
  ) {
    return true;
  }

  const walker = DOC.createTreeWalker(
    block.ownerDocument,
    block,
    NodeFilter.SHOW_TEXT
  );

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (
      isText(node) &&
      !el.contains(node) &&
      plainWordIn(node, block, text, ctx) &&
      sameLine(node, lines, ctx)
    ) {
      return true;
    }
  }

  return false;
};

const alike = (link: Rgba | null, text: Rgba): boolean =>
  link !== null &&
  contrastRatio(link, text) < MIN_CONTRAST &&
  deltaE2000(link, text) >= MIN_DELTA_E;

const seenIn = (el: Element): string => {
  const walker = DOC.createTreeWalker(
    el.ownerDocument,
    el,
    NodeFilter.SHOW_TEXT
  );
  const range = DOC.createRange(el.ownerDocument);
  let text = "";

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = parentOf(node);

    range.selectNodeContents(node);

    if (
      isText(node) &&
      parent !== null &&
      range.getClientRects().length > 0 &&
      getComputedStyle(parent).visibility === "visible" &&
      !cutAway(parent) &&
      !visuallyHidden(parent)
    ) {
      text += node.data;
    }
  }

  return text;
};

const arrowed = (el: Element): boolean => {
  if (!ARROW.test(el.textContent ?? "")) {
    return false;
  }

  const shown = seenIn(el);

  return ARROW.test(shown) && !BRACKETED.test(shown);
};

const plainBlock = (
  block: Element,
  text: CSSStyleDeclaration,
  ctx: RuleContext
): boolean =>
  !text.display.includes("flex") &&
  !text.display.includes("grid") &&
  paintedPlainly(text) &&
  !tintedAbove(block, ctx);

const gradeOf = (
  block: Element,
  ctx: RuleContext
): Pick<Finding, "reason" | "tier"> =>
  inTrail(block, ctx) === "maybe"
    ? { reason: TRAIL_REASON, tier: "review" }
    : { tier: "certain" };

const scan = (el: Element, ctx: RuleContext): Finding | null => {
  if (
    !matchesOf(el, LINK) ||
    !HUMAN_TEXT.test(el.textContent ?? "") ||
    arrowed(el)
  ) {
    return null;
  }

  const style = styleOf(el);

  if (
    !LINK_DISPLAYS.has(style.display) ||
    decorated(style) ||
    inSkippedPlace(el, ctx)
  ) {
    return null;
  }

  const container = containerOf(el);

  if (container === null) {
    return null;
  }

  const { block, wrappers } = container;
  const text = getComputedStyle(block);
  const backdrop = backdropOf(block, ctx);
  const around = paintedOn(text.color, backdrop);

  if (around === null || !alike(paintedOn(style.color, backdrop), around)) {
    return null;
  }

  if (
    !plainBlock(block, text, ctx) ||
    decoratedAbove(el, ctx) ||
    wrappers.some((wrapper) => {
      const wrapperStyle = getComputedStyle(wrapper);

      return (
        hasCue(wrapper, wrapperStyle, text, backdrop) ||
        !paintedPlainly(wrapperStyle)
      );
    }) ||
    !besideText(el, block, text, ctx) ||
    ((translucent(style, text) || blendsIn(el, wrappers, text)) &&
      (!atRest(block) ||
        mightBeCovered(block, block.getBoundingClientRect(), ctx)))
  ) {
    return null;
  }

  const link = linkColor(el, text, backdrop);

  if (link === null) {
    return null;
  }

  const ratio = contrastRatio(link, around);

  return {
    data: { link: toHex(link), ratio: ratioText(ratio), text: toHex(around) },
    rule: RULE_ID,
    ...gradeOf(block, ctx),
  };
};

const checkBare = (el: Element, ctx: RuleContext): Finding | null => {
  const found = scan(el, ctx);

  return found === null || isUnexposed(el) || shutFor(el, ctx) ? null : found;
};

const check = (el: Element, ctx: RuleContext): Finding | null =>
  besideVeils(el, ctx, () => checkBare(el, ctx));

const headline = (issue: Issue): string =>
  `link marked by color alone, ${issue.data?.ratio}`;

const value = (issue: Issue): string => String(issue.data?.ratio);

const fix = (): Fix => ({
  code: "text-decoration-line: underline;",
  text: "underline links in text, or give them a cue other than color",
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

const card = (issue: Issue): CardCopy => ({
  line:
    issue.tier === "review"
      ? "May be a step in a trail, not a link in text"
      : "Underlined, the usual link cue",
  sheet: [
    code("+", "text-decoration-line: underline;"),
    note("or another cue besides color"),
  ],
});

const linkInText: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Color alone?",
    family: "contrast",
    gate: { tags: ["a"] },
    help: "people who cannot tell the colors apart miss the link. underline it, or reach 3:1 against the text and add a cue.",
    id: RULE_ID,
    label: "link in text",
    level: "a",
    source: "WCAG 2.2",
    tier: "certain",
    title: "link in text is marked by color alone",
    wcag: "1.4.1",
  },
  scope: "element",
  value,
};

export { linkInText };
