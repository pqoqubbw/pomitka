import { prepareCss } from "../core/css-index";
import { derived, flatSheet } from "../core/css-rules";
import type { FlatSheet } from "../core/css-rules";
import { DOC } from "../core/doc";
import { describe, isRendered } from "../core/dom";
import { matchesOf, parentOf } from "../core/el";
import { leadingNumber } from "../core/number";
import { code, note } from "../core/sheet";
import { SVG_NS } from "../core/text";
import { WIN } from "../core/win";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
  SheetRow,
} from "../types";

type Declared = { selector: string; value: string };

type Asked = { count: number; declared: Declared; el: Element; size: number };

type Token = {
  kind: "number" | "unit" | "open" | "close" | "op" | "comma" | "fn";
  text: string;
  value: number;
};

type Sum = (cursor: Cursor) => number;

type Viewport = { width: number; height: number };

type Cursor = { tokens: Token[]; at: number; view: Viewport };

const RULE_ID = "viewport-font";

const AXES = ["vw", "vh", "vmin", "vmax", "vi", "vb"];

const VIEWPORT_UNITS: ReadonlySet<string> = new Set(
  ["", "s", "l", "d"].flatMap((prefix) =>
    AXES.map((axis) => `${prefix}${axis}`)
  )
);

const FUNCTIONS = new Set(["calc", "min", "max", "clamp"]);

const TOKEN =
  /\s*(?:(?<fn>[a-z-]+)\(|(?<number>(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(?<unit>[a-z%]*)|(?<open>\()|(?<close>\))|(?<comma>,)|(?<op>[-+*/]))/uy;

const PSEUDO_ELEMENT = /::|:(?:before|after|first-line|first-letter)\b/iu;

const TEXT = /\S/u;

const TOLERANCE = 0.5;

const PRECISION = 10;

const CACHE = new WeakMap<FlatSheet, Declared[]>();

const SINGLE = /^(?<amount>\d*\.?\d+)(?<unit>[a-z]+)$/iu;

const HALF = 2;

const tokenize = (raw: string): Token[] | null => {
  const tokens: Token[] = [];
  const text = raw.trim().toLowerCase();

  TOKEN.lastIndex = 0;

  while (TOKEN.lastIndex < text.length) {
    const groups = TOKEN.exec(text)?.groups;

    if (groups === undefined) {
      return null;
    }

    if (groups.fn !== undefined) {
      if (!FUNCTIONS.has(groups.fn)) {
        return null;
      }

      tokens.push({ kind: "fn", text: groups.fn, value: 0 });
    } else if (groups.number !== undefined) {
      const unit = groups.unit ?? "";

      if (unit !== "" && !VIEWPORT_UNITS.has(unit)) {
        return null;
      }

      tokens.push({
        kind: unit === "" ? "number" : "unit",
        text: unit,
        value: Number(groups.number),
      });
    } else if (groups.open !== undefined) {
      tokens.push({ kind: "open", text: "(", value: 0 });
    } else if (groups.close !== undefined) {
      tokens.push({ kind: "close", text: ")", value: 0 });
    } else if (groups.comma === undefined) {
      tokens.push({ kind: "op", text: groups.op ?? "", value: 0 });
    } else {
      tokens.push({ kind: "comma", text: ",", value: 0 });
    }
  }

  return tokens.some((token) => token.kind === "unit") ? tokens : null;
};

const isViewportOnly = (raw: string): boolean =>
  raw !== "" && tokenize(raw) !== null;

const unitPx = (unit: string, view: Viewport): number => {
  const axis = unit.replace(/^[sld](?=v)/u, "");

  if (axis === "vw" || axis === "vi") {
    return view.width / 100;
  }

  if (axis === "vh" || axis === "vb") {
    return view.height / 100;
  }

  return axis === "vmin"
    ? Math.min(view.width, view.height) / 100
    : Math.max(view.width, view.height) / 100;
};

const peek = (cursor: Cursor): Token | undefined => cursor.tokens[cursor.at];

const take = (cursor: Cursor): Token | undefined => {
  const token = cursor.tokens[cursor.at];

  cursor.at += 1;

  return token;
};

const expect = (cursor: Cursor, kind: Token["kind"]): boolean =>
  take(cursor)?.kind === kind;

const argsOf = (cursor: Cursor, sum: Sum): number[] => {
  const args = [sum(cursor)];

  while (peek(cursor)?.kind === "comma") {
    take(cursor);
    args.push(sum(cursor));
  }

  return expect(cursor, "close") ? args : [Number.NaN];
};

const callOf = (name: string, args: number[]): number => {
  if (name === "min") {
    return Math.min(...args);
  }

  if (name === "max") {
    return Math.max(...args);
  }

  if (name === "clamp") {
    const [low = Number.NaN, mid = Number.NaN, high = Number.NaN] = args;

    return args.length === 3 ? Math.max(low, Math.min(mid, high)) : Number.NaN;
  }

  return args.length === 1 ? (args[0] ?? Number.NaN) : Number.NaN;
};

const factorOf = (cursor: Cursor, sum: Sum): number => {
  const token = take(cursor);

  if (token === undefined) {
    return Number.NaN;
  }

  if (token.kind === "number") {
    return token.value;
  }

  if (token.kind === "unit") {
    return token.value * unitPx(token.text, cursor.view);
  }

  if (token.kind === "op") {
    return token.text === "-" ? -factorOf(cursor, sum) : Number.NaN;
  }

  if (token.kind === "open") {
    const inner = sum(cursor);

    return expect(cursor, "close") ? inner : Number.NaN;
  }

  return token.kind === "fn"
    ? callOf(token.text, argsOf(cursor, sum))
    : Number.NaN;
};

const productOf = (cursor: Cursor, sum: Sum): number => {
  let total = factorOf(cursor, sum);

  for (
    let token = peek(cursor);
    token?.kind === "op" && (token.text === "*" || token.text === "/");
    token = peek(cursor)
  ) {
    take(cursor);

    const next = factorOf(cursor, sum);

    total = token.text === "*" ? total * next : total / next;
  }

  return total;
};

const sumOf = (cursor: Cursor): number => {
  let total = productOf(cursor, sumOf);

  for (
    let token = peek(cursor);
    token?.kind === "op" && (token.text === "+" || token.text === "-");
    token = peek(cursor)
  ) {
    take(cursor);

    const next = productOf(cursor, sumOf);

    total = token.text === "+" ? total + next : total - next;
  }

  return total;
};

const evaluate = (raw: string, view: Viewport): number => {
  const tokens = tokenize(raw);

  if (tokens === null) {
    return Number.NaN;
  }

  const cursor: Cursor = { at: 0, tokens, view };
  const result = sumOf(cursor);

  return cursor.at === tokens.length ? result : Number.NaN;
};

const viewsOf = (ctx: RuleContext): Viewport[] => {
  const view = DOC.view(ctx.doc);

  return [
    { height: WIN.innerHeight, width: WIN.innerWidth },
    { height: view.clientHeight, width: view.clientWidth },
  ];
};

const applies = (
  el: Element,
  value: string,
  views: Viewport[]
): number | null => {
  const size = leadingNumber(getComputedStyle(el).fontSize);

  if (!(size > 0)) {
    return null;
  }

  return views.some(
    (view) => Math.abs(evaluate(value, view) - size) <= TOLERANCE
  )
    ? size
    : null;
};

const collect = (
  style: CSSStyleDeclaration,
  selector: string,
  found: Declared[]
): void => {
  const value = style.getPropertyValue("font-size");

  if (isViewportOnly(value) && !PSEUDO_ELEMENT.test(selector)) {
    found.push({ selector, value });
  }
};

const declaredIn = (sheet: CSSStyleSheet): Declared[] => {
  const flat = sheet.disabled ? null : flatSheet(sheet);

  if (flat === null) {
    return [];
  }

  return derived(CACHE, flat, () => {
    const found: Declared[] = [];

    for (const { names, selector, style } of flat.items) {
      if (names.includes("font-size")) {
        collect(style, selector, found);
      }
    }

    return found;
  });
};

const matching = (root: Element, selector: string): Element[] => {
  try {
    const out = [...root.querySelectorAll(selector)];

    for (let up: Element | null = root; up !== null; up = parentOf(up)) {
      if (matchesOf(up, selector)) {
        out.push(up);
      }
    }

    return out;
  } catch {
    return [];
  }
};

const inlineOf = (el: Element): string =>
  el instanceof HTMLElement ? el.style.getPropertyValue("font-size") : "";

const shows = (el: Element): boolean =>
  el.namespaceURI !== SVG_NS &&
  TEXT.test(el.textContent ?? "") &&
  isRendered(el);

const check = (root: Element, ctx: RuleContext): Finding[] => {
  const candidates = new Map<Element, Declared>();

  for (const sheet of [
    ...DOC.styleSheets(ctx.doc),
    ...DOC.adoptedStyleSheets(ctx.doc),
  ]) {
    for (const declared of declaredIn(sheet)) {
      for (const el of matching(root, declared.selector)) {
        candidates.set(el, declared);
      }
    }
  }

  for (const el of [root, ...root.querySelectorAll('[style*="font" i]')]) {
    const value = inlineOf(el);

    if (isViewportOnly(value)) {
      candidates.set(el, { selector: "style attribute", value });
    }
  }

  if (candidates.size === 0) {
    return [];
  }

  const views = viewsOf(ctx);
  const asked = new Map<string, Asked>();

  for (const [el, declared] of candidates) {
    const size =
      ctx.audits?.(el) !== false && shows(el)
        ? applies(el, declared.value, views)
        : null;

    if (size === null) {
      continue;
    }

    const key = `${declared.selector} ${declared.value}`;
    const known = asked.get(key);

    if (known) {
      known.count += 1;
    } else {
      asked.set(key, { count: 0, declared, el, size });
    }
  }

  return [...asked.values()].map(({ count, declared, el, size }) => ({
    data: {
      others: count,
      selector: declared.selector,
      size: Math.round(size * PRECISION) / PRECISION,
      value: declared.value,
    },
    node: el,
    reason:
      "media queries or a text size control on the page may still let the text grow",
    rule: RULE_ID,
    tier: "review",
  }));
};

const headline = (issue: Issue): string => {
  const base = "viewport-unit font size ignores zoom";

  return Number(issue.data?.others) > 0
    ? `${base}, ${issue.data?.others} more like it`
    : base;
};

const card = (issue: Issue): CardCopy => {
  const declared = String(issue.data?.value).trim();
  const groups = SINGLE.exec(declared)?.groups;
  const hint = note("fine if a media query adds rem");
  const was: SheetRow = code("-", `font-size: ${declared};`);

  if (groups === undefined) {
    return { line: "Mix in rem so zoom grows it", sheet: [was, hint] };
  }

  const half =
    Math.round((Number(groups.amount) / HALF) * PRECISION) / PRECISION;

  return {
    line: "Mixed in rem so zoom grows it",
    sheet: [
      was,
      code("+", `font-size: calc(1rem + ${half}${groups.unit});`),
      hint,
    ],
  };
};

const value = (issue: Issue): string => String(issue.data?.value);

const fix = (): Fix => ({
  text: "mix in a rem part, like calc(1rem + 2vw) or clamp(1rem, 4vw, 3rem), so browser zoom still enlarges the text",
});

const othersOf = (issue: Issue): [string, string][] => {
  const others = Number(issue.data?.others ?? 0);

  return others > 0
    ? [["same rule", `${others} more ${others === 1 ? "element" : "elements"}`]]
    : [];
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["font-size", String(issue.data?.value)],
    ["from", String(issue.data?.selector)],
    ["now", `${String(issue.data?.size)}px`],
    ["where", describe(issue.el)],
    ...othersOf(issue),
  ],
});

const viewportFont: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Font size?",
    family: "text",
    help: "browser zoom does not enlarge text sized only in vw or vh, so people who zoom to 200% cannot read it larger.",
    id: RULE_ID,
    label: "viewport font size",
    level: "aa",
    source: "WCAG 2.2",
    tier: "review",
    title: "text size is set only in viewport units",
    wcag: "1.4.4",
  },
  prepare: prepareCss,
  scope: "page",
  value,
};

export { viewportFont };
