import { roleOf } from "../core/aria";
import { DOC } from "../core/doc";
import { describe, isAriaHidden, isRendered } from "../core/dom";
import { attrOf, closestOf } from "../core/el";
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

type Kind = "heading" | "label";

const RULE_ID = "descriptive-labels";

const HEADINGS = 'h1, h2, h3, h4, h5, h6, [role~="heading" i], [aria-level]';

const LABELS = "label, legend";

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
    "the text reads like a template placeholder, not a description of the content",
  rule: RULE_ID,
  tier: "review",
});

const headingFindings = (root: Element, ctx: RuleContext): Finding[] =>
  [...root.querySelectorAll(HEADINGS)].flatMap((el) => {
    if (roleOf(el) !== "heading" || !counts(el, ctx)) {
      return [];
    }

    const raw = el.textContent ?? "";
    const text = normalize(raw);

    return text !== "" && (HEADING_WORDS.has(text) || isFiller(text))
      ? [finding(el, "heading", text, raw)]
      : [];
  });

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

const headline = (issue: Issue): string =>
  `placeholder ${issue.data?.kind === "label" ? "label" : "heading"} "${rawOf(issue)}"`;

const card = (issue: Issue): CardCopy => {
  const kind = issue.data?.kind;
  const tag = String(issue.data?.tag ?? (kind === "label" ? "label" : "h2"));
  const target = String(issue.data?.for ?? "");
  const open = target === "" ? `<${tag}>` : `<${tag} for="${target}">`;
  const sheet: SheetRow[] = replaced(
    `${open}${rawOf(issue)}</${tag}>`,
    `${open}…</${tag}>`
  );

  return {
    line: "Reads like template text",
    sheet:
      kind === "label"
        ? sheet
        : [...sheet, note("name what the section covers")],
  };
};

const value = (issue: Issue): string => `“${String(issue.data?.text)}”`;

const fix = (issue: Issue): Fix => ({
  code:
    issue.data?.kind === "label"
      ? '<label for="email">Work email</label>'
      : "<h2>Billing history</h2>",
  text: "replace the placeholder with words that describe the field or the section",
});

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
    help: "headings and labels are how people find their way. a placeholder word says nothing about what follows.",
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
