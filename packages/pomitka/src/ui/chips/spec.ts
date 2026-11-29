import { valueOf } from "../../report/describe";
import type { Issue, Rule } from "../../types";
import { isFine } from "../answered";
import { sentence } from "../category";
import { groupIdOf } from "../groups";
import type { ChipSpec } from "../overlay";
import { isNumeric } from "./chip";

const textOf = (issue: Issue, rule: Rule | undefined): string => {
  if (issue.tier === "review") {
    return rule?.meta.ask ?? `${sentence(rule?.meta.label ?? issue.rule)}?`;
  }

  const value = rule ? valueOf(issue, rule) : issue.rule;

  return sentence(isNumeric(value) ? value : (rule?.meta.label ?? value));
};

const chipOf = (issue: Issue, rule: Rule | undefined): ChipSpec => ({
  group: groupIdOf(rule),
  hollow: isFine(issue),
  key: issue.key,
  text: textOf(issue, rule),
  tier: issue.tier,
});

export { chipOf };
