import { DOC } from "../core/doc";
import { attrOf } from "../core/el";
import { hasPrefix } from "../core/native";
import { leadingNumber } from "../core/number";
import { code, note } from "../core/sheet";
import { joinedPropsOf, propsOf } from "../core/viewport";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "zoom";

const MIN_SCALE = 2;

const KEYWORDS: ReadonlyMap<string, number> = new Map([
  ["device-height", 10],
  ["device-width", 10],
  ["no", 0],
  ["yes", 1],
]);

const SUPERSEDED_REASON =
  "a later viewport meta replaces this one in browsers, but ACT b4f0c3 checks every viewport meta";

const SEMICOLON_REASON =
  "browsers read the semicolons in this viewport meta in different ways, and only some of them block zoom";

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

type Setting = { split: boolean; text: string };

const settingOf = (content: string): Setting | null => {
  const apart = blockingSetting(propsOf(content));
  const joined = content.includes(";")
    ? blockingSetting(joinedPropsOf(content))
    : apart;
  const text = apart ?? joined;

  return text === null
    ? null
    : { split: apart === null || joined === null, text };
};

const check = (el: Element): Finding | null => {
  const settings = [
    ...DOC.querySelectorAll(
      el.ownerDocument,
      'meta[name="viewport" i][content]'
    ),
  ].map((meta) => settingOf(attrOf(meta, "content") ?? ""));
  const last = settings.at(-1) ?? null;
  const found = last ?? settings.find((setting) => setting !== null) ?? null;

  if (found === null) {
    return null;
  }

  const data = { setting: found.text };

  if (last === null) {
    return { data, reason: SUPERSEDED_REASON, rule: RULE_ID, tier: "review" };
  }

  return last.split
    ? { data, reason: SEMICOLON_REASON, rule: RULE_ID, tier: "review" }
    : { data, rule: RULE_ID, tier: "certain" };
};

const headline = (issue: Issue): string => `${issue.data?.setting} blocks zoom`;

const value = (): string => "zoom blocked";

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

const lineOf = (issue: Issue): string => {
  if (issue.reason === SEMICOLON_REASON) {
    return "Separated the settings with commas";
  }

  if (issue.tier === "review") {
    return "A later viewport meta overrides it";
  }

  return hasPrefix(String(issue.data?.setting), "user-scalable")
    ? "Turned pinch zoom back on"
    : "Removed the cap on pinch zoom";
};

const card = (issue: Issue): CardCopy => ({
  line: lineOf(issue),
  sheet: [
    code("", String(issue.data?.setting)),
    note("keep the rest of content"),
  ],
});

const zoom: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Zoom?",
    family: "page",
    help: "people with low vision need to zoom the page to at least 200 percent.",
    id: RULE_ID,
    label: "zoom blocked",
    level: "aa",
    source: "WCAG 2.2",
    tier: "certain",
    title: "viewport blocks zoom",
    topOnly: true,
    wcag: "1.4.4",
  },
  scope: "document",
  value,
};

export { zoom };
