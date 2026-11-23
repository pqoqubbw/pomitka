import { DOC } from "../core/doc";
import { describe, isRendered } from "../core/dom";
import { attrOf, hasAttrOf, parentOf } from "../core/el";
import { langValidity } from "../core/lang";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const NON_SPACE = /\S/u;

const isElementNode = (node: Node): node is Element =>
  node.nodeType === Node.ELEMENT_NODE;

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
    if (node.nodeType === Node.TEXT_NODE) {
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
    rule: "lang-valid",
    tier: validity === "invalid" ? "certain" : "review",
  };
};

const headline = (issue: Issue): string =>
  `lang="${issue.data?.value}" is not a ${issue.tier === "certain" ? "valid" : "known"} language`;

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
    label: "language code",
    level: "aa",
    local: true,
    shadow: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "language of a part is not valid",
    wcag: "3.1.2",
  },
  scope: "element",
  value,
};

export { langValid };
