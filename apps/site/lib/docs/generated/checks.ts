import { CLI_RULES } from "../../../../../packages/pomitka/src/rules/cli";
import { RULES } from "../../../../../packages/pomitka/src/rules/index";
import type { Rule } from "../../../../../packages/pomitka/src/types";
import { sentence } from "../../../../../packages/pomitka/src/ui/category";
import {
  GROUP,
  IMPROVE_GROUPS,
  WCAG_GROUPS,
  groupIdOf,
} from "../../../../../packages/pomitka/src/ui/groups";
import type { GroupId } from "../../../../../packages/pomitka/src/ui/groups";

type Page = { title: string; description: string; markdown: string };

const NUMBERS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
];

const IN_CLI: ReadonlySet<string> = new Set(
  CLI_RULES.map((rule) => rule.meta.id)
);

const NONE = "—";

const HEAD = ["Check", "Rule", "Criterion", "Highest tier", "Runs in"];

const ATTRIBUTE = /(?<![\w-])(?:aria-[a-z]+|lang)(?![\w-])/gu;

const code = (text: string): string => `\`${text}\``;

const titleOf = (rule: Rule): string =>
  sentence(rule.meta.title).replaceAll(ATTRIBUTE, (name) => code(name));

const rulesOf = (group: GroupId): Rule[] =>
  RULES.filter((rule) => groupIdOf(rule) === group);

const runsIn = (rule: Rule): string =>
  IN_CLI.has(rule.meta.id) ? "" : "page only";

const wcagRow = (rule: Rule): string =>
  `| ${titleOf(rule)} | ${code(rule.meta.id)} | ${code(`${rule.meta.wcag} ${rule.meta.level.toUpperCase()}`)} | ${code(rule.meta.tier ?? "certain")} | ${runsIn(rule)} |`;

const improveRow = (rule: Rule): string =>
  `| ${titleOf(rule)} | ${code(rule.meta.id)} | ${NONE} | ${code(rule.meta.tier ?? "improve")} | ${runsIn(rule)} |`;

const groupSection = (
  group: GroupId,
  head: readonly string[],
  line: (rule: Rule) => string
): string => {
  const rules = rulesOf(group);

  return [
    `### ${GROUP[group].label} (${rules.length})`,
    [
      `| ${head.join(" | ")} |`,
      `|${head.map(() => "---").join("|")}|`,
      ...rules.map((rule) => line(rule)),
    ].join("\n"),
  ].join("\n\n");
};

const countWord = (count: number): string => NUMBERS[count] ?? String(count);

const markdownOf = (): Page => {
  const wcag = WCAG_GROUPS.flatMap((group) => rulesOf(group));
  const improve = IMPROVE_GROUPS.flatMap((group) => rulesOf(group));
  const input = RULES.filter((rule) => !IN_CLI.has(rule.meta.id));
  const sections = [
    `The CLI runs ${IN_CLI.size} of the ${RULES.length} checks. The other ${input.length} watch how a person uses the page, such as pressing Tab through a form, so they run only on the page you have open, not in \`check\` or \`verify\`. The tables mark them page only.`,
    "## WCAG checks",
    `${wcag.length} WCAG checks in ${countWord(WCAG_GROUPS.length)} groups. Each row shows the check, its rule id, its WCAG criterion and level, and the highest tier it can report. AAA checks run only when the level is AAA.`,
    ...WCAG_GROUPS.map((group) =>
groupSection(group, HEAD, wcagRow)
    ),
    "## Improve checks",
    `${improve.length} improve checks in ${countWord(IMPROVE_GROUPS.length)} groups. They give advice beyond WCAG and never count toward WCAG or the CLI exit code.`,
    ...IMPROVE_GROUPS.map((group) =>
      groupSection(group, HEAD, improveRow)
    ),
  ];

  return {
    description: "Every check pomitka runs, in the same groups as in settings.",
    markdown: `${sections.join("\n\n")}\n`,
    title: `All ${RULES.length} checks`,
  };
};

export { markdownOf };
