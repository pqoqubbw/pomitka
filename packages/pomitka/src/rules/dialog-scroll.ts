import { parseColor } from "../core/color";
import { pinnedRoots } from "../core/cover";
import { DOC } from "../core/doc";
import { styleOf, OPAQUE_OPTIONS } from "../core/dom";
import { checkVisibilityOf, flatParentOf, stubbedAround } from "../core/el";
import { CLIPS } from "../core/keywords";
import { matchesModal, openModals } from "../core/modal";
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

const RULE_ID = "dialog-scroll";

const EDGE = 1;

const MIN_RANGE = 16;

const CONTAINED = new Set(["contain", "none"]);

const pageScrolls = (doc: Document): boolean => {
  const html = DOC.documentElement(doc);
  const body = DOC.body(doc);
  const root = styleOf(html).overflowY;
  const overflow =
    root === "visible" && body !== null ? styleOf(body).overflowY : root;

  const page = DOC.page(doc);

  return (
    !CLIPS.has(overflow) &&
    page.scrollHeight - DOC.view(doc).clientHeight >= MIN_RANGE
  );
};

const moves = (el: Element): boolean =>
  el
    .getAnimations({ subtree: false })
    .some(
      (animation) =>
        animation.playState === "running" &&
        Number.isFinite(Number(animation.effect?.getComputedTiming().endTime))
    );

const covers = (el: Element, doc: Document): boolean => {
  const { clientHeight, clientWidth } = DOC.view(doc);
  const rect = el.getBoundingClientRect();

  return (
    rect.left <= EDGE &&
    rect.top <= EDGE &&
    rect.right >= clientWidth - EDGE &&
    rect.bottom >= clientHeight - EDGE
  );
};

const paints = (el: Element): boolean => {
  const style = styleOf(el);

  return (
    style.backgroundImage !== "none" ||
    (style.backdropFilter ?? "none") !== "none" ||
    (parseColor(style.backgroundColor)?.rgba.a ?? 1) > 0
  );
};

const contained = (el: Element): boolean =>
  CONTAINED.has(styleOf(el).overscrollBehaviorY);

const fixedAround = (modal: Element): Element[] => {
  const list: Element[] = [];

  for (let node: Element | null = modal; node; node = flatParentOf(node)) {
    if (styleOf(node).position === "fixed") {
      list.push(node);
    }
  }

  return list;
};

const letsScroll = (modal: Element, ctx: RuleContext): boolean => {
  const layers = fixedAround(modal);

  if (layers.length === 0 || layers.some(moves) || moves(modal)) {
    return false;
  }

  const backdrops = [
    ...layers,
    ...pinnedRoots(ctx).filter(
      (el) =>
        styleOf(el).position === "fixed" &&
        !ctx.isOwn(el) &&
        checkVisibilityOf(el, OPAQUE_OPTIONS)
    ),
  ].filter((el) => covers(el, ctx.doc));

  return (
    ![modal, ...layers, ...backdrops].some(contained) &&
    !backdrops.some(moves) &&
    (matchesModal(modal) || covers(modal, ctx.doc) || backdrops.some(paints))
  );
};

const check = (root: Element, ctx: RuleContext): Finding[] => {
  const modal = openModals(ctx.doc).findLast(
    (el) => root.contains(el) && !ctx.isOwn(el) && !stubbedAround(el)
  );

  return modal === undefined || !pageScrolls(ctx.doc) || !letsScroll(modal, ctx)
    ? []
    : [
        {
          confirm: true,
          data: { native: matchesModal(modal) ? 1 : 0 },
          node: modal,
          rule: RULE_ID,
          tier: "improve",
        },
      ];
};

const confirm = (el: Element, ctx: RuleContext): boolean =>
  pageScrolls(ctx.doc) &&
  openModals(ctx.doc).includes(el) &&
  letsScroll(el, ctx);

const selectorOf = (issue: Issue): string =>
  issue.data?.native === 1
    ? "html:has(dialog:modal)"
    : 'html:has([aria-modal="true"])';

const headline = (): string => "page still scrolls behind this dialog";

const value = (): string => "page scrolls";

const fix = (issue: Issue): Fix => ({
  code: `${selectorOf(issue)} { overflow: hidden; }`,
  text: "lock the page scroll while the dialog is open, so people don't lose their place",
});

const card = (issue: Issue): CardCopy => ({
  line: "Locked while the dialog is open",
  sheet: [
    code("+", `${selectorOf(issue)} {`),
    code("+", "  overflow: hidden;"),
    code("+", "}"),
    note("scrollbar-gutter: stable avoids a jump"),
  ],
});

const evidence = (): Evidence => ({
  kind: "pairs",
  pairs: [
    ["dialog", "modal, open"],
    ["page", "can still scroll"],
  ],
});

const dialogScroll: Rule = {
  card,
  check,
  confirm,
  evidence,
  fix,
  headline,
  meta: {
    family: "improve-layout",
    help: "the page behind an open modal dialog still scrolls, so people lose their place.",
    id: RULE_ID,
    label: "dialog scroll",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "page scrolls behind the dialog",
    wcag: "",
  },
  scope: "page",
  value,
};

export { dialogScroll };
