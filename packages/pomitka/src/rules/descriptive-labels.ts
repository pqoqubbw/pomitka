import { roleOf } from "../core/aria";
import { DOC } from "../core/doc";
import { describe, isAriaHidden, isRendered } from "../core/dom";
import { attrOf, closestOf } from "../core/el";
import { levelOf } from "../core/heading";
import { note, replaced } from "../core/sheet";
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

type Kind = "repeat" | "heading" | "label";

type Open = { el: Element; level: number };

const RULE_ID = "descriptive-labels";

const HEADINGS = 'h1, h2, h3, h4, h5, h6, [role~="heading" i], [aria-level]';

const LABELS = "label, legend";

const GROUPS =
  'dialog, [role="dialog" i], [role="alertdialog" i], [aria-modal="true" i]';

const SLIDES =
  '[aria-roledescription~="slide" i], .swiper-slide, .slick-slide, .splide__slide, .embla__slide, .carousel-item';

const CONTROLS =
  'select, textarea, button, datalist, output, [role~="listbox" i], [role~="combobox" i]';

const SPACE = /\s+/gu;

const MAX_SHOWN = 32;

const TRAILING = /[\s.:*!?]+$/u;

const LOREM = /^lorem ipsum\b/u;

const FILLER = /^(?:todo|tbd|tk|xx+|placeholder|lorem|ipsum)$/u;

const HEADING_WORDS: ReadonlySet<string> = new Set([
  "card title",
  "heading",
  "heading 1",
  "heading 2",
  "heading 3",
  "heading 4",
  "heading 5",
  "heading 6",
  "heading text",
  "page title",
  "section heading",
  "section title",
  "title text",
  "your heading here",
  "your title here",
]);

const LABEL_WORDS: ReadonlySet<string> = new Set([
  "enter text",
  "field",
  "field label",
  "form field",
  "input",
  "input field",
  "input label",
  "label",
  "label text",
  "text field",
  "text input",
]);

const PAGE = Symbol("page");

const normalize = (text: string): string =>
  text.replaceAll(SPACE, " ").trim().toLowerCase().replace(TRAILING, "");

const ownText = (el: Element): string => {
  let text = "";
  const walker = DOC.createTreeWalker(document, el, NodeFilter.SHOW_TEXT);

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    const control = parent === null ? null : closestOf(parent, CONTROLS);

    if (control === null || control === el || !el.contains(control)) {
      text += node.textContent ?? "";
    }
  }

  return text;
};

const isFiller = (text: string): boolean =>
  FILLER.test(text) || LOREM.test(text);

const counts = (el: Element, ctx: RuleContext): boolean =>
  !ctx.isOwn(el) && !isAriaHidden(el) && isRendered(el);

const shown = (text: string): string => {
  const clean = text.replaceAll(SPACE, " ").trim();

  return clean.length > MAX_SHOWN ? `${clean.slice(0, MAX_SHOWN - 1)}…` : clean;
};

const finding = (
  el: Element,
  kind: Kind,
  text: string,
  raw: string
): Finding => ({
  data: {
    for: attrOf(el, "for") ?? "",
    kind,
    raw: shown(raw),
    tag: el.localName,
    text,
    where: describe(el),
  },
  node: el,
  reason:
    kind === "repeat"
      ? "another heading in this section has the same text and level"
      : "the text reads like a template placeholder, not a description of the content",
  rule: RULE_ID,
  tier: "review",
});

const headingFindings = (root: Element, ctx: RuleContext): Finding[] => {
  const findings: Finding[] = [];
  const stacks = new Map<Element | typeof PAGE, Open[]>();
  const seen = new Map<Element | typeof PAGE, Set<string>>();

  for (const el of root.querySelectorAll(HEADINGS)) {
    if (roleOf(el) !== "heading" || !counts(el, ctx)) {
      continue;
    }

    const raw = el.textContent ?? "";
    const text = normalize(raw);

    if (text === "") {
      continue;
    }

    const group = closestOf(el, GROUPS) ?? PAGE;
    const stack = stacks.get(group) ?? [];
    const level = levelOf(el);

    stacks.set(group, stack);

    while ((stack.at(-1)?.level ?? 0) >= level) {
      stack.pop();
    }

    const parent = stack.at(-1)?.el ?? group;

    stack.push({ el, level });

    if (HEADING_WORDS.has(text) || isFiller(text)) {
      findings.push(finding(el, "heading", text, raw));

      continue;
    }

    if (closestOf(el, SLIDES) !== null) {
      continue;
    }

    const key = `${level} ${text}`;
    const known = seen.get(parent) ?? new Set<string>();

    seen.set(parent, known);

    if (known.has(key)) {
      findings.push(finding(el, "repeat", text, raw));
    }

    known.add(key);
  }

  return findings;
};

const labelFindings = (root: Element, ctx: RuleContext): Finding[] =>
  [...root.querySelectorAll(LABELS)].flatMap((el) => {
    if (!counts(el, ctx)) {
      return [];
    }

    const raw = ownText(el);
    const text = normalize(raw);

    return text !== "" && (LABEL_WORDS.has(text) || isFiller(text))
      ? [finding(el, "label", text, raw)]
      : [];
  });

const check = (root: Element, ctx: RuleContext): Finding[] => [
  ...headingFindings(root, ctx),
  ...labelFindings(root, ctx),
];

const rawOf = (issue: Issue): string =>
  String(issue.data?.raw ?? issue.data?.text);

const headline = (issue: Issue): string => {
  if (issue.data?.kind === "repeat") {
    return "same text as another heading here";
  }

  return `placeholder ${issue.data?.kind === "label" ? "label" : "heading"} "${rawOf(issue)}"`;
};

const card = (issue: Issue): CardCopy => {
  const kind = issue.data?.kind;
  const tag = String(issue.data?.tag ?? (kind === "label" ? "label" : "h2"));
  const target = String(issue.data?.for ?? "");
  const open = target === "" ? `<${tag}>` : `<${tag} for="${target}">`;
  const sheet: SheetRow[] = replaced(
    `${open}${rawOf(issue)}</${tag}>`,
    `${open}…</${tag}>`
  );

  if (kind === "repeat") {
    return {
      line: "Same level, in the same section",
      sheet: [...sheet, note("fine for one repeated part")],
    };
  }

  return {
    line: "Reads like template text",
    sheet:
      kind === "label"
        ? sheet
        : [...sheet, note("name what the section covers")],
  };
};

const value = (issue: Issue): string => `“${String(issue.data?.text)}”`;

const fix = (issue: Issue): Fix =>
  issue.data?.kind === "repeat"
    ? {
        code: "<h3>Pro plan features</h3>",
        text: "make each heading say what its part covers, so they differ in a list of headings",
      }
    : {
        code:
          issue.data?.kind === "label"
            ? '<label for="email">Work email</label>'
            : "<h2>Billing history</h2>",
        text: "replace the placeholder with words that describe the field or the section",
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["text", String(issue.data?.text)],
    ["where", String(issue.data?.where)],
  ],
});

const descriptiveLabels: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Vague heading?",
    family: "structure",
    help: "headings and labels are how people find their way. a placeholder word, or two headings with the same text in one section, says nothing about what follows.",
    id: RULE_ID,
    label: "unclear heading",
    level: "aa",
    source: "WCAG 2.2",
    tier: "review",
    title: "heading or label does not describe its topic",
    wcag: "2.4.6",
  },
  scope: "page",
  value,
};

export { descriptiveLabels };
