import type { Issue, Rule, Source } from "../../types";
import { understandingOf } from "../wcag";

type Spec = { readonly label: string; readonly href: string | null };

const SOURCES: Readonly<Record<Exclude<Source, "WCAG 2.2">, Spec>> = {
  APG: { href: "https://www.w3.org/WAI/ARIA/apg/", label: "APG" },
  "ARIA 1.3 ED": {
    href: "https://w3c.github.io/aria/",
    label: "ARIA 1.3 draft",
  },
  "ARIA in HTML": {
    href: "https://www.w3.org/TR/html-aria/",
    label: "ARIA in HTML",
  },
  "AccName ED": {
    href: "https://w3c.github.io/accname/",
    label: "AccName draft",
  },
  "HTML-AAM WD": {
    href: "https://w3c.github.io/html-aam/",
    label: "HTML-AAM draft",
  },
  "WAI-ARIA 1.2": {
    href: "https://www.w3.org/TR/wai-aria-1.2/",
    label: "WAI-ARIA 1.2",
  },
  "platform guideline": { href: null, label: "Platform guideline" },
};

const specOf = (issue: Issue, rule: Rule | undefined): Spec => {
  const source = issue.source ?? rule?.meta.source ?? "WCAG 2.2";

  if (source !== "WCAG 2.2") {
    return SOURCES[source];
  }

  const [criterion = ""] = (issue.wcag ?? rule?.meta.wcag ?? "").split(
    /[\s,]+/u
  );

  return { href: understandingOf(criterion), label: `WCAG ${criterion}` };
};

export type { Spec };
export { specOf };
