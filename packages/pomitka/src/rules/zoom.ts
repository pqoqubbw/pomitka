import { DOC } from "../core/doc";
import { attrOf } from "../core/el";
import { leadingNumber } from "../core/number";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const SEPARATOR = /[,;]/u;

const MIN_SCALE = 2;

const readViewport = (doc: Document): Map<string, string> => {
  const props = new Map<string, string>();

  for (const meta of DOC.querySelectorAll(doc, 'meta[name="viewport" i]')) {
    const content = attrOf(meta, "content") ?? "";

    for (const part of content.split(SEPARATOR)) {
      const [key = "", raw = ""] = part.split("=");

      props.set(key.trim().toLowerCase(), raw.trim().toLowerCase());
    }
  }

  return props;
};

const KEYWORDS: ReadonlyMap<string, number> = new Map([
  ["device-height", 10],
  ["device-width", 10],
  ["no", 0],
  ["yes", 1],
]);

const numberOf = (raw: string): number => {
  const keyword = KEYWORDS.get(raw);

  if (keyword !== undefined) {
    return keyword;
  }

  const parsed = leadingNumber(raw);

  return Number.isNaN(parsed) ? 0 : parsed;
};

const check = (el: Element): Finding | null => {
  const props = readViewport(el.ownerDocument);
  const scalable = props.get("user-scalable");

  if (
    scalable !== undefined &&
    scalable !== "" &&
    Math.abs(numberOf(scalable)) < 1
  ) {
    return {
      data: { setting: `user-scalable=${scalable}` },
      rule: "zoom",
      tier: "certain",
    };
  }

  const raw = props.get("maximum-scale") ?? "";
  const max = raw === "" ? Number.NaN : numberOf(raw);

  return max >= 0 && max < MIN_SCALE
    ? {
        data: { setting: `maximum-scale=${raw}` },
        rule: "zoom",
        tier: "certain",
      }
    : null;
};

const headline = (issue: Issue): string =>
  `viewport blocks zoom with ${issue.data?.setting}`;

const value = (issue: Issue): string => String(issue.data?.setting);

const fix = (): Fix => ({
  code: '<meta name="viewport" content="width=device-width, initial-scale=1">',
  text: "remove user-scalable and maximum-scale so people can zoom",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", String(issue.data?.setting)],
    ["where", 'meta[name="viewport"]'],
  ],
});

const zoom: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "page",
    help: "people with low vision need to zoom the page to at least 200 percent.",
    id: "zoom",
    label: "zoom blocked",
    level: "aa",
    source: "WCAG 2.2",
    tier: "certain",
    title: "viewport prevents zooming",
    wcag: "1.4.4",
  },
  scope: "document",
  value,
};

export { zoom };
