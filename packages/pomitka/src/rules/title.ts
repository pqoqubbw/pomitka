import { DOC } from "../core/doc";
import type { CardCopy, Evidence, Finding, Fix, Rule } from "../types";

const RULE_ID = "title";

const check = (el: Element): Finding | null =>
  DOC.title(el.ownerDocument).trim() === ""
    ? { rule: RULE_ID, tier: "certain" }
    : null;

const headline = (): string => "no page title";

const card = (): CardCopy => ({
  line: "Read first when the page opens",
  sheet: [
    { kind: "code", sign: "+", text: "<title>…</title>" },
    { kind: "note", text: "name what the page is about" },
  ],
});

const value = (): string => "no title";

const fix = (): Fix => ({
  code: "<title>…</title>",
  text: "describe the page in a short title",
});

const evidence = (): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", "no title"],
    ["where", "head"],
  ],
});

const title: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "page",
    help: "the title names the page in tabs, history and screen reader announcements.",
    id: RULE_ID,
    label: "page title",
    level: "a",
    source: "WCAG 2.2",
    tier: "certain",
    title: "page has no title",
    topOnly: true,
    wcag: "2.4.2",
  },
  scope: "document",
  value,
};

export { title };
