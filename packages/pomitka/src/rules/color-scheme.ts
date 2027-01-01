import { luminance, parseColor, toHex, WHITE, blend } from "../core/color";
import type { Rgba } from "../core/color";
import { DOC } from "../core/doc";
import { styleOf, OPAQUE_OPTIONS } from "../core/dom";
import { checkVisibilityOf, isStubbed } from "../core/el";
import { OUT_OF_FLOW } from "../core/keywords";
import { code, note } from "../core/sheet";
import { WIN } from "../core/win";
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

const EDGE = 1;

const MAX_WRAPPERS = 8;

const backgroundOf = (style: CSSStyleDeclaration): Rgba | null => {
  if (style.backgroundImage !== "none") {
    return null;
  }

  return parseColor(style.backgroundColor)?.rgba ?? null;
};

const coversPage = (el: Element, page: Element): boolean => {
  const rect = el.getBoundingClientRect();
  const top = rect.top + WIN.scrollY;
  const { clientHeight, clientWidth } = DOC.view(el.ownerDocument);

  return (
    rect.left <= EDGE &&
    top <= EDGE &&
    rect.right >= clientWidth - EDGE &&
    top + rect.height >= Math.max(page.scrollHeight, clientHeight) - EDGE &&
    !OUT_OF_FLOW.has(styleOf(el).position) &&
    checkVisibilityOf(el, OPAQUE_OPTIONS)
  );
};

const wrapperOf = (el: Element, page: Element): Element | null => {
  for (const child of el.children) {
    if (!isStubbed(child) && coversPage(child, page)) {
      return child;
    }
  }

  return null;
};

const canvasOf = (html: Element, body: Element | null): Rgba | null => {
  const root = backgroundOf(styleOf(html));

  if (root === null || body === null) {
    return root === null || root.a === 0 ? null : root;
  }

  const page = DOC.page(html.ownerDocument);
  let shown = root;
  let node = root.a > 0 ? wrapperOf(html, page) : body;

  for (let depth = 0; node !== null && depth < MAX_WRAPPERS; depth += 1) {
    const style = styleOf(node);
    const fill = backgroundOf(style);

    if (style.colorScheme !== "normal" || fill === null) {
      return null;
    }

    shown = fill.a > 0 ? blend(fill, shown) : shown;

    node =
      node !== body || coversPage(node, page) ? wrapperOf(node, page) : null;
  }

  return shown.a === 0 ? null : shown;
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

  const canvas = blend(fill, WHITE);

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
  sheet: [code("+", "color-scheme: dark;"), note("on :root, or in a meta tag")],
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
