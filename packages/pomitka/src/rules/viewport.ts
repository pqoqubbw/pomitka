import { lastViewportContent, propsOf } from "../core/viewport";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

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

const WIDTH_TOKEN = /(?:^|[,;\s])(?<token>width\s*=\s*[^,;\s]+)/iu;

const headline = (issue: Issue): string =>
  issue.data?.found === ""
    ? "no mobile viewport"
    : "viewport lacks width=device-width";

const card = (issue: Issue): CardCopy => {
  if (issue.data?.found === "") {
    return {
      line: "Added so phones use their width",
      sheet: [
        { kind: "code", sign: "+", text: '<meta name="viewport"' },
        { kind: "code", sign: "+", text: '  content="width=device-width">' },
      ],
    };
  }

  const width = WIDTH_TOKEN.exec(String(issue.data?.found))?.groups?.token;

  return {
    line: "Matched to the phone's width",
    sheet: [
      ...(width === undefined
        ? []
        : [{ kind: "code", sign: "-", text: width } as const]),
      { kind: "code", sign: "+", text: "width=device-width" },
    ],
  };
};

const viewport: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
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
