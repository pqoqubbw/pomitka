import type { RuleContext } from "../types";
import { hasPrefix } from "./affix";
import { derived, flatSheet } from "./css-rules";
import type { FlatSheet, Scope } from "./css-rules";
import { DOC } from "./doc";
import { tagOf } from "./dom";
import { attrOf, matchesOf, slotOf } from "./el";
import { indexIn } from "./epoch";

type Candidate = {
  style: CSSStyleDeclaration;
  selector: string;
  media: readonly string[];
};

type Hosts = { keys: Map<string, string>; ids: boolean; classes: boolean };

const BOX_PSEUDO = /:(?:before|after)\b/iu;

const PSEUDO_NAME = /^::?(?:before|after)(?![\w-])/iu;

const IDENT = /^-?(?:[\w-]|\P{ASCII}|\\(?:[\da-f]{1,6}\s?|[^\n\da-f]))+/iu;

const HEX_GAP = /\\[\da-f]{1,6}\s/giu;

const ESCAPE = /\\(?:(?<hex>[\da-f]{1,6})\s?|(?<char>[^\n]))/giu;

const LAST_CODE = 0x10_ff_ff;

const SURROGATES = [0xd8_00, 0xdf_ff] as const;

const COMBINATOR = /[\s>+~]/u;

const SCOPED = /:scope(?![\w-])|&/giu;

const GROUPED = /["'([]/u;

const UNKEYED = /\|/u;

const SPACES = /\s+/u;

const QUIET_CONTENT = new Set(["", "none", "normal", "initial", "unset"]);

const CLOSE: Readonly<Record<string, string>> = {
  '"': '"',
  "'": "'",
  "(": ")",
  "[": "]",
};

const ANY = "*";

const ALL = null;

const CANDIDATES = new WeakMap<FlatSheet, Candidate[] | null>();

const MEDIA = new WeakMap<Scope, readonly string[]>();

const NO_MEDIA: readonly string[] = [];

const withMedia = (media: readonly string[], text: string): string[] =>
  text === "" ? [...media] : [...media, text];

const mediaOf = (scope: Scope | null): readonly string[] => {
  if (scope === null) {
    return NO_MEDIA;
  }

  const known = MEDIA.get(scope);

  if (known !== undefined) {
    return known;
  }

  const outer = mediaOf(scope.outer);
  const { rule } = scope;
  const value =
    rule instanceof CSSImportRule || rule instanceof CSSMediaRule
      ? withMedia(outer, rule.media.mediaText)
      : outer;

  MEDIA.set(scope, value);

  return value;
};

const candidatesOf = (sheet: CSSStyleSheet): Candidate[] | null => {
  const flat = flatSheet(sheet);

  return flat === null
    ? ALL
    : derived(CANDIDATES, flat, () => {
        if (flat.unreadable) {
          return ALL;
        }

        const out: Candidate[] = [];

        for (const { scope, selector, style } of flat.items) {
          if (BOX_PSEUDO.test(selector)) {
            out.push({ media: mediaOf(scope), selector, style });
          }
        }

        return out;
      });
};

const endOf = (text: string, from: number, close: string): number => {
  let depth = 0;

  for (let index = from; index < text.length; index += 1) {
    const char = text[index] ?? "";
    const quoted = close === '"' || close === "'";

    if (char === "\\") {
      index += 1;
    } else if (quoted || char === close) {
      if (char === close && (quoted || depth === 0)) {
        return index;
      }

      depth -= Number(char === close);
    } else if (char === '"' || char === "'") {
      index = endOf(text, index + 1, char);
    } else {
      depth += Number(char === "(" || char === "[");
      depth -= Number(char === ")" || char === "]");
    }
  }

  return text.length;
};

const eachTop = (
  text: string,
  visit: (char: string, index: number) => boolean
): void => {
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index] ?? "";
    const close = CLOSE[char];

    if (char === "\\") {
      index += 1;
    } else if (close !== undefined) {
      index = endOf(text, index + 1, close);
    } else if (visit(char, index)) {
      return;
    }
  }
};

const unscoped = (host: string): string => {
  SCOPED.lastIndex = 0;

  if (!SCOPED.test(host)) {
    return host;
  }

  return GROUPED.test(host) ? ANY : host.replace(SCOPED, ":is(*)");
};

const hostsOf = (selector: string): string[] => {
  const hosts: string[] = [];
  let start = 0;
  let host: string | null = null;

  eachTop(`${selector},`, (char, index) => {
    if (char === ",") {
      if (host !== null) {
        hosts.push(host);
      }

      start = index + 1;
      host = null;
    } else if (
      host === null &&
      char === ":" &&
      PSEUDO_NAME.test(selector.slice(index, index + 9))
    ) {
      const raw = selector.slice(start, index);
      const trimmed = unscoped(raw.trim());

      host =
        trimmed === "" || trimmed === ANY
          ? ANY
          : `${trimmed}${COMBINATOR.test(raw.at(-1) ?? "") ? " *" : ""}`;
    }

    return false;
  });

  return hosts;
};

const codeOf = (hex: string): string => {
  const code = Number.parseInt(hex, 16);

  return code === 0 ||
    code > LAST_CODE ||
    (code >= SURROGATES[0] && code <= SURROGATES[1])
    ? "\uFFFD"
    : String.fromCodePoint(code);
};

const unescaped = (name: string): string =>
  name.replace(
    ESCAPE,
    (_escape: string, hex: string | undefined, char: string | undefined) =>
      hex === undefined ? (char ?? "") : codeOf(hex)
  );

const keyOf = (host: string, quirks: boolean): string => {
  let start = 0;

  eachTop(
    host.replace(HEX_GAP, (gap) => "_".repeat(gap.length)),
    (char, index) => {
      start = COMBINATOR.test(char) ? index + 1 : start;

      return false;
    }
  );

  const compound = host.slice(start);
  const tag = IDENT.exec(compound)?.[0];
  let key = tag === undefined ? ANY : unescaped(tag).toLowerCase();

  if (UNKEYED.test(compound)) {
    return ANY;
  }

  eachTop(compound, (char, index) => {
    const name = IDENT.exec(compound.slice(index + 1))?.[0];

    if (quirks || name === undefined || (char !== "#" && char !== ".")) {
      return false;
    }

    if (char === "#" || !hasPrefix(key, ".")) {
      key = `${char}${unescaped(name)}`;
    }

    return char === "#";
  });

  return key;
};

const KEYED = new WeakMap<Candidate, readonly (readonly [string, string])[]>();

const keyedOf = (
  candidate: Candidate,
  quirks: boolean
): readonly (readonly [string, string])[] => {
  const known = KEYED.get(candidate);

  if (known !== undefined) {
    return known;
  }

  const keyed = hostsOf(candidate.selector).map(
    (host) => [keyOf(host, quirks), host] as const
  );

  KEYED.set(candidate, keyed);

  return keyed;
};

const generates = (style: CSSStyleDeclaration): boolean => {
  const animation = style.getPropertyValue("animation-name").trim();

  return (
    !QUIET_CONTENT.has(style.getPropertyValue("content").trim()) ||
    (animation !== "" && animation !== "none")
  );
};

const FREE = /absolute|fixed|inherit|var\(|env\(/u;

const places = (style: CSSStyleDeclaration): boolean =>
  FREE.test(style.getPropertyValue("position")) ||
  style.getPropertyValue("all") !== "";

const PICTURE = /url\(|image-set\(|inherit|var\(|env\(/u;

const pictures = (style: CSSStyleDeclaration): boolean =>
  PICTURE.test(style.getPropertyValue("background")) ||
  PICTURE.test(style.getPropertyValue("background-image"));

const hostsIn = (
  doc: Document,
  test: (style: CSSStyleDeclaration) => boolean
): Hosts | null => {
  const lists = new Map([["q", new Set(["q"])]]);
  const quirks = DOC.compatMode(doc) === "BackCompat";
  const matched = new Map<string, boolean>();
  const applies = (media: readonly string[]): boolean =>
    media.every((text) => {
      const known = matched.get(text) ?? matchMedia(text).matches;

      matched.set(text, known);

      return known;
    });

  for (const sheet of [
    ...DOC.styleSheets(doc),
    ...DOC.adoptedStyleSheets(doc),
  ]) {
    if (!sheet.disabled && applies(withMedia([], sheet.media.mediaText))) {
      const candidates = candidatesOf(sheet);

      if (candidates === ALL) {
        return ALL;
      }

      for (const candidate of candidates) {
        const { media, style } = candidate;

        if (test(style) && applies(media)) {
          for (const [key, host] of keyedOf(candidate, quirks)) {
            const list = lists.get(key) ?? new Set();

            lists.set(key, list.add(host));
          }
        }
      }
    }
  }

  const keys = [...lists.keys()];

  return {
    classes: keys.some((key) => hasPrefix(key, ".")),
    ids: keys.some((key) => hasPrefix(key, "#")),
    keys: new Map([...lists].map(([key, list]) => [key, [...list].join(", ")])),
  };
};

const matchIn = (el: Element, key: string, hosts: Hosts): boolean => {
  const selector = hosts.keys.get(key);

  try {
    return selector !== undefined && matchesOf(el, selector);
  } catch {
    return true;
  }
};

const keysOf = (el: Element, hosts: Hosts): string[] => {
  const id = hosts.ids ? attrOf(el, "id") : null;
  const keys = [ANY, tagOf(el).toLowerCase()];

  if (id !== null && id !== "") {
    keys.push(`#${id}`);
  }

  const names = hosts.classes ? attrOf(el, "class") : null;

  for (const name of names === null ? [] : names.split(SPACES)) {
    if (name !== "") {
      keys.push(`.${name}`);
    }
  }

  return keys;
};

const hostedBy = (
  el: Element,
  ctx: RuleContext,
  name: string,
  test: (style: CSSStyleDeclaration) => boolean
): boolean => {
  const hosts = ctx.pass(name, () => hostsIn(document, test));

  return (
    hosts === ALL ||
    indexIn(
      name,
      el,
      () =>
        el.getRootNode() !== document ||
        slotOf(el) !== null ||
        tagOf(el).includes("-") ||
        ctx.shadowRootOf(el) !== null ||
        keysOf(el, hosts).some((key) => matchIn(el, key, hosts))
    )
  );
};

let spent: ReadonlySet<Element> = new Set();

const sparing = <T>(hosts: ReadonlySet<Element>, run: () => T): T => {
  const before = spent;

  spent = hosts;

  try {
    return run();
  } finally {
    spent = before;
  }
};

const isSpared = (el: Element): boolean => spent.has(el);

const mayHavePseudos = (el: Element, ctx: RuleContext): boolean =>
  !isSpared(el) && hostedBy(el, ctx, "pseudo:hosts", generates);

const mayPlacePseudos = (el: Element, ctx: RuleContext): boolean =>
  hostedBy(el, ctx, "pseudo:placed", places) && mayHavePseudos(el, ctx);

const mayPicturePseudos = (el: Element, ctx: RuleContext): boolean =>
  hostedBy(el, ctx, "pseudo:pictured", pictures) && mayHavePseudos(el, ctx);

export {
  isSpared,
  mayHavePseudos,
  mayPicturePseudos,
  mayPlacePseudos,
  sparing,
};
