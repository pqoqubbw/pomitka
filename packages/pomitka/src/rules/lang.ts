import { attrOf } from "../core/el";
import { langValidity } from "../core/lang";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const check = (el: Element): Finding | null => {
  if (el.localName !== "html") {
    return null;
  }

  const lang = attrOf(el, "lang")?.trim() ?? "";

  if (lang === "") {
    return {
      data: { problem: "missing", value: "" },
      rule: "lang",
      tier: "certain",
    };
  }

  const validity = langValidity(lang);

  return validity === "valid"
    ? null
    : {
        data: { problem: "invalid", value: lang },
        rule: "lang",
        tier: validity === "invalid" ? "certain" : "review",
      };
};

const headline = (issue: Issue): string =>
  issue.data?.problem === "missing"
    ? "page has no language"
    : `lang="${issue.data?.value}" is not a ${issue.tier === "certain" ? "valid" : "known"} language`;

const value = (issue: Issue): string =>
  issue.data?.problem === "missing" ? "none" : String(issue.data?.value);

const fix = (): Fix => ({
  code: '<html lang="en">',
  text: "set the language of the page",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    [
      "found",
      issue.data?.problem === "missing"
        ? "no lang"
        : `lang="${issue.data?.value}"`,
    ],
    ["where", "html"],
  ],
});

const lang: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "page",
    help: "screen readers pick the voice and pronunciation from the page language.",
    id: "lang",
    label: "page language",
    level: "a",
    title: "page language is missing or invalid",
    wcag: "3.1.1",
  },
  scope: "document",
  value,
};

export { lang };
