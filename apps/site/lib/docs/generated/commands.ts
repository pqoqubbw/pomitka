import {
  COMMANDS,
  ENV,
  ENV_GROUPS,
  EXIT_CODES,
  EXIT_ORDER,
  GLOBAL_FLAGS,
  defaultOf,
  flagOf,
} from "../../../../../packages/pomitka/src/cli/meta";
import type {
  Command,
  EnvVar,
  ExitCode,
  Flag,
} from "../../../../../packages/pomitka/src/cli/meta";

type Page = { title: string; description: string; markdown: string };

const EXIT_GROUPS: readonly (readonly [ExitCode["group"], string])[] = [
  ["findings", "Findings"],
  ["problems", "Run problems"],
  ["signals", "Signals"],
];

const row = (head: string, body: string): string =>
  `- ${head}\n\n  ${body}`;

const fields = (rows: readonly string[]): string =>
  [":::fields", rows.join("\n\n"), ":::"].join("\n");

const code = (text: string): string => `\`${text}\``;

const flagRow = (flag: Flag, command?: Command): string => {
  const name =
    flag.short === undefined ? flag.name : `${flag.name}, ${flag.short}`;
  const fallback = defaultOf(flag, command?.name);
  const head = [
    code(name),
    ...(flag.value === undefined ? [] : [code(flag.value)]),
    ...(fallback === undefined ? [] : [`default ${fallback}`]),
  ].join(" ");

  return row(head, flag.help);
};

const flagsOf = (names: readonly string[]): Flag[] =>
  names.flatMap((name) => {
    const flag = flagOf(name);

    return flag === undefined ? [] : [flag];
  });

const flagBlocks = (command: Command): string[] => {
  if (command.flags.length === 0) {
    return [];
  }

  if (command.groups === undefined) {
    return [
      fields(flagsOf(command.flags).map((flag) => flagRow(flag, command))),
    ];
  }

  return command.groups.flatMap((group) => [
    `### ${group.label}`,
    fields(flagsOf(group.flags).map((flag) => flagRow(flag, command))),
  ]);
};

const commandSection = (command: Command): string =>
  [
    `## ${command.name}`,
    ["```sh", `npx pomitka ${command.name} ${command.args}`.trim(), "```"].join(
      "\n"
    ),
    command.lead,
    ...flagBlocks(command),
  ].join("\n\n");

const exitRow = (exit: ExitCode): string => row(code(String(exit.code)), exit.about);

const envRow = (variable: EnvVar): string => {
  const head = [
    code(variable.names.join(", ")),
    ...(variable.value === undefined ? [] : [code(variable.value)]),
    ...(variable.default === undefined ? [] : [`default ${variable.default}`]),
  ].join(" ");

  return row(head, variable.help);
};

const orderText = (): string => {
  const [first, ...rest] = EXIT_ORDER.map(String);
  const last = rest.pop();

  return `When several apply, the code is ${first}, then ${rest.join(", ")} and ${last}.`;
};

const markdownOf = (): Page => {
  const sections = [
    ...COMMANDS.map((command) => commandSection(command)),
    [
      "## Global flags",
      "Every command takes these.",
      fields(flagsOf(GLOBAL_FLAGS).map((flag) => flagRow(flag))),
    ].join("\n\n"),
    [
      "## Exit codes",
      ...EXIT_GROUPS.flatMap(([group, label]) => [
        `### ${label}`,
        fields(
          EXIT_CODES.filter((exit) => exit.group === group).map((exit) =>
            exitRow(exit)
          )
        ),
      ]),
      orderText(),
    ].join("\n\n"),
    [
      "## Environment variables",
      ...ENV_GROUPS.flatMap(([group, label]) => [
        `### ${label}`,
        fields(
          ENV.filter((variable) => variable.group === group).map((variable) =>
            envRow(variable)
          )
        ),
      ]),
    ].join("\n\n"),
  ];

  return {
    description:
      "Every command, flag, exit code and environment variable of the pomitka CLI.",
    markdown: `${sections.join("\n\n")}\n`,
    title: "Command reference",
  };
};

export { markdownOf };
