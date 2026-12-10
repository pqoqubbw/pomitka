import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { IMPROVE_FAMILIES } from "../src/core/improve";
import { CRITERIA, criteriaFor, criterionOf } from "../src/core/wcag";
import { TITLES, coverage, criteriaOf } from "../src/report/coverage";
import type { IssueJson } from "../src/report/json";
import { RULES } from "../src/rules";
import type { Source } from "../src/types";
import { SHADOW_SAFE } from "./shadow-safe";

const RECOMMENDATIONS: ReadonlySet<Source> = new Set([
  "WCAG 2.2",
  "WAI-ARIA 1.2",
  "ARIA in HTML",
]);

const RULE_FILES = new URL("../src/rules/", import.meta.url);

const SC_LITERAL = /"(?<sc>[1-4]\.\d+\.\d+)"/gu;

const ID =
  /(?:RULE_ID = |\n {4}id: )(?:"(?<id>[a-z-]+)"|\[(?<parts>"[a-z]+"(?:, "[a-z]+")*)\]\.join\("-"\))/u;

const idOf = (text: string): string | undefined => {
  const groups = ID.exec(text)?.groups;

  return groups?.id ?? groups?.parts?.replaceAll('"', "").split(", ").join("-");
};

const SOURCES: ReadonlyMap<string, string> = new Map(
  readdirSync(RULE_FILES).flatMap((file) => {
    const text = readFileSync(new URL(file, RULE_FILES), "utf-8");
    const id = idOf(text);

    return id === undefined ? [] : [[id, text] as const];
  })
);

const fileOf = (id: string): string => SOURCES.get(id) ?? "";

const issue = (wcag: string, tier: IssueJson["tier"]): IssueJson => ({
  component: [],
  data: {},
  element: "",
  fix: { text: "" },
  headline: "",
  id: wcag,
  level: "aa",
  markup: "",
  rect: { height: 0, width: 0, x: 0, y: 0 },
  rule: "x",
  selector: "",
  text: "",
  tier,
  wcag,
});

describe("wcag criteria", () => {
  it("count 86 in 2.2 and 78 in 2.1, 55 and 50 at aa", () => {
    expect(
      [
        criteriaFor("2.2", "aaa"),
        criteriaFor("2.1", "aaa"),
        criteriaFor("2.2", "aa"),
        criteriaFor("2.1", "aa"),
      ].map((list) => list.length)
    ).toStrictEqual([86, 78, 55, 50]);

    expect(new Set(CRITERIA.map((row) => row.sc)).size).toBe(CRITERIA.length);
  });

  it("have a title each", () => {
    expect(
      CRITERIA.filter((row) => (TITLES[row.sc] ?? "") === "")
    ).toStrictEqual([]);
  });
});

describe("rule meta", () => {
  it("keeps certain inside shadow roots for exactly the rules the invariance suite expects", () => {
    expect(
      RULES.filter((rule) => rule.meta.shadow === true)
        .map((rule) => rule.meta.id)
        .toSorted()
    ).toStrictEqual(SHADOW_SAFE);
  });

  it("labels every rule with its tier and a source, certain only from a recommendation", () => {
    const wrong = RULES.filter(
      (rule) =>
        rule.meta.source === undefined ||
        rule.meta.tier === undefined ||
        (rule.meta.tier === "certain" && !RECOMMENDATIONS.has(rule.meta.source))
    ).map((rule) => rule.meta.id);

    expect(wrong).toStrictEqual([]);
  });

  it("marks a rule certain exactly when its source can report certain", () => {
    const wrong = RULES.filter(
      (rule) =>
        fileOf(rule.meta.id).includes('"certain"') !==
        (rule.meta.tier === "certain")
    ).map((rule) => rule.meta.id);

    expect(wrong).toStrictEqual([]);
  });

  it("keeps improve rules to platform guidelines, improve families and no criterion", () => {
    const wrong = RULES.filter((rule) => {
      const improve = rule.meta.tier === "improve";

      return (
        improve !== fileOf(rule.meta.id).includes('"improve"') ||
        improve !== IMPROVE_FAMILIES.has(rule.meta.family) ||
        (improve &&
          (rule.meta.source !== "platform guideline" ||
            rule.meta.wcag !== "" ||
            rule.meta.level !== "aa" ||
            /"(?:certain|review)"/u.test(fileOf(rule.meta.id))))
      );
    }).map((rule) => rule.meta.id);

    expect(wrong).toStrictEqual([]);
  });

  it("cites a criterion on every rule outside the improve tier", () => {
    const wrong = RULES.filter(
      (rule) =>
        rule.meta.tier !== "improve" &&
        criterionOf(rule.meta.wcag) === undefined
    ).map((rule) => rule.meta.id);

    expect(wrong).toStrictEqual([]);
  });

  it("maps every criterion a rule can cite", () => {
    const missing = RULES.flatMap((rule) => {
      const cited = [...fileOf(rule.meta.id).matchAll(SC_LITERAL)].map(
        (match) => match.groups?.sc ?? ""
      );
      const mapped = criteriaOf(rule);

      return cited
        .filter((sc) => !mapped.includes(sc) || criterionOf(sc) === undefined)
        .map((sc) => `${rule.meta.id} ${sc}`);
    });

    expect(missing).toStrictEqual([]);
  });
});

const aria = (rule: string, wcag: string): IssueJson => ({
  ...issue(wcag, "certain"),
  rule,
  spec: "WAI-ARIA 1.2",
});

describe(coverage, () => {
  it("is partly where rules exist and person where none do", () => {
    const result = coverage(
      { issues: [issue("1.4.3", "certain"), issue("1.4.3", "review")] },
      RULES,
      { level: "aa" }
    );
    const row = (sc: string) =>
      result.criteria.find((criterion) => criterion.sc === sc);

    expect(row("1.4.3")).toMatchObject({
      findings: { certain: 1, review: 1 },
      rules: ["contrast", "placeholder-contrast"],
      state: "partly",
    });

    expect(row("1.2.4")).toMatchObject({ rules: [], state: "person" });

    expect(
      result.criteria.flatMap((criterion) => criterion.rules)
    ).not.toContain("video-inline");

    expect(row("1.4.6")).toBeUndefined();
    expect(result.totals).toStrictEqual({ checked: 0, partly: 43, person: 12 });
  });

  it("counts a certain finding that rests only on ARIA as a review of the related criterion", () => {
    const result = coverage(
      {
        issues: [aria("aria-attr", "4.1.2"), aria("aria-parent", "1.3.1")],
      },
      RULES,
      { level: "aa" }
    );
    const row = (sc: string) =>
      result.criteria.find((criterion) => criterion.sc === sc)?.findings;

    expect([row("4.1.2"), row("1.3.1")]).toStrictEqual([
      { certain: 0, review: 1 },
      { certain: 1, review: 0 },
    ]);
  });

  it("calls a criterion checked only when a full mapping and a certain rule meet", () => {
    const result = coverage({ issues: [] }, RULES, {
      full: new Set(["2.4.2", "1.2.4"]),
      level: "aa",
      wcag: "2.1",
    });
    const states = Object.fromEntries(
      result.criteria.map((row) => [row.sc, row.state])
    );

    expect(states["2.4.2"]).toBe("checked");
    expect(states["1.2.4"]).toBe("person");
    expect(states["4.1.1"]).toBe("partly");
    expect(states["2.5.8"]).toBeUndefined();
  });
});
