import { DOC } from "../core/doc";
import { describe } from "../core/dom";
import { closestOf, parentOf } from "../core/el";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "reflow";

const MAX_WIDTH = 320;

const SLACK = 1;

const EXEMPT =
  'table, pre, code, canvas, img, video, map, svg, iframe, [role="grid"], [role="treegrid"], [role="table"]';

const CLIPPING = new Set(["auto", "scroll", "hidden", "clip"]);

const NON_SPACE = /\S/u;

const SKIP = new Set(["script", "style", "template", "head", "noscript"]);

const exempt = (el: Element, ctx: RuleContext): boolean => {
  if (closestOf(el, EXEMPT) !== null) {
    return true;
  }

  for (
    let node = parentOf(el);
    node && node !== DOC.body(ctx.doc) && node !== DOC.documentElement(ctx.doc);
    node = parentOf(node)
  ) {
    if (CLIPPING.has(getComputedStyle(node).overflowX)) {
      return true;
    }
  }

  return false;
};

const widest = (root: Element, ctx: RuleContext, limit: number) => {
  let best: { el: Element; width: number; right: number } | null = null;
  const { scrollX } = ctx.win;

  for (const el of root.querySelectorAll("*")) {
    if (SKIP.has(el.localName) || ctx.isOwn(el)) {
      continue;
    }

    const rect = el.getBoundingClientRect();
    const right = rect.right + scrollX;

    if (
      rect.width > 0 &&
      right > limit + SLACK &&
      (best === null || rect.width > best.width) &&
      getComputedStyle(el).position !== "fixed" &&
      !exempt(el, ctx)
    ) {
      best = { el, right, width: rect.width };
    }
  }

  return best;
};

const textRight = (el: Element, ctx: RuleContext): number => {
  let right = 0;

  for (let node = el.firstChild; node; node = node.nextSibling) {
    if (
      node.nodeType === Node.TEXT_NODE &&
      NON_SPACE.test(node.nodeValue ?? "")
    ) {
      const range = DOC.createRange(ctx.doc);

      range.selectNodeContents(node);
      right = Math.max(right, range.getBoundingClientRect().right);
    }
  }

  return right + ctx.win.scrollX;
};

const overflowingText = (root: Element, ctx: RuleContext, limit: number) => {
  for (const el of root.querySelectorAll("*")) {
    const right =
      SKIP.has(el.localName) || ctx.isOwn(el) ? 0 : textRight(el, ctx);

    if (
      right > limit + SLACK &&
      getComputedStyle(el).position !== "fixed" &&
      !CLIPPING.has(getComputedStyle(el).overflowX) &&
      !exempt(el, ctx)
    ) {
      return { el, right, width: right - el.getBoundingClientRect().left };
    }
  }

  return null;
};

const check = (root: Element, ctx: RuleContext): Finding | null => {
  if (ctx.win.innerWidth > MAX_WIDTH) {
    return null;
  }

  const scroller =
    DOC.scrollingElement(ctx.doc) ?? DOC.documentElement(ctx.doc);
  const limit = scroller.clientWidth;

  if (scroller.scrollWidth <= limit + SLACK) {
    return null;
  }

  const found = widest(root, ctx, limit) ?? overflowingText(root, ctx, limit);

  if (found === null) {
    return null;
  }

  return {
    data: {
      viewport: limit,
      where: describe(found.el),
      width: Math.round(found.width),
    },
    node: found.el,
    reason: `the page scrolls sideways at ${MAX_WIDTH} px`,
    rule: RULE_ID,
    tier: "review",
  };
};

const headline = (): string => `page scrolls sideways at ${MAX_WIDTH} px`;

const value = (issue: Issue): string => `${issue.data?.width} px wide`;

const fix = (): Fix => ({
  code: "max-width: 100%;",
  text: `let this element shrink or wrap at ${MAX_WIDTH} px, for example with max-width, flex-wrap or overflow-wrap`,
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["viewport", `${issue.data?.viewport} px`],
    ["element", String(issue.data?.where)],
    ["width", `${issue.data?.width} px`],
  ],
});

const card = (issue: Issue): CardCopy => ({
  line: `This part is ${issue.data?.width} px wide`,
  sheet: [
    { kind: "code", sign: "+", text: "max-width: 100%;" },
    { kind: "note", text: "fine if it needs 2D scrolling" },
  ],
});

const reflow: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Reflow?",
    family: "page",
    help: `at ${MAX_WIDTH} px wide, which is 400% zoom on a laptop, content should fit without scrolling sideways.`,
    id: RULE_ID,
    label: "reflow",
    level: "aa",
    source: "WCAG 2.2",
    tier: "review",
    title: `content does not reflow at ${MAX_WIDTH} px`,
    wcag: "1.4.10",
  },
  scope: "page",
  value,
};

export { reflow };
