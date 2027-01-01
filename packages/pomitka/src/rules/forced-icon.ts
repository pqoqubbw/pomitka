import { WHITE, parseColor, toHex } from "../core/color";
import type { Rgba } from "../core/color";
import { cssIndexOf, matchingIn, prepareCss, viewOf } from "../core/css-index";
import { styleOf } from "../core/dom";
import { attrOf, closestOf, parentOf } from "../core/el";
import { hasPrefix } from "../core/native";
import { replaced } from "../core/sheet";
import { SVG_NS } from "../core/text";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "forced-icon";

const MAX_ICON = 64;

const PAINTS = ["fill", "stroke"] as const;

const FIXED_COLOR =
  /^(?:#[\da-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(.*\)|black|white)$/iu;

const CONTROL = [
  "a[href]",
  "button",
  "summary",
  ...["button", "link", "tab", "menuitem", "switch", "checkbox", "option"].map(
    (role) => `[role~='${role}' i]`
  ),
].join(", ");

const ARTWORK =
  "image, foreignObject, linearGradient, radialGradient, pattern, use";

type Paint = { node: Element; name: (typeof PAINTS)[number]; value: string };

const paintsOf = (node: Element): Paint[] =>
  PAINTS.flatMap((name) => {
    const raw = attrOf(node, name);

    return raw === null
      ? []
      : [{ name, node, value: raw.trim().toLowerCase() }];
  });

const BLACK: Rgba = { a: 1, b: 0, g: 0, r: 0 };

const SHORT_HEX = /^#[\da-f]{3,4}$/u;

const rgbaOf = (value: string): Rgba | null => {
  if (value === "black") {
    return BLACK;
  }

  if (value === "white") {
    return WHITE;
  }

  if (!hasPrefix(value, "#")) {
    return parseColor(value)?.rgba ?? null;
  }

  const digits = SHORT_HEX.test(value)
    ? value
        .slice(1)
        .split("")
        .map((digit) => digit + digit)
        .join("")
    : value.slice(1);

  if (digits.length !== 6 && digits.length !== 8) {
    return null;
  }

  const [r = 0, g = 0, b = 0, a = 255] = (digits.match(/../gu) ?? []).map(
    (pair) => Number.parseInt(pair, 16)
  );

  return { a: a / 255, b: b / 255, g: g / 255, r: r / 255 };
};

const inEffect = (paint: Paint): boolean => {
  const own = rgbaOf(paint.value);
  const used = parseColor(
    getComputedStyle(paint.node).getPropertyValue(paint.name)
  )?.rgba;

  return (
    own !== null &&
    own.a > 0 &&
    used !== undefined &&
    toHex(own) === toHex(used) &&
    Math.abs(own.a - used.a) < 0.01
  );
};

const fixedPaintsOf = (svg: Element): Paint[] | null => {
  const fixed: Paint[] = [];

  for (const node of [svg, ...svg.querySelectorAll("*")]) {
    for (const paint of paintsOf(node)) {
      if (paint.value === "currentcolor" || hasPrefix(paint.value, "url(")) {
        return null;
      }

      if (FIXED_COLOR.test(paint.value)) {
        fixed.push(paint);
      }
    }
  }

  const colors = new Set(fixed.map((paint) => paint.value));

  return colors.size === 1 && fixed.every(inEffect) ? fixed : null;
};

const overridden = (
  svg: Element,
  paints: readonly Paint[],
  ctx: RuleContext
): boolean => {
  const index = cssIndexOf(svg, ctx);

  if (!index.complete) {
    return true;
  }

  const view = viewOf(index, "forced-colors", (entry) => entry.mentions.forced);

  if (view.size === 0) {
    return false;
  }

  return [svg, ...paints.map((paint) => paint.node)].some((node) => {
    const { hits, unsure } = matchingIn(node, view);

    return hits.length > 0 || unsure.length > 0;
  });
};

const ADJUST = "forced-color-adjust";

const PRESERVE = "preserve-parent-color";

const optsOut = (svg: Element): boolean => {
  const own = styleOf(svg).getPropertyValue(ADJUST);

  if (own === "") {
    return true;
  }

  if (own !== PRESERVE) {
    return own === "none";
  }

  const parent = parentOf(svg);

  return (
    parent !== null &&
    getComputedStyle(parent).getPropertyValue(ADJUST) === "none"
  );
};

const isSmall = (svg: Element): boolean => {
  const rect = svg.getBoundingClientRect();

  return (
    rect.width > 0 &&
    rect.height > 0 &&
    rect.width <= MAX_ICON &&
    rect.height <= MAX_ICON
  );
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (
    el.localName !== "svg" ||
    el.namespaceURI !== SVG_NS ||
    closestOf(el, CONTROL) === null ||
    el.querySelector(ARTWORK) !== null
  ) {
    return null;
  }

  const paints = fixedPaintsOf(el);
  const color = paints?.[0]?.value;
  const paint = paints?.[0]?.name ?? "fill";

  if (
    !paints ||
    color === undefined ||
    optsOut(el) ||
    !isSmall(el) ||
    overridden(el, paints, ctx)
  ) {
    return null;
  }

  return { data: { color, paint }, rule: RULE_ID, tier: "improve" };
};

const headline = (): string => "icon disappears in high contrast mode";

const value = (): string => "fixed color";

const card = (issue: Issue): CardCopy => {
  const paint = String(issue.data?.paint ?? "fill");

  return {
    line: `High contrast can't recolor a fixed ${paint}`,
    sheet: replaced(
      `${paint}="${issue.data?.color}"`,
      `${paint}="currentColor"`
    ),
  };
};

const fix = (): Fix => ({
  code: 'fill="currentColor"',
  text: "paint the icon with currentColor so it follows the text color, also in high contrast",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [["fixed color", String(issue.data?.color)]],
});

const forcedIcon: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "improve-modes",
    gate: { tags: ["svg"] },
    help: "its color is fixed in the svg, so it can match the system background.",
    id: RULE_ID,
    label: "fixed icon color",
    level: "aa",
    local: true,
    source: "platform guideline",
    tier: "improve",
    title: "icon disappears in high contrast",
    wcag: "",
  },
  prepare: prepareCss,
  scope: "element",
  value,
};

export { forcedIcon };
