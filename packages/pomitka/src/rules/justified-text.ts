import { DOC } from "../core/doc";
import { describe, isInvisible } from "../core/dom";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "justified-text";

const MIN_LINES = 3;

const JUSTIFIED = new Set(["justify", "justify-all"]);

const INLINE = new Set(["inline", "contents"]);

const BLOCKS = new Set([
  "block",
  "list-item",
  "table-cell",
  "flow-root",
  "inline-block",
]);

const isText = (node: Node): node is Text => node.nodeType === Node.TEXT_NODE;

const inlineTexts = (el: Element): Text[] => {
  const texts: Text[] = [];

  for (const child of el.childNodes) {
    if (isText(child)) {
      if (child.data.trim() !== "") {
        texts.push(child);
      }
    } else if (
      child instanceof Element &&
      INLINE.has(getComputedStyle(child).display)
    ) {
      texts.push(...inlineTexts(child));
    }
  }

  return texts;
};

const lineCount = (el: Element, texts: readonly Text[]): number => {
  const range = DOC.createRange(el.ownerDocument);
  const tops: number[] = [];
  let height = Number.POSITIVE_INFINITY;

  for (const text of texts) {
    range.selectNodeContents(text);

    for (const rect of range.getClientRects()) {
      if (rect.width > 0 && rect.height > 0) {
        tops.push(rect.top);
        height = Math.min(height, rect.height);
      }
    }
  }

  tops.sort((a, b) => a - b);

  let lines = 0;
  let last = Number.NEGATIVE_INFINITY;

  for (const top of tops) {
    if (top - last >= height / 2) {
      lines += 1;
      last = top;
    }
  }

  return lines;
};

const check = (el: Element): Finding | null => {
  const style = getComputedStyle(el);

  if (
    !JUSTIFIED.has(style.textAlign) ||
    !BLOCKS.has(style.display) ||
    isInvisible(el)
  ) {
    return null;
  }

  const texts = inlineTexts(el);

  if (texts.length === 0) {
    return null;
  }

  const lines = lineCount(el, texts);

  if (lines < MIN_LINES) {
    return null;
  }

  return {
    data: { lines, where: describe(el) },
    reason: "justified text leaves uneven gaps between words",
    rule: RULE_ID,
    tier: "review",
  };
};

const headline = (): string => "text is justified";

const value = (): string => "justified";

const fix = (): Fix => ({
  code: "text-align: start;",
  text: "align the text to one side instead of justifying it",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["block", String(issue.data?.where)],
    ["lines", String(issue.data?.lines)],
    ["found", "text-align: justify"],
  ],
});

const justifiedText: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "page",
    help: "justified text stretches the gaps between words, which makes rivers of white space that people with dyslexia find hard to read.",
    id: RULE_ID,
    label: "justified text",
    level: "aaa",
    local: true,
    source: "WCAG 2.2",
    tier: "review",
    title: "text is justified",
    wcag: "1.4.8",
  },
  scope: "element",
  value,
};

export { justifiedText };
