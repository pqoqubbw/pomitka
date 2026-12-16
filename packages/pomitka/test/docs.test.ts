import { existsSync, readdirSync, readFileSync } from "node:fs";
import nodePath from "node:path";

import { describe, expect, it } from "vitest";

import { markdownOf as changelogPage } from "../../../apps/site/lib/docs/generated/changelog";
import { markdownOf as checksPage } from "../../../apps/site/lib/docs/generated/checks";
import { markdownOf as commandsPage } from "../../../apps/site/lib/docs/generated/commands";
import { EXIT_OF } from "../src/cli/failure";
import { exitCodeOf } from "../src/cli/format";
import {
  COMMANDS,
  EXIT_CODES,
  FLAGS,
  GLOBAL_FLAGS,
  commandOf,
} from "../src/cli/meta";
import {
  ENV,
  EXIT_ABOUT,
  EXIT_ORDER,
  FLAG_GROUPS,
  LEADS,
} from "../src/cli/reference";
import { CLI_RULES } from "../src/rules/cli";
import { RULES } from "../src/rules/index";

type Doc = { name: string; text: string };

type Page = { title: string; description: string; markdown: string };

const ROOT = nodePath.resolve(import.meta.dirname, "../../..");
const PACKAGE = nodePath.join(ROOT, "packages/pomitka");
const CONTENT = nodePath.join(ROOT, "apps/site/content/docs");
const NAV = nodePath.join(ROOT, "apps/site/content/nav.ts");

const FOREIGN_FLAGS = new Set([
  "--allow-insecure-localhost",
  "--experimental-https",
  "--path",
  "--save-dev",
]);

const PLATFORM_ENV = new Set([
  "DISPLAY",
  "GITHUB_EVENT_NAME",
  "LOCALAPPDATA",
  "PROGRAMFILES",
  "PROGRAMFILES(X86)",
  "TERM_PROGRAM",
  "WAYLAND_DISPLAY",
  "WT_SESSION",
  "XDG_CACHE_HOME",
  "npm_config_user_agent",
  "npm_execpath",
]);

const CODE_SPAN = /`(?<span>[^`\n]+)`/gu;
const FENCE = /^```(?<lang>[a-z]*)[^\n]*\n(?<body>[\s\S]*?)^```/gmu;
const FLAG = /(?<![\w-])--[a-z][a-z-]*/gu;
const POMITKA_ENV = /\bPOMITKA_[A-Z_]+\b/gu;
const PACKAGE_IMPORT =
  /(?:from\s+|import\s*\(\s*|import\s+)["'](?<spec>pomitka(?:\/[^"']*)?)["']/gu;
const RUN = /\bpomitka\s+(?<command>[a-z]+)(?<rest>[^\n`|]*)/gu;
const REASON_FIELD = /reason"?:\s*"(?<value>[a-z_]+)"/gu;
const FAILURE_LINE = /\b(?:reason|exits?|fails?)\b/u;
const SNAKE = /^[a-z]+(?:_[a-z]+)+$/u;
const COUNT =
  /(?<pre>(?<of>\d+) of the )?(?<count>\d+)(?<words>(?: [A-Za-z-]+){0,2}) (?:checks|rules)\b(?<after>(?: [A-Za-z-]+){0,3})/gu;
const ENV_READ = /\benv(?:\.(?<dot>[A-Za-z_]\w*)|\["(?<key>[^"]+)"\])/gu;
const AGENT_VARS = /vars: \[(?<list>[^\]]*)\]/gu;
const TIERS_BLOCK = /^:::tiers\n[\s\S]*?^:::$/mu;

const read = (path: string): string => readFileSync(path, "utf-8");

const contentDocs = (): Doc[] =>
  existsSync(CONTENT)
    ? readdirSync(CONTENT)
        .filter((name) => name.endsWith(".md"))
        .map((name) => ({
          name: `content/docs/${name}`,
          text: read(nodePath.join(CONTENT, name)),
        }))
    : [];

const GENERATED: readonly (readonly [string, () => Page])[] = [
  ["generated/checks", checksPage],
  ["generated/commands", commandsPage],
  ["generated/changelog", changelogPage],
];

const generatedDocs = (): Doc[] =>
  GENERATED.map(([name, page]) => {
    const { description, markdown, title } = page();

    return { name, text: `# ${title}\n\n${description}\n\n${markdown}` };
  });

const proseDocs = (): Doc[] => [
  ...contentDocs(),
  { name: "README.md", text: read(nodePath.join(ROOT, "README.md")) },
  {
    name: "SKILL.md",
    text: read(nodePath.join(PACKAGE, "skills/pomitka/SKILL.md")),
  },
];

const allDocs = (): Doc[] => [...proseDocs(), ...generatedDocs()];

const spansOf = (text: string): string[] =>
  [...text.matchAll(CODE_SPAN)].map((match) => match.groups?.span ?? "");

const fencesOf = (text: string): { lang: string; body: string }[] =>
  [...text.matchAll(FENCE)].map((match) => ({
    body: match.groups?.body ?? "",
    lang: match.groups?.lang ?? "",
  }));

const withoutFences = (text: string): string => text.replaceAll(FENCE, "");

const pomitkaLines = (text: string): string[] => [
  ...spansOf(withoutFences(text)),
  ...fencesOf(text)
    .filter(({ lang }) => lang === "sh" || lang === "bash" || lang === "")
    .flatMap(({ body }) => body.split("\n")),
];

const FLAG_NAMES = new Set(
  FLAGS.flatMap((flag) =>
    flag.short === undefined ? [flag.name] : [flag.name, flag.short]
  )
);

const ENV_NAMES = new Set(ENV.flatMap((variable) => variable.names));

const unknownFlags = (doc: Doc): string[] =>
  [
    ...spansOf(withoutFences(doc.text)).flatMap((span) =>
      span.startsWith("--") || span.includes("pomitka")
        ? [...span.matchAll(FLAG)].map((match) => match[0])
        : []
    ),
    ...pomitkaLines(doc.text).flatMap((line) =>
      line.includes("pomitka ")
        ? [...line.matchAll(FLAG)].map((match) => match[0])
        : []
    ),
  ]
    .filter((flag) => !FLAG_NAMES.has(flag) && !FOREIGN_FLAGS.has(flag))
    .map((flag) => `${doc.name}: ${flag}`);

const misplacedFlags = (doc: Doc): string[] =>
  pomitkaLines(doc.text).flatMap((line) =>
    [...line.matchAll(RUN)].flatMap((match) => {
      const command = commandOf(match.groups?.command);

      if (command === undefined) {
        return [];
      }

      const allowed = new Set([...command.flags, ...GLOBAL_FLAGS]);

      return [...(match.groups?.rest ?? "").matchAll(FLAG)]
        .map((flag) => flag[0])
        .filter((flag) => FLAG_NAMES.has(flag) && !allowed.has(flag))
        .map((flag) => `${doc.name}: ${command.name} ${flag}`);
    })
  );

const REASONS = new Set(Object.keys(EXIT_OF));

const CAUSES = new Set(
  [
    ...(
      /cause\?: (?<list>[^;]+);/u.exec(
        read(nodePath.join(PACKAGE, "src/cli/failure.ts"))
      )?.groups?.list ?? ""
    ).matchAll(/"(?<name>[a-z_]+)"/gu),
  ].map((match) => match.groups?.name ?? "")
);

const unknownReasons = (doc: Doc): string[] =>
  [
    ...[...doc.text.matchAll(REASON_FIELD)].map(
      (match) => match.groups?.value ?? ""
    ),
    ...doc.text
      .split("\n")
      .filter((line) => FAILURE_LINE.test(line))
      .flatMap((line) => spansOf(line))
      .filter((span) => SNAKE.test(span) && !CAUSES.has(span)),
  ]
    .filter((value) => !REASONS.has(value))
    .map((value) => `${doc.name}: ${value}`);

const WCAG_COUNT = RULES.filter((rule) => rule.meta.tier !== "improve").length;
const IMPROVE_COUNT = RULES.length - WCAG_COUNT;
const AAA_COUNT = RULES.filter((rule) => rule.meta.level === "aaa").length;
const INPUT_COUNT = RULES.filter((rule) => rule.meta.input === true).length;

const expectedOf = (words: string, after: string): number | null => {
  const said = words.toLowerCase().trim();
  const next = after.toLowerCase();

  if (said.includes("wcag")) {
    return WCAG_COUNT;
  }

  if (said.includes("improve")) {
    return IMPROVE_COUNT;
  }

  if (said.includes("aaa")) {
    return AAA_COUNT;
  }

  if (said.includes("cli")) {
    return CLI_RULES.length;
  }

  if (
    /input|browser|watch/u.test(said) ||
    /^ (?:watch|need|only run)/u.test(next)
  ) {
    return INPUT_COUNT;
  }

  return said === "" || said === "of its" ? RULES.length : null;
};

const wrongCounts = (doc: Doc): string[] =>
  [...doc.text.matchAll(COUNT)].flatMap((match) => {
    const { after = "", count = "", of, words = "" } = match.groups ?? {};
    const claims: [number, number | null, string][] = [
      [Number(count), expectedOf(words, after), match[0]],
      ...(of === undefined
        ? []
        : [
            [Number(of), CLI_RULES.length, match[0]] as [
              number,
              number,
              string,
            ],
          ]),
    ];

    return claims
      .filter(([said, real]) => said !== real)
      .map(
        ([said, real, phrase]) =>
          `${doc.name}: "${phrase.trim()}" says ${said}, ${real === null ? "no known count matches its words" : `the code has ${real}`}`
      );
  });

const exportsOf = (json: unknown): string[] =>
  typeof json === "object" &&
  json !== null &&
  "exports" in json &&
  typeof json.exports === "object" &&
  json.exports !== null
    ? Object.keys(json.exports)
    : [];

const EXPORTS = new Set(
  exportsOf(JSON.parse(read(nodePath.join(PACKAGE, "package.json"))))
);

const badImports = (doc: Doc): string[] =>
  fencesOf(doc.text)
    .filter(({ lang }) => ["js", "jsx", "ts", "tsx"].includes(lang))
    .flatMap(({ body }) =>
      [...body.matchAll(PACKAGE_IMPORT)].map(
        (match) => match.groups?.spec ?? ""
      )
    )
    .filter((spec) => !EXPORTS.has(`.${spec.slice("pomitka".length)}`))
    .map((spec) => `${doc.name}: ${spec}`);

const cliSources = (): string[] =>
  [
    ...readdirSync(nodePath.join(PACKAGE, "src/cli"), { recursive: true }),
    "../vite.ts",
  ]
    .map(String)
    .filter((name) => name.endsWith(".ts"))
    .map((name) => read(nodePath.join(PACKAGE, "src/cli", name)));

const envReads = (): Set<string> =>
  new Set(
    cliSources().flatMap((source) => [
      ...[...source.matchAll(ENV_READ)].map(
        (match) => match.groups?.dot ?? match.groups?.key ?? ""
      ),
      ...[...source.matchAll(POMITKA_ENV)].map((match) => match[0]),
      ...[...source.matchAll(AGENT_VARS)].flatMap((match) =>
        [...(match.groups?.list ?? "").matchAll(/"(?<name>\w+)"/gu)].map(
          (name) => name.groups?.name ?? ""
        )
      ),
    ])
  );

describe("docs", () => {
  it("name only flags the cli has, on the commands that take them", () => {
    expect(
      allDocs().flatMap((doc) => [...unknownFlags(doc), ...misplacedFlags(doc)])
    ).toStrictEqual([]);
  });

  it("name only POMITKA_ variables the cli reads", () => {
    expect(
      allDocs().flatMap((doc) =>
        [...doc.text.matchAll(POMITKA_ENV)]
          .map((match) => match[0])
          .filter((name) => !ENV_NAMES.has(name))
          .map((name) => `${doc.name}: ${name}`)
      )
    ).toStrictEqual([]);
  });

  it("name only failure reasons the cli reports", () => {
    expect(allDocs().flatMap((doc) => unknownReasons(doc))).toStrictEqual([]);
  });

  it("give the real number of checks and rules", () => {
    const nav = existsSync(NAV)
      ? [{ name: "content/nav.ts", text: read(NAV) }]
      : [];

    expect(
      [...allDocs(), ...nav].flatMap((doc) => wrongCounts(doc))
    ).toStrictEqual([]);
  });

  it("keep the tiers block the same on introduction and quick start", () => {
    const [intro, quick] = ["introduction.md", "quick-start.md"].map(
      (name) => TIERS_BLOCK.exec(read(nodePath.join(CONTENT, name)))?.[0]
    );

    expect(intro).toBeDefined();
    expect(quick).toBe(intro);
  });

  it("import only entries the package exports", () => {
    expect(allDocs().flatMap((doc) => badImports(doc))).toStrictEqual([]);
  });
});

describe("cli meta", () => {
  it("orders the page outcomes the way exitCodeOf picks them", () => {
    expect([
      exitCodeOf({ certain: 1, failed: 1, incomplete: true, signIn: 1 }),
      exitCodeOf({ certain: 1, incomplete: true, signIn: 1 }),
      exitCodeOf({ certain: 1, incomplete: true }),
      exitCodeOf({ certain: 0, incomplete: true }),
    ]).toStrictEqual(EXIT_ORDER.slice(1));
  });

  it("lists every environment variable the cli reads", () => {
    expect(
      [...envReads()]
        .filter((name) => !ENV_NAMES.has(name) && !PLATFORM_ENV.has(name))
        .toSorted()
    ).toStrictEqual([]);
  });

  it("groups every flag of a command exactly once", () => {
    const grouped = COMMANDS.filter(
      (command) => FLAG_GROUPS[command.name] !== undefined
    );

    expect(
      grouped.map((command) => ({
        flags: FLAG_GROUPS[command.name]
          ?.flatMap((group) => group.flags)
          .toSorted(),
        name: command.name,
      }))
    ).toStrictEqual(
      grouped.map((command) => ({
        flags: command.flags.toSorted(),
        name: command.name,
      }))
    );
  });

  it("gives every command a lead and only those", () => {
    expect(Object.keys(LEADS).toSorted()).toStrictEqual(
      COMMANDS.map((command) => command.name).toSorted()
    );

    expect(
      COMMANDS.filter((command) => LEADS[command.name].trim() === "")
    ).toStrictEqual([]);
  });

  it("groups flags only for commands that exist", () => {
    const names = new Set<string>(COMMANDS.map((command) => command.name));

    expect(
      Object.keys(FLAG_GROUPS).filter((name) => !names.has(name))
    ).toStrictEqual([]);
  });

  it("explains every exit code and only those", () => {
    expect(
      Object.keys(EXIT_ABOUT)
        .map(Number)
        .toSorted((a, b) => a - b)
    ).toStrictEqual(
      EXIT_CODES.map(({ code }) => code).toSorted((a, b) => a - b)
    );
  });

  it("orders exactly the exit codes a run can end with", () => {
    expect(EXIT_ORDER.toSorted((a, b) => a - b)).toStrictEqual(
      EXIT_CODES.map(({ code }) => code)
        .filter((code) => code !== 0 && EXIT_ABOUT[code]?.group !== "signals")
        .toSorted((a, b) => a - b)
    );
  });

  it("names every failure reason under its own exit code", () => {
    const named = EXIT_CODES.flatMap(({ code }) =>
      spansOf(EXIT_ABOUT[code]?.about ?? "")
        .filter((span) => REASONS.has(span))
        .map((reason) => `${reason} ${code}`)
    );

    expect(named.toSorted()).toStrictEqual(
      Object.entries(EXIT_OF)
        .map(([reason, code]) => `${reason} ${code}`)
        .toSorted()
    );
  });

  it("runs every rule that needs no real input in the cli", () => {
    expect(INPUT_COUNT + CLI_RULES.length).toBe(RULES.length);
  });
});
