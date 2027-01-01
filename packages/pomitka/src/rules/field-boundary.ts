import { accessibleName, labelsOf } from "../core/accname";
import {
  TRANSPARENT,
  contrastRatio,
  parseColor,
  ratioDigits,
  ratioText,
  toCss,
  toHex,
  blend,
  rgbaOf,
} from "../core/color";
import type { Rgba } from "../core/color";
import {
  describe,
  isAriaHidden,
  isInert,
  isInvisible,
  probeControl,
  visuallyHidden,
} from "../core/dom";
import { attrOf, parentOf, previousSiblingOf } from "../core/el";
import { tokensOf } from "../core/ids";
import { BORDER_SIDES, PSEUDOS } from "../core/keywords";
import { remeasureLater } from "../core/later";
import { leadingNumber } from "../core/number";
import { placeholderOf } from "../core/placeholder";
import { note } from "../core/sheet";
import { suggestColor } from "../core/suggest";
import { SVG_NS } from "../core/text";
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
import { canvasColor, SHADOW_LENGTH, SHADOW_SPLIT } from "./contrast";
import { SHADOW_COLOR, strongest } from "./non-text-contrast";

type Canvas = ReturnType<typeof canvasColor>;

type Field = HTMLInputElement | HTMLTextAreaElement;

type Cue = { kind: string; color: Rgba; ratio: number; against: Rgba };

type Look = { best: Cue | null; parent: Rgba; signature: string };

const RULE_ID = "field-boundary";

const MIN_RATIO = 3;

const VISIBLE_RATIO = 1.05;

const WRAPPER_DEPTH = 3;

const WRAPPER_SLACK_X = 80;

const WRAPPER_SLACK_Y = 24;

const LABEL_MIN = 2;

const HUSH_MS = 3000;

const HUSH_SLACK_MS = 50;

const TEXT_TYPES: ReadonlySet<string> = new Set([
  "text",
  "search",
  "email",
  "url",
  "tel",
  "password",
  "number",
]);

const UA_LOOKS = new WeakMap<Document, Map<string, string>>();

const styleKey = (style: CSSStyleDeclaration): string =>
  [
    style.borderTopStyle,
    style.borderTopWidth,
    style.borderTopColor,
    style.borderBottomStyle,
    style.borderBottomWidth,
    style.borderBottomColor,
    style.backgroundColor,
    style.boxShadow,
  ].join("|");

const defaultLook = (el: Element): string => {
  const doc = el.ownerDocument;
  const looks = UA_LOOKS.get(doc) ?? new Map<string, string>();
  const key = `${el.localName}:${attrOf(el, "type") ?? ""}`;
  const known = looks.get(key);

  UA_LOOKS.set(doc, looks);

  if (known !== undefined) {
    return known;
  }

  const type = attrOf(el, "type");
  const look = probeControl(
    doc,
    el.localName,
    (control) => {
      if (type !== null) {
        control.setAttribute("type", type);
      }
    },
    (control) => styleKey(getComputedStyle(control))
  );

  looks.set(key, look);

  return look;
};

const isField = (el: Element): el is Field =>
  el instanceof HTMLTextAreaElement ||
  (el instanceof HTMLInputElement && TEXT_TYPES.has(el.type));

const backdropOf = (el: Element, canvas: Canvas): Rgba | null => {
  const layers: Rgba[] = [];
  let opaque = false;

  for (let node = parentOf(el); node; node = parentOf(node)) {
    const style = getComputedStyle(node);

    if (
      style.backgroundImage !== "none" ||
      style.filter !== "none" ||
      style.mixBlendMode !== "normal" ||
      Number(style.opacity) < 1
    ) {
      return null;
    }

    const color = rgbaOf(style.backgroundColor);

    if (color === null) {
      return null;
    }

    if (color.a > 0) {
      layers.push(color);
    }

    if (color.a >= 1) {
      opaque = true;
      break;
    }
  }

  if (!opaque && canvas.unknown) {
    return null;
  }

  let result = canvas.color;

  for (const layer of layers.toReversed()) {
    result = blend(layer, result);
  }

  return result;
};

const shadowCues = (
  style: CSSStyleDeclaration,
  outside: Rgba,
  inside: Rgba
): Cue[] => {
  if (style.boxShadow === "none") {
    return [];
  }

  return style.boxShadow.split(SHADOW_SPLIT).flatMap((part) => {
    const color = rgbaOf(SHADOW_COLOR.exec(part)?.[0] ?? "");
    const [x = 0, y = 0, blur = 0, spread = 0] = (
      part.match(SHADOW_LENGTH) ?? []
    ).map(leadingNumber);
    const inset = part.includes("inset");

    if (color === null || color.a === 0 || blur > 1) {
      return [];
    }

    if (!inset && spread < 1 && Math.abs(x) < 1 && Math.abs(y) < 1) {
      return [];
    }

    const base = inset ? inside : outside;
    const painted = blend(color, base);

    return [
      {
        against: base,
        color: painted,
        kind: "shadow",
        ratio: contrastRatio(painted, base),
      },
    ];
  });
};

const borderCues = (style: CSSStyleDeclaration, outside: Rgba): Cue[] =>
  BORDER_SIDES.flatMap((side) => {
    const width = leadingNumber(
      style.getPropertyValue(`border-${side.toLowerCase()}-width`)
    );
    const kind = style.getPropertyValue(`border-${side.toLowerCase()}-style`);
    const color = rgbaOf(
      style.getPropertyValue(`border-${side.toLowerCase()}-color`)
    );

    if (
      !(width >= 1) ||
      kind === "none" ||
      kind === "hidden" ||
      color === null
    ) {
      return [];
    }

    const painted = blend(color, outside);

    return [
      {
        against: outside,
        color: painted,
        kind: side === "Bottom" ? "underline" : "border",
        ratio: contrastRatio(painted, outside),
      },
    ];
  });

const outlineCue = (style: CSSStyleDeclaration, outside: Rgba): Cue[] => {
  const width = leadingNumber(style.outlineWidth);
  const color = rgbaOf(style.outlineColor);

  if (style.outlineStyle === "none" || !(width >= 1) || color === null) {
    return [];
  }

  const painted = blend(color, outside);

  return [
    {
      against: outside,
      color: painted,
      kind: "outline",
      ratio: contrastRatio(painted, outside),
    },
  ];
};

const pseudoPaints = (el: Element): boolean =>
  PSEUDOS.some((pseudo) => {
    const { content } = getComputedStyle(el, pseudo);

    return content !== "none" && content !== "normal";
  });

const cuesOf = (el: Element, outside: Rgba): Cue[] | null => {
  const style = getComputedStyle(el);

  if (style.backgroundImage !== "none" || pseudoPaints(el)) {
    return null;
  }

  const fill = rgbaOf(style.backgroundColor) ?? TRANSPARENT;
  const inside = blend(fill, outside);
  const cues = [
    ...borderCues(style, outside),
    ...outlineCue(style, outside),
    ...shadowCues(style, outside, inside),
  ];

  if (fill.a > 0) {
    cues.push({
      against: outside,
      color: inside,
      kind: "fill",
      ratio: contrastRatio(inside, outside),
    });
  }

  return cues.filter((cue) => cue.ratio >= VISIBLE_RATIO);
};

const wrappersOf = (el: Element): Element[] => {
  const box = el.getBoundingClientRect();
  const found: Element[] = [];
  let node = parentOf(el);

  for (let depth = 0; node && depth < WRAPPER_DEPTH; depth += 1) {
    const rect = node.getBoundingClientRect();

    if (
      rect.width - box.width > WRAPPER_SLACK_X ||
      rect.height - box.height > WRAPPER_SLACK_Y
    ) {
      break;
    }

    found.push(node);
    node = parentOf(node);
  }

  return found;
};

const lookOf = (el: Field, canvas: Canvas): Look | null => {
  if (styleKey(getComputedStyle(el)) === defaultLook(el)) {
    return null;
  }

  const parent = backdropOf(el, canvas);

  if (parent === null) {
    return null;
  }

  const own = cuesOf(el, parent);

  if (own === null) {
    return null;
  }

  const mine = strongest(own);

  if (mine !== null && mine.ratio >= MIN_RATIO) {
    return null;
  }

  for (const wrapper of wrappersOf(el)) {
    const outer = backdropOf(wrapper, canvas);
    const around = outer ? cuesOf(wrapper, outer) : null;

    if (outer === null || around === null) {
      return null;
    }

    const top = strongest(around);

    if (top !== null && (mine === null || top.ratio > mine.ratio)) {
      const style = getComputedStyle(wrapper);

      return {
        best: top,
        parent: outer,
        signature: [
          "wrapper",
          style.borderTopColor,
          style.borderBottomColor,
          style.boxShadow,
          style.backgroundColor,
          String(outer.r + outer.g + outer.b),
        ].join("|"),
      };
    }
  }

  if (mine !== null) {
    const style = getComputedStyle(el);

    return {
      best: mine,
      parent,
      signature: [
        style.borderTopColor,
        style.borderBottomColor,
        style.borderBottomWidth,
        style.outlineStyle,
        style.boxShadow,
        style.backgroundColor,
        String(parent.r + parent.g + parent.b),
      ].join("|"),
    };
  }

  return {
    best: { against: parent, color: parent, kind: "no edge", ratio: 1 },
    parent,
    signature: ["none", String(parent.r + parent.g + parent.b)].join("|"),
  };
};

const showsLabel = (el: Element): boolean => {
  const rect = el.getBoundingClientRect();

  return (
    rect.width > LABEL_MIN &&
    rect.height > LABEL_MIN &&
    !isInvisible(el) &&
    el.namespaceURI !== SVG_NS &&
    el.textContent.trim() !== ""
  );
};

const hasVisibleLabel = (el: Field, ctx: RuleContext): boolean => {
  const labeled = tokensOf(el, "aria-labelledby")
    .map((id) => ctx.byId(el, id))
    .filter((node): node is Element => node !== null && node !== el);

  const before = previousSiblingOf(el);
  const nearby = before === null ? [] : [before];

  return [...labelsOf(el), ...labeled, ...nearby].some(showsLabel);
};

const showsPlaceholder = (el: Field): boolean =>
  el.value === "" && placeholderOf(el).trim() !== "";

const HUSHED = new WeakMap<Field, number | null>();

const betweenWords = (el: Field, ctx: RuleContext): boolean => {
  const known = HUSHED.get(el);

  if (known === undefined || ctx.remeasure === undefined) {
    return false;
  }

  const now = performance.now();
  const since = known ?? now;
  const left = since + HUSH_MS - now;

  HUSHED.set(el, since);

  if (left <= 0) {
    return false;
  }

  remeasureLater(ctx, left + HUSH_SLACK_MS, el);

  return true;
};

const saysItsName = (el: Field, ctx: RuleContext): boolean => {
  if (hasVisibleLabel(el, ctx)) {
    HUSHED.set(el, null);

    return true;
  }

  return showsPlaceholder(el) || betweenWords(el, ctx);
};

const typesUnseen = (el: Field): boolean => {
  const { caretColor, color } = getComputedStyle(el);

  return [caretColor, color].every((tone) => parseColor(tone)?.rgba.a === 0);
};

const eligible = (el: Element, ctx: RuleContext): el is Field =>
  isField(el) &&
  !ctx.isOwn(el) &&
  !el.disabled &&
  !el.readOnly &&
  !isInert(el) &&
  !isAriaHidden(el) &&
  !isInvisible(el) &&
  !visuallyHidden(el) &&
  !typesUnseen(el) &&
  el.getBoundingClientRect().width > 0;

const check = (root: Element, ctx: RuleContext): Finding[] => {
  const groups = new Map<string, { el: Field; look: Look; count: number }>();

  for (const el of root.querySelectorAll("input, textarea")) {
    if (!eligible(el, ctx) || saysItsName(el, ctx)) {
      continue;
    }

    const look = lookOf(el, canvasColor(ctx));

    if (look === null || look.best === null || look.best.ratio >= MIN_RATIO) {
      continue;
    }

    const group = groups.get(look.signature);

    if (group) {
      group.count += 1;
    } else {
      groups.set(look.signature, { count: 0, el, look });
    }
  }

  return [...groups.values()].map(({ el, look, count }) => ({
    data: {
      against: toCss(look.best?.against ?? look.parent),
      cue: look.best?.kind ?? "border",
      edge: toCss(look.best?.color ?? look.parent),
      name: accessibleName(el).name,
      others: count,
      ratio: ratioDigits(look.best?.ratio ?? 1),
      where: describe(el),
    },
    node: el,
    reason:
      "the field has no visible label, so only its edge shows where it is",
    rule: RULE_ID,
    tier: "review",
  }));
};

const CUE_WORDS: Record<string, string> = {
  border: "border",
  fill: "fill",
  outline: "outline",
  shadow: "shadow",
  underline: "underline",
};

const cueWord = (issue: Issue): string =>
  CUE_WORDS[String(issue.data?.cue)] ?? "edge";

const headline = (issue: Issue): string => {
  const base = `field ${cueWord(issue)} contrast ${ratioText(Number(issue.data?.ratio))}, needs 3:1`;

  return Number(issue.data?.others) > 0
    ? `${base}, ${issue.data?.others} more like it`
    : base;
};

const value = (issue: Issue): string => ratioText(Number(issue.data?.ratio));

const fix = (): Fix => ({
  text: "give the field a border or fill of at least 3:1 against the background, or add a visible label",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["field", String(issue.data?.where)],
    [
      "strongest edge",
      `${issue.data?.cue} at ${ratioText(Number(issue.data?.ratio))}`,
    ],
    ["needs", "3:1"],
    ["same style", `${issue.data?.others} more fields`],
  ],
});

const card = (issue: Issue): CardCopy => {
  const edge = String(issue.data?.edge ?? "");
  const against = String(issue.data?.against ?? "");
  const parsed = parseColor(edge);
  const hex = parsed === null ? "" : toHex(parsed.rgba);
  const none = cueWord(issue) === "edge";
  const better =
    edge === "" || against === ""
      ? null
      : suggestColor(edge, against, MIN_RATIO, "hex");
  const sheet: SheetRow[] = [];

  if (!none && hex !== "") {
    sheet.push({
      kind: "code",
      ratio: ratioText(Number(issue.data?.ratio)),
      sign: "-",
      swatch: hex,
      text: hex,
    });
  }

  if (better !== null) {
    sheet.push({
      kind: "code",
      ratio: ratioText(better.ratio),
      sign: "+",
      swatch: better.hex,
      text: none ? `border: 1px solid ${better.hex};` : better.hex,
    });
  }

  sheet.push(note("or add a visible label"));

  return {
    line: none
      ? "No label and no visible edge"
      : `No label, only its ${cueWord(issue)} shows it`,
    sheet,
  };
};

const fieldBoundary: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Field edge?",
    family: "contrast",
    help: "when nothing else marks a text field, its border or fill needs 3:1 contrast with the background so people can find it.",
    id: RULE_ID,
    label: "field edge",
    level: "aa",
    source: "WCAG 2.2",
    tier: "review",
    title: "field edge contrast is too low",
    wcag: "1.4.11",
  },
  scope: "page",
  value,
};

export { TEXT_TYPES, fieldBoundary };
