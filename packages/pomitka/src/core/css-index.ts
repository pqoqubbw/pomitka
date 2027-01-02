import type { RuleContext } from "../types";
import { hasPrefix } from "./affix";
import {
  derived,
  drain,
  FLAT_STEP,
  flatSheetSteps,
  sheetRules,
  flatSheet,
} from "./css-rules";
import type { FlatSheet, Scope } from "./css-rules";
import { DOC } from "./doc";
import { parentOf, attrOf, matchesOf, isDocumentNode } from "./el";
import { livingRoot, sheetsInside } from "./shadow";

type Condition = { kind: "media" | "supports" | "other"; text: string };

type State = "active" | "focus" | "focus-visible" | "focus-within" | "hover";

type Mentions = {
  hover: boolean;
  reduced: boolean;
  forced: boolean;
  scheme: boolean;
};

type CssEntry = {
  selector: string;
  subject: string | null;
  key: string;
  simple: boolean;
  states: ReadonlySet<State>;
  trigger: string | null;
  triggerKey: string;
  triggerStates: ReadonlySet<State>;
  rest: string;
  pseudo: "" | "after" | "before";
  conditions: readonly Condition[];
  mentions: Mentions;
  props: ReadonlyMap<string, string>;
  background: boolean;
  animates: boolean;
  edges: boolean;
  style: CSSStyleDeclaration | null;
};

type Kind = {
  valued: boolean;
  state: boolean;
  edge: boolean;
  background: boolean;
  animates: boolean;
};

type Declared = {
  props: ReadonlyMap<string, string>;
  background: boolean;
  animates: boolean;
  edges: boolean;
  style: CSSStyleDeclaration | null;
};

type Keyframes = {
  props: ReadonlySet<string>;
  rotateOnly: boolean;
  fades: readonly number[] | null;
  ends: boolean;
  conditions: readonly Condition[];
  before: Keyframes | null;
};

type SheetIndex = {
  entries: readonly CssEntry[];
  keyframes: ReadonlyMap<string, Keyframes>;
  complete: boolean;
};

type CssIndex = {
  version: number;
  complete: boolean;
  safeArea: boolean;
  entries: readonly CssEntry[];
  keyframes: ReadonlyMap<string, Keyframes>;
  sheets: readonly CSSStyleSheet[];
  parts: readonly SheetIndex[];
};

type CssView = {
  byKey: ReadonlyMap<string, readonly CssEntry[]>;
  byTrigger: ReadonlyMap<string, readonly CssEntry[]>;
  size: number;
  byAttributes: Map<string, Lookup> | null;
};

type Lookup = { hits: readonly CssEntry[]; unsure: readonly CssEntry[] };

type Compound = {
  comb: string;
  text: string;
  states: Set<State>;
  complex: boolean;
  bad: boolean;
  pseudo: "" | "after" | "before";
};

type StyleRoot = Document | ShadowRoot;

const STATES: ReadonlyMap<string, State> = new Map<string, State>([
  ["active", "active"],
  ["focus", "focus"],
  ["focus-visible", "focus-visible"],
  ["focus-within", "focus-within"],
  ["hover", "hover"],
]);

const TRANSPARENT_FUNCTIONS = new Set([
  "-webkit-any",
  "any",
  "is",
  "matches",
  "where",
]);

const PSEUDO_ELEMENTS = new Set(["after", "before"]);

const LEGACY_PSEUDO = new Set(["first-letter", "first-line"]);

const NAMED_ONLY = /^(?:animation|background|transition)/u;

const ANIMATES = /^(?:animation|transition)/u;

const BACKGROUND = /^background(?:-color|-image)?$/u;

const DECLARED_PREFIXES = ["animation", "background", "outline", "transition"];

const DECLARED_EXTRA = new Set([
  "appearance",
  "color-scheme",
  "cursor",
  "padding-left",
  "padding-right",
]);

const NARROW = new Set([
  "color",
  "content",
  "flex-basis",
  "forced-color-adjust",
  "inline-size",
  "min-inline-size",
  "min-width",
  "width",
]);

const STATE_WATCHED = new Set([
  "bottom",
  "box-shadow",
  "display",
  "font-variation-settings",
  "font-weight",
  "height",
  "inset",
  "left",
  "letter-spacing",
  "max-height",
  "opacity",
  "right",
  "rotate",
  "scale",
  "top",
  "transform",
  "translate",
  "visibility",
  "word-spacing",
]);

const EDGES = new Set([
  "bottom",
  "height",
  "max-height",
  "padding-bottom",
  "padding-top",
  "top",
]);

const KEYFRAME_SKIP = /^(?:animation|offset$|composite$)/u;

const ROTATE_ONLY: Readonly<RegExp> = /^(?:none|rotate[xyz]?\([^)]*\)|\s)*$/iu;

const HOVER_MEDIA = /(?:^|[\s(,])(?:any-)?(?:hover|pointer)\b/iu;
const REDUCED_MEDIA = /prefers-reduced-motion/iu;
const FORCED_MEDIA = /forced-colors|high-contrast/iu;
const SCHEME_MEDIA = /prefers-color-scheme/iu;

const SIMPLE = /^[.#]-?[_a-z][\w-]*$/iu;

const FAST =
  /^(?<base>[.#]-?[_a-zA-Z][\w-]*|[a-zA-Z][\w-]*)(?<pseudo>(?::[a-zA-Z-]+)*)$/u;

const SAFE_AREA = /(?:env|constant)\(\s*safe-area-inset/iu;

const IDENT = /^-?(?:[\w-]|\\.)+/u;

const SHEETS = new WeakMap<FlatSheet, SheetIndex>();
const SAFE_SHEETS = new WeakMap<FlatSheet, boolean>();
const DECLARES = new Map<RegExp, WeakMap<FlatSheet, boolean>>();
const CONDITIONS = new WeakMap<object, readonly Condition[]>();
const LAST = new WeakMap<StyleRoot, CssIndex>();
const VIEWS = new WeakMap<CssIndex, Map<string, CssView>>();
const INVALID = new Set<string>();
const EMPTY_SHEET: SheetIndex = {
  complete: false,
  entries: [],
  keyframes: new Map(),
};
const NO_CONDITIONS: readonly Condition[] = [];
const NO_STATES: ReadonlySet<State> = new Set();

const NO_MENTIONS: Mentions = {
  forced: false,
  hover: false,
  reduced: false,
  scheme: false,
};

const MENTIONS = new WeakMap<readonly Condition[], Mentions>();

const NO_PROPS: ReadonlyMap<string, string> = new Map();

const ANY_DECLARED: Declared = {
  animates: true,
  background: false,
  edges: false,
  props: NO_PROPS,
  style: null,
};

const VERSIONS = new WeakMap<Document, number>();

const KINDS = new Map<string, Kind>();

const ATTRIBUTE_MEMO_MAX = 4096;

const unescape = (text: string): string =>
  text.replace(
    /\\(?:(?<hex>[\da-f]{1,6})\s?|(?<char>.))/giu,
    (_all: string, hex: string | undefined, char: string | undefined) =>
      hex === undefined
        ? (char ?? "")
        : String.fromCodePoint(Number.parseInt(hex, 16))
  );

const identAt = (text: string, from: number): string =>
  IDENT.exec(text.slice(from))?.[0] ?? "";

const skipString = (text: string, from: number): number => {
  const quote = text[from];
  let index = from + 1;

  while (index < text.length && text[index] !== quote) {
    index += text[index] === "\\" ? 2 : 1;
  }

  return index + 1;
};

const skipBracket = (text: string, from: number): number => {
  let index = from + 1;

  while (index < text.length && text[index] !== "]") {
    if (text[index] === '"' || text[index] === "'") {
      index = skipString(text, index);
    } else {
      index += text[index] === "\\" ? 2 : 1;
    }
  }

  return index + 1;
};

const splitList = (selector: string): string[] => {
  if (!selector.includes(",")) {
    const single = selector.trim();

    return single === "" ? [] : [single];
  }

  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  let index = 0;

  while (index < selector.length) {
    const char = selector[index];

    if (char === "\\") {
      index += 2;
    } else if (char === '"' || char === "'") {
      index = skipString(selector, index);
    } else if (char === "[") {
      index = skipBracket(selector, index);
    } else {
      if (char === "(") {
        depth += 1;
      } else if (char === ")") {
        depth -= 1;
      } else if (char === "," && depth === 0) {
        parts.push(selector.slice(start, index).trim());
        start = index + 1;
      }

      index += 1;
    }
  }

  parts.push(selector.slice(start).trim());

  return parts.filter((part) => part !== "");
};

const splitCompounds = (selector: string): { comb: string; text: string }[] => {
  const out: { comb: string; text: string }[] = [];
  let depth = 0;
  let comb = "";
  let current = "";
  let index = 0;

  const close = (): void => {
    if (current !== "") {
      out.push({ comb: out.length === 0 ? "" : comb || " ", text: current });
      current = "";
      comb = "";
    }
  };

  while (index < selector.length) {
    const char = selector[index] ?? "";

    if (char === "\\") {
      current += selector.slice(index, index + 2);
      index += 2;
    } else if (char === '"' || char === "'") {
      const end = skipString(selector, index);

      current += selector.slice(index, end);
      index = end;
    } else if (char === "[") {
      const end = skipBracket(selector, index);

      current += selector.slice(index, end);
      index = end;
    } else if (depth === 0 && /[\s>+~]/u.test(char)) {
      close();

      if (char !== " " && !/\s/u.test(char)) {
        comb = char;
      }

      index += 1;
    } else {
      if (char === "(") {
        depth += 1;
      } else if (char === ")") {
        depth -= 1;
      }

      current += char;
      index += 1;
    }
  }

  close();

  return out;
};

type Scan = { found: Compound; stack: string[]; out: string };

const readPseudo = (text: string, index: number, scan: Scan): number => {
  const { found, stack } = scan;
  const element = text[index + 1] === ":";
  const start = index + (element ? 2 : 1);
  const name = identAt(text, start).toLowerCase();
  const end = start + name.length;
  const top = stack.length === 0;
  const state = STATES.get(name);

  if (text[end] === "(") {
    found.bad ||= element && top;
    stack.push(name);
    scan.out += text.slice(index, end + 1);

    return end + 1;
  }

  if (!element && state !== undefined) {
    if (stack.every((fn) => TRANSPARENT_FUNCTIONS.has(fn))) {
      found.states.add(state);
    } else {
      found.complex = true;
      scan.out += text.slice(index, end);
    }
  } else if (PSEUDO_ELEMENTS.has(name) && top) {
    found.pseudo = name === "after" ? "after" : "before";
  } else if ((element || LEGACY_PSEUDO.has(name)) && top) {
    found.bad = true;
  } else {
    scan.out += text.slice(index, end);
  }

  return end;
};

const stepCompound = (text: string, index: number, scan: Scan): number => {
  const char = text[index] ?? "";

  if (char === "\\") {
    scan.out += text.slice(index, index + 2);

    return index + 2;
  }

  if (char === '"' || char === "'" || char === "[") {
    const end =
      char === "[" ? skipBracket(text, index) : skipString(text, index);

    scan.out += text.slice(index, end);

    return end;
  }

  if (char === ":") {
    return readPseudo(text, index, scan);
  }

  if (char === ")") {
    scan.stack.pop();
  } else if (char === "(") {
    scan.stack.push("");
  }

  scan.out += char;

  return index + 1;
};

const stripCompound = (comb: string, text: string): Compound => {
  const scan: Scan = {
    found: {
      bad: false,
      comb,
      complex: false,
      pseudo: "",
      states: new Set(),
      text: "",
    },
    out: "",
    stack: [],
  };
  let index = 0;

  while (index < text.length) {
    index = stepCompound(text, index, scan);
  }

  scan.found.text = scan.out === "" ? "*" : scan.out;

  return scan.found;
};

const keyOf = (compound: string): string => {
  let tag = "";
  let cls = "";
  let index = 0;
  let depth = 0;

  if (/^[a-z]/iu.test(compound)) {
    tag = identAt(compound, 0).toLowerCase();
    index = tag.length;

    if (compound[index] === "|") {
      tag = "";
    }
  } else if (hasPrefix(compound, "*|") || hasPrefix(compound, "|")) {
    return "*";
  }

  while (index < compound.length) {
    const char = compound[index] ?? "";

    if (char === "\\") {
      index += 2;
    } else if (char === "[") {
      index = skipBracket(compound, index);
    } else if (char === "(") {
      depth += 1;
      index += 1;
    } else if (char === ")") {
      depth -= 1;
      index += 1;
    } else if (depth === 0 && (char === "#" || char === ".")) {
      const name = identAt(compound, index + 1);

      if (char === "#" && name !== "") {
        return `#${unescape(name)}`;
      }

      if (cls === "" && name !== "") {
        cls = `.${unescape(name)}`;
      }

      index += 1 + name.length;
    } else {
      index += 1;
    }
  }

  return cls || tag || "*";
};

const join = (parts: readonly Compound[]): string =>
  parts.map((part) => `${part.comb}${part.text}`).join("");

const mentionsOf = (conditions: readonly Condition[]): Mentions => {
  if (conditions.length === 0) {
    return NO_MENTIONS;
  }

  const known = MENTIONS.get(conditions);

  if (known) {
    return known;
  }

  const texts = conditions.map((condition) => condition.text);
  const any = (pattern: RegExp): boolean =>
    texts.some((text) => pattern.test(text));

  const value = {
    forced: any(FORCED_MEDIA),
    hover: any(HOVER_MEDIA),
    reduced: any(REDUCED_MEDIA),
    scheme: any(SCHEME_MEDIA),
  };

  MENTIONS.set(conditions, value);

  return value;
};

const sheetConditions = (sheet: CSSStyleSheet | null): readonly Condition[] => {
  if (sheet === null) {
    return NO_CONDITIONS;
  }

  const known = CONDITIONS.get(sheet);

  if (known) {
    return known;
  }

  const owner = sheet.ownerRule;
  const outer = owner ? sheetConditions(owner.parentStyleSheet) : NO_CONDITIONS;
  const media = sheet.media.mediaText.trim();
  const own: Condition[] = [];

  if (media !== "" && media.toLowerCase() !== "all") {
    own.push({ kind: "media", text: media });
  }

  const supports = owner instanceof CSSImportRule ? owner.supportsText : null;

  if (supports !== null && supports !== "") {
    own.push({ kind: "supports", text: supports });
  }

  const value = own.length === 0 ? outer : [...outer, ...own];

  CONDITIONS.set(sheet, value);

  return value;
};

const ownCondition = (rule: CSSRule): Condition | null => {
  if (rule instanceof CSSMediaRule) {
    const text = rule.media.mediaText.trim();

    return text === "" || text.toLowerCase() === "all"
      ? null
      : { kind: "media", text };
  }

  if (rule instanceof CSSSupportsRule) {
    return { kind: "supports", text: rule.conditionText };
  }

  if (rule instanceof CSSStyleRule || rule instanceof CSSLayerBlockRule) {
    return null;
  }

  if ("style" in rule && !("cssRules" in rule)) {
    return null;
  }

  return {
    kind: "other",
    text: rule.cssText.slice(0, rule.cssText.indexOf("{")),
  };
};

const conditionsOf = (rule: CSSRule | null): readonly Condition[] => {
  if (rule === null) {
    return NO_CONDITIONS;
  }

  if (rule instanceof CSSStyleRule) {
    return rule.parentRule
      ? conditionsOf(rule.parentRule)
      : sheetConditions(rule.parentStyleSheet);
  }

  const known = CONDITIONS.get(rule);

  if (known) {
    return known;
  }

  const outer = rule.parentRule
    ? conditionsOf(rule.parentRule)
    : sheetConditions(rule.parentStyleSheet);
  const own = ownCondition(rule);
  const value = own === null ? outer : [...outer, own];

  CONDITIONS.set(rule, value);

  return value;
};

const kindOf = (name: string): Kind => {
  const known = KINDS.get(name);

  if (known !== undefined) {
    return known;
  }

  const named = NAMED_ONLY.test(name);
  const kind: Kind = {
    animates: named && ANIMATES.test(name),
    background: named && BACKGROUND.test(name),
    edge: EDGES.has(name),
    state: !named && STATE_WATCHED.has(name),
    valued: !named && (NARROW.has(name) || hasPrefix(name, "outline")),
  };

  KINDS.set(name, kind);

  return kind;
};

const declaredOf = (
  style: CSSStyleDeclaration,
  names: readonly string[],
  stated: boolean
): Declared => {
  let props: Map<string, string> | null = null;
  let animates = false;
  let background = false;
  let edges = false;

  for (const name of names) {
    const kind = kindOf(name);

    animates ||= kind.animates;
    background ||= kind.background;
    edges ||= kind.edge;

    if (kind.valued || (stated && kind.state)) {
      props ??= new Map();
      props.set(name, style.getPropertyValue(name).trim());
    }
  }

  return { animates, background, edges, props: props ?? NO_PROPS, style };
};

const declaredValue = (entry: CssEntry, name: string): string | undefined => {
  const { style } = entry;

  if (style === null) {
    return undefined;
  }

  for (let index = 0; index < style.length; index += 1) {
    if (style.item(index) === name) {
      return style.getPropertyValue(name).trim();
    }
  }

  return undefined;
};

const declares = (name: string): boolean =>
  NARROW.has(name) ||
  STATE_WATCHED.has(name) ||
  EDGES.has(name) ||
  DECLARED_EXTRA.has(name) ||
  DECLARED_PREFIXES.some((prefix) => hasPrefix(name, prefix));

const valueMatches = (style: CSSStyleDeclaration, pattern: RegExp): boolean => {
  for (let index = 0; index < style.length; index += 1) {
    const name = style.item(index);

    if (declares(name) && pattern.test(style.getPropertyValue(name).trim())) {
      return true;
    }
  }

  return false;
};

const empty = (declared: Declared, mentions: Mentions): boolean =>
  declared.props.size === 0 &&
  !declared.background &&
  !declared.animates &&
  !declared.edges &&
  !mentions.reduced &&
  !mentions.forced;

const fastStates = (pseudo: string): Set<State> | null => {
  const states = new Set<State>();

  for (const name of pseudo.split(":")) {
    if (name !== "") {
      const state = STATES.get(name.toLowerCase());

      if (state === undefined) {
        return null;
      }

      states.add(state);
    }
  }

  return states;
};

const fastEntry = (
  selector: string,
  declared: Declared,
  conditions: readonly Condition[],
  mentions: Mentions
): CssEntry | null | undefined => {
  const groups = FAST.exec(selector)?.groups;
  const base = groups?.base ?? "";
  const states = groups ? fastStates(groups.pseudo ?? "") : null;

  if (states === null) {
    return undefined;
  }

  if (states.size === 0 && empty(declared, mentions)) {
    return null;
  }

  const key =
    hasPrefix(base, ".") || hasPrefix(base, "#") ? base : base.toLowerCase();
  const stated = states.size > 0;

  return {
    animates: declared.animates,
    background: declared.background,
    conditions,
    edges: declared.edges,
    key,
    mentions,
    props: declared.props,
    pseudo: "",
    rest: "",
    selector,
    simple: SIMPLE.test(base),
    states,
    style: declared.style,
    subject: base,
    trigger: stated ? base : null,
    triggerKey: stated ? key : "",
    triggerStates: stated ? states : NO_STATES,
  };
};

const entryOf = (
  selector: string,
  declared: Declared,
  conditions: readonly Condition[],
  mentions: Mentions
): CssEntry | null => {
  const fast = fastEntry(selector, declared, conditions, mentions);

  if (fast !== undefined) {
    return fast;
  }

  const compounds = splitCompounds(selector).map((part) =>
    stripCompound(part.comb, part.text)
  );

  if (compounds.length === 0 || compounds.some((part) => part.bad)) {
    return null;
  }

  const last = compounds.at(-1);

  if (!last || compounds.slice(0, -1).some((part) => part.pseudo !== "")) {
    return null;
  }

  const complex = compounds.some((part) => part.complex);
  const states = new Set(compounds.flatMap((part) => [...part.states]));
  const at = compounds.findLastIndex((part) => part.states.size > 0);
  const triggerPart = at === -1 ? null : compounds[at];

  if (states.size === 0 && empty(declared, mentions)) {
    return null;
  }

  return {
    animates: declared.animates,
    background: declared.background,
    conditions,
    edges: declared.edges,
    key: keyOf(last.text),
    mentions,
    props: declared.props,
    pseudo: last.pseudo,
    rest: at === -1 ? "" : join(compounds.slice(at + 1)),
    selector,
    simple: !complex && compounds.length === 1 && SIMPLE.test(last.text),
    states,
    style: declared.style,
    subject: complex ? null : join(compounds),
    trigger: complex || at === -1 ? null : join(compounds.slice(0, at + 1)),
    triggerKey: triggerPart ? keyOf(triggerPart.text) : "",
    triggerStates: triggerPart?.states ?? NO_STATES,
  };
};

const FRAME_EDGES = /^(?:0|100)%$/u;

const keyframesOf = (rule: CSSKeyframesRule): Keyframes => {
  const props = new Set<string>();
  const edges = new Set<string>();
  let fades: number[] | null = [];
  let rotateOnly = true;

  for (const frame of rule.cssRules) {
    if (frame instanceof CSSKeyframeRule) {
      const opacity = frame.style.getPropertyValue("opacity");

      if (frame.style.getPropertyValue("animation-timing-function") !== "") {
        fades = null;
      } else if (opacity !== "") {
        const value = Number(opacity);

        fades =
          Number.isFinite(value) && fades !== null ? [...fades, value] : null;

        for (const key of frame.keyText.split(",")) {
          if (FRAME_EDGES.test(key.trim())) {
            edges.add(key.trim());
          }
        }
      }

      for (let index = 0; index < frame.style.length; index += 1) {
        const name = frame.style.item(index);

        if (!KEYFRAME_SKIP.test(name)) {
          props.add(name);

          const value = frame.style.getPropertyValue(name);

          if (!(
            name === "rotate" ||
            (name === "transform" && ROTATE_ONLY.test(value))
          )) {
            rotateOnly = false;
          }
        }
      }
    }
  }

  return {
    before: null,
    conditions: rule.parentRule
      ? conditionsOf(rule.parentRule)
      : sheetConditions(rule.parentStyleSheet),
    ends: edges.size === 2,
    fades,
    props,
    rotateOnly: rotateOnly && props.size > 0,
  };
};

const stacked = (frames: Keyframes, below: Keyframes | undefined): Keyframes =>
  below === undefined
    ? frames
    : {
        ...frames,
        before: frames.before === null ? below : stacked(frames.before, below),
      };

const sheetSteps = function* sheetSteps(
  flat: FlatSheet
): Generator<undefined, SheetIndex, undefined> {
  const known = SHEETS.get(flat);

  if (known !== undefined) {
    return known;
  }

  const entries: CssEntry[] = [];
  const keyframes = new Map<string, Keyframes>();
  let seen = 0;

  for (const rule of flat.keyframes) {
    keyframes.set(
      rule.name,
      stacked(keyframesOf(rule), keyframes.get(rule.name))
    );

    yield;
  }

  for (const { names, selector, style } of flat.items) {
    const stated = selector.includes(":");
    const declared = declaredOf(style, names, stated);
    const conditions = conditionsOf(style.parentRule);
    const mentions = mentionsOf(conditions);

    seen += 1;

    if (seen % FLAT_STEP === 0) {
      yield;
    }

    if (stated || !empty(declared, mentions)) {
      for (const single of splitList(selector)) {
        const entry = entryOf(single, declared, conditions, mentions);

        if (entry) {
          entries.push(entry);
        }
      }
    }
  }

  const value = { complete: !flat.unreadable, entries, keyframes };

  SHEETS.set(flat, value);

  return value;
};

const partSteps = function* partSteps(
  sheet: CSSStyleSheet
): Generator<undefined, SheetIndex | null, undefined> {
  const flat = yield* flatSheetSteps(sheet);

  return flat === null ? null : yield* sheetSteps(flat);
};

const indexed = (selector: string): boolean =>
  splitList(selector).some(
    (single) =>
      entryOf(single, ANY_DECLARED, NO_CONDITIONS, NO_MENTIONS) !== null
  );

const sheetDeclares = (sheet: CSSStyleSheet, pattern: RegExp): boolean => {
  const flat = flatSheet(sheet);

  if (flat === null) {
    return false;
  }

  let memo = DECLARES.get(pattern);

  if (!memo) {
    memo = new WeakMap();
    DECLARES.set(pattern, memo);
  }

  return derived(memo, flat, () =>
    flat.items.some(
      ({ selector, style }) =>
        pattern.test(style.cssText) &&
        valueMatches(style, pattern) &&
        indexed(selector)
    )
  );
};

const declaresMatching = (index: CssIndex, pattern: RegExp): boolean =>
  index.sheets.some((sheet) => sheetDeclares(sheet, pattern));

const sheetSafeArea = (sheet: CSSStyleSheet): boolean => {
  const flat = flatSheet(sheet);

  if (flat === null) {
    return false;
  }

  return derived(SAFE_SHEETS, flat, () =>
    flat.items.some(({ style }) => SAFE_AREA.test(style.cssText))
  );
};

const shadowSheets = (root: ShadowRoot): StyleSheet[] => {
  try {
    return sheetsInside(root);
  } catch {
    return [];
  }
};

const sheetsOf = (root: StyleRoot): CSSStyleSheet[] => {
  const listed = isDocumentNode(root)
    ? [...DOC.styleSheets(root), ...DOC.adoptedStyleSheets(root)]
    : shadowSheets(root);

  return listed.filter(
    (sheet): sheet is CSSStyleSheet =>
      sheet instanceof CSSStyleSheet && !sheet.disabled
  );
};

const LINK_SELECTOR = 'link[rel~="stylesheet" i]:not([rel~="alternate" i])';

const linksPending = (root: StyleRoot): boolean => {
  const links = isDocumentNode(root)
    ? DOC.querySelectorAll<HTMLLinkElement>(root, LINK_SELECTOR)
    : root.querySelectorAll<HTMLLinkElement>(LINK_SELECTOR);

  for (const link of links) {
    if (link.sheet === null && !link.disabled) {
      return true;
    }
  }

  return false;
};

const sameList = <T>(a: readonly T[], b: readonly T[]): boolean =>
  a.length === b.length && a.every((item, index) => item === b[index]);

const buildIndex = (root: StyleRoot): CssIndex => {
  const sheets = sheetsOf(root);
  const previous = LAST.get(root);
  let complete = !linksPending(root) || previous?.complete === true;
  const parts = sheets.map((sheet) => {
    const part = drain(partSteps(sheet));

    if (part === null) {
      complete = false;

      return EMPTY_SHEET;
    }

    complete &&= part.complete;

    return part;
  });

  if (
    previous &&
    previous.complete === complete &&
    sameList(previous.sheets, sheets) &&
    sameList(previous.parts, parts)
  ) {
    return previous;
  }

  const doc = isDocumentNode(root) ? root : root.ownerDocument;

  if (previous) {
    VERSIONS.set(doc, (VERSIONS.get(doc) ?? 0) + 1);
  }

  const keyframes = new Map<string, Keyframes>();

  for (const part of parts) {
    for (const [name, frames] of part.keyframes) {
      keyframes.set(name, stacked(frames, keyframes.get(name)));
    }
  }

  const safe = { known: false, value: false };
  const index: CssIndex = {
    complete,
    entries: parts.flatMap((part) => part.entries),
    keyframes,
    parts,
    get safeArea() {
      if (!safe.known) {
        safe.known = true;
        safe.value = sheets.some(sheetSafeArea);
      }

      return safe.value;
    },
    sheets,
    version: VERSIONS.get(doc) ?? 0,
  };

  LAST.set(root, index);

  return index;
};

const styleRootOf = (el: Element): StyleRoot => {
  const root = el.getRootNode();

  if (root === el.ownerDocument) {
    return el.ownerDocument;
  }

  if (isDocumentNode(root)) {
    return root;
  }

  const living = livingRoot(root);

  return living instanceof ShadowRoot ? living : el.ownerDocument;
};

type IndexMemo = {
  root: StyleRoot | null;
  index: CssIndex | null;
  all: Map<StyleRoot, CssIndex>;
};

const cssIndexOf = (el: Element, ctx: RuleContext): CssIndex => {
  const root = styleRootOf(el);
  const memo = ctx.pass("css-index", (): IndexMemo => ({
    all: new Map(),
    index: null,
    root: null,
  }));

  if (memo.root === root && memo.index !== null) {
    return memo.index;
  }

  const index = memo.all.get(root) ?? buildIndex(root);

  memo.all.set(root, index);
  memo.root = root;
  memo.index = index;

  return index;
};

const documentIndexOf = (el: Element, ctx: RuleContext): CssIndex =>
  cssIndexOf(DOC.documentElement(el.ownerDocument), ctx);

const prepareCss = function* prepareCss(
  ctx: RuleContext
): Generator<undefined, () => void, undefined> {
  for (const sheet of sheetsOf(ctx.doc)) {
    yield* partSteps(sheet);
  }

  return () => {
    documentIndexOf(DOC.documentElement(ctx.doc), ctx);
  };
};

const push = (
  map: Map<string, CssEntry[]>,
  key: string,
  entry: CssEntry
): void => {
  const list = map.get(key);

  if (list) {
    list.push(entry);
  } else {
    map.set(key, [entry]);
  }
};

const viewOf = (
  index: CssIndex,
  name: string,
  keep: (entry: CssEntry) => boolean
): CssView => {
  let views = VIEWS.get(index);

  if (!views) {
    views = new Map();
    VIEWS.set(index, views);
  }

  const known = views.get(name);

  if (known) {
    return known;
  }

  const byKey = new Map<string, CssEntry[]>();
  const byTrigger = new Map<string, CssEntry[]>();
  let size = 0;
  let simple = true;

  for (const entry of index.entries) {
    if (keep(entry)) {
      size += 1;
      simple &&= entry.simple;
      push(byKey, entry.key, entry);

      if (entry.trigger !== null) {
        push(byTrigger, entry.triggerKey, entry);
      }
    }
  }

  const view: CssView = {
    byAttributes: simple && size > 0 ? new Map() : null,
    byKey,
    byTrigger,
    size,
  };

  views.set(name, view);

  return view;
};

const localNameOf = (el: Element): string => {
  const name: unknown = Reflect.get(Element.prototype, "localName", el);

  return typeof name === "string" ? name : "";
};

const keysOf = (el: Element): string[] => {
  const keys = ["*", localNameOf(el).toLowerCase()];
  const id = attrOf(el, "id");
  const classes = attrOf(el, "class");

  if (id !== null && id !== "") {
    keys.push(`#${id}`);
  }

  if (classes !== null) {
    for (const name of classes.split(/\s+/u)) {
      const key = `.${name}`;

      if (name !== "" && !keys.includes(key)) {
        keys.push(key);
      }
    }
  }

  return keys;
};

const safeMatches = (el: Element, selector: string): boolean | null => {
  if (INVALID.has(selector)) {
    return null;
  }

  try {
    return matchesOf(el, selector);
  } catch {
    INVALID.add(selector);

    return null;
  }
};

const matchOf = (el: Element, selector: string | null): boolean | null =>
  selector === null ? null : safeMatches(el, selector);

const collect = (
  el: Element,
  map: ReadonlyMap<string, readonly CssEntry[]>,
  pick: (entry: CssEntry) => string | null,
  direct: boolean
): Lookup => {
  const hits: CssEntry[] = [];
  const unsure: CssEntry[] = [];

  if (map.size === 0) {
    return { hits, unsure };
  }

  for (const key of keysOf(el)) {
    for (const entry of map.get(key) ?? []) {
      const result = direct && entry.simple ? true : matchOf(el, pick(entry));

      if (result === null) {
        unsure.push(entry);
      } else if (result) {
        hits.push(entry);
      }
    }
  }

  return { hits, unsure };
};

const subjectOf = (entry: CssEntry): string | null => entry.subject;

const matchingIn = (el: Element, view: CssView): Lookup => {
  const memo = view.byAttributes;

  if (memo === null) {
    return collect(el, view.byKey, subjectOf, true);
  }

  const id = attrOf(el, "id") ?? "";
  const signature = `${String(id.length)}:${id}${attrOf(el, "class") ?? ""}`;
  const known = memo.get(signature);

  if (known) {
    return known;
  }

  const lookup = collect(el, view.byKey, subjectOf, true);

  if (memo.size >= ATTRIBUTE_MEMO_MAX) {
    memo.clear();
  }

  memo.set(signature, lookup);

  return lookup;
};

const triggeredIn = (el: Element, view: CssView): readonly CssEntry[] =>
  collect(el, view.byTrigger, (entry) => entry.trigger, false).hits;

const subjectMatches = (el: Element, entry: CssEntry): boolean =>
  entry.subject !== null && safeMatches(el, entry.subject) === true;

const holds = (condition: Condition, ctx: RuleContext): boolean => {
  if (condition.kind === "other") {
    return false;
  }

  const memo = ctx.pass(
    "css-index:conditions",
    () => new Map<string, boolean>()
  );
  const key = `${condition.kind}:${condition.text}`;
  const known = memo.get(key);

  if (known !== undefined) {
    return known;
  }

  let value = false;

  try {
    value =
      condition.kind === "media"
        ? ctx.win.matchMedia(condition.text).matches
        : CSS.supports(condition.text);
  } catch {
    value = false;
  }

  memo.set(key, value);

  return value;
};

const conditionsHold = (entry: CssEntry, ctx: RuleContext): boolean =>
  entry.conditions.every((condition) => holds(condition, ctx));

const keyframesIn = (
  index: CssIndex,
  name: string,
  ctx: RuleContext
): Keyframes | undefined => {
  for (
    let frames = index.keyframes.get(name) ?? null;
    frames !== null;
    frames = frames.before
  ) {
    if (frames.conditions.every((condition) => holds(condition, ctx))) {
      return frames;
    }
  }

  return undefined;
};

const STRUCTURAL = /:(?:first|last|only|nth)-|:empty\b/iu;

const ANYWHERE = { key: "*", text: "*" };

const subjectText = (single: string): { key: string; text: string } | null => {
  const compounds = splitCompounds(single).map((part) =>
    stripCompound(part.comb, part.text)
  );
  const last = compounds.at(-1);

  if (last === undefined) {
    return ANYWHERE;
  }

  if (compounds.some((part) => part.bad || part.pseudo !== "")) {
    return null;
  }

  const text = join(compounds);

  return { key: keyOf(last.text), text: STRUCTURAL.test(text) ? "*" : text };
};

const LITERAL = /\\.|\[(?:"[^"]*"|'[^']*'|[^\]"'])*\]/gu;

const FIXED_PSEUDO =
  /:(?:(?:first|last|only)-(?:child|of-type)|nth-(?:last-)?(?:child|of-type)|empty|has|is|not|where)(?![\w-])/giu;

const BY_ID = /(?<!\\)#|\[\s*id\b/iu;

type Subject = {
  conditions: readonly Condition[];
  exact: boolean;
  roots: readonly string[];
  style: CSSStyleDeclaration;
  text: string;
};

type Matched = { style: CSSStyleDeclaration; exact: boolean };

const DYNAMIC = /[:&]/u;

const readable = (single: string): boolean =>
  !DYNAMIC.test(single.replace(LITERAL, "").replace(FIXED_PSEUDO, ""));

const rootsOf = (scope: Scope | null): string[] => {
  const roots: string[] = [];

  for (let at = scope; at !== null; at = at.outer) {
    const start: unknown = "start" in at.rule ? at.rule.start : null;

    if (typeof start === "string" && readable(start)) {
      roots.push(start);
    }
  }

  return roots;
};

const outsideOf = (el: Element, root: string): boolean => {
  for (let at: Element | null = el; at !== null; at = parentOf(at)) {
    if (safeMatches(at, root) !== false) {
      return false;
    }
  }

  return true;
};

const subjectsOf = (
  flat: FlatSheet,
  names: ReadonlyMap<string, RegExp>
): ReadonlyMap<string, readonly Subject[]> => {
  const byKey = new Map<string, Subject[]>();

  for (const item of flat.items) {
    if (
      item.names.some(
        (name) =>
          names.get(name)?.test(item.style.getPropertyValue(name).trim()) ===
          true
      )
    ) {
      const conditions = conditionsOf(item.style.parentRule);
      const roots = rootsOf(item.scope);

      for (const single of splitList(item.selector)) {
        const subject = subjectText(single);

        if (subject !== null) {
          const whole = readable(single);
          const entry = {
            conditions,
            exact:
              whole &&
              !BY_ID.test(single) &&
              conditions.every((condition) => condition.kind !== "other"),
            roots,
            style: item.style,
            text: whole ? single : subject.text,
          };
          const list = byKey.get(subject.key);

          if (list) {
            list.push(entry);
          } else {
            byKey.set(subject.key, [entry]);
          }
        }
      }
    }
  }

  return byKey;
};

const SUBJECTS = new WeakMap<
  ReadonlyMap<string, RegExp>,
  WeakMap<FlatSheet, ReadonlyMap<string, readonly Subject[]>>
>();

const rulesFound = (
  el: Element,
  names: ReadonlyMap<string, RegExp>,
  ctx: RuleContext,
  as: Element,
  whole: boolean
): { blind: boolean; found: Matched[] } => {
  let memo = SUBJECTS.get(names);

  if (!memo) {
    memo = new WeakMap();
    SUBJECTS.set(names, memo);
  }

  const keys = keysOf(as);
  const found: Matched[] = [];
  let blind = false;

  for (const sheet of cssIndexOf(el, ctx).sheets) {
    const flat = flatSheet(sheet);

    blind ||= flat === null || flat.unreadable;

    if (blind && whole) {
      return { blind, found };
    }

    if (flat === null) {
      continue;
    }

    const subjects = derived(memo, flat, () => subjectsOf(flat, names));

    for (const key of keys) {
      for (const subject of subjects.get(key) ?? []) {
        const hit =
          subject.conditions.every(
            (condition) => condition.kind === "other" || holds(condition, ctx)
          ) &&
          !subject.roots.some((root) => outsideOf(as, root)) &&
          safeMatches(as, subject.text);

        if (hit !== false) {
          found.push({
            exact: subject.exact && hit === true,
            style: subject.style,
          });
        }
      }
    }
  }

  return { blind, found };
};

const rulesMatching = (
  el: Element,
  names: ReadonlyMap<string, RegExp>,
  ctx: RuleContext,
  as: Element = el
): Matched[] | null => {
  const { blind, found } = rulesFound(el, names, ctx, as, true);

  return blind ? null : found;
};

const readableRules = (
  el: Element,
  names: ReadonlyMap<string, RegExp>,
  ctx: RuleContext
): { blind: boolean; found: Matched[] } =>
  rulesFound(el, names, ctx, el, false);

const sizesOf = (sheets: readonly StyleSheet[]): number[] =>
  sheets.map((sheet) =>
    sheet instanceof CSSStyleSheet ? (sheetRules(sheet)?.length ?? -1) : -1
  );

const cssWatcher = (): ((doc: Document) => boolean) => {
  const stamps = new WeakMap<
    Document,
    { sheets: StyleSheet[]; sizes: number[] }
  >();

  return (doc) => {
    const sheets = [...DOC.styleSheets(doc), ...DOC.adoptedStyleSheets(doc)];
    const sizes = sizesOf(sheets);
    const previous = stamps.get(doc);

    stamps.set(doc, { sheets, sizes });

    return (
      previous !== undefined &&
      !(sameList(previous.sheets, sheets) && sameList(previous.sizes, sizes))
    );
  };
};

const cssVersion = (doc: Document): number => VERSIONS.get(doc) ?? 0;

export type { CssEntry, CssIndex, CssView, Keyframes, Matched, State };
export {
  conditionsHold,
  cssIndexOf,
  cssVersion,
  cssWatcher,
  declaredValue,
  declaresMatching,
  documentIndexOf,
  keyframesIn,
  matchingIn,
  readableRules,
  rulesMatching,
  prepareCss,
  safeMatches,
  subjectMatches,
  triggeredIn,
  viewOf,
};
