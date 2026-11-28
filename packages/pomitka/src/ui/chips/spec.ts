import type { Issue, Rule } from "../../types";
import { isFine } from "../answered";
import { sentence } from "../category";
import { groupIdOf } from "../groups";
import type { ChipSpec } from "../overlay";

const textOf = (issue: Issue, rule: Rule | undefined): string => {
  const label = rule?.meta.label ?? issue.rule;

  if (issue.tier === "review") {
    return rule?.meta.ask ?? `${sentence(label)}?`;
  }

  return sentence(rule?.value?.(issue) ?? label);
};

const chipOf = (issue: Issue, rule: Rule | undefined): ChipSpec => ({
  group: groupIdOf(rule),
  hollow: isFine(issue),
  key: issue.key,
  text: textOf(issue, rule),
  tier: issue.tier,
});

export { chipOf };
