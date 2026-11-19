import { describe } from "../core/dom";
import { attrOf } from "../core/el";
import { isValidLang } from "../core/lang";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const check = (el: Element): Finding | null => {
  if (el.localName === "html") {
    return null;
  }

  const lang = attrOf(el, "lang")?.trim() ?? "";

  return lang === "" || isValidLang(lang)
    ? null
    : { data: { value: lang }, rule: "lang-valid", tier: "certain" };
};

const headline = (issue: Issue): string =>
  `lang="${issue.data?.value}" is not a valid language`;

const value = (issue: Issue): string => String(issue.data?.value);

const fix = (): Fix => ({
  code: 'lang="fr"',
  text: "use a valid language code for this part",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", `lang="${issue.data?.value}"`],
    ["where", describe(issue.el)],
  ],
});

const langValid: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "page",
    gate: { attrs: ["lang"] },
    help: "a part in another language needs a valid code so it is read with the right voice.",
    id: "lang-valid",
    inputs: "dom",
    label: "language code",
    level: "aa",
    local: true,
    shadow: true,
    title: "language of a part is not valid",
    wcag: "3.1.2",
  },
  scope: "element",
  value,
};

export { langValid };
