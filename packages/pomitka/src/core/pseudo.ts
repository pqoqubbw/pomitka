import type { RuleContext } from "../types";
import { sheetRules } from "./css-rules";
import { DOC } from "./doc";
import { tagOf } from "./dom";
import { attrOf, matchesOf } from "./el";
import { inEpoch, indexIn } from "./epoch";

type Candidate = {
  style: CSSStyleDeclaration;
  selector: string;
  media: readonly string[];
};

type Hosts = {
  any: string | null;
  ids: Map<string, string>;
  classes: Map<string, string>;
  tags: Map<string, string>;
};

const BOX_PSEUDO = /:(?:before|after)\b/iu;

const PSEUDO_NAME = /^:?(?:before|after)(?![\w-])/iu;

const IDENT = /^-?(?:[\w-]|\P{ASCII})+/u;

const COMBINATOR = /[\s>+~]/u;

const SCOPED = /:scope|&/iu;

const SCOPE_NAME = /^:scope(?![\w-])/iu;

const SPACES = /\s+/u;

const QUIET_CONTENT = new Set(["", "none", "normal", "initial", "unset"]);

const QUOTE_HOST = "q";

const ANY_ELEMENT = ":is(*)";

const ALL = null;

const sheetCandidates = new WeakMap<
  CSSStyleSheet,
  { rules: CSSRule[]; value: Candidate[] | null }
>();

const isGrouping = (
  rule: CSSRule
): rule is CSSRule & { cssRules: CSSRuleList } => "cssRules" in rule;

const hasStyle = (
  rule: CSSRule
): rule is CSSRule & { style: CSSStyleDeclaration } =>
  "style" in rule && rule.style instanceof CSSStyleDeclaration;

const nested = (selector: string, parent: string | null): string => {
  if (parent === null) {
    return selector;
  }

  return selector.includes("&")
    ? selector.replaceAll("&", `:is(${parent})`)
    : `:is(${parent}) ${selector}`;
};

const conditionOf = (rule: CSSRule): string | null =>
  rule instanceof CSSMediaRule ? rule.media.mediaText : null;

const collect = (
  rules: CSSRuleList,
  out: Candidate[],
  parent: string | null,
  media: readonly string[]
): boolean => {
  for (const rule of rules) {
    if (rule instanceof CSSImportRule) {
      const inner = rule.styleSheet ? sheetRules(rule.styleSheet) : null;
      const text = rule.media.mediaText;

      if (
        inner === null ||
        !collect(inner, out, parent, text === "" ? media : [...media, text])
      ) {
        return false;
      }
    } else if (rule instanceof CSSStyleRule) {
      const selector = nested(rule.selectorText, parent);

      if (BOX_PSEUDO.test(selector)) {
        out.push({ media, selector, style: rule.style });
      }

      if (!collect(rule.cssRules, out, selector, media)) {
        return false;
      }
    } else if (isGrouping(rule)) {
      const text = conditionOf(rule);

      if (
        !collect(
          rule.cssRules,
          out,
          parent,
          text === null || text === "" ? media : [...media, text]
        )
      ) {
        return false;
      }
    } else if (parent !== null && hasStyle(rule) && BOX_PSEUDO.test(parent)) {
      out.push({ media, selector: parent, style: rule.style });
    }
  }

  return true;
};

const sameRules = (list: CSSRuleList, known: readonly CSSRule[]): boolean => {
  if (list.length !== known.length) {
    return false;
  }

  for (let index = 0; index < known.length; index += 1) {
    if (list[index] !== known[index]) {
      return false;
    }
  }

  return true;
};

const candidatesOf = (sheet: CSSStyleSheet): Candidate[] | null => {
  const rules = sheetRules(sheet);

  if (rules === null) {
    return ALL;
  }

  const known = sheetCandidates.get(sheet);

  if (known !== undefined && sameRules(rules, known.rules)) {
    return known.value;
  }

  const out: Candidate[] = [];
  const value = collect(rules, out, null, []) ? out : ALL;

  sheetCandidates.set(sheet, { rules: [...rules], value });

  return value;
};

const skipTo = (text: string, from: number, close: string): number => {
  let depth = 0;

  for (let index = from; index < text.length; index += 1) {
    const char = text[index];

    if (char === "\\") {
      index += 1;
    } else if (char === '"' || char === "'") {
      index = skipTo(text, index + 1, char);
    } else if (close === '"' || close === "'") {
      if (char === close) {
        return index;
      }
    } else if (char === "(" || char === "[") {
      depth += 1;
    } else if (char === ")" || char === "]") {
      if (depth === 0) {
        return index;
      }

      depth -= 1;
    }
  }

  return text.length;
};

const splitList = (text: string): string[] => {
  const parts: string[] = [];
  let start = 0;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (char === "\\") {
      index += 1;
    } else if (char === '"' || char === "'") {
      index = skipTo(text, index + 1, char);
    } else if (char === "(" || char === "[") {
      index = skipTo(text, index + 1, char === "(" ? ")" : "]");
    } else if (char === ",") {
      parts.push(text.slice(start, index));
      start = index + 1;
    }
  }

  parts.push(text.slice(start));

  return parts;
};

const unscoped = (host: string): string => {
  let out = "";

  for (let index = 0; index < host.length; index += 1) {
    const char = host[index] ?? "";

    if (char === "\\") {
      out += host.slice(index, index + 2);
      index += 1;
    } else if (char === '"' || char === "'" || char === "(" || char === "[") {
      let close = char;

      if (char === "(") {
        close = ")";
      } else if (char === "[") {
        close = "]";
      }

      const end = skipTo(host, index + 1, close);
      const inner = host.slice(index, end + 1);

      if (char !== '"' && char !== "'" && SCOPED.test(inner)) {
        return "*";
      }

      out += inner;
      index = end;
    } else if (char === "&") {
      out += ANY_ELEMENT;
    } else if (char === ":" && SCOPE_NAME.test(host.slice(index, index + 7))) {
      out += ANY_ELEMENT;
      index += 5;
    } else {
      out += char;
    }
  }

  return out;
};

const hostOf = (complex: string): string | null => {
  for (let index = 0; index < complex.length; index += 1) {
    const char = complex[index];

    if (char === "\\") {
      index += 1;
    } else if (char === '"' || char === "'") {
      index = skipTo(complex, index + 1, char);
    } else if (char === "(" || char === "[") {
      index = skipTo(complex, index + 1, char === "(" ? ")" : "]");
    } else if (
      char === ":" &&
      PSEUDO_NAME.test(complex.slice(index + 1, index + 9))
    ) {
      const raw = complex.slice(0, index);
      const trimmed = raw.trim();
      const host = SCOPED.test(trimmed) ? unscoped(trimmed) : trimmed;

      if (host === "") {
        return "*";
      }

      return COMBINATOR.test(raw.at(-1) ?? "") ||
        COMBINATOR.test(host.at(-1) ?? "")
        ? `${host} *`
        : host;
    }
  }

  return null;
};

const lastCompound = (host: string): string => {
  let start = 0;

  for (let index = 0; index < host.length; index += 1) {
    const char = host[index] ?? "";

    if (char === "\\") {
      index += 1;
    } else if (char === '"' || char === "'") {
      index = skipTo(host, index + 1, char);
    } else if (char === "(" || char === "[") {
      index = skipTo(host, index + 1, char === "(" ? ")" : "]");
    } else if (COMBINATOR.test(char)) {
      start = index + 1;
    }
  }

  return host.slice(start);
};

type Key = { kind: "any" | "id" | "class" | "tag"; name: string };

const ANY_KEY: Key = { kind: "any", name: "" };

const groupEnd = (text: string, index: number, char: string): number => {
  if (char === '"' || char === "'") {
    return skipTo(text, index + 1, char);
  }

  if (char === "(" || char === "[") {
    return skipTo(text, index + 1, char === "(" ? ")" : "]");
  }

  return -1;
};

const keyOf = (host: string, quirks: boolean): Key => {
  const compound = lastCompound(host);

  if (compound.includes("\\") || compound.includes("|")) {
    return ANY_KEY;
  }

  let tag: string | null = null;
  let className: string | null = null;

  for (let index = 0; index < compound.length; index += 1) {
    const char = compound[index] ?? "";
    const end = groupEnd(compound, index, char);

    if (end !== -1) {
      index = end;
    } else if (char === "#" || char === ".") {
      const name = IDENT.exec(compound.slice(index + 1))?.[0];

      if (name !== undefined && !quirks) {
        if (char === "#") {
          return { kind: "id", name };
        }

        className ??= name;
      }
    } else if (index === 0) {
      tag = IDENT.exec(compound)?.[0]?.toLowerCase() ?? null;
    }
  }

  if (className !== null) {
    return { kind: "class", name: className };
  }

  return tag === null ? ANY_KEY : { kind: "tag", name: tag };
};

const addTo = (map: Map<string, string[]>, key: string, host: string): void => {
  const list = map.get(key);

  if (list) {
    list.push(host);
  } else {
    map.set(key, [host]);
  }
};

const generates = (style: CSSStyleDeclaration): boolean => {
  if (!QUIET_CONTENT.has(style.getPropertyValue("content").trim())) {
    return true;
  }

  const animation = style.getPropertyValue("animation-name").trim();

  return animation !== "" && animation !== "none";
};

const applies = (
  media: readonly string[],
  matched: Map<string, boolean>
): boolean =>
  media.every((text) => {
    let known = matched.get(text);

    if (known === undefined) {
      known = matchMedia(text).matches;
      matched.set(text, known);
    }

    return known;
  });

const joined = (lists: Map<string, string[]>): Map<string, string> =>
  new Map(
    [...lists].map(([key, list]) => [key, [...new Set(list)].join(", ")])
  );

const hostsIn = (doc: Document): Hosts | null => {
  const any: string[] = [];
  const lists = {
    class: new Map<string, string[]>(),
    id: new Map<string, string[]>(),
    tag: new Map([[QUOTE_HOST, [QUOTE_HOST]]]),
  };
  const quirks = DOC.compatMode(doc) === "BackCompat";
  const matched = new Map<string, boolean>();

  for (const sheet of [
    ...DOC.styleSheets(doc),
    ...DOC.adoptedStyleSheets(doc),
  ]) {
    const own = sheet.media.mediaText;

    if (sheet.disabled || (own !== "" && !applies([own], matched))) {
      continue;
    }

    const candidates = candidatesOf(sheet);

    if (candidates === ALL) {
      return ALL;
    }

    for (const { media, selector, style } of candidates) {
      if (generates(style) && applies(media, matched)) {
        for (const complex of splitList(selector)) {
          const host = hostOf(complex);

          if (host !== null) {
            const key = keyOf(host, quirks);

            if (key.kind === "any") {
              any.push(host);
            } else {
              addTo(lists[key.kind], key.name, host);
            }
          }
        }
      }
    }
  }

  return {
    any: any.length === 0 ? null : [...new Set(any)].join(", "),
    classes: joined(lists.class),
    ids: joined(lists.id),
    tags: joined(lists.tag),
  };
};

const matchIn = (el: Element, selector: string | null | undefined): boolean => {
  if (selector === undefined || selector === null) {
    return false;
  }

  try {
    return matchesOf(el, selector);
  } catch {
    return true;
  }
};

const classMatch = (el: Element, hosts: Hosts): boolean => {
  if (hosts.classes.size === 0) {
    return false;
  }

  const names = attrOf(el, "class");

  if (names === null) {
    return false;
  }

  for (const name of names.split(SPACES)) {
    if (name !== "" && matchIn(el, hosts.classes.get(name))) {
      return true;
    }
  }

  return false;
};

const mayHavePseudos = (el: Element, ctx: RuleContext): boolean => {
  if (el.getRootNode() !== document) {
    return true;
  }

  const hosts = ctx.pass("pseudo:hosts", () => hostsIn(document));

  if (hosts === ALL) {
    return true;
  }

  const memo = inEpoch()
    ? indexIn("pseudo:known", hosts, () => new Map<Element, boolean>())
    : null;
  const known = memo?.get(el);

  if (known !== undefined) {
    return known;
  }

  const id = hosts.ids.size === 0 ? null : attrOf(el, "id");
  const found =
    matchIn(el, hosts.any) ||
    matchIn(el, hosts.tags.get(tagOf(el).toLowerCase())) ||
    (id !== null && id !== "" && matchIn(el, hosts.ids.get(id))) ||
    classMatch(el, hosts);

  memo?.set(el, found);

  return found;
};

export { mayHavePseudos };
