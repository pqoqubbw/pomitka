import { hasSuffix } from "../../core/native";
import { ELLIPSIS } from "../../core/text";
import { stripUnsafe } from "../../core/unsafe";
import { visibleTextOf } from "../../report/markup";
import { isPage } from "../dom";

type TagRole = "punct" | "name" | "value";

type TagPart = { readonly text: string; readonly role: TagRole };

type Measure = (text: string) => number;

type Candidate = {
  readonly attr: string | null;
  readonly value: string;
};

const TEST_IDS = ["data-testid", "data-test", "data-cy"] as const;
const KEEP_MIN = 6;
const SHORT_WORD = /(?:^|[\s/_.-])\p{L}{1,2}$/u;
const BREAKS = /[\s/_.-]/gu;
const GENERATED =
  /^(?::[\w-]*:|«[\w-]*»|\d+$|(?=[\da-f]*\d)[\da-f]{6,}$|(?:radix|headlessui|mui|react-aria|rc|ember)[-_:])/iu;
const HUMPS = /(?<=[a-z\d])(?=[A-Z])|(?<=[-_])/u;
const VOID = new Set([
  "area",
  "br",
  "embed",
  "hr",
  "img",
  "input",
  "meta",
  "source",
  "track",
  "wbr",
]);

const clean = (text: string): string =>
  stripUnsafe(text, false, " ").replace(/\s+/gu, " ").trim();

const pathOf = (href: string): string =>
  /^(?:data|javascript|blob):/iu.test(href)
    ? ""
    : (href.split(/[?#]/u)[0] ?? "");

const attrOf = (el: Element, name: string): Candidate | null => {
  const raw = el.getAttribute(name);
  const value = clean(name === "href" ? pathOf(raw ?? "") : (raw ?? ""));

  return value === "" ? null : { attr: name, value };
};

const candidatesOf = (el: Element): Candidate[] => {
  if (isPage(el)) {
    return [attrOf(el, "lang")].filter((item) => item !== null);
  }

  const id = attrOf(el, "id");
  const text = VOID.has(el.localName) ? "" : clean(visibleTextOf(el));
  const found = [
    ...TEST_IDS.map((name) => attrOf(el, name)),
    id !== null && GENERATED.test(id.value) ? null : id,
    attrOf(el, "name"),
    attrOf(el, "aria-label"),
    attrOf(el, "href"),
    attrOf(el, "alt"),
    text === "" || hasSuffix(text, ELLIPSIS)
      ? null
      : { attr: null, value: text },
  ];

  return found.filter((item) => item !== null);
};

const partsOf = (name: string, item: Candidate | null): TagPart[] => {
  if (item === null) {
    return [
      { role: "punct", text: "<" },
      { role: "name", text: name },
      { role: "punct", text: " />" },
    ];
  }

  if (item.attr === null) {
    return [
      { role: "punct", text: "<" },
      { role: "name", text: name },
      { role: "punct", text: ">" },
      { role: "value", text: item.value },
      { role: "punct", text: "</" },
      { role: "name", text: name },
      { role: "punct", text: ">" },
    ];
  }

  return [
    { role: "punct", text: "<" },
    { role: "name", text: name },
    { role: "punct", text: ` ${item.attr}="` },
    { role: "value", text: item.value },
    { role: "punct", text: '" />' },
  ];
};

const textOf = (parts: readonly TagPart[]): string =>
  parts.map((part) => part.text).join("");

const cutsOf = (value: string): string[] => {
  const ends = [...value.matchAll(BREAKS)]
    .map((match) => match.index)
    .filter((index) => index >= KEEP_MIN);

  return ends
    .map((index) => value.slice(0, index))
    .filter((kept) => !SHORT_WORD.test(kept))
    .toReversed()
    .map((kept) => `${kept}${ELLIPSIS}`);
};

const middleOf = (name: string, fits: (text: string) => boolean): string => {
  const humps = name.split(HUMPS);
  let best = "";

  for (let head = 1; head < humps.length; head += 1) {
    for (let tail = 1; head + tail < humps.length; tail += 1) {
      const text = `${humps.slice(0, head).join("")}${ELLIPSIS}${humps.slice(-tail).join("")}`;

      if (text.length > best.length && fits(text)) {
        best = text;
      }
    }
  }

  return best === "" ? `${name.slice(0, KEEP_MIN)}${ELLIPSIS}` : best;
};

const tagParts = (
  el: Element,
  component: string | null,
  budget: number,
  measure: Measure
): TagPart[] => {
  const name = clean(component ?? el.localName);
  const fits = (parts: readonly TagPart[]): boolean =>
    measure(textOf(parts)) <= budget;
  const candidates = candidatesOf(el);

  for (const item of candidates) {
    const parts = partsOf(name, item);

    if (fits(parts)) {
      return parts;
    }
  }

  for (const item of candidates) {
    if (item.attr === null) {
      continue;
    }

    for (const value of cutsOf(item.value)) {
      const parts = partsOf(name, { attr: item.attr, value });

      if (fits(parts)) {
        return parts;
      }
    }
  }

  const bare = partsOf(name, null);

  return fits(bare)
    ? bare
    : partsOf(
        middleOf(name, (text) => fits(partsOf(text, null))),
        null
      );
};

export type { TagPart };
export { tagParts, textOf };
