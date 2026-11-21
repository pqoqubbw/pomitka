import { describe, expect, it } from "vitest";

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

  it("marks only live rules as input rules", () => {
    expect(
      RULES.filter(
        (rule) => rule.meta.input === true && rule.scope !== "live"
      ).map((rule) => rule.meta.id)
    ).toStrictEqual([]);
  });
});
