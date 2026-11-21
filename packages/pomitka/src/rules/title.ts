import { DOC } from "../core/doc";
import type { Evidence, Finding, Fix, Rule } from "../types";

const check = (el: Element): Finding | null =>
  DOC.title(el.ownerDocument).trim() === ""
    ? { rule: "title", tier: "certain" }
    : null;

const headline = (): string => "page has no title";

const value = (): string => "none";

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
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "page",
    help: "the title names the page in tabs, history and screen reader announcements.",
    id: "title",
    label: "page title",
    level: "a",
    source: "WCAG 2.2",
    tier: "certain",
    title: "page has no title",
    wcag: "2.4.2",
  },
  scope: "document",
  value,
};

export { title };
