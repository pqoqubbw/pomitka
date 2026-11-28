import { cssIndexOf, documentIndexOf } from "../core/css-index";
import { styleOf } from "../core/dom";
import { attrOf } from "../core/el";
import {
  animationNameOf,
  listOf,
  msOf,
  transitionAt,
  transitionPropertyOf,
  transitionsOf,
} from "../core/transitions";
import type { Transition } from "../core/transitions";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

type Animated = { name: string; property: string };

const RULE_ID = "layout-animation";

const LAYOUT =
  /^(?:(?:min-|max-)?(?:width|height|inline-size|block-size)|top|right|bottom|left|inset(?:-[a-z-]+)?|margin(?:-[a-z-]+)?|padding(?:-[a-z-]+)?)$/u;

const LAYOUT_HINT =
  /width|height|size|top|right|bottom|left|inset|margin|padding/iu;

const RADIX_HEIGHT = /--radix-[\w-]*content-height\s*:/u;

const HEIGHTS = new Set(["height", "max-height", "block-size"]);

const radixReveal = (el: Element): boolean =>
  RADIX_HEIGHT.test(attrOf(el, "style") ?? "");

const animatedLayout = (el: Element, ctx: RuleContext): Animated[] => {
  const animation = animationNameOf(el, ctx);

  if (animation === "none") {
    return [];
  }

  const names = listOf(animation);

  if (names.every((name) => name === "none")) {
    return [];
  }

  const durations = listOf(styleOf(el).animationDuration);
  const own = cssIndexOf(el, ctx).keyframes;
  const page = documentIndexOf(el, ctx).keyframes;
  const found: Animated[] = [];

  for (const [index, name] of names.entries()) {
    const frames = own.get(name) ?? page.get(name);

    if (name !== "none" && frames && msOf(transitionAt(durations, index)) > 0) {
      for (const property of frames.props) {
        if (LAYOUT.test(property)) {
          found.push({ name, property });
        }
      }
    }
  }

  return found;
};

const layoutTransitions = (el: Element, ctx: RuleContext): Transition[] =>
  LAYOUT_HINT.test(transitionPropertyOf(el, ctx))
    ? transitionsOf(el, ctx).filter(
        ({ ms, property }) => ms > 0 && LAYOUT.test(property)
      )
    : [];

const check = (el: Element, ctx: RuleContext): Finding | null => {
  const radix = (): boolean => radixReveal(el);
  const kept = ({ property }: { property: string }): boolean =>
    !(HEIGHTS.has(property) && radix());
  const transitioned = layoutTransitions(el, ctx).filter(kept);
  const animated = animatedLayout(el, ctx).filter(kept);
  const [first] = transitioned;
  const [frames] = animated;

  if (first === undefined && frames === undefined) {
    return null;
  }

  const properties = [
    ...new Set([...transitioned, ...animated].map(({ property }) => property)),
  ];

  return {
    data: {
      ...(first === undefined
        ? { how: "animation", name: frames?.name ?? "" }
        : { how: "transition", ms: Math.round(first.ms) }),
      properties: properties.join(", "),
    },
    rule: RULE_ID,
    tier: "improve",
  };
};

const headline = (): string => "animation redoes layout on every frame";

const value = (): string => "animates layout";

const fix = (): Fix => ({
  text: "animate transform or opacity instead, or grid-template-rows to open and close",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", String(issue.data?.how)],
    ["animates", String(issue.data?.properties)],
  ],
});

const OPENS = new Set(["height", "max-height", "block-size"]);

const transitionSheet = (issue: Issue): CardCopy["sheet"] => {
  const [property = "height"] = String(issue.data?.properties).split(", ");
  const ms = `${String(issue.data?.ms)}ms`;

  return [
    { kind: "code", sign: "-", text: `transition: ${property} ${ms};` },
    { kind: "code", sign: "+", text: `transition: transform ${ms};` },
    ...(OPENS.has(property)
      ? [{ kind: "note", text: "or grid-template-rows to open" } as const]
      : []),
  ];
};

const card = (issue: Issue): CardCopy =>
  issue.data?.how === "transition"
    ? {
        line: "Swapped for one that skips layout",
        sheet: transitionSheet(issue),
      }
    : {
        line: "Its keyframes change the layout",
        sheet: [
          {
            kind: "note",
            text: `animate transform in @keyframes ${String(issue.data?.name)}`,
          },
        ],
      };

const layoutAnimation: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "improve-motion",
    help: "it animates width, height, top or left, so the page lays out again on every frame.",
    id: RULE_ID,
    label: "layout animation",
    level: "aa",
    local: true,
    source: "platform guideline",
    tier: "improve",
    title: "animation redoes the layout",
    wcag: "",
  },
  scope: "element",
  value,
};

export { layoutAnimation };
