import {
  hasStyle,
  isGrouping,
  nestedSelector,
  sheetRules,
} from "../core/css-rules";
import { DOC } from "../core/doc";
import { describe, isRendered } from "../core/dom";
import { matchesOf } from "../core/el";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "orientation-lock";

type Declared = { selector: string; transform: string; rotate: string };

type Hit = Declared & { active: boolean; media: string };

type Found = { hits: Hit[]; outside: Declared[] };

type Context = {
  parent: string | null;
  orientation: string | null;
  active: boolean;
  known: boolean;
};

const FULL_TURN = 360;

const HALF_TURN = 180;

const QUARTER_TURN = 90;

const TOLERANCE = 1;

const HALF = 0.5;

const UNITS: Record<string, number> = {
  deg: 1,
  grad: 0.9,
  rad: HALF_TURN / Math.PI,
  turn: FULL_TURN,
};

const ANGLE =
  /^(?<value>[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(?<unit>deg|grad|rad|turn)?$/iu;

const FUNCTION = /(?<name>[a-z-]+[a-z0-9]*)\((?<args>[^()]*)\)/giu;

const TRANSLATE = /^translate(?:x|y|z|3d)?$/iu;

const ORIENTATION = /orientation/iu;

const ASPECT_RATIO = /aspect-ratio/iu;

const LANDSCAPE = /landscape|min-(?:device-)?aspect-ratio|aspect-ratio\s*>/iu;

const PSEUDO_ELEMENT =
  /::?(?:before|after|marker|placeholder|selection|backdrop|first-line|first-letter)\b|::[\w-]+/iu;

const LOCK_CALL = /orientation\s*\.\s*lock\s*\(/u;

const MATRIX = /^matrix(?<three>3d)?\((?<values>[^)]*)\)$/u;

const MATRIX_3D_FLAT = [2, 6, 8, 9] as const;

const parseAngle = (raw: string): number | null => {
  const groups = ANGLE.exec(raw.trim())?.groups;

  if (groups === undefined) {
    return null;
  }

  const value = Number(groups.value);
  const unit = groups.unit?.toLowerCase();

  if (unit === undefined) {
    return value === 0 ? 0 : null;
  }

  return value * (UNITS[unit] ?? Number.NaN);
};

const parseRotate = (raw: string): number | null => {
  const value = raw.trim().toLowerCase();

  if (value === "" || value === "none") {
    return 0;
  }

  const parts = value.split(/\s+/u);

  if (parts.length === 1) {
    return parseAngle(parts[0] ?? "");
  }

  if (parts.length === 2 && parts[0] === "z") {
    return parseAngle(parts[1] ?? "");
  }

  if (parts.length === 4 && parts[0] === "0" && parts[1] === "0") {
    const z = Number(parts[2]);
    const angle = parseAngle(parts[3] ?? "");

    return angle === null || z === 0 || Number.isNaN(z)
      ? null
      : Math.sign(z) * angle;
  }

  return null;
};

const matrixAngle = (raw: string): number | null => {
  if (raw === "none") {
    return 0;
  }

  const groups = MATRIX.exec(raw)?.groups;

  if (groups === undefined) {
    return null;
  }

  const values = (groups.values ?? "").split(",").map(Number);

  if (
    groups.three !== undefined &&
    MATRIX_3D_FLAT.some((index) => Math.abs(values[index] ?? 0) > 1e-6)
  ) {
    return null;
  }

  const [a = 1, b = 0] = values;

  return (Math.atan2(b, a) * HALF_TURN) / Math.PI;
};

const parseTransform = (raw: string): number | null => {
  const value = raw.trim().toLowerCase();

  if (value === "" || value === "none") {
    return 0;
  }

  if (value.replaceAll(FUNCTION, "").trim() !== "") {
    return null;
  }

  let total = 0;

  for (const match of value.matchAll(FUNCTION)) {
    const name = match.groups?.name ?? "";
    const args = (match.groups?.args ?? "").split(",").map((arg) => arg.trim());

    if (name === "matrix" || name === "matrix3d") {
      const angle = matrixAngle(match[0]);

      if (angle === null) {
        return null;
      }

      total += angle;
    } else if (name === "rotate" || name === "rotatez") {
      const angle = parseAngle(args[0] ?? "");

      if (angle === null || args.length !== 1) {
        return null;
      }

      total += angle;
    } else if (!TRANSLATE.test(name)) {
      return null;
    }
  }

  return total;
};

const turn = (angle: number): number =>
  ((angle % FULL_TURN) + FULL_TURN) % FULL_TURN;

const quarter = (angle: number): boolean =>
  Math.abs((turn(angle) % HALF_TURN) - QUARTER_TURN) <= TOLERANCE;

const declaredAngle = (declared: Declared): number | null => {
  const transform = parseTransform(declared.transform);
  const rotate = parseRotate(declared.rotate);

  return transform === null || rotate === null ? null : transform + rotate;
};

const withMedia = (context: Context, media: string, win: Window): Context => {
  if (media.trim() === "" || media.trim() === "all") {
    return context;
  }

  return {
    ...context,
    active: context.active && win.matchMedia(media).matches,
    orientation:
      ORIENTATION.test(media) || ASPECT_RATIO.test(media)
        ? media
        : context.orientation,
  };
};

const collectStyle = (
  selector: string,
  style: CSSStyleDeclaration,
  context: Context,
  found: Found
): void => {
  const transform = style.getPropertyValue("transform");
  const rotate = style.getPropertyValue("rotate");

  if (transform !== "" || rotate !== "") {
    const declared = { rotate, selector, transform };

    if (context.orientation === null) {
      found.outside.push(declared);
    } else if (context.known) {
      found.hits.push({
        ...declared,
        active: context.active,
        media: context.orientation,
      });
    }
  }
};

const walk = (
  rules: CSSRuleList,
  context: Context,
  found: Found,
  win: Window
): void => {
  for (const rule of rules) {
    if (rule instanceof CSSImportRule) {
      const inner = rule.styleSheet ? sheetRules(rule.styleSheet) : null;

      if (inner !== null) {
        walk(inner, withMedia(context, rule.media.mediaText, win), found, win);
      }
    } else if (rule instanceof CSSStyleRule) {
      const selector = nestedSelector(rule.selectorText, context.parent);

      collectStyle(selector, rule.style, context, found);

      walk(rule.cssRules, { ...context, parent: selector }, found, win);
    } else if (rule instanceof CSSMediaRule) {
      walk(
        rule.cssRules,
        withMedia(context, rule.media.mediaText, win),
        found,
        win
      );
    } else if (rule instanceof CSSSupportsRule) {
      walk(
        rule.cssRules,
        {
          ...context,
          active: context.active && CSS.supports(rule.conditionText),
        },
        found,
        win
      );
    } else if (isGrouping(rule)) {
      const layer = rule.constructor.name === "CSSLayerBlockRule";

      walk(
        rule.cssRules,
        layer ? context : { ...context, known: false },
        found,
        win
      );
    } else if (context.parent !== null && hasStyle(rule)) {
      collectStyle(context.parent, rule.style, context, found);
    }
  }
};

const collectSheets = (doc: Document, win: Window): Found => {
  const found: Found = { hits: [], outside: [] };
  const base: Context = {
    active: true,
    known: true,
    orientation: null,
    parent: null,
  };

  for (const sheet of [
    ...DOC.styleSheets(doc),
    ...DOC.adoptedStyleSheets(doc),
  ]) {
    const rules = sheet.disabled ? null : sheetRules(sheet);

    if (rules !== null) {
      walk(rules, withMedia(base, sheet.media.mediaText, win), found, win);
    }
  }

  return found;
};

const matching = (doc: Document, selector: string): Element[] => {
  if (PSEUDO_ELEMENT.test(selector)) {
    return [];
  }

  try {
    return [...DOC.querySelectorAll(doc, selector)];
  } catch {
    return [];
  }
};

const matches = (el: Element, selector: string): boolean => {
  try {
    return matchesOf(el, selector);
  } catch {
    return false;
  }
};

const inline = (el: Element): Declared | null => {
  const style =
    "style" in el && el.style instanceof CSSStyleDeclaration ? el.style : null;
  const transform = style?.getPropertyValue("transform") ?? "";
  const rotate = style?.getPropertyValue("rotate") ?? "";

  return transform === "" && rotate === ""
    ? null
    : { rotate, selector: "", transform };
};

const otherAngle = (
  el: Element,
  others: readonly Declared[]
): number | null => {
  const applying = others.filter(
    (declared) => declared.selector === "" || matches(el, declared.selector)
  );
  const angles = applying.map(declaredAngle);

  if (angles.length === 0) {
    return 0;
  }

  const [first] = angles;

  if (first === null || first === undefined) {
    return null;
  }

  return angles.every(
    (angle) => angle !== null && Math.abs(turn(angle - first)) <= TOLERANCE
  )
    ? first
    : null;
};

const covers = (el: Element, doc: Document, win: Window): boolean => {
  if (el === DOC.documentElement(doc) || el === DOC.body(doc)) {
    return true;
  }

  const rect = el.getBoundingClientRect();

  return rect.width * rect.height >= HALF * win.innerWidth * win.innerHeight;
};

const orientationOf = (media: string): string =>
  LANDSCAPE.test(media) ? "landscape" : "portrait";

const computedAngle = (el: Element, win: Window): number | null => {
  const style = win.getComputedStyle(el);
  const transform = matrixAngle(style.transform);
  const rotate = parseRotate(style.rotate);

  return transform === null || rotate === null ? null : transform + rotate;
};

const TRANSFORM_FUNCTION = /^\s*(?<name>[\w-]+)\(/u;

const declarationOf = (hit: Hit): string => {
  const name = TRANSFORM_FUNCTION.exec(hit.transform)?.groups?.name;

  if (name !== undefined) {
    return `transform: ${name}(…)`;
  }

  return hit.rotate === ""
    ? `transform: ${hit.transform}`
    : `rotate: ${hit.rotate}`;
};

const finding = (
  el: Element,
  hit: Hit,
  tier: Finding["tier"],
  reason?: string
): Finding => ({
  data: {
    declared: declarationOf(hit),
    media: hit.media,
    orientation: orientationOf(hit.media),
    selector: hit.selector,
  },
  node: el,
  rule: RULE_ID,
  tier,
  ...(reason === undefined ? {} : { reason }),
});

const judgeActive = (
  el: Element,
  hit: Hit,
  others: readonly Declared[],
  ctx: RuleContext
): Finding | null => {
  const angle = computedAngle(el, ctx.win);

  if (angle === null) {
    return finding(el, hit, "review", "the rotation could not be read");
  }

  const other = otherAngle(el, others);

  if (other === null) {
    return quarter(angle)
      ? finding(
          el,
          hit,
          "review",
          "other rules also rotate it, so the other orientation is unclear"
        )
      : null;
  }

  if (!quarter(angle - other)) {
    return null;
  }

  if (el.getAnimations().length > 0) {
    return finding(el, hit, "review", "an animation may be rotating it");
  }

  if (!covers(el, ctx.doc, ctx.win)) {
    return finding(el, hit, "review", "only a small part of the page turns");
  }

  return ORIENTATION.test(hit.media)
    ? finding(el, hit, "certain")
    : finding(
        el,
        hit,
        "review",
        "the media query tests the aspect ratio, check that it follows the orientation"
      );
};

const judgeInactive = (
  el: Element,
  hit: Hit,
  others: readonly Declared[]
): Finding | null => {
  const angle = declaredAngle(hit);
  const other = otherAngle(el, others);

  if (angle !== null && other !== null && !quarter(angle - other)) {
    return null;
  }

  return finding(
    el,
    hit,
    "review",
    `the rotation applies only in ${orientationOf(hit.media)}`
  );
};

const lockCall = (doc: Document): boolean =>
  [...DOC.querySelectorAll(doc, "script:not([src])")].some((script) =>
    LOCK_CALL.test(script.textContent ?? "")
  );

const check = (root: Element, ctx: RuleContext): Finding[] => {
  const { doc, win } = ctx;
  const { hits, outside } = collectSheets(doc, win);
  const results = new Map<Element, Finding>();

  for (const hit of hits) {
    const inactive = hits.filter((other) => !other.active && other !== hit);

    for (const el of matching(doc, hit.selector).filter(
      (node) => (root.contains(node) || node.contains(root)) && isRendered(node)
    )) {
      const own = inline(el);
      const others = [...outside, ...(own === null ? [] : [own])];
      const result = hit.active
        ? judgeActive(el, hit, [...others, ...inactive], ctx)
        : judgeInactive(el, hit, others);
      const before = results.get(el);

      if (
        result !== null &&
        (before === undefined || before.tier === "review")
      ) {
        results.set(el, result);
      }
    }
  }

  if (DOC.body(doc) !== null && !results.has(DOC.body(doc)) && lockCall(doc)) {
    results.set(DOC.body(doc), {
      data: { orientation: "api" },
      node: DOC.body(doc),
      reason: "a script calls screen.orientation.lock, check it is essential",
      rule: RULE_ID,
      tier: "review",
    });
  }

  return [...results.values()];
};

const headline = (issue: Issue): string =>
  issue.data?.orientation === "api"
    ? "may lock the screen orientation"
    : `rotated to stay in ${issue.data?.orientation}`;

const value = (issue: Issue): string =>
  issue.data?.orientation === "api" ? "lock()" : "rotated 90°";

const fix = (issue: Issue): Fix =>
  issue.data?.orientation === "api"
    ? {
        text: "let the page work in both orientations unless one is essential, like a piano or a cheque scan",
      }
    : {
        text: "remove the rotation from the orientation media query, unless one orientation is essential, like a piano or a cheque scan",
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["rule", String(issue.data?.selector ?? "")],
    ["orientation", String(issue.data?.orientation)],
    ["where", describe(issue.el)],
  ],
});

const ROTATED_LINES: Record<string, string> = {
  "an animation may be rotating it": "An animation may be rotating it",
  "only a small part of the page turns": "Only a small part of the page turns",
  "other rules also rotate it, so the other orientation is unclear":
    "Other rules also rotate it",
  "the media query tests the aspect ratio, check that it follows the orientation":
    "The query tests the aspect ratio",
  "the rotation could not be read": "The rotation could not be read",
};

const lineOf = (issue: Issue): string => {
  if (issue.tier === "certain") {
    return "Removed the rotation";
  }

  return (
    ROTATED_LINES[issue.reason ?? ""] ??
    `Applies only in ${String(issue.data?.orientation)}`
  );
};

const card = (issue: Issue): CardCopy => {
  if (issue.data?.orientation === "api") {
    return {
      line: "Found in a script on the page",
      sheet: [
        { kind: "code", sign: "", text: "screen.orientation.lock()" },
        { kind: "note", text: "fine if one way is essential" },
      ],
    };
  }

  return {
    line: lineOf(issue),
    sheet: [
      { kind: "code", sign: "", text: `@media ${String(issue.data?.media)} {` },
      {
        kind: "code",
        sign: "",
        text: `  ${String(issue.data?.selector)} { ${String(issue.data?.declared)} }`,
      },
      { kind: "code", sign: "", text: "}" },
      { kind: "note", text: "keep if one way is essential" },
    ],
  };
};

const orientationLock: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Orientation?",
    family: "page",
    help: "people with a mounted device cannot turn it. content must work in portrait and landscape.",
    id: RULE_ID,
    label: "orientation",
    level: "aa",
    source: "WCAG 2.2",
    tier: "certain",
    title: "content is locked to one orientation",
    wcag: "1.3.4",
  },
  scope: "page",
  value,
};

export { orientationLock };
