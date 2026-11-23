import { DOC } from "../core/doc";
import { attrOf } from "../core/el";
import { leadingNumber } from "../core/number";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "zoom";

const SEPARATOR = /[,;]/u;

const MIN_SCALE = 2;

const KEYWORDS: ReadonlyMap<string, number> = new Map([
  ["device-height", 10],
  ["device-width", 10],
  ["no", 0],
  ["yes", 1],
]);

const SUPERSEDED_REASON =
  "a later viewport meta replaces this one in browsers, but ACT b4f0c3 checks every viewport meta";

const propsOf = (content: string): Map<string, string> => {
  const props = new Map<string, string>();

  for (const part of content.split(SEPARATOR)) {
    const [key = "", raw = ""] = part.split("=");

    props.set(key.trim().toLowerCase(), raw.trim().toLowerCase());
  }

  return props;
};

const numberOf = (raw: string): number => {
  const keyword = KEYWORDS.get(raw);

  if (keyword !== undefined) {
    return keyword;
  }

  const parsed = leadingNumber(raw);

  return Number.isNaN(parsed) ? 0 : parsed;
};

const blockingSetting = (props: Map<string, string>): string | null => {
  const scalable = props.get("user-scalable");

  if (
    scalable !== undefined &&
    scalable !== "" &&
    Math.abs(numberOf(scalable)) < 1
  ) {
    return `user-scalable=${scalable}`;
  }

  const raw = props.get("maximum-scale") ?? "";
  const max = raw === "" ? Number.NaN : numberOf(raw);

  return max >= 0 && max < MIN_SCALE ? `maximum-scale=${raw}` : null;
};

const check = (el: Element): Finding | null => {
  const settings = [
    ...DOC.querySelectorAll(
      el.ownerDocument,
      'meta[name="viewport" i][content]'
    ),
  ].map((meta) => blockingSetting(propsOf(attrOf(meta, "content") ?? "")));
  const last = settings.at(-1) ?? null;

  if (last !== null) {
    return { data: { setting: last }, rule: RULE_ID, tier: "certain" };
  }

  const earlier = settings.find((setting) => setting !== null) ?? null;

  return earlier === null
    ? null
    : {
        data: { setting: earlier },
        reason: SUPERSEDED_REASON,
        rule: RULE_ID,
        tier: "review",
      };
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
    id: RULE_ID,
    label: "zoom blocked",
    level: "aa",
    source: "WCAG 2.2",
    tier: "certain",
    title: "viewport prevents zooming",
    topOnly: true,
    wcag: "1.4.4",
  },
  scope: "document",
  value,
};

export { zoom };
