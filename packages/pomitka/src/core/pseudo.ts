import type { RuleContext } from "../types";
import {
  hasStyle,
  isGrouping,
  memoSheet,
  nestedSelector,
  sheetRules,
} from "./css-rules";
import type { SheetMemo } from "./css-rules";
import { DOC } from "./doc";
import { tagOf } from "./dom";
import { attrOf, matchesOf, slotOf } from "./el";
import { inEpoch, indexIn } from "./epoch";

type Candidate = {
  style: CSSStyleDeclaration;
  selector: string;
  media: readonly string[];
};

type Hosts = { keys: Map<string, string>; ids: boolean; classes: boolean };

const BOX_PSEUDO = /:(?:before|after)\b/iu;

const PSEUDO_NAME = /^::?(?:before|after)(?![\w-])/iu;

const IDENT = /^-?(?:[\w-]|\P{ASCII})+/u;

const COMBINATOR = /[\s>+~]/u;

const SCOPED = /:scope(?![\w-])|&/giu;

const GROUPED = /["'([]/u;

const UNKEYED = /[\\|]/u;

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

const CANDIDATES: SheetMemo<Candidate[] | null> = new WeakMap();

const withMedia = (media: readonly string[], text: string): string[] =>
  text === "" ? [...media] : [...media, text];

const collect = (
  rules: CSSRuleList,
  out: Candidate[],
  parent: string | null,
  media: readonly string[]
): boolean => {
  for (const rule of rules) {
    let selector = parent;
    let inner: CSSRuleList | null = isGrouping(rule) ? rule.cssRules : null;
    let next = media;

    if (rule instanceof CSSImportRule) {
      inner = rule.styleSheet ? sheetRules(rule.styleSheet) : null;
      next = withMedia(media, rule.media.mediaText);

      if (inner === null) {
        return false;
      }
    } else if (rule instanceof CSSStyleRule) {
      selector = nestedSelector(rule.selectorText, parent);
    } else if (rule instanceof CSSMediaRule) {
      next = withMedia(media, rule.media.mediaText);
    }

    if (
      selector !== null &&
      hasStyle(rule) &&
      (rule instanceof CSSStyleRule || !isGrouping(rule)) &&
      BOX_PSEUDO.test(selector)
    ) {
      out.push({ media, selector, style: rule.style });
    }

    if (inner !== null && !collect(inner, out, selector, next)) {
      return false;
    }
  }

  return true;
};

const candidatesOf = (sheet: CSSStyleSheet): Candidate[] | null => {
  const rules = sheetRules(sheet);

  return rules === null
    ? ALL
    : memoSheet(CANDIDATES, sheet, rules, () => {
        const out: Candidate[] = [];

        return collect(rules, out, null, []) ? out : ALL;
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

  return GROUPED.test(host) ? ANY : host.replaceAll(SCOPED, ":is(*)");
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

const keyOf = (host: string, quirks: boolean): string => {
  let start = 0;

  eachTop(host, (char, index) => {
    start = COMBINATOR.test(char) ? index + 1 : start;

    return false;
  });

  const compound = host.slice(start);
  let key = IDENT.exec(compound)?.[0]?.toLowerCase() ?? ANY;

  if (UNKEYED.test(compound)) {
    return ANY;
  }

  eachTop(compound, (char, index) => {
    const name = IDENT.exec(compound.slice(index + 1))?.[0];

    if (quirks || name === undefined || (char !== "#" && char !== ".")) {
      return false;
    }

    if (char === "#" || !key.startsWith(".")) {
      key = `${char}${name}`;
    }

    return char === "#";
  });

  return key;
};

const generates = (style: CSSStyleDeclaration): boolean => {
  const animation = style.getPropertyValue("animation-name").trim();

  return (
    !QUIET_CONTENT.has(style.getPropertyValue("content").trim()) ||
    (animation !== "" && animation !== "none")
  );
};

const hostsIn = (doc: Document): Hosts | null => {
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

      for (const { media, selector, style } of candidates) {
        if (generates(style) && applies(media)) {
          for (const host of hostsOf(selector)) {
            const key = keyOf(host, quirks);
            const list = lists.get(key) ?? new Set();

            lists.set(key, list.add(host));
          }
        }
      }
    }
  }

  const keys = [...lists.keys()];

  return {
    classes: keys.some((key) => key.startsWith(".")),
    ids: keys.some((key) => key.startsWith("#")),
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

const mayHavePseudos = (el: Element, ctx: RuleContext): boolean => {
  if (
    el.getRootNode() !== document ||
    slotOf(el) !== null ||
    tagOf(el).includes("-") ||
    ctx.shadowRootOf(el) !== null
  ) {
    return true;
  }

  const hosts = ctx.pass("pseudo:hosts", () => hostsIn(document));

  if (hosts === ALL) {
    return true;
  }

  const memo = inEpoch()
    ? indexIn("pseudo:known", hosts, () => new Map<Element, boolean>())
    : null;
  let found = memo?.get(el);

  if (found === undefined) {
    found = keysOf(el, hosts).some((key) => matchIn(el, key, hosts));
    memo?.set(el, found);
  }

  return found;
};

export { mayHavePseudos };
