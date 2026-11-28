import { describe } from "../core/dom";
import { attrOf, closestOf, hasAttrOf } from "../core/el";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "server-image-map";

const check = (el: Element): Finding | null => {
  if (el.localName !== "img" || !hasAttrOf(el, "ismap")) {
    return null;
  }

  const link = closestOf(el, "a[href]");

  return link === null
    ? null
    : {
        data: { href: attrOf(link, "href") ?? "" },
        reason:
          "the page may offer the same destinations as text links elsewhere",
        rule: RULE_ID,
        tier: "review",
      };
};

const headline = (): string => "server-side image map";

const value = (): string => "ismap";

const fix = (): Fix => ({
  text: "use a client-side map with area links, or separate text links for each destination, so keyboard users can reach them",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["link", String(issue.data?.href)],
    ["where", describe(issue.el)],
  ],
});

const card = (): CardCopy => ({
  line: "Keys reach only one destination",
  sheet: [
    { kind: "code", sign: "", text: "ismap" },
    { kind: "note", text: "add a text link per destination" },
  ],
});

const serverImageMap: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Image map?",
    family: "focus",
    gate: { tags: ["img"] },
    help: "a server-side image map sends mouse coordinates on click, so keyboard users can only reach one destination.",
    id: RULE_ID,
    inputs: "dom",
    label: "image map",
    level: "a",
    local: true,
    source: "WCAG 2.2",
    tier: "review",
    title: "image is a server-side image map",
    wcag: "2.1.1",
  },
  scope: "element",
  value,
};

export { serverImageMap };
