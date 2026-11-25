import { lastViewportContent, propsOf } from "../core/viewport";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "viewport";

const check = (el: Element): Finding | null => {
  const content = lastViewportContent(el.ownerDocument);

  if (content === null) {
    return { data: { found: "" }, rule: RULE_ID, tier: "improve" };
  }

  const props = propsOf(content);

  if (props.get("width") === "device-width" || props.has("initial-scale")) {
    return null;
  }

  return { data: { found: content.trim() }, rule: RULE_ID, tier: "improve" };
};

const value = (issue: Issue): string =>
  issue.data?.found === "" ? "no viewport" : "fixed width";

const fix = (): Fix => ({
  code: '<meta name="viewport" content="width=device-width, initial-scale=1">',
  text: "add width=device-width so phones lay the page out at their own width",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    [
      "found",
      issue.data?.found === ""
        ? 'no meta name="viewport"'
        : `content="${issue.data?.found}"`,
    ],
    ["missing", "width=device-width"],
  ],
});

const viewport: Rule = {
  check,
  evidence,
  fix,
  meta: {
    family: "improve-touch",
    help: "without width=device-width, phones draw the page at desktop width and shrink it.",
    id: RULE_ID,
    label: "mobile viewport",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "page has no mobile viewport",
    topOnly: true,
    wcag: "",
  },
  scope: "document",
  value,
};

export { viewport };
