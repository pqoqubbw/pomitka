import { describe, expect, it } from "vitest";

import { CLI_META } from "../src/cli/coverage";
import { RULES } from "../src/rules";
import { CLI_RULES } from "../src/rules/cli";

describe("cli rules", () => {
  it("lists every rule that does not wait for user input, in order", () => {
    expect(CLI_RULES.map((rule) => rule.meta.id)).toStrictEqual(
      RULES.filter((rule) => rule.meta.input !== true).map(
        (rule) => rule.meta.id
      )
    );
  });

  it("keeps the cli coverage table in step with the wcag cli rules", () => {
    expect(CLI_META).toStrictEqual(
      CLI_RULES.filter((rule) => rule.meta.tier !== "improve").map((rule) => [
        rule.meta.id,
        rule.meta.wcag,
        rule.meta.level,
      ])
    );
  });

  it("marks only live rules as input rules", () => {
    expect(
      RULES.filter(
        (rule) => rule.meta.input === true && rule.scope !== "live"
      ).map((rule) => rule.meta.id)
    ).toStrictEqual([]);
  });
});
