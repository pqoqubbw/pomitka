import {
  luminance,
  over,
  parseColor,
  premultiply,
  toHex,
  unpremultiply,
  WHITE,
} from "../core/color";
import type { Rgba } from "../core/color";
import { DOC } from "../core/doc";
import { styleOf } from "../core/dom";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "color-scheme";

const DARK_LUMINANCE = 0.05;

const backgroundOf = (style: CSSStyleDeclaration): Rgba | null => {
  if (style.backgroundImage !== "none") {
    return null;
  }

  return parseColor(style.backgroundColor)?.rgba ?? null;
};

const canvasOf = (html: Element, body: Element | null): Rgba | null => {
  const root = backgroundOf(styleOf(html));

  if (root === null || root.a > 0) {
    return root;
  }

  if (body === null) {
    return null;
  }

  const bodyStyle = styleOf(body);

  if (bodyStyle.colorScheme !== "normal") {
    return null;
  }

  const fill = backgroundOf(bodyStyle);

  return fill === null || fill.a === 0 ? null : fill;
};

const ownScrollbars = (style: CSSStyleDeclaration): boolean => {
  const value = style.getPropertyValue("scrollbar-color").trim();

  return value !== "" && value !== "auto";
};

const check = (root: Element, ctx: RuleContext): Finding | null => {
  const html = DOC.documentElement(ctx.doc);
  const body = DOC.body(ctx.doc);
  const rootStyle = styleOf(html);

  if (
    (root !== html && root !== body) ||
    DOC.querySelector(ctx.doc, 'meta[name="color-scheme" i]') !== null ||
    rootStyle.colorScheme !== "normal" ||
    ownScrollbars(rootStyle)
  ) {
    return null;
  }

  const fill = canvasOf(html, body);

  if (fill === null) {
    return null;
  }

  const canvas = unpremultiply(over(premultiply(fill), premultiply(WHITE)));

  if (luminance(canvas) >= DARK_LUMINANCE) {
    return null;
  }

  return {
    data: { background: toHex(canvas) },
    node: html,
    rule: RULE_ID,
    tier: "improve",
  };
};

const headline = (): string => "dark page, light scrollbars and fields";

const value = (): string => "light controls";

const card = (): CardCopy => ({
  line: "Scrollbars and fields stay light",
  sheet: [
    { kind: "code", sign: "+", text: "color-scheme: dark;" },
    { kind: "note", text: "on :root, or in a meta tag" },
  ],
});

const fix = (): Fix => ({
  code: "color-scheme: dark;",
  text: 'set color-scheme on :root, or add <meta name="color-scheme" content="dark">, so scrollbars and fields follow the dark page',
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["page background", String(issue.data?.background)],
    ["color-scheme", "not set on :root or in a meta"],
  ],
});

const colorScheme: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "improve-modes",
    help: "the page is dark, but color-scheme isn't set, so scrollbars and fields stay light.",
    id: RULE_ID,
    label: "color scheme",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "dark page, light controls",
    topOnly: true,
    wcag: "",
  },
  scope: "page",
  value,
};

export { colorScheme };
