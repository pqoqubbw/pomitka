import { hasPrefix, hasSuffix } from "../core/affix";
import { dialogOpen } from "../core/cover";
import { DOC } from "../core/doc";
import {
  cutAway,
  describe,
  hasOwnText,
  isRendered,
  isUnexposed,
  styleOf,
  textOf,
} from "../core/dom";
import {
  closestOf,
  hasAttrOf,
  isDocumentNode,
  isTextNode,
  parentOf,
  domIdOf,
} from "../core/el";
import { reachOfPseudo } from "../core/fills";
import { CLIPS, SCROLLING } from "../core/keywords";
import { driftOf, roams } from "../core/motion";
import { leadingNumber } from "../core/number";
import { isolates } from "../core/order";
import { mayHavePseudos } from "../core/pseudo";
import { code, note } from "../core/sheet";
import { listOf, transitionsOf } from "../core/transitions";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

type Kind = "ellipsis" | "clamp" | "cut";

type Extent = { bottom: number; left: number; right: number };

type Cover = { box: () => DOMRect; level: number };

type Covers = WeakMap<Element, readonly Cover[]>;

const RULE_ID = "clipped-text";

const TEXT_LENGTH = 80;

const SKIPPED = new Set([
  "img",
  "input",
  "option",
  "picture",
  "select",
  "svg",
  "textarea",
  "video",
]);

const REACHABLE =
  'a[href], button, summary, label, [title], [aria-describedby], [aria-expanded], [data-tooltip], [data-tip], [role~="button" i], [role~="link" i], [role~="tab" i], [role~="menuitem" i], [role~="option" i], [role~="treeitem" i], [role~="tooltip" i], [contenteditable="true" i], [contenteditable=""]';

const TOGGLES =
  'button, summary, a[href], [aria-expanded], [role~="button" i], [role~="link" i]';

const GROWS: ReadonlySet<string> = new Set([
  "block-size",
  "grid-template-rows",
  "height",
  "inline-size",
  "max-block-size",
  "max-height",
  "max-inline-size",
  "max-width",
  "width",
]);

const MOVES: ReadonlySet<string> = new Set(["transform", "translate"]);

const TURNS: ReadonlySet<string> = new Set([...MOVES, "rotate", "scale"]);

const DRAWN_BAR =
  '[role~="scrollbar" i], [class*="scrollbar" i], [class*="ps__rail" i]';

const FLOATS: ReadonlySet<string> = new Set(["absolute", "sticky"]);

const PICTURE = '[role~="img" i], [role~="image" i]';

const LETTERS = /\p{L}/gu;

const NON_SPACE = /\S/u;

const LAST_WORD = /\S+\s*$/u;

const MIN_LETTERS = 3;

const SLACK = 2;

const SPILL_EM = 0.2;

const PAGE_PART = 0.8;

const LINE_PART = 0.5;

const MIN_BOX = 2;

const MAX_NODES = 100;

const letters = (text: string): number => text.match(LETTERS)?.length ?? 0;

const clampOf = (style: CSSStyleDeclaration): string =>
  style.getPropertyValue("-webkit-line-clamp") ||
  style.getPropertyValue("line-clamp");

const dropsLines = (el: Element, style: CSSStyleDeclaration): boolean => {
  const clamp = style.getPropertyValue("line-clamp");

  if (clamp === "" || clamp === "none") {
    return false;
  }

  const walker = DOC.createTreeWalker(
    el.ownerDocument,
    el,
    NodeFilter.SHOW_TEXT
  );
  let last: Node | null = null;

  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    if (
      NON_SPACE.test(node.nodeValue ?? "") &&
      node.parentElement !== null &&
      isRendered(node.parentElement)
    ) {
      last = node;
    }
  }

  if (last === null) {
    return false;
  }

  const range = DOC.createRange(el.ownerDocument);
  const text = last.nodeValue ?? "";

  range.setStart(last, text.search(LAST_WORD));
  range.setEnd(last, text.length);

  return range.getBoundingClientRect().width === 0;
};

const clips = (style: CSSStyleDeclaration): boolean =>
  CLIPS.has(style.overflowX) || CLIPS.has(style.overflowY);

type Shift = { x: number; y: number };

const STILL: Shift = { x: 0, y: 0 };

const SLID = /^matrix\(1, 0, 0, 1, (?<x>-?[\d.e-]+), (?<y>-?[\d.e-]+)\)$/u;

const slideOf = (value: string, size: number): number =>
  hasSuffix(value, "%")
    ? (leadingNumber(value) / 100) * size
    : leadingNumber(value);

const carried = (
  node: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): boolean => {
  const drift = driftOf(node, ctx);

  return (
    drift === "lost" ||
    roams(drift) ||
    listOf(style.willChange).some((name) => MOVES.has(name)) ||
    (listOf(style.transitionProperty).some((name) => MOVES.has(name)) &&
      listOf(style.transitionProperty).every((name) => TURNS.has(name)))
  );
};

const scrolls = (node: Element, style: CSSStyleDeclaration): boolean =>
  (SCROLLING.has(style.overflowY) && node.scrollHeight > node.clientHeight) ||
  (SCROLLING.has(style.overflowX) && node.scrollWidth > node.clientWidth);

const ownShift = (node: Element, ctx: RuleContext): Shift | null => {
  const style = getComputedStyle(node);
  const { transform, translate } = style;
  const slid = SLID.exec(transform)?.groups;

  if (
    (transform !== "none" && slid === undefined) ||
    style.scale !== "none" ||
    style.rotate !== "none" ||
    leadingNumber(style.opacity) === 0 ||
    scrolls(node, style) ||
    carried(node, style, ctx)
  ) {
    return null;
  }

  const [x = "0px", y = "0px"] =
    translate === "none" ? [] : translate.split(" ");
  const box = node.getBoundingClientRect();

  return {
    x: Number(slid?.x ?? 0) + slideOf(x, box.width),
    y: Number(slid?.y ?? 0) + slideOf(y, box.height),
  };
};

const slidBy = ({ style }: HTMLElement): boolean =>
  /translate(?:3d|X|Y)?\(/u.test(style.transform) ||
  !["", "none"].includes(style.translate);

const floorOf = (el: Element, page: Element): number => {
  let floor = Infinity;

  for (
    let node: Element | null = el;
    node !== null && node !== page;
    node = node.parentElement
  ) {
    if (getComputedStyle(node).overflowY !== "visible") {
      floor = Math.min(floor, node.getBoundingClientRect().bottom);
    }
  }

  return floor;
};

const spillOf = (page: Element): number | null => {
  const { bottom } = page.getBoundingClientRect();
  const range = DOC.createRange(page.ownerDocument);
  let spill = SLACK;

  for (const el of [page, ...page.querySelectorAll("*")]) {
    const { fontSize, visibility } = getComputedStyle(el);
    const allowed = Math.max(SLACK, leadingNumber(fontSize) * SPILL_EM);
    const nodes = visibility === "visible" ? el.childNodes : [];

    for (const node of nodes) {
      if (isTextNode(node) && NON_SPACE.test(node.nodeValue ?? "")) {
        range.selectNodeContents(node);

        const rect = range.getBoundingClientRect();

        if (
          rect.width > 0 &&
          rect.bottom > bottom + allowed &&
          floorOf(el, page) > bottom + allowed
        ) {
          return null;
        }

        spill = Math.max(spill, rect.width > 0 ? allowed : 0);
      }
    }
  }

  return spill;
};

const spillsLittle = (page: Element): boolean => {
  const over = page.scrollHeight - page.clientHeight;

  return over <= SLACK || over <= (spillOf(page) ?? 0);
};

const holdsItsText = (page: Element): boolean =>
  page.clientHeight > 0 &&
  page.scrollWidth <= page.clientWidth + SLACK &&
  spillsLittle(page);

const insideOf = (el: Element): { height: number; width: number } => {
  const style = getComputedStyle(el);

  return {
    height:
      el.clientHeight -
      leadingNumber(style.paddingTop) -
      leadingNumber(style.paddingBottom),
    width:
      el.clientWidth -
      leadingNumber(style.paddingLeft) -
      leadingNumber(style.paddingRight),
  };
};

const turnsPages = (node: Element, el: Element): boolean => {
  if (!(node instanceof HTMLElement) || !slidBy(node) || hasOwnText(node)) {
    return false;
  }

  const pages = [...node.children].filter(
    (page) => NON_SPACE.test(page.textContent ?? "") && isRendered(page)
  );

  if (pages.length < 2 || !pages.every(holdsItsText)) {
    return false;
  }

  const inside = insideOf(el);
  const down = Math.max(inside.height * PAGE_PART, el.clientHeight / 2);
  const across = Math.max(inside.width * PAGE_PART, el.clientWidth / 2);
  const boxes = pages.map((page) => page.getBoundingClientRect());
  const steps = boxes.slice(1).map((box, at) => ({
    x: Math.abs(box.left - (boxes[at]?.left ?? 0)),
    y: Math.abs(box.top - (boxes[at]?.top ?? 0)),
  }));

  return (
    boxes.every(
      ({ height, width }) =>
        height <= el.clientHeight + SLACK && width <= el.clientWidth + SLACK
    ) &&
    (steps.every(({ y }) => y >= down) || steps.every(({ x }) => x >= across))
  );
};

const shiftIn = (
  node: Element | null,
  el: Element,
  known: Map<Element, Shift | null>,
  ctx: RuleContext
): Shift | null => {
  if (node === null || node === el) {
    return STILL;
  }

  const before = known.get(node);

  if (before !== undefined) {
    return before;
  }

  const outer = shiftIn(node.parentElement, el, known, ctx);
  const own =
    outer === null || turnsPages(node, el) ? null : ownShift(node, ctx);
  const shift =
    outer === null || own === null
      ? null
      : { x: outer.x + own.x, y: outer.y + own.y };

  known.set(node, shift);

  return shift;
};

const extentOf = (el: Element, ctx: RuleContext): Extent => {
  const shifts = new Map<Element, Shift | null>();
  const range = DOC.createRange(el.ownerDocument);
  const walker = DOC.createTreeWalker(
    el.ownerDocument,
    el,
    NodeFilter.SHOW_TEXT
  );
  const extent = {
    bottom: -Infinity,
    left: Infinity,
    right: -Infinity,
  };
  let count = 0;

  for (
    let node = walker.nextNode();
    node !== null && count < MAX_NODES;
    node = walker.nextNode()
  ) {
    const shift = NON_SPACE.test(node.nodeValue ?? "")
      ? shiftIn(node.parentElement, el, shifts, ctx)
      : null;

    if (shift !== null) {
      range.selectNodeContents(node);

      const rect = range.getBoundingClientRect();

      if (rect.width > 0 || rect.height > 0) {
        extent.bottom = Math.max(extent.bottom, rect.bottom - shift.y);
        extent.left = Math.min(extent.left, rect.left - shift.x);
        extent.right = Math.max(extent.right, rect.right - shift.x);
      }

      count += 1;
    }
  }

  return extent;
};

const kindOf = (
  el: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): Kind | null => {
  if (
    style.textOverflow === "ellipsis" &&
    el.scrollWidth > el.clientWidth + 1
  ) {
    return "ellipsis";
  }

  if (dropsLines(el, style)) {
    return "clamp";
  }

  const outer = el.getBoundingClientRect();
  const extent = extentOf(el, ctx);
  const line = leadingNumber(style.fontSize) * LINE_PART;
  const floor = outer.top + el.clientTop + el.clientHeight;
  const edge = outer.left + el.clientLeft + el.clientWidth;
  const below = extent.bottom - floor;
  const beside = extent.right - edge;

  if (
    extent.left > edge - SLACK &&
    CLIPS.has(style.overflowX) &&
    leadingNumber(style.textIndent) > 0 &&
    style.backgroundImage !== "none"
  ) {
    return null;
  }

  if (CLIPS.has(style.overflowY) && below > Math.max(line, SLACK)) {
    const clamp = clampOf(style);

    return clamp !== "" && clamp !== "none" ? "clamp" : "cut";
  }

  return CLIPS.has(style.overflowX) &&
    hasPrefix(style.whiteSpace, "nowrap") &&
    beside > SLACK
    ? "cut"
    : null;
};

const drawnBar = (el: Element): boolean =>
  FLOATS.has(getComputedStyle(el).position) &&
  !NON_SPACE.test(el.textContent ?? "");

const BAR_GAP = 24;

const alike = (one: number, other: number): boolean =>
  one >= other / 2 && one <= other + SLACK;

const levelWith = (a: DOMRect, b: DOMRect): boolean =>
  a.top <= b.bottom + BAR_GAP && b.top <= a.bottom + BAR_GAP;

const barsBeside = (el: Element): Element[] => {
  const box = el.getBoundingClientRect();

  return [...(parentOf(el)?.children ?? [])].filter((near) => {
    const bar = near.getBoundingClientRect();

    return (
      near !== el &&
      levelWith(bar, box) &&
      (bar.width > bar.height
        ? alike(bar.width, box.width)
        : alike(bar.height, box.height))
    );
  });
};

const scrolledByScript = (el: Element): boolean =>
  [...barsBeside(el), ...el.children].some(
    (near) => near.matches(DRAWN_BAR) && drawnBar(near)
  );

const tiny = (el: Element, style: CSSStyleDeclaration): boolean =>
  el.clientWidth < MIN_BOX ||
  el.clientHeight < MIN_BOX ||
  style.getPropertyValue("clip") !== "auto" ||
  style.animationName !== "none";

const FOOT = 0.75;

const FOOT_GAP = 32;

const sitsAtFoot = (control: Element, el: Element): boolean => {
  const box = el.getBoundingClientRect();
  const { bottom, left, right, top } = control.getBoundingClientRect();

  return (
    !hasAttrOf(control, "role") &&
    (top + bottom) / 2 >= box.top + box.height * FOOT &&
    top <= box.bottom + FOOT_GAP &&
    left < box.right &&
    right > box.left
  );
};

const opens = (control: Element, el: Element, alone: boolean): boolean =>
  isRendered(control) &&
  (hasAttrOf(control, "aria-expanded") || (alone && sitsAtFoot(control, el)));

const expander = (el: Element): boolean => {
  if (domIdOf(el) === "") {
    return false;
  }

  const root = el.getRootNode();
  const names = `[aria-controls~="${CSS.escape(domIdOf(el))}"]`;
  const selector = `[aria-expanded="false" i]${names}, button${names}:not([aria-expanded])`;
  let controls: readonly Element[] = [];
  let owner: Element | null = null;

  if (root instanceof ShadowRoot) {
    controls = [...root.querySelectorAll(selector)];
    owner = root.querySelector(`#${CSS.escape(domIdOf(el))}`);
  } else if (isDocumentNode(root)) {
    controls = [...DOC.querySelectorAll(root, selector)];
    owner = DOC.getElementById(root, domIdOf(el));
  }

  return (
    owner === el &&
    controls.some((control) => opens(control, el, controls.length === 1))
  );
};

const grows = (el: Element, ctx: RuleContext): boolean =>
  transitionsOf(el, ctx).some(
    ({ ms, property }) => ms > 0 && GROWS.has(property)
  );

const LINKS = "a[href]";

const CARD_DEPTH = 6;

const GROUND = -1;

const PSEUDOS = ["::before", "::after"] as const;

const spansMost = (outer: DOMRect, inner: DOMRect): boolean =>
  outer.left <= inner.left + SLACK &&
  outer.right >= inner.right - SLACK &&
  Math.min(outer.bottom, inner.bottom) - Math.max(outer.top, inner.top) >
    inner.height / 2;

const takesClicks = (style: CSSStyleDeclaration): boolean =>
  style.position === "absolute" &&
  style.display !== "none" &&
  style.visibility === "visible" &&
  style.pointerEvents !== "none" &&
  !hasPrefix(style.zIndex, "-");

const isRaised = (node: Element): boolean =>
  styleOf(node).position !== "static" || isolates(node);

const levelIn = (style: CSSStyleDeclaration): number =>
  Math.max(0, leadingNumber(style.zIndex) || 0);

const newCovers = (): Covers => new WeakMap();

const liesFlat = (from: Element | null, around: Element): boolean => {
  for (
    let node = from;
    node !== null && node !== around;
    node = parentOf(node)
  ) {
    if (isRaised(node)) {
      return false;
    }
  }

  return true;
};

const coversOf = (
  link: Element,
  around: Element,
  ctx: RuleContext
): Cover[] => {
  if (!isRendered(link) || !liesFlat(parentOf(link), around)) {
    return [];
  }

  const own = styleOf(link);

  if (takesClicks(own)) {
    return [{ box: () => link.getBoundingClientRect(), level: levelIn(own) }];
  }

  return mayHavePseudos(link, ctx) && !isRaised(link)
    ? PSEUDOS.flatMap((pseudo) => {
        const style = getComputedStyle(link, pseudo);

        return style.content !== "none" && takesClicks(style)
          ? [
              {
                box: () => reachOfPseudo(link, "absolute", style),
                level: levelIn(style),
              },
            ]
          : [];
      })
    : [];
};

const coversIn = (around: Element, ctx: RuleContext): readonly Cover[] => {
  const known = ctx.pass(`${RULE_ID}:covers`, newCovers);
  const covers =
    known.get(around) ??
    [...around.querySelectorAll(LINKS)].flatMap((link) =>
      coversOf(link, around, ctx)
    );

  known.set(around, covers);

  return covers;
};

const coveredAbove = (
  lift: number,
  box: DOMRect,
  covers: readonly Cover[]
): boolean =>
  covers.some((cover) => cover.level > lift && spansMost(cover.box(), box));

const underLink = (el: Element, ctx: RuleContext): boolean => {
  const box = el.getBoundingClientRect();
  let around: Element | null = el;
  let lift = GROUND;

  for (let depth = 0; around !== null && depth <= CARD_DEPTH; depth += 1) {
    const holder: Element = around;
    const style = styleOf(holder);

    if (
      holder !== el &&
      style.position !== "static" &&
      holder.querySelector(LINKS) !== null
    ) {
      return coveredAbove(lift, box, coversIn(holder, ctx));
    }

    if (SCROLLING.has(style.overflowX) || SCROLLING.has(style.overflowY)) {
      return false;
    }

    if (isRaised(holder)) {
      lift = Math.max(lift, levelIn(style));
    }

    around = parentOf(holder);
  }

  return false;
};

const HEADINGS = ':is(h1, h2, h3, h4, h5, h6, [role~="heading" i])';

const TEASER_DEPTH = 3;

const WIDE_PARTS = "body, header, main";

const leadsAway = (link: Element | null): boolean => {
  if (!(link instanceof HTMLAnchorElement)) {
    return false;
  }

  const { hash, href, pathname, protocol, search } = link;

  return (
    hasPrefix(protocol, "http") &&
    pathname + search !== "/" &&
    href.slice(0, href.length - hash.length) !==
      location.href.slice(0, location.href.length - location.hash.length)
  );
};

const isTeaser = (el: Element): boolean => {
  let around = parentOf(el);

  for (
    let depth = 0;
    around !== null && !around.matches(WIDE_PARTS) && depth < TEASER_DEPTH;
    depth += 1
  ) {
    const title = [...around.querySelectorAll(HEADINGS)].findLast(
      (heading) =>
        isRendered(heading) &&
        heading.compareDocumentPosition(el) === Node.DOCUMENT_POSITION_FOLLOWING
    );

    if (title !== undefined) {
      return leadsAway(closestOf(title, LINKS) ?? title.querySelector(LINKS));
    }

    around = parentOf(around);
  }

  return false;
};

const PHOTO_HEIGHT = 80;

const NAME_LENGTH = 100;

const NAME_DEPTH = 4;

const NAME_SHELLS = "body, main";

const pageOf = (link: Element): string | null =>
  link instanceof HTMLAnchorElement
    ? link.href.slice(0, link.href.length - link.hash.length)
    : null;

const headsText = (photo: Element, text: DOMRect): boolean => {
  const box = photo.getBoundingClientRect();

  return (
    box.height >= PHOTO_HEIGHT &&
    box.bottom <= text.top + SLACK &&
    box.left <= text.left + SLACK &&
    box.right >= text.right - SLACK
  );
};

const newPhotos = (): Map<Element, readonly Element[] | null> => new Map();

const photosIn = (
  around: Element,
  ctx: RuleContext
): readonly Element[] | null => {
  const known = ctx.pass(`${RULE_ID}:photos`, newPhotos);
  let photos = known.get(around);

  if (photos === undefined) {
    const links = [...around.querySelectorAll(LINKS)];
    const [first] = links;

    photos =
      first === undefined ||
      (leadsAway(first) &&
        links.every((link) => pageOf(link) === pageOf(first)))
        ? [...around.querySelectorAll("a[href] img")]
        : null;

    known.set(around, photos);
  }

  return photos;
};

const namesPhotoLink = (el: Element, ctx: RuleContext): boolean => {
  if (textOf(el, NAME_LENGTH + 1).length > NAME_LENGTH) {
    return false;
  }

  const box = el.getBoundingClientRect();
  let around = parentOf(el);

  for (
    let depth = 0;
    around !== null && !around.matches(NAME_SHELLS) && depth < NAME_DEPTH;
    depth += 1
  ) {
    const photos = photosIn(around, ctx);

    if (photos === null) {
      return false;
    }

    if (photos.some((photo) => headsText(photo, box))) {
      return true;
    }

    around = parentOf(around);
  }

  return false;
};

const reachable = (
  el: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): boolean => {
  if (
    style.cursor === "pointer" ||
    grows(el, ctx) ||
    closestOf(el, REACHABLE) !== null ||
    el.querySelector(REACHABLE) !== null ||
    expander(el)
  ) {
    return true;
  }

  const around = parentOf(el);

  return (
    (around !== null && around.querySelector(TOGGLES) !== null) ||
    underLink(el, ctx) ||
    isTeaser(el) ||
    namesPhotoLink(el, ctx)
  );
};

const lockedPage = (el: Element, ctx: RuleContext): boolean =>
  (el === DOC.documentElement(document) || el === DOC.body(document)) &&
  dialogOpen(ctx);

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (SKIPPED.has(el.localName) || !(el instanceof HTMLElement)) {
    return null;
  }

  const style = styleOf(el);

  if (
    !clips(style) ||
    (el.scrollWidth <= el.clientWidth + 1 &&
      el.scrollHeight <= el.clientHeight + 1 &&
      !dropsLines(el, style)) ||
    tiny(el, style)
  ) {
    return null;
  }

  const text = textOf(el, TEXT_LENGTH);

  if (
    lockedPage(el, ctx) ||
    letters(text) < MIN_LETTERS ||
    isUnexposed(el) ||
    closestOf(el, PICTURE) !== null ||
    !isRendered(el) ||
    cutAway(el) ||
    reachable(el, style, ctx)
  ) {
    return null;
  }

  const kind = kindOf(el, style, ctx);

  return kind === null || (kind === "cut" && scrolledByScript(el))
    ? null
    : {
        data: { kind, text, where: describe(el) },
        reason:
          "no title, tooltip, link or expand control shows the cut part, so nobody can read it",
        rule: RULE_ID,
        tier: "review",
      };
};

const HEADLINES: Record<string, string> = {
  clamp: "clamped text has no way to expand",
  cut: "text is cut off with no way to read it",
  ellipsis: "ellipsis hides text, no way to read it",
};

const headline = (issue: Issue): string =>
  HEADLINES[String(issue.data?.kind)] ?? "text is cut off";

const value = (issue: Issue): string => String(issue.data?.kind);

const fix = (): Fix => ({
  code: 'title="full text" or a "show more" button',
  text: "let the box grow with its text, or put the full text in a title, tooltip, expand control or link",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["text", String(issue.data?.text)],
    ["cut by", String(issue.data?.where)],
    ["how", String(issue.data?.kind)],
  ],
});

const CLIPPED_LINES: Record<string, string> = {
  clamp: "Lines past the clamp are lost",
  cut: "Nothing shows the cut part",
  ellipsis: "No title, tooltip or link shows it",
};

const card = (issue: Issue): CardCopy => {
  const kind = String(issue.data?.kind);

  return {
    line: CLIPPED_LINES[kind] ?? "Nothing shows the cut part",
    sheet: [
      code("+", kind === "clamp" ? "<button>Show more</button>" : 'title="…"'),
      note("or let the box grow with it"),
    ],
  };
};

const clippedText: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Clipped?",
    family: "text",
    gate: { attrs: ["class", "style"] },
    help: "text cut off by a fixed box is lost for everyone, and more of it is lost when people enlarge text or spacing.",
    id: RULE_ID,
    label: "clipped text",
    level: "aa",
    source: "WCAG 2.2",
    tier: "review",
    title: "text is cut off with no way to read the rest",
    wcag: "1.4.4",
  },
  scope: "element",
  value,
};

export { clippedText };
