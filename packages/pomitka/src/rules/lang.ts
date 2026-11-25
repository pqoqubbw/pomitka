import { attrOf } from "../core/el";
import { langValidity } from "../core/lang";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "lang";

const TRANSLATED = /\btranslated-(?:ltr|rtl)\b/u;

const primary = (tag: string): string =>
  (tag.trim().split("-")[0] ?? "").toLowerCase();

const mismatch = (el: Element, lang: string): Finding | null => {
  const xml = attrOf(el, "xml:lang")?.trim() ?? "";

  if (
    xml === "" ||
    langValidity(xml) !== "valid" ||
    TRANSLATED.test(attrOf(el, "class") ?? "") ||
    primary(xml) === primary(lang)
  ) {
    return null;
  }

  return {
    data: { problem: "mismatch", value: lang, xml },
    reason:
      "browsers and screen readers use lang, and xml:lang does nothing in HTML",
    rule: RULE_ID,
    tier: "review",
  };
};

const check = (el: Element): Finding | null => {
  if (el.localName !== "html") {
    return null;
  }

  const lang = attrOf(el, "lang")?.trim() ?? "";

  if (lang === "") {
    return {
      data: { problem: "missing", value: "" },
      rule: RULE_ID,
      tier: "certain",
    };
  }

  const validity = langValidity(lang);

  if (validity !== "valid") {
    return {
      data: { problem: "invalid", value: lang },
      rule: RULE_ID,
      tier: validity === "invalid" ? "certain" : "review",
    };
  }

  return mismatch(el, lang);
};

const headline = (issue: Issue): string => {
  if (issue.data?.problem === "missing") {
    return "page has no language";
  }

  if (issue.data?.problem === "mismatch") {
    return `lang="${issue.data?.value}" and xml:lang="${issue.data?.xml}" name different languages`;
  }

  return `lang="${issue.data?.value}" is not a ${issue.tier === "certain" ? "valid" : "known"} language`;
};

const value = (issue: Issue): string =>
  issue.data?.problem === "missing" ? "no lang" : "invalid lang";

const fix = (issue: Issue): Fix =>
  issue.data?.problem === "mismatch"
    ? {
        code: `xml:lang="${issue.data?.value}"`,
        text: "make both attributes name the same language, or drop xml:lang",
      }
    : { code: '<html lang="en">', text: "set the language of the page" };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    [
      "found",
      issue.data?.problem === "missing"
        ? "no lang"
        : `lang="${issue.data?.value}"${typeof issue.data?.xml === "string" ? ` xml:lang="${issue.data.xml}"` : ""}`,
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
    ask: "Language?",
    family: "page",
    help: "screen readers pick the voice and pronunciation from the page language.",
    id: RULE_ID,
    label: "page language",
    level: "a",
    source: "WCAG 2.2",
    tier: "certain",
    title: "page language is missing or invalid",
    topOnly: true,
    wcag: "3.1.1",
  },
  scope: "document",
  value,
};

export { lang };
