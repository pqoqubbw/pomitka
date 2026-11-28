import { labelsOf } from "../core/accname";
import { DOC } from "../core/doc";
import {
  describe,
  isAriaHidden,
  isDisabled,
  isInert,
  styleOf,
  firstOwnHit,
} from "../core/dom";
import { attrOf, closestOf, parentOf } from "../core/el";
import { openModals } from "../core/modal";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

type Box = { left: number; top: number; right: number; bottom: number };

type Memo = {
  pinned: Map<Element, Element | null>;
  clips: Map<Element, Box | null>;
  view: Box;
  ctx: RuleContext;
};

const RULE_ID = "covered-control";

const CONTROLS =
  'button, a[href], input:not([type="hidden" i]), select, textarea, summary, [role~="button"], [role~="link"], [role~="checkbox"], [role~="radio"], [role~="switch"], [role~="tab"]';

const POPUPS =
  'dialog, [popover], [role~="dialog"], [role~="alertdialog"], [role~="menu"], [role~="listbox"], [role~="tooltip"], [role~="alert"], [role~="status"], [role~="log"], [aria-modal="true" i], [data-radix-popper-content-wrapper]';

const PINNED = new Set(["fixed", "sticky"]);

const CLIPPING = new Set(["auto", "scroll", "hidden", "clip"]);

const VISIBLE = {
  checkOpacity: true,
  checkVisibilityCSS: true,
  contentVisibilityAuto: true,
  opacityProperty: true,
  visibilityProperty: true,
} as CheckVisibilityOptions;

const MIN_SIZE = 8;
const EDGE = 1;
const BACKDROP_SHARE = 0.8;
const NEEDED = 4;
const WEIGHT = 4;

const viewportOf = (doc: Document): Box => {
  const html = DOC.documentElement(doc);

  return {
    bottom: html.clientHeight,
    left: 0,
    right: html.clientWidth,
    top: 0,
  };
};

const memoOf = (ctx: RuleContext): Memo => ({
  clips: new Map(),
  ctx,
  pinned: new Map(),
  view: viewportOf(ctx.doc),
});

const pinnedOf = (el: Element, memo: Memo): Element | null => {
  const known = memo.pinned.get(el);

  if (known !== undefined) {
    return known;
  }

  const parent = parentOf(el);
  let found: Element | null = null;

  if (PINNED.has(styleOf(el).position)) {
    found = el;
  } else if (parent) {
    found = pinnedOf(parent, memo);
  }

  memo.pinned.set(el, found);

  return found;
};

const clipOf = (el: Element, memo: Memo): Box | null => {
  if (memo.clips.has(el)) {
    return memo.clips.get(el) ?? null;
  }

  const parent = parentOf(el);
  const above = parent ? clipOf(parent, memo) : null;
  const style = styleOf(el);
  let box = above;

  if (
    parent !== null &&
    (CLIPPING.has(style.overflowX) || CLIPPING.has(style.overflowY))
  ) {
    const rect = el.getBoundingClientRect();
    const own: Box = {
      bottom: rect.bottom,
      left: rect.left,
      right: rect.right,
      top: rect.top,
    };

    box = above
      ? {
          bottom: Math.min(above.bottom, own.bottom),
          left: Math.max(above.left, own.left),
          right: Math.min(above.right, own.right),
          top: Math.max(above.top, own.top),
        }
      : own;
  }

  memo.clips.set(el, box);

  return box;
};

const inside = (rect: DOMRect, box: Box): boolean =>
  rect.left >= box.left - EDGE &&
  rect.top >= box.top - EDGE &&
  rect.right <= box.right + EDGE &&
  rect.bottom <= box.bottom + EDGE;

const isBackdrop = (el: Element, view: Box): boolean => {
  const rect = el.getBoundingClientRect();

  return (
    rect.width >= (view.right - view.left) * BACKDROP_SHARE &&
    rect.height >= (view.bottom - view.top) * BACKDROP_SHARE
  );
};

const labelled = (hit: Element, control: Element): boolean =>
  labelsOf(control).some((label) => label === hit || label.contains(hit));

const coverAt = (
  control: Element,
  [x, y]: [number, number],
  memo: Memo
): Element | null => {
  const hit = firstOwnHit(memo.ctx.doc, x, y, memo.ctx.isOwn);

  if (
    hit === null ||
    hit === control ||
    control.contains(hit) ||
    hit.contains(control) ||
    labelled(hit, control) ||
    !hit.checkVisibility(VISIBLE)
  ) {
    return null;
  }

  const popup = closestOf(hit, POPUPS);

  if (popup !== null && !popup.contains(control)) {
    return null;
  }

  if (pinnedOf(hit, memo) !== null && pinnedOf(control, memo) === null) {
    return null;
  }

  return isBackdrop(hit, memo.view) ? null : hit;
};

const pointsOf = (rect: DOMRect): [number, number][] => {
  const { left, top, width, height } = rect;

  return [
    [left + width / 2, top + height / 2],
    [left + width / 4, top + height / 4],
    [left + (width * 3) / 4, top + height / 4],
    [left + width / 4, top + (height * 3) / 4],
    [left + (width * 3) / 4, top + (height * 3) / 4],
  ];
};

const candidate = (el: Element, ctx: RuleContext): boolean =>
  !(
    ctx.isOwn(el) ||
    ctx.shadowRootOf(el) !== null ||
    isDisabled(el) ||
    isInert(el) ||
    isAriaHidden(el) ||
    styleOf(el).pointerEvents === "none" ||
    !el.checkVisibility(VISIBLE)
  );

const inView = (rect: DOMRect, memo: Memo): boolean =>
  rect.width >= MIN_SIZE && rect.height >= MIN_SIZE && inside(rect, memo.view);

const coverOf = (el: Element, memo: Memo): Element | null => {
  const rect = el.getBoundingClientRect();

  if (!inView(rect, memo) || el.getClientRects().length !== 1) {
    return null;
  }

  const clip = clipOf(el, memo);

  if (clip !== null && !inside(rect, clip)) {
    return null;
  }

  const [centre, ...rest] = pointsOf(rect);

  if (!centre) {
    return null;
  }

  const cover = coverAt(el, centre, memo);

  if (cover === null) {
    return null;
  }

  let covered = 1;

  for (const point of rest) {
    if (coverAt(el, point, memo) !== null) {
      covered += 1;
    }
  }

  return covered >= NEEDED ? cover : null;
};

const inModal = (el: Element, modals: readonly Element[]): boolean =>
  modals.length === 0 || modals.some((modal) => modal.contains(el));

const NOUNS: Record<string, string> = {
  a: "link",
  button: "button",
  input: "field",
  select: "field",
  summary: "summary",
  textarea: "field",
};

const selectorOf = (el: Element): string => {
  const id = el.id === "" ? "" : `#${CSS.escape(el.id)}`;
  const classes = [...el.classList]
    .slice(0, 2)
    .map((name) => `.${CSS.escape(name)}`)
    .join("");

  return `${el.localName}${id === "" ? classes : id}`;
};

const nounOf = (el: Element): string => {
  const known = NOUNS[el.localName];

  if (known !== undefined) {
    return known;
  }

  const [role = ""] = (attrOf(el, "role") ?? "").trim().split(/\s+/u);

  return role === "" ? "control" : role.toLowerCase();
};

const findingOf = (el: Element, cover: Element): Finding => ({
  confirm: true,
  data: {
    control: describe(el),
    cover: describe(cover),
    noun: nounOf(el),
    selector: selectorOf(cover),
  },
  node: el,
  rule: RULE_ID,
  tier: "improve",
});

const steps = function* steps(
  root: Element,
  ctx: RuleContext
): Generator<number | undefined, Finding[], undefined> {
  const out: Finding[] = [];
  const memo = memoOf(ctx);
  const modals = openModals(ctx.doc);
  const controls = root.querySelectorAll(CONTROLS);

  for (const el of controls) {
    yield 1;

    if (
      !inView(el.getBoundingClientRect(), memo) ||
      !inModal(el, modals) ||
      !candidate(el, ctx)
    ) {
      continue;
    }

    yield WEIGHT;

    const cover = coverOf(el, memo);

    if (cover) {
      out.push(findingOf(el, cover));
    }
  }

  return out;
};

const confirm = (el: Element, ctx: RuleContext): boolean =>
  inModal(el, openModals(ctx.doc)) &&
  candidate(el, ctx) &&
  coverOf(el, memoOf(ctx)) !== null;

const headline = (): string => "another element covers it";

const value = (): string => "covered";

const card = (issue: Issue): CardCopy => ({
  line: "Clicks now pass through to it",
  sheet: [
    { kind: "code", sign: "+", text: `${issue.data?.selector} {` },
    { kind: "code", sign: "+", text: "  pointer-events: none;" },
    { kind: "code", sign: "+", text: "}" },
    { kind: "note", text: `or move it off the ${issue.data?.noun}` },
  ],
});

const fix = (issue: Issue): Fix => ({
  code: "pointer-events: none;",
  text: `let clicks pass through ${issue.data?.cover}, or move it off the control`,
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["control", String(issue.data?.control)],
    ["on top", String(issue.data?.cover)],
  ],
});

const coveredControl: Rule = {
  card,
  confirm,
  evidence,
  fix,
  headline,
  meta: {
    family: "improve-pointer",
    help: "another element sits on top of it, so clicks never reach it.",
    id: RULE_ID,
    label: "covered control",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "something covers this control",
    wcag: "",
  },
  scope: "page",
  steps,
  value,
};

export { coveredControl };
