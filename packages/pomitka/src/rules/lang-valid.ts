import { DOC } from "../core/doc";
import { describe, isRendered } from "../core/dom";
import {
  attrOf,
  hasAttrOf,
  parentOf,
  isElementNode,
  isTextNode,
} from "../core/el";
import { invalidLangCard, langValidity } from "../core/lang";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "lang-valid";

const NON_SPACE = /\S/u;

const TEXT_ATTRIBUTES = ["alt", "aria-label", "title"] as const;

const hasAttributeText = (el: Element): boolean =>
  TEXT_ATTRIBUTES.some((name) => NON_SPACE.test(attrOf(el, name) ?? ""));

const hasOwnText = (root: Element): boolean => {
  const walker = DOC.createTreeWalker(
    document,
    root,
    NodeFilter.SHOW_ELEMENT + NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node) =>
        node !== root && isElementNode(node) && hasAttrOf(node, "lang")
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
    }
  );

  for (let node: Node | null = root; node; node = walker.nextNode()) {
    if (isTextNode(node)) {
      const parent = parentOf(node);

      if (
        parent &&
        NON_SPACE.test(node.nodeValue ?? "") &&
        isRendered(parent)
      ) {
        return true;
      }
    } else if (
      isElementNode(node) &&
      hasAttributeText(node) &&
      isRendered(node)
    ) {
      return true;
    }
  }

  return false;
};

const check = (el: Element): Finding | null => {
  if (el.localName === "html") {
    return null;
  }

  const raw = attrOf(el, "lang") ?? "";
  const lang = raw.trim();

  if (raw === "") {
    return null;
  }

  const validity = lang === "" ? "invalid" : langValidity(lang);

  if (validity === "valid" || !hasOwnText(el)) {
    return null;
  }

  return {
    data: { value: raw },
    rule: RULE_ID,
    tier: validity === "invalid" ? "certain" : "review",
  };
};

const headline = (issue: Issue): string =>
  `${issue.tier === "certain" ? "invalid" : "unknown"} lang value "${issue.data?.value}"`;

const card = (issue: Issue): CardCopy =>
  invalidLangCard(issue.tier, String(issue.data?.value));

const value = (): string => "invalid lang";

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
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Language?",
    family: "page",
    gate: { attrs: ["lang"] },
    help: "a part in another language needs a valid code so it is read with the right voice.",
    id: RULE_ID,
    label: "language code",
    level: "aa",
    local: true,
    shadow: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "language code is invalid",
    wcag: "3.1.2",
  },
  scope: "element",
  value,
};

export { langValid };
