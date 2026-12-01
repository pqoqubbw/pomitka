import type { RuleContext } from "../types";
import { attrOf, closestOf, parentOf } from "./el";

const GENERIC: ReadonlySet<string> = new Set([
  "click here",
  "continue",
  "details",
  "here",
  "learn more",
  "link",
  "more",
  "read more",
  "hier",
  "hier klicken",
  "mehr",
  "mehr erfahren",
  "weiterlesen",
  "cliquez ici",
  "en savoir plus",
  "ici",
  "lire la suite",
  "aquí",
  "haz clic aquí",
  "leer más",
  "más",
  "más información",
  "детальніше",
  "докладніше",
  "тут",
  "читати далі",
  "далее",
  "здесь",
  "подробнее",
  "читать далее",
]);

const CONTEXT =
  'p, li, td, th, dd, dt, blockquote, figcaption, [role~="listitem" i], [role~="cell" i], [role~="gridcell" i], [role~="rowheader" i], [role~="columnheader" i]';

const NOISE = /[\p{P}\p{S}\s]+/gu;

const LETTERS = /\p{L}/gu;

const MIN_CONTEXT_LETTERS = 3;

const WHITESPACE = /\s+/u;

const normalize = (text: string): string =>
  text.toLowerCase().replaceAll(NOISE, " ").trim();

const letters = (text: string): number => text.match(LETTERS)?.length ?? 0;

const otherLetters = (container: Element, link: Element): number =>
  letters(container.textContent ?? "") - letters(link.textContent ?? "");

const inSentence = (link: Element): boolean => {
  const parent = parentOf(link);

  if (parent === null) {
    return false;
  }

  let count = 0;

  for (const node of parent.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      count += letters(node.textContent ?? "");
    }
  }

  return count >= MIN_CONTEXT_LETTERS;
};

const described = (link: Element, ctx: RuleContext): boolean =>
  (attrOf(link, "aria-describedby") ?? "")
    .split(WHITESPACE)
    .some(
      (id) => id !== "" && letters(ctx.byId(link, id)?.textContent ?? "") > 0
    );

const titled = (link: Element, name: string): boolean => {
  const title = normalize(attrOf(link, "title") ?? "");

  return title !== "" && title !== name;
};

const fragmentOf = (link: Element): string | null => {
  const href = attrOf(link, "href")?.trim() ?? "";

  if (!href.startsWith("#") || href.length < 2) {
    return null;
  }

  try {
    return decodeURIComponent(href.slice(1));
  } catch {
    return href.slice(1);
  }
};

const namesTarget = (
  link: Element,
  name: string,
  ctx: RuleContext
): boolean => {
  const fragment = fragmentOf(link);
  const target = fragment === null ? null : ctx.byId(link, fragment);

  return target !== null && normalize(target.textContent ?? "") === name;
};

const hasContext = (link: Element, name: string, ctx: RuleContext): boolean => {
  if (
    described(link, ctx) ||
    titled(link, name) ||
    inSentence(link) ||
    namesTarget(link, name, ctx)
  ) {
    return true;
  }

  const container = closestOf(link, CONTEXT);

  return (
    container !== null && otherLetters(container, link) >= MIN_CONTEXT_LETTERS
  );
};

export { GENERIC, hasContext, normalize };
