import { roleOf } from "../core/aria";
import { describe } from "../core/dom";
import { attrOf } from "../core/el";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  SheetRow,
} from "../types";

const RULE_ID = "aria-range";

const INTEGER = /^[-+]?\d+$/u;

const NUMBER = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/iu;

const intOf = (el: Element, attribute: string): number | null => {
  const raw = attrOf(el, attribute)?.trim() ?? "";

  return INTEGER.test(raw) ? Math.trunc(Number(raw)) : null;
};

const numberOf = (el: Element, attribute: string): number | null => {
  const raw = attrOf(el, attribute)?.trim() ?? "";

  return NUMBER.test(raw) ? Number(raw) : null;
};

const finding = (
  problem: string,
  detail: string,
  reason?: string,
  bound = ""
): Finding => {
  const data = bound === "" ? { detail, problem } : { bound, detail, problem };

  return reason === undefined
    ? { data, rule: RULE_ID, tier: "certain" }
    : { data, reason, rule: RULE_ID, tier: "review" };
};

const SHOULD = "WAI-ARIA asks for this, but browsers clamp the value";

const indexFindings = (el: Element): Finding[] => {
  const out: Finding[] = [];
  const position = intOf(el, "aria-posinset");
  const size = intOf(el, "aria-setsize");

  if (position !== null && position < 1) {
    out.push(finding("posinset", `aria-posinset="${position}"`));
  }

  if (position !== null && size !== null && size >= 0 && position > size) {
    out.push(
      finding(
        "posinset-size",
        `aria-posinset="${position}" aria-setsize="${size}"`
      )
    );
  }

  for (const attribute of ["aria-colindex", "aria-rowindex"]) {
    const index = intOf(el, attribute);

    if (index !== null && index < 1) {
      out.push(finding("index", `${attribute}="${index}"`));
    }
  }

  const level = intOf(el, "aria-level");

  if (level !== null && level < 1) {
    out.push(finding("level", `aria-level="${level}"`, SHOULD));
  }

  return out;
};

const valueFindings = (el: Element): Finding[] => {
  const min = numberOf(el, "aria-valuemin");
  const max = numberOf(el, "aria-valuemax");
  const now = numberOf(el, "aria-valuenow");

  if (min !== null && max !== null && min > max) {
    return [
      finding(
        "min-max",
        `aria-valuemin="${min}" aria-valuemax="${max}"`,
        SHOULD
      ),
    ];
  }

  if (min !== null && now !== null && now < min) {
    return [
      finding(
        "now",
        `aria-valuenow="${now}"`,
        SHOULD,
        `aria-valuemin="${min}"`
      ),
    ];
  }

  if (max !== null && now !== null && now > max) {
    return [
      finding(
        "now",
        `aria-valuenow="${now}"`,
        SHOULD,
        `aria-valuemax="${max}"`
      ),
    ];
  }

  return [];
};

const check = (el: Element): Finding[] | null => {
  const out = [...indexFindings(el), ...valueFindings(el)];

  return out.length === 0 ? null : out;
};

const HEADLINES: Record<string, string> = {
  index: "index must start at 1",
  level: "aria-level must be 1 or more",
  "min-max": "aria-valuemin is above aria-valuemax",
  now: "aria-valuenow is out of range",
  posinset: "aria-posinset must be 1 or more",
  "posinset-size": "aria-posinset is above aria-setsize",
};

const headline = (issue: Issue): string =>
  HEADLINES[String(issue.data?.problem)] ?? "aria value is out of range";

const value = (): string => "out of range";

const PAIR = /(?<name>[\w-]+)="(?<value>[^"]*)"/gu;

const RENUMBER: Record<string, string> = {
  "aria-colindex": "Renumber every column in the row",
  "aria-rowindex": "Renumber every row in the table",
};

const NOUNS = new Set(["article", "option", "row", "tab"]);

const CHECK_READER = "check what a screen reader says";

const pairsOf = (detail: string): [string, string][] =>
  [...detail.matchAll(PAIR)].map((match) => [
    match.groups?.name ?? "",
    match.groups?.value ?? "",
  ]);

const nounOf = (el: Element): string => {
  const role = roleOf(el);

  return NOUNS.has(role) ? role : "item";
};

const context = (text: string): SheetRow => ({ kind: "code", sign: "", text });

const renumber = (name: string, raw: string): SheetRow[] => [
  { kind: "code", sign: "-", text: `${name}="${raw}"` },
  { kind: "code", sign: "+", text: `${name}="1"` },
];

const card = (issue: Issue): CardCopy => {
  const detail = String(issue.data?.detail ?? "");
  const pairs = pairsOf(detail);
  const [[name, raw] = ["", ""]] = pairs;
  const noun = nounOf(issue.el);

  switch (String(issue.data?.problem ?? "")) {
    case "index": {
      return {
        line: RENUMBER[name] ?? "Renumber every cell",
        sheet: renumber(name, raw),
      };
    }

    case "posinset": {
      return {
        line: `Renumber every ${noun} in the set`,
        sheet: renumber(name, raw),
      };
    }

    case "posinset-size": {
      const size = pairs[1]?.[1] ?? "";

      return {
        line: "This item sits past the set's end",
        sheet: [
          { kind: "code", sign: "-", text: `aria-setsize="${size}"` },
          { kind: "code", sign: "+", text: 'aria-setsize="…"' },
          { kind: "note", text: `count every ${noun} in the set` },
        ],
      };
    }

    case "level": {
      return {
        line: "Browsers clamp it to a valid level",
        sheet: [
          context(detail),
          { kind: "note", text: "check the level it announces" },
        ],
      };
    }

    case "min-max": {
      return {
        line: "The range runs backwards",
        sheet: [
          ...pairs.map(([key, val]) => context(`${key}="${val}"`)),
          { kind: "note", text: CHECK_READER },
        ],
      };
    }

    default: {
      const bound = String(issue.data?.bound ?? "");

      return {
        line: "Browsers clamp it into the range",
        sheet: [
          ...(bound === "" ? [] : [context(bound)]),
          context(detail),
          { kind: "note", text: CHECK_READER },
        ],
      };
    }
  }
};

const fix = (): Fix => ({
  text: "keep positions, levels and values inside the range the attributes describe",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", String(issue.data?.detail)],
    ["where", describe(issue.el)],
  ],
});

const ariaRange: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "ARIA range?",
    family: "aria",
    gate: { attributes: true },
    help: "assistive tech reads positions, levels and values from these attributes, so impossible numbers mislead.",
    id: RULE_ID,
    inputs: "dom",
    label: "aria",
    level: "a",
    local: true,
    shadow: true,
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "aria value is out of range",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { ariaRange };
