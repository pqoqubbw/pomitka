import { accessibleName } from "../core/accname";
import { roleOf } from "../core/aria";
import { describe, isAriaHidden, isRendered } from "../core/dom";
import { attrOf, closestOf, hasAttrOf, parentOf } from "../core/el";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "link-purpose";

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

const PAGER = /\b(?:next|prev)\b/iu;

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

const MAX_QUICK = 40;

const surelyNamed = (el: Element): boolean => {
  if (hasAttrOf(el, "aria-labelledby")) {
    return false;
  }

  const label = attrOf(el, "aria-label")?.trim() ?? "";
  const text = label === "" ? (el.textContent ?? "") : label;

  if (text.length > MAX_QUICK) {
    return true;
  }

  const phrase = normalize(text);

  return phrase !== "" && !GENERIC.has(phrase);
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (surelyNamed(el) || roleOf(el) !== "link" || isAriaHidden(el)) {
    return null;
  }

  const { name, unsure } = accessibleName(el);
  const phrase = normalize(name);

  if (
    unsure ||
    !GENERIC.has(phrase) ||
    PAGER.test(attrOf(el, "rel") ?? "") ||
    !isRendered(el) ||
    hasContext(el, phrase, ctx)
  ) {
    return null;
  }

  return {
    data: { name: name.trim(), where: describe(el) },
    reason: `nothing around "${name.trim()}" says where the link goes`,
    rule: RULE_ID,
    tier: "review",
  };
};

const headline = (issue: Issue): string =>
  `vague link text "${String(issue.data?.name)}"`;

const card = (): CardCopy => ({
  line: "Nothing around it names the topic",
  sheet: [
    code("+", '<span class="sr-only">'),
    code("+", "  about …"),
    code("+", "</span>"),
    note("fine if a heading names it"),
  ],
});

const value = (issue: Issue): string => `"${String(issue.data?.name)}"`;

const fix = (issue: Issue): Fix => ({
  code: `${String(issue.data?.name)}<span class="sr-only"> about pricing</span>`,
  text: "add the topic to the link text, visibly or in a visually hidden span, or point aria-describedby at the card title",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["link text", String(issue.data?.name)],
    ["context", "none in the same sentence, list item or cell"],
    ["where", String(issue.data?.where)],
  ],
});

const linkPurpose: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Link text?",
    family: "names",
    gate: { attrs: ["role"], tags: ["a", "area"] },
    help: "screen reader users often list the links on a page, and a list of read more links does not tell them apart.",
    id: RULE_ID,
    label: "link purpose",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "link text is generic and has no context",
    wcag: "2.4.4",
  },
  scope: "element",
  value,
};

export { GENERIC, hasContext, linkPurpose, normalize };
