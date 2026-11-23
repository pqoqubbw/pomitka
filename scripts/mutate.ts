import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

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
};

type Result = Omit<Mutation, "start" | "end" | "replacement"> & {
  rules: string[];
  status: "killed" | "survived" | "timeout" | "invalid";
  ms: number;
  files: string[];
};

const ROOT = path.join(import.meta.dirname, "..");
const PACKAGE = path.join(ROOT, "packages/pomitka");
const RULES_DIR = path.join(PACKAGE, "src/rules");
const TESTS = path.join(PACKAGE, "test");
const SHARD = (process.env.POMITKA_MUTATE_SHARD ?? "0/1")
  .split("/")
  .map(Number);
const SHARD_INDEX = SHARD[0] ?? 0;
const SHARD_COUNT = SHARD[1] ?? 1;
const OUT = path.join(ROOT, `.vitest/mutate-${SHARD_INDEX}.json`);
const WORK = path.join(
  process.env.POMITKA_MUTATE_DIR ?? path.join(tmpdir(), "pomitka-mutate"),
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
const ORACLE_FILE =
  /^(?:act|act-all-\d+|axe|gds|ibm|wpt|contrast-oracle|non-text-contrast-oracle|colour-oracle)\.browser\.test\.ts$/u;
const ORACLE_MAPS: readonly [string, string][] = [
  ["act.browser.test.ts", "act/map.json"],
  ["axe.browser.test.ts", "axe-map.json"],
];
const PIXEL_ORACLES: Record<string, readonly string[]> = {
  contrast: ["contrast-oracle.browser.test.ts"],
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
          kind: "drop" as const,
          replacement: "",
          start: match.index,
        },
        {
          ...base,
          before: condition.trim().slice(0, 80),
          end: close,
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

    const pick =
      items[Number.parseInt(hash(`${file}${match.index}`), 16) % items.length];

    if (!pick) {
      return [];
    }

    const start = open + 1 + pick.index;

    return [
      {
        before: `${match[0].slice(6, 40)} drop ${pick[0].replace(/,$/u, "")}`,
        end: start + pick[0].length,
        file,
        id: "",
        kind: "exclusion" as const,
        line: lineOf(text, start),
        replacement: "",
        start,
      },
    ];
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

  return picked.map((mutation) => ({
    ...mutation,
    id: `${path.basename(file, ".ts")}:${mutation.line}:${mutation.kind}`,
  }));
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

const escape = (value: string): string =>
  value.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");

const testsFor = (file: string, ids: readonly string[]): string[] => {
  const base = path.basename(file, ".ts");
  const patterns = [
    new RegExp(`rules/${escape(base)}"`, "u"),
    ...ids.flatMap((id) => [
      new RegExp(`["\\s]${escape(id)}:(?:certain|review)\\b`, "u"),
      new RegExp(
        `(?:^\\s+|[{,]\\s*)"?${escape(id)}"?: (?:[A-Z][A-Z0-9_]*\\b|\\[)`,
        "mu"
      ),
    ]),
  ];
  const plain = readdirSync(TESTS)
    .filter((name) => name.endsWith(".browser.test.ts"))
    .filter(
      (name) => !ORACLE_FILE.test(name) && name !== "invariance.browser.test.ts"
    )
    .filter((name) => {
      const text = readFileSync(path.join(TESTS, name), "utf-8");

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

const runTests = (
  files: readonly string[],
  ids: readonly string[],
  extra: readonly string[] = ["--bail=1"]
): { status: number | null; ms: number; timedOut: boolean } => {
  const projects = [...new Set(files.map(projectOf))];
  const started = performance.now();
  const run = spawnSync(
    "pnpm",
    [
      "exec",
      "vitest",
      "run",
      ...extra,
      ...projects.flatMap((project) => ["--project", project]),
      ...files.map((name) => path.join("packages/pomitka/test", name)),
    ],
    {
      cwd: ROOT,
      env: {
        ...process.env,
        POMITKA_BROWSERS: "chromium",
        POMITKA_ONLY_RULES: ids.join(","),
        POMITKA_SRC: SOURCE,
        POMITKA_WORKERS: process.env.POMITKA_WORKERS ?? "2",
      },
      stdio:
        process.env.POMITKA_MUTATE_VERBOSE === undefined ? "ignore" : "inherit",
      timeout: extra.includes("--bail=1") ? TIMEOUT_MS : TIMEOUT_MS * 10,
    }
  );

  return {
    ms: Math.round(performance.now() - started),
    status: run.status,
    timedOut: run.error !== undefined,
  };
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

      const files = testsFor(file, ids);
      const mutations = sample(file, [
        ...flips(file, text),
        ...ifs(file, text),
        ...exclusions(file, text),
      ]);

      return mutations.map((mutation) => ({ files, ids, mutation }));
    });

const BASELINE = path.join(ROOT, `.vitest/mutate-baseline-${SHARD_INDEX}.json`);

const broken = (files: readonly string[]): Set<string> => {
  if (
    !existsSync(BASELINE) ||
    !(args.includes("--resume") || args.includes("--retry"))
  ) {
    runTests(files, [], ["--reporter=json", `--outputFile=${BASELINE}`]);
  }

  const report = JSON.parse(readFileSync(BASELINE, "utf-8")) as {
    testResults: { name: string; status: string }[];
  };

  return new Set(
    report.testResults
      .filter((result) => result.status !== "passed")
      .map((result) => path.basename(result.name))
  );
};

const applied = (mutation: Mutation): string => {
  const text = readFileSync(path.join(PACKAGE, mutation.file), "utf-8");

  return `${text.slice(0, mutation.start)}${mutation.replacement}${text.slice(mutation.end)}`;
};

const main = (): void => {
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

  const failing = broken([...new Set(jobs.flatMap((job) => job.files))]);

  if (failing.size > 0) {
    process.stdout.write(
      `left out, failing before any mutation: ${[...failing].join(", ")}\n`
    );
  }

  const retry = args.includes("--retry");
  const previous: Result[] =
    (args.includes("--resume") || retry) && existsSync(OUT)
      ? (
          JSON.parse(readFileSync(OUT, "utf-8")) as { results: Result[] }
        ).results.filter((result) => !retry || result.status !== "survived")
      : [];
  const done = new Set(previous.map((result) => result.id));
  const results: Result[] = [...previous];

  for (const { mutation, ids, files: all } of jobs) {
    const files = all.filter((name) => !failing.has(name));

    if (done.has(mutation.id)) {
      continue;
    }

    const target = path.join(WORK, mutation.file);
    const original = readFileSync(path.join(PACKAGE, mutation.file), "utf-8");
    const text = applied(mutation);
    const base = {
      before: mutation.before,
      file: mutation.file,
      files,
      id: mutation.id,
      kind: mutation.kind,
      line: mutation.line,
      rules: ids,
    };

    if (files.length === 0 || !valid(text)) {
      results.push({ ...base, ms: 0, status: "invalid" });
      continue;
    }

    writeFileSync(target, text);

    try {
      const run = runTests(files, ids);
      let status: Result["status"] = run.status === 0 ? "survived" : "killed";

      if (run.timedOut) {
        status = "timeout";
      }

      results.push({ ...base, ms: run.ms, status });

      process.stdout.write(
        `${status.padEnd(8)} ${mutation.id} ${mutation.before} (${run.ms} ms)\n`
      );
    } finally {
      writeFileSync(target, original);
    }

    mkdirSync(path.dirname(OUT), { recursive: true });
    writeFileSync(OUT, JSON.stringify({ results }, null, 1));
  }

  const count = (status: Result["status"]): number =>
    results.filter((result) => result.status === status).length;

  process.stdout.write(
    `\nkilled ${count("killed")}, survived ${count("survived")}, timeout ${count("timeout")}, invalid ${count("invalid")}\n`
  );

  for (const result of results.filter((item) => item.status === "survived")) {
    process.stdout.write(`survived ${result.id} ${result.before}\n`);
  }
};

main();
