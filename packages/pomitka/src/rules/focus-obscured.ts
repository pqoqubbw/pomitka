import { parseColor } from "../core/color";
import { DOC } from "../core/doc";
import { describe, firstOwnHit } from "../core/dom";
import { closestOf, parentOf } from "../core/el";
import { onKeyboardFocus, settle, wait } from "../live/keyboard";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Coverage = { covered: number; total: number; cover: Element | null };

const RULE_ID = "focus-obscured";
const GRID = 3;
const INSET = 1;
const RECHECK_MS = 300;

const PINNED = new Set(["fixed", "sticky"]);

const HEADER = 'header, [role="banner" i]';

const FOOTER = 'footer, [role="contentinfo" i]';

const VISIBLE = {
  checkOpacity: true,
  checkVisibilityCSS: true,
  opacityProperty: true,
  visibilityProperty: true,
} as CheckVisibilityOptions;

const EXEMPT =
  'dialog[open], [popover], [role="alert"], [role="status"], [role="log"], [role="dialog"]';

const pointsIn = (rect: DOMRect): [number, number][] => {
  const left = Math.max(rect.left + INSET, INSET);
  const right = Math.min(rect.right - INSET, innerWidth - INSET);
  const top = Math.max(rect.top + INSET, INSET);
  const bottom = Math.min(rect.bottom - INSET, innerHeight - INSET);

  if (left >= right || top >= bottom) {
    return [];
  }

  const points: [number, number][] = [];

  for (let row = 0; row < GRID; row += 1) {
    for (let column = 0; column < GRID; column += 1) {
      points.push([
        left + ((right - left) * column) / (GRID - 1),
        top + ((bottom - top) * row) / (GRID - 1),
      ]);
    }
  }

  return points;
};

const paints = (el: Element): boolean => {
  const style = getComputedStyle(el);
  const bg = parseColor(style.backgroundColor);

  return style.backgroundImage !== "none" || (bg !== null && bg.rgba.a >= 1);
};

const pinnedCover = (hit: Element, focused: Element): Element | null => {
  let opaque = false;

  for (let node: Element | null = hit; node; node = parentOf(node)) {
    if (node.contains(focused) || !node.checkVisibility(VISIBLE)) {
      return null;
    }

    opaque ||= paints(node);

    if (PINNED.has(getComputedStyle(node).position)) {
      return opaque && closestOf(node, EXEMPT) === null ? node : null;
    }
  }

  return null;
};

const measure = (el: Element, ctx: LiveContext): Coverage => {
  const points = pointsIn(el.getBoundingClientRect());
  let covered = 0;
  let cover: Element | null = null;

  for (const [x, y] of points) {
    const hit = firstOwnHit(document, x, y, ctx.isOwn);
    const pinned =
      hit && hit !== el && !el.contains(hit) ? pinnedCover(hit, el) : null;

    if (pinned) {
      covered += 1;
      cover = pinned;
    }
  }

  return { cover, covered, total: points.length };
};

const barOf = (cover: Element): string => {
  if (closestOf(cover, HEADER) !== null) {
    return "header";
  }

  return closestOf(cover, FOOTER) === null ? "bar" : "footer";
};

const edgeOf = (cover: Element): string => {
  const rect = cover.getBoundingClientRect();

  return rect.top + rect.height / 2 > innerHeight / 2 ? "bottom" : "top";
};

const findingFor = (coverage: Coverage, ctx: LiveContext): Finding | null => {
  if (coverage.total === 0 || coverage.covered === 0 || !coverage.cover) {
    return null;
  }

  const data = {
    bar: barOf(coverage.cover),
    cover: describe(coverage.cover),
    edge: edgeOf(coverage.cover),
    share: `${coverage.covered}/${coverage.total}`,
  };

  if (coverage.covered === coverage.total) {
    return {
      data,
      level: "aa",
      rule: RULE_ID,
      tier: "certain",
      wcag: "2.4.11",
    };
  }

  return ctx.target === "aaa"
    ? { data, level: "aaa", rule: RULE_ID, tier: "certain", wcag: "2.4.12" }
    : null;
};

const watch = (ctx: LiveContext): (() => void) => {
  const check = ctx.guard(async (el: Element): Promise<void> => {
    await settle([el]);

    const first = measure(el, ctx);

    await wait(RECHECK_MS);

    if (DOC.activeElement(document) !== el || !el.isConnected) {
      return;
    }

    const second = measure(el, ctx);
    const stable =
      first.covered === second.covered && first.cover === second.cover;

    ctx.report(el, RULE_ID, stable ? findingFor(second, ctx) : null);
  });

  const keyboard = onKeyboardFocus(
    ctx.isOwn,
    ctx.guard((el) => {
      check(el);
    })
  );

  return () => {
    keyboard.stop();
  };
};

const headline = (issue: Issue): string =>
  issue.wcag === "2.4.12"
    ? "partly covered when it gets focus"
    : "fully covered when it gets focus";

const fix = (): Fix => ({
  code: "scroll-padding-top: <height of the sticky header>;",
  text: "add scroll-padding so focused elements stop clear of sticky and fixed bars",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["covered by", String(issue.data?.cover)],
    ["sampled points", String(issue.data?.share)],
  ],
});

const BAR_NAMES: Record<string, string> = {
  bar: "sticky bar",
  footer: "footer",
  header: "header",
};

const card = (issue: Issue): CardCopy => {
  const bar = BAR_NAMES[String(issue.data?.bar)] ?? "sticky bar";
  const subject = bar === "sticky bar" ? `A ${bar}` : `The ${bar}`;
  const edge = issue.data?.edge === "bottom" ? "bottom" : "top";

  return {
    line:
      issue.wcag === "2.4.12"
        ? `${subject} overlaps it`
        : `${subject} sits on top of it`,
    sheet: [
      { kind: "code", sign: "+", text: `scroll-padding-${edge}: …;` },
      {
        kind: "note",
        text: `use the ${bar.replace("sticky ", "")}'s height for …`,
      },
    ],
  };
};

const focusObscured: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    family: "focus",
    help: "a sticky or fixed element covers the focused element, so keyboard users can't see where they are.",
    id: RULE_ID,
    input: true,
    label: "focus hidden",
    level: "aa",
    source: "WCAG 2.2",
    tier: "certain",
    title: "focused element is hidden",
    wcag: "2.4.11",
  },
  scope: "live",
  value: () => "focus hidden",
  watch,
};

export { focusObscured };
