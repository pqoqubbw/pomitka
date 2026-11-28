import { DOC } from "../core/doc";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "generic-title";

const DEFAULTS: ReadonlySet<string> = new Set([
  "app",
  "create next app",
  "create remix app",
  "create t3 app",
  "document",
  "index",
  "index.html",
  "my app",
  "new page",
  "new page 1",
  "no title",
  "page title",
  "react app",
  "svelte app",
  "title",
  "untitled",
  "untitled document",
  "untitled page",
  "webpack app",
]);

const VITE = /^vite(?: app|(?: \+ [a-z0-9]+)+)$/u;

const SPACE = /\s+/gu;

const normalize = (text: string): string =>
  text.toLowerCase().replaceAll(SPACE, " ").trim();

const check = (el: Element): Finding | null => {
  const raw = DOC.title(el.ownerDocument).trim();
  const text = normalize(raw);

  if (text === "" || !(DEFAULTS.has(text) || VITE.test(text))) {
    return null;
  }

  return {
    data: { title: raw },
    reason:
      "it reads like a template default and doesn't say what the page is about",
    rule: RULE_ID,
    tier: "review",
  };
};

const headline = (issue: Issue): string =>
  `default page title "${String(issue.data?.title)}"`;

const card = (issue: Issue): CardCopy => ({
  line: "Left over from the project setup",
  sheet: [
    {
      kind: "code",
      sign: "-",
      text: `<title>${String(issue.data?.title)}</title>`,
    },
    { kind: "code", sign: "+", text: "<title>…</title>" },
    { kind: "note", text: "name the page, then the app" },
  ],
});

const value = (issue: Issue): string => `"${String(issue.data?.title)}"`;

const fix = (): Fix => ({
  code: "<title>Billing settings | Acme</title>",
  text: "name the page and the site, and update the title on every client-side route change",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["title", `"${String(issue.data?.title)}"`],
    ["where", "head"],
  ],
});

const genericTitle: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Page title?",
    family: "page",
    help: "the title is the first thing screen reader users hear and the name of the tab, so a template default does not tell pages apart.",
    id: RULE_ID,
    label: "generic title",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "page title is a template default",
    topOnly: true,
    wcag: "2.4.2",
  },
  scope: "document",
  value,
};

export { genericTitle };
