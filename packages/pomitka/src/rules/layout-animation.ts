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
import type {
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "layout-animation";

const LAYOUT =
  /^(?:(?:min-|max-)?(?:width|height|inline-size|block-size)|top|right|bottom|left|inset(?:-[a-z-]+)?|margin(?:-[a-z-]+)?|padding(?:-[a-z-]+)?)$/u;

const LAYOUT_HINT =
  /width|height|size|top|right|bottom|left|inset|margin|padding/iu;

const RADIX_HEIGHT = /--radix-[\w-]*content-height\s*:/u;

const HEIGHTS = new Set(["height", "max-height", "block-size"]);

const radixReveal = (el: Element): boolean =>
  RADIX_HEIGHT.test(attrOf(el, "style") ?? "");

const animatedLayout = (el: Element, ctx: RuleContext): string[] => {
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
  const found: string[] = [];

  for (const [index, name] of names.entries()) {
    const frames = own.get(name) ?? page.get(name);

    if (name !== "none" && frames && msOf(transitionAt(durations, index)) > 0) {
      for (const property of frames.props) {
        if (LAYOUT.test(property)) {
          found.push(property);
        }
      }
    }
  }

  return found;
};

const layoutTransitions = (el: Element, ctx: RuleContext): string[] =>
  LAYOUT_HINT.test(transitionPropertyOf(el, ctx))
    ? transitionsOf(el, ctx)
        .filter(({ ms, property }) => ms > 0 && LAYOUT.test(property))
        .map(({ property }) => property)
    : [];

const check = (el: Element, ctx: RuleContext): Finding | null => {
  const radix = (): boolean => radixReveal(el);
  const kept = (property: string): boolean =>
    !(HEIGHTS.has(property) && radix());
  const transitioned = layoutTransitions(el, ctx).filter(kept);
  const animated = animatedLayout(el, ctx).filter(kept);

  if (transitioned.length === 0 && animated.length === 0) {
    return null;
  }

  const properties = [...new Set([...transitioned, ...animated])];

  return {
    data: {
      how: transitioned.length > 0 ? "transition" : "animation",
      properties: properties.join(", "),
    },
    rule: RULE_ID,
    tier: "improve",
  };
};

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

const layoutAnimation: Rule = {
  check,
  evidence,
  fix,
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
