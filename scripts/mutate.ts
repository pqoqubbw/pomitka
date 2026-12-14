import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

import { ORACLE_FILE, PACKAGE, ROOT, TESTS, escapeRegExp } from "./shared.ts";

type Kind = "flip" | "drop" | "negate" | "guard" | "exclusion";

type Mutation = {
  id: string;
  file: string;
  kind: Kind;
  line: number;
  start: number;
  end: number;
  replacement: string;
  before: string;
  key: string;
};

type Result = Omit<Mutation, "start" | "end" | "replacement" | "key"> & {
  rules: string[];
  status: "killed" | "survived" | "equivalent" | "timeout" | "invalid";
  ms: number;
  files: string[];
  killers: string[];
  cases: string[];
  reason?: string;
};

type Equivalent = {
  file: string;
  kind: Kind;
  source: string;
  reason: string;
};

type Outcome = {
  failed: Set<string>;
  cases: Set<string>;
  status: number | null;
};

type Report = {
  testResults: {
    name: string;
    status: string;
    assertionResults: { fullName: string; status: string }[];
  }[];
};

const RULES_DIR = path.join(PACKAGE, "src/rules");
const EQUIVALENT_FILE = path.join(ROOT, "scripts/mutate-equivalent.json");
const SHARD = (process.env.POMITKA_MUTATE_SHARD ?? "0/1")
  .split("/")
  .map(Number);
const SHARD_INDEX = SHARD[0] ?? 0;
const SHARD_COUNT = SHARD[1] ?? 1;
const OUT = path.join(ROOT, `.vitest/mutate-${SHARD_INDEX}.json`);
const WORK = path.join(
  process.env.POMITKA_MUTATE_DIR ??
    path.join(
      tmpdir(),
      `pomitka-mutate-${createHash("sha1").update(ROOT).digest("hex").slice(0, 8)}`
    ),
  `shard-${SHARD_INDEX}`
);
const SOURCE = path.join(WORK, "src");
const PER_RULE = Number(process.env.POMITKA_MUTATE_PER ?? 5);
const TIMEOUT_MS = Number(process.env.POMITKA_MUTATE_TIMEOUT ?? 300_000);
const KIND_ORDER: readonly Kind[] = [
  "flip",
  "drop",
  "negate",
  "guard",
  "exclusion",
  "flip",
  "drop",
];
const SKIP_FILES = new Set(["index.ts", "cli.ts"]);
const FOCUS_FILE = /^(?:focus.*|live-2|review)\.browser\.test\.ts$/u;
const ORACLE_MAPS: readonly [string, string][] = [
  ["act.browser.test.ts", "act/map.json"],
  ["axe.browser.test.ts", "axe-map.json"],
];
const PIXEL_ORACLES: Record<string, readonly string[]> = {
  contrast: [
    "contrast-oracle.browser.test.ts",
    "replay-oracle.browser.test.ts",
  ],
  "non-text-contrast": ["non-text-contrast-oracle.browser.test.ts"],
};
const GUARD_BODY =
  /^\{\s*(?:return(?:\s+(?:null|false|undefined|\[\]))?|continue);\s*\}$/u;
const SNAKE_LIST =
  /const [A-Z][A-Z0-9_]*(?::[^=]+)?\s*=\s*(?:new Set(?:<[^>]+>)?\()?\[/gu;

const args = process.argv.slice(2);

const flag = (name: string): string | undefined => {
  const index = args.indexOf(name);

  return index === -1 ? undefined : args[index + 1];
};

const ONLY_RULES = new Set((flag("--rules") ?? "").split(",").filter(Boolean));
const DRY = args.includes("--dry");

const git = (...rest: string[]): string[] => {
  const run = spawnSync("git", rest, { cwd: ROOT, encoding: "utf-8" });

  if (run.status !== 0) {
    throw new Error(
      `git ${rest.join(" ")} failed: ${run.stderr.trim() || run.error?.message}`
    );
  }

  return run.stdout.split("\n").filter(Boolean);
};

const changedRules = (base: string): Set<string> => {
  if (
    spawnSync("git", ["rev-parse", "--verify", "--quiet", `${base}^{commit}`], {
      cwd: ROOT,
    }).status !== 0
  ) {
    throw new Error(
      `can't find the base ${base} for --changed; fetch it or pass another ref`
    );
  }

  const [from = base] = git("merge-base", base, "HEAD");

  return new Set(
    [
      ...git("diff", "--name-only", from, "--", "packages/pomitka/src/rules"),
      ...git(
        "ls-files",
        "--others",
        "--exclude-standard",
        "packages/pomitka/src/rules"
      ),
    ]
      .filter((file) => file.endsWith(".ts"))
      .map((file) => path.basename(file))
  );
};

const CHANGED_BASE = flag("--changed");

const ONLY_FILES = args.includes("--changed")
  ? changedRules(
      CHANGED_BASE === undefined || CHANGED_BASE.startsWith("--")
        ? "origin/main"
        : CHANGED_BASE
    )
  : null;

const closing = (text: string, open: number): number => {
  const pairs: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
  const stack: string[] = [];
  let index = open;

  while (index < text.length) {
    const char = text[index] ?? "";

    if (char === '"' || char === "'" || char === "`") {
      index += 1;

      while (index < text.length && text[index] !== char) {
        index += text[index] === "\\" ? 2 : 1;
      }
    } else if (char === "/" && text[index + 1] === "/") {
      index = text.indexOf("\n", index);
    } else if (char in pairs) {
      stack.push(pairs[char] ?? "");
    } else if (char === stack.at(-1)) {
      stack.pop();

      if (stack.length === 0) {
        return index;
      }
    }

    index += 1;
  }

  return -1;
};

const lineOf = (text: string, offset: number): number =>
  text.slice(0, offset).split("\n").length;

const hash = (value: string): string =>
  createHash("sha1").update(value).digest("hex").slice(0, 8);

const flat = (value: string): string => value.replaceAll(/\s+/gu, " ").trim();

const lineAt = (text: string, offset: number): string =>
  text.slice(text.lastIndexOf("\n", offset) + 1, text.indexOf("\n", offset));

const flips = (file: string, text: string): Mutation[] =>
  [...text.matchAll(/"review"/gu)].flatMap((match): Mutation[] => {
    const before = text.slice(Math.max(0, match.index - 6), match.index);
    const after = text.slice(match.index + 8, match.index + 12);

    if (/[=!]==\s*$|\|\s*$/u.test(before) || /^\s*\|/u.test(after)) {
      return [];
    }

    return [
      {
        before: '"review"',
        end: match.index + 8,
        key: flat(lineAt(text, match.index)),
        file,
        id: "",
        kind: "flip" as const,
        line: lineOf(text, match.index),
        replacement: '"certain"',
        start: match.index,
      },
    ];
  });

const ifs = (file: string, text: string): Mutation[] =>
  [...text.matchAll(/\bif \(/gu)].flatMap((match): Mutation[] => {
    const open = match.index + 3;
    const close = closing(text, open);
    const brace = close === -1 ? -1 : text.indexOf("{", close);

    if (close === -1 || brace !== close + 2) {
      return [];
    }

    const end = closing(text, brace);

    if (end === -1 || /^\s*else\b/u.test(text.slice(end + 1, end + 12))) {
      return [];
    }

    const body = text.slice(brace, end + 1);
    const condition = text.slice(open + 1, close);
    const line = lineOf(text, match.index);
    const base = { file, id: "", line };

    if (body.includes('"review"')) {
      return [
        {
          ...base,
          before: `if (${condition.trim().slice(0, 60)}) { ...review }`,
          end: end + 1,
          key: flat(`if (${condition}) ${body}`),
          kind: "drop" as const,
          replacement: "",
          start: match.index,
        },
        {
          ...base,
          before: condition.trim().slice(0, 80),
          end: close,
          key: flat(condition),
          kind: "negate" as const,
          replacement: `!(${condition})`,
          start: open + 1,
        },
      ];
    }

    if (GUARD_BODY.test(body.replaceAll(/\s+/gu, " "))) {
      return [
        {
          ...base,
          before: `if (${condition.trim().slice(0, 60)}) ${body.replaceAll(/\s+/gu, " ")}`,
          end: end + 1,
          key: flat(`if (${condition}) ${body}`),
          kind: "guard" as const,
          replacement: "",
          start: match.index,
        },
      ];
    }

    return [];
  });

const exclusions = (file: string, text: string): Mutation[] =>
  [...text.matchAll(SNAKE_LIST)].flatMap((match): Mutation[] => {
    const open = match.index + match[0].length - 1;
    const close = closing(text, open);
    const inner = text.slice(open + 1, close);
    const items = [...inner.matchAll(/"(?:[^"\\]|\\.)*"\s*,?/gu)];
    const rest = inner.replaceAll(/"(?:[^"\\]|\\.)*"\s*,?/gu, "").trim();

    if (close === -1 || items.length < 2 || rest !== "") {
      return [];
    }

    const name = flat(match[0].slice("const ".length));
    const pick =
      items[Number.parseInt(hash(`${file}${name}`), 16) % items.length];

    if (!pick) {
      return [];
    }

    const start = open + 1 + pick.index;
    const item = pick[0].replace(/\s*,?\s*$/u, "");

    return [
      {
        before: `${match[0].slice(6, 40)} drop ${item}`,
        end: start + pick[0].length,
        file,
        id: "",
        key: `${name} drop ${item}`,
        kind: "exclusion" as const,
        line: lineOf(text, start),
        replacement: "",
        start,
      },
    ];
  });

const numbered = (mutations: readonly Mutation[]): Mutation[] => {
  const total = new Map<string, number>();
  const seen = new Map<string, number>();

  for (const mutation of mutations) {
    const id = `${mutation.kind} ${mutation.key}`;

    total.set(id, (total.get(id) ?? 0) + 1);
  }

  return mutations
    .toSorted((a, b) => a.start - b.start)
    .map((mutation) => {
      const id = `${mutation.kind} ${mutation.key}`;
      const index = (seen.get(id) ?? 0) + 1;

      seen.set(id, index);

      return (total.get(id) ?? 0) > 1
        ? { ...mutation, key: `${mutation.key} #${index}` }
        : mutation;
    });
};

const mutationsOf = (file: string, text: string): Mutation[] =>
  numbered([
    ...flips(file, text),
    ...ifs(file, text),
    ...exclusions(file, text),
  ]);

const EQUIVALENT: readonly Equivalent[] = JSON.parse(
  readFileSync(EQUIVALENT_FILE, "utf-8")
) as Equivalent[];

const save = (results: readonly Result[]): void => {
  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ results }, null, 1));
};

const equivalentOf = (
  mutation: Pick<Mutation, "file" | "kind" | "key">,
  list: readonly Equivalent[] = EQUIVALENT
): Equivalent | undefined =>
  list.find(
    (entry) =>
      entry.file === path.basename(mutation.file, ".ts") &&
      entry.kind === mutation.kind &&
      entry.source === mutation.key
  );

const withId = (file: string, mutation: Mutation): Mutation => ({
  ...mutation,
  id: `${path.basename(file, ".ts")}:${mutation.line}:${mutation.kind}`,
});

const sample = (file: string, all: readonly Mutation[]): Mutation[] => {
  const byKind = new Map<Kind, Mutation[]>();

  for (const mutation of all.toSorted((a, b) =>
    hash(`${file}${a.start}${a.kind}`).localeCompare(
      hash(`${file}${b.start}${b.kind}`)
    )
  )) {
    byKind.set(mutation.kind, [...(byKind.get(mutation.kind) ?? []), mutation]);
  }

  const picked: Mutation[] = [];

  for (let round = 0; picked.length < PER_RULE && round < 10; round += 1) {
    for (const kind of KIND_ORDER) {
      const next = byKind.get(kind)?.shift();

      if (next && picked.length < PER_RULE) {
        picked.push(next);
      }
    }

    if ([...byKind.values()].every((list) => list.length === 0)) {
      break;
    }
  }

  return picked.map((mutation) => withId(file, mutation));
};

const ruleIds = (text: string): string[] => {
  const ids = new Set<string>();

  for (const match of text.matchAll(
    /(?:RULE_ID\s*=\s*|rule:\s*|\bid:\s*)"(?<id>[a-z][a-z0-9-]*)"/gu
  )) {
    ids.add(match.groups?.id ?? "");
  }

  return [...ids];
};

const LOCAL_IMPORT =
  /^import (?!type\b)(?:[^;]*?from )?"(?<spec>\.{1,2}\/[^"]+)";/gmu;

const withImports = (file: string, seen = new Set<string>()): string => {
  if (seen.has(file) || !existsSync(file)) {
    return "";
  }

  seen.add(file);

  const text = readFileSync(file, "utf-8");
  const local = [...text.matchAll(LOCAL_IMPORT)]
    .map((match) => {
      const spec = match.groups?.spec ?? "";

      return path.resolve(
        path.dirname(file),
        spec.endsWith(".ts") ? spec : `${spec}.ts`
      );
    })
    .filter((target) => target.startsWith(TESTS));

  for (const target of local.filter((item) => !existsSync(item))) {
    process.stderr.write(
      `! ${path.relative(ROOT, file)} imports ${path.relative(ROOT, target)}, which does not exist\n`
    );
  }

  return [text, ...local.map((target) => withImports(target, seen))].join("\n");
};

const testsFor = (file: string, ids: readonly string[]): string[] => {
  const base = path.basename(file, ".ts");
  const patterns = [
    new RegExp(`rules/${escapeRegExp(base)}"`, "u"),
    ...ids.flatMap((id) => [
      new RegExp(`["\\s]${escapeRegExp(id)}:(?:certain|review)\\b`, "u"),
      new RegExp(
        `(?:^\\s+|[{,]\\s*)"?${escapeRegExp(id)}"?: (?:[A-Z][A-Z0-9_]*\\b|\\[)`,
        "mu"
      ),
    ]),
  ];
  const plain = readdirSync(TESTS)
    .filter((name) => name.endsWith(".browser.test.ts"))
    .filter((name) => !ORACLE_FILE.test(name) && !name.startsWith("invariance"))
    .filter((name) => {
      const text = withImports(path.join(TESTS, name));

      return patterns.some((pattern) => pattern.test(text));
    });
  const oracles = ORACLE_MAPS.filter(([, map]) => {
    const entries = Object.values(
      JSON.parse(readFileSync(path.join(TESTS, map), "utf-8")) as Record<
        string,
        { rules: string[] }
      >
    );

    return entries.some((entry) =>
      entry.rules.some((rule) => ids.includes(rule))
    );
  }).map(([name]) => name);

  const pixels = ids.flatMap((id) => PIXEL_ORACLES[id] ?? []);

  return [...plain, ...oracles, ...pixels].toSorted();
};

const projectOf = (name: string): string => {
  if (ORACLE_FILE.test(name)) {
    return "oracle";
  }

  return FOCUS_FILE.test(name) ? "focus" : "browser";
};

const valid = (text: string): boolean => {
  try {
    const code = stripTypeScriptTypes(text);
    const probe = path.join(WORK, "check.mjs");

    writeFileSync(probe, code);

    return spawnSync(process.execPath, ["--check", probe]).status === 0;
  } catch {
    return false;
  }
};

const KILL_GRACE_MS = 5000;

const signal = (target: number, kind: NodeJS.Signals): void => {
  try {
    process.kill(target, kind);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ESRCH") {
      throw error;
    }
  }
};

const descendantsOf = (root: number): number[] => {
  const children = new Map<number, number[]>();

  for (const line of spawnSync("ps", ["-A", "-o", "pid=", "-o", "ppid="], {
    encoding: "utf-8",
  }).stdout.split("\n")) {
    const [pid, ppid] = line.trim().split(/\s+/u).map(Number);

    if (pid !== undefined && ppid !== undefined && !Number.isNaN(pid)) {
      children.set(ppid, [...(children.get(ppid) ?? []), pid]);
    }
  }

  const found: number[] = [];
  const queue = [root];

  for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
    for (const pid of children.get(next) ?? []) {
      found.push(pid);
      queue.push(pid);
    }
  }

  return found;
};

const stopTree = (
  pid: number | undefined,
  kind: NodeJS.Signals,
  known: readonly number[] = []
): number[] => {
  if (pid === undefined) {
    return [];
  }

  const tree = [...new Set([...known, ...descendantsOf(pid)])];

  signal(-pid, kind);

  for (const member of tree) {
    signal(-member, kind);
    signal(member, kind);
  }

  return tree;
};

const runTests = async (
  files: readonly string[],
  ids: readonly string[],
  report: string
): Promise<{ status: number | null; ms: number; timedOut: boolean }> => {
  const projects = [...new Set(files.map(projectOf))];
  const started = performance.now();
  const child = spawn(
    "pnpm",
    [
      "exec",
      "vitest",
      "run",
      "--reporter=json",
      `--outputFile=${report}`,
      ...projects.flatMap((project) => ["--project", project]),
      ...files.map((name) => path.join("packages/pomitka/test", name)),
    ],
    {
      cwd: ROOT,
      detached: true,
      env: {
        ...process.env,
        POMITKA_BROWSERS: "chromium",
        POMITKA_ONLY_RULES: ids.join(","),
        POMITKA_SRC: SOURCE,
        POMITKA_WORKERS: process.env.POMITKA_WORKERS ?? "2",
      },
      stdio:
        process.env.POMITKA_MUTATE_VERBOSE === undefined ? "ignore" : "inherit",
    }
  );
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;

    const tree = stopTree(child.pid, "SIGTERM");

    setTimeout(() => {
      stopTree(child.pid, "SIGKILL", tree);
    }, KILL_GRACE_MS).unref();
  }, TIMEOUT_MS);

  const status = await new Promise<number | null>((resolve) => {
    child.on("close", (code) => {
      resolve(code);
    });

    child.on("error", () => {
      resolve(null);
    });
  });

  clearTimeout(timer);

  return { ms: Math.round(performance.now() - started), status, timedOut };
};

const fresh = (): void => {
  mkdirSync(WORK, { recursive: true });
  cpSync(path.join(PACKAGE, "src"), SOURCE, { force: true, recursive: true });
};

const plan = (): { mutation: Mutation; ids: string[]; files: string[] }[] =>
  readdirSync(RULES_DIR)
    .filter((name) => name.endsWith(".ts") && !SKIP_FILES.has(name))
    .toSorted()
    .flatMap((name) => {
      const file = path.join("src/rules", name);
      const text = readFileSync(path.join(RULES_DIR, name), "utf-8");
      const ids = ruleIds(text);

      if (!text.includes('"certain"')) {
        return [];
      }

      if (ONLY_RULES.size > 0 && !ids.some((id) => ONLY_RULES.has(id))) {
        return [];
      }

      if (ONLY_FILES !== null && !ONLY_FILES.has(name)) {
        return [];
      }

      const files = testsFor(file, ids);
      const all = mutationsOf(file, text);
      const known = all.filter(
        (mutation) => equivalentOf(mutation) !== undefined
      );
      const mutations = [
        ...sample(
          file,
          all.filter((mutation) => !known.includes(mutation))
        ),
        ...known.map((mutation) => withId(file, mutation)),
      ];

      return mutations.map((mutation) => ({ files, ids, mutation }));
    });

const CASE_REPORT = /^(?:edges-.+|act|axe)-chromium\.json$/u;

const REPORTS = path.join(ROOT, ".vitest");

const clearCases = (): void => {
  mkdirSync(REPORTS, { recursive: true });

  for (const name of readdirSync(REPORTS)) {
    if (CASE_REPORT.test(name)) {
      rmSync(path.join(REPORTS, name), { force: true });
    }
  }
};

const KEPT = path.join(WORK, "reports");

const keepReports = (): void => {
  rmSync(KEPT, { force: true, recursive: true });
  mkdirSync(KEPT, { recursive: true });

  for (const name of readdirSync(REPORTS).filter((item) =>
    CASE_REPORT.test(item)
  )) {
    cpSync(path.join(REPORTS, name), path.join(KEPT, name));
  }
};

const restoreReports = (): void => {
  clearCases();

  for (const name of readdirSync(KEPT)) {
    cpSync(path.join(KEPT, name), path.join(REPORTS, name));
  }
};

const readJson = <T>(file: string, fallback: T): T => {
  try {
    return JSON.parse(readFileSync(file, "utf-8")) as T;
  } catch {
    return fallback;
  }
};

const NO_REPORT = "no test report";

const failedTests = (file: string): Set<string> => {
  if (!existsSync(file)) {
    return new Set([NO_REPORT]);
  }

  return new Set(
    readJson<Report>(file, { testResults: [] }).testResults.flatMap(
      (result) => {
        const name = path.basename(result.name);
        const tests = result.assertionResults
          .filter((item) => item.status === "failed")
          .map((item) => `${name} > ${item.fullName}`);

        return result.status === "failed" && tests.length === 0
          ? [`${name} (the file failed)`]
          : tests;
      }
    )
  );
};

type EdgeReport = {
  misses: { name: string; rule: string; selector: string }[];
};

type ActRow = { act: string; title: string; verdict: string };

type AxeReport = {
  checks: { fixture: string; selector: string[]; verdict: string }[];
};

const failedCases = (): Set<string> => {
  const found = new Set<string>();

  for (const name of readdirSync(REPORTS).filter((item) =>
    CASE_REPORT.test(item)
  )) {
    const file = path.join(REPORTS, name);
    const edge = /^edges-(?<suite>.+)-chromium\.json$/u.exec(name)?.groups
      ?.suite;

    if (edge !== undefined) {
      for (const miss of readJson<EdgeReport>(file, { misses: [] }).misses) {
        found.add(
          `edges-${edge}: ${miss.rule} "${miss.name}" ${miss.selector}`
        );
      }
    } else if (name.startsWith("act-")) {
      for (const row of readJson<ActRow[]>(file, [])) {
        if (row.verdict === "false-positive" || row.verdict === "missed") {
          found.add(`act ${row.act} ${row.title}: ${row.verdict}`);
        }
      }
    } else {
      for (const check of readJson<AxeReport>(file, { checks: [] }).checks) {
        if (check.verdict === "false-positive" || check.verdict === "missed") {
          found.add(
            `axe ${check.fixture} ${check.selector.join(" ")}: ${check.verdict}`
          );
        }
      }
    }
  }

  return found;
};

const observe = async (
  files: readonly string[],
  ids: readonly string[],
  report: string
): Promise<Outcome & { ms: number; timedOut: boolean }> => {
  rmSync(report, { force: true });
  clearCases();

  const run = await runTests(files, ids, report);

  return { ...run, cases: failedCases(), failed: failedTests(report) };
};

const BASELINES = new Map<string, Outcome>();

const baselineOf = async (
  files: readonly string[],
  ids: readonly string[]
): Promise<Outcome> => {
  const key = JSON.stringify([files, ids]);
  const known = BASELINES.get(key);

  if (known !== undefined) {
    return known;
  }

  const outcome = await observe(
    files,
    ids,
    path.join(REPORTS, `mutate-baseline-${SHARD_INDEX}.json`)
  );

  if (outcome.failed.size > 0) {
    process.stdout.write(
      `failing before any mutation, left out of attribution: ${[...outcome.failed].join(", ")}\n`
    );
  }

  BASELINES.set(key, outcome);

  return outcome;
};

const previousResults = (): Result[] => {
  const retry = args.includes("--retry");

  if (!(args.includes("--resume") || retry) || !existsSync(OUT)) {
    return [];
  }

  return readJson<{ results: Result[] }>(OUT, { results: [] }).results.filter(
    (result) => !retry || result.status !== "survived"
  );
};

const summary = (results: readonly Result[]): string => {
  const count = (status: Result["status"]): number =>
    results.filter((result) => result.status === status).length;
  const lines = [
    `\nkilled ${count("killed")}, equivalent ${count("equivalent")}, survived ${count("survived")}, timeout ${count("timeout")}, invalid ${count("invalid")}`,
  ];

  for (const result of results) {
    if (result.status === "survived") {
      lines.push(`survived ${result.id} ${result.before}`);
    } else if (result.status === "killed") {
      lines.push(
        `killed   ${result.id} by ${result.killers.length} tests, ${result.cases.length} cases: ${[...result.cases, ...result.killers][0] ?? ""}`
      );
    }
  }

  return `${lines.join("\n")}\n`;
};

const runAll = async (jobs: ReturnType<typeof plan>): Promise<Result[]> => {
  const results: Result[] = previousResults();
  const done = new Set(results.map((result) => result.id));
  const report = path.join(REPORTS, `mutate-run-${SHARD_INDEX}.json`);

  for (const { mutation, ids, files } of jobs) {
    if (done.has(mutation.id)) {
      continue;
    }

    const base = {
      before: mutation.before,
      cases: [],
      file: mutation.file,
      files,
      id: mutation.id,
      killers: [],
      kind: mutation.kind,
      line: mutation.line,
      rules: ids,
    };
    const target = path.join(WORK, mutation.file);
    const original = readFileSync(path.join(PACKAGE, mutation.file), "utf-8");
    const text = `${original.slice(0, mutation.start)}${mutation.replacement}${original.slice(mutation.end)}`;

    if (files.length === 0 || !valid(text)) {
      results.push({ ...base, ms: 0, status: "invalid" });
      continue;
    }

    const known = equivalentOf(mutation);

    if (known !== undefined) {
      results.push({
        ...base,
        ms: 0,
        reason: known.reason,
        status: "equivalent",
      });

      process.stdout.write(
        `equivalent ${mutation.id} ${mutation.before}: ${known.reason}\n`
      );

      continue;
    }

    const baseline = await baselineOf(files, ids);

    writeFileSync(target, text);

    try {
      const run = await observe(files, ids, report);
      const killers = [...run.failed].filter(
        (name) => !baseline.failed.has(name)
      );
      const cases = [...run.cases].filter((name) => !baseline.cases.has(name));
      const crashed = run.status !== 0 && baseline.status === 0;
      let status: Result["status"] =
        killers.length > 0 || cases.length > 0 || crashed
          ? "killed"
          : "survived";

      if (crashed && killers.length === 0 && cases.length === 0) {
        killers.push(`the run exited with ${run.status ?? "a signal"}`);
      }

      if (run.timedOut) {
        status = "timeout";
      }

      results.push({ ...base, cases, killers, ms: run.ms, status });

      process.stdout.write(
        `${status.padEnd(8)} ${mutation.id} ${mutation.before} (${run.ms} ms, ${killers.length} tests, ${cases.length} cases)\n`
      );
    } finally {
      writeFileSync(target, original);
    }

    save(results);
  }

  save(results);

  return results;
};

const main = async (): Promise<void> => {
  const jobs = plan().filter(
    (_job, index) => index % SHARD_COUNT === SHARD_INDEX
  );

  process.stdout.write(`${jobs.length} mutations in ${WORK}\n`);

  if (DRY) {
    for (const { mutation, files } of jobs) {
      process.stdout.write(
        `${mutation.id} ${mutation.before} -> [${files.join(" ")}]\n`
      );
    }

    return;
  }

  fresh();
  mkdirSync(REPORTS, { recursive: true });
  keepReports();

  try {
    process.stdout.write(summary(await runAll(jobs)));
  } finally {
    restoreReports();
  }
};

if (import.meta.main) {
  await main();
}

export { EQUIVALENT, equivalentOf, mutationsOf, type Equivalent };
