import { parseColor } from "../core/color";
import {
  declaredValue,
  declaresMatching,
  documentIndexOf,
  matchingIn,
  viewOf,
} from "../core/css-index";
import type { CssEntry, CssIndex } from "../core/css-index";
import { DOC } from "../core/doc";
import { describe, styleOf } from "../core/dom";
import { attrOf, parentOf } from "../core/el";
import { lastViewportContent, propsOf } from "../core/viewport";
import type {
  CardCopy,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

type Side = "bottom" | "top";

const RULE_ID = "safe-area";

const SIDES: readonly Side[] = ["bottom", "top"];

const PROPS: Record<Side, readonly string[]> = {
  bottom: ["padding-bottom", "bottom", "height", "max-height"],
  top: ["padding-top", "top", "height", "max-height"],
};

const SAFE = /env\(|constant\(|safe-?area/iu;

const VAR = /var\(\s*(?<name>--[\w-]+)/gu;

const ZERO = /(?:^|[^\d.])0(?:\.0+)?px\b/u;

const PAD_CLASS: Record<Side, RegExp> = {
  bottom: /^(?:[\w-]+:)*!?(?:p|py|pb)-\S+$/u,
  top: /^(?:[\w-]+:)*!?(?:p|py|pt)-\S+$/u,
};

const CONTENT = "img, svg, video, canvas, button, input, select, textarea";

const PINNED = new Set(["fixed", "sticky"]);

const VISIBLE = {
  checkOpacity: true,
  checkVisibilityCSS: true,
  contentVisibilityAuto: true,
  opacityProperty: true,
  visibilityProperty: true,
} as CheckVisibilityOptions;

const SAMPLES = 9;
const EDGE = 1;
const MIN_SIZE = 8;
const MAX_BAR_SHARE = 0.4;
const SUBTREE_CAP = 300;
const WEIGHT = 4;

const covers = (doc: Document): boolean =>
  propsOf(lastViewportContent(doc) ?? "").get("viewport-fit") === "cover";

const relevant = (entry: CssEntry): boolean => entry.edges;

const resolves = (value: string, node: Element): boolean => {
  if (value === "" || SAFE.test(value)) {
    return false;
  }

  for (const match of value.matchAll(VAR)) {
    const name = match.groups?.name ?? "";
    const resolved =
      name === "" ? "" : styleOf(node).getPropertyValue(name).trim();

    if (resolved === "" || SAFE.test(resolved) || ZERO.test(resolved)) {
      return false;
    }
  }

  return true;
};

const inlineClean = (node: Element, side: Side): boolean => {
  const inline = attrOf(node, "style") ?? "";

  if (inline === "") {
    return true;
  }

  if (SAFE.test(inline)) {
    return false;
  }

  if (!(node instanceof HTMLElement || node instanceof SVGElement)) {
    return true;
  }

  const { style } = node;

  return PROPS[side].every((name) => {
    const value = style.getPropertyValue(name);

    return value === "" ? !inline.includes("var(") : resolves(value, node);
  });
};

const nodeClean = (node: Element, side: Side, index: CssIndex): boolean => {
  if (!inlineClean(node, side)) {
    return false;
  }

  const { hits, unsure } = matchingIn(node, viewOf(index, RULE_ID, relevant));

  return [...hits, ...unsure].every((entry) =>
    PROPS[side].every((name) => {
      const value = declaredValue(entry, name);

      return value === undefined || resolves(value, node);
    })
  );
};

const proven = (bar: Element, side: Side, index: CssIndex): boolean => {
  const nodes = [bar, ...bar.querySelectorAll("*")];

  return (
    nodes.length <= SUBTREE_CAP &&
    nodes.every((node) => nodeClean(node, side, index))
  );
};

const outerPinned = (
  el: Element,
  memo: Map<Element, Element | null>
): Element | null => {
  if (memo.has(el)) {
    return memo.get(el) ?? null;
  }

  const parent = parentOf(el);
  const above = parent ? outerPinned(parent, memo) : null;
  const found = above ?? (PINNED.has(styleOf(el).position) ? el : null);

  memo.set(el, found);

  return found;
};

const paints = (el: Element): boolean => {
  const style = styleOf(el);
  const bg = parseColor(style.backgroundColor);

  return (
    style.backgroundImage !== "none" ||
    (bg !== null && bg.rgba.a > 0) ||
    (el.textContent ?? "").trim() !== "" ||
    el.querySelector(CONTENT) !== null
  );
};

const touches = (bar: Element, side: Side, height: number): boolean => {
  const rect = bar.getBoundingClientRect();
  const style = styleOf(bar);

  if (
    rect.width < MIN_SIZE ||
    rect.height < MIN_SIZE ||
    rect.height > height * MAX_BAR_SHARE ||
    rect.width < rect.height ||
    (style.position === "sticky" && style[side] === "auto")
  ) {
    return false;
  }

  return side === "bottom"
    ? rect.bottom >= height - EDGE && rect.top > EDGE
    : rect.top <= EDGE && rect.bottom < height - EDGE;
};

const barsAt = (
  side: Side,
  ctx: RuleContext,
  memo: Map<Element, Element | null>
): Set<Element> => {
  const html = DOC.documentElement(ctx.doc);
  const width = html.clientWidth;
  const y = side === "bottom" ? html.clientHeight - EDGE : EDGE / 2;
  const bars = new Set<Element>();

  for (let step = 0; step < SAMPLES; step += 1) {
    const x = EDGE + ((width - 2 * EDGE) * step) / (SAMPLES - 1);

    for (const hit of DOC.elementsFromPoint(ctx.doc, x, y)) {
      const bar = ctx.isOwn(hit) ? null : outerPinned(hit, memo);

      if (bar !== null && !ctx.isOwn(bar)) {
        bars.add(bar);
      }
    }
  }

  return bars;
};

const padOf = (bar: Element, side: Side): string => {
  const padding = styleOf(bar).getPropertyValue(`padding-${side}`);

  if (padding === "" || padding === "0px") {
    return "";
  }

  const utility = PAD_CLASS[side];

  return [...bar.classList].find((name) => utility.test(name)) ?? padding;
};

const steps = function* steps(
  root: Element,
  ctx: RuleContext
): Generator<number | undefined, Finding[], undefined> {
  if (!covers(ctx.doc)) {
    return [];
  }

  const index = documentIndexOf(root, ctx);

  if (
    !index.complete ||
    index.safeArea ||
    declaresMatching(index, SAFE) ||
    SAFE.test(attrOf(DOC.documentElement(ctx.doc), "style") ?? "")
  ) {
    return [];
  }

  const out: Finding[] = [];
  const memo = new Map<Element, Element | null>();
  const height = DOC.documentElement(ctx.doc).clientHeight;
  const seen = new Set<Element>();

  for (const side of SIDES) {
    yield WEIGHT;

    for (const bar of barsAt(side, ctx, memo)) {
      yield WEIGHT;

      if (
        !seen.has(bar) &&
        root.contains(bar) &&
        bar.checkVisibility(VISIBLE) &&
        touches(bar, side, height) &&
        paints(bar) &&
        proven(bar, side, index)
      ) {
        seen.add(bar);

        out.push({
          data: { element: describe(bar), pad: padOf(bar, side), side },
          node: bar,
          rule: RULE_ID,
          tier: "improve",
        });
      }
    }
  }

  return out;
};

const sideOf = (issue: Issue): Side =>
  issue.data?.side === "top" ? "top" : "bottom";

const headline = (issue: Issue): string =>
  sideOf(issue) === "top"
    ? "sits under the status bar on iPhone"
    : "sits under the home indicator on iPhone";

const card = (issue: Issue): CardCopy => {
  const side = sideOf(issue);
  const pad = String(issue.data?.pad ?? "");

  return {
    line:
      side === "top"
        ? "Padded to clear the notch"
        : "Padded to clear the swipe bar",
    sheet: [
      { kind: "code", sign: "+", text: `env(safe-area-inset-${side})` },
      {
        kind: "note",
        text:
          pad === "" ? `as padding-${side}` : `add it to ${pad}, don't replace`,
      },
    ],
  };
};

const value = (): string => "no safe area";

const fix = (issue: Issue): Fix => {
  const side = sideOf(issue);

  return {
    code: `padding-${side}: env(safe-area-inset-${side});`,
    text: `pad the ${side} of the bar by the safe area, so it clears the ${side === "top" ? "notch" : "home indicator"} on iPhone`,
  };
};

const safeArea: Rule = {
  card,
  fix,
  headline,
  meta: {
    family: "improve-touch",
    help: "the page uses viewport-fit=cover, but this fixed bar ignores the safe area.",
    id: RULE_ID,
    label: "safe area",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "fixed bar ignores the safe area",
    topOnly: true,
    wcag: "",
  },
  scope: "page",
  steps,
  value,
};

export { safeArea };
