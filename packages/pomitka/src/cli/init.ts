import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import nodePath from "node:path";

import { CONFIG_NAME, parseConfig } from "./config";
import type { Level } from "./config";

type Framework = "next" | "vite" | "plain" | "workspace";

type Manager = "pnpm" | "yarn" | "bun" | "npm";

type Write = { path: string; content: string; exists: boolean };

type Snippet = { file: string; code: string; where: string };

type Plan = {
  framework: Framework;
  manager: Manager | null;
  base: string;
  writes: Write[];
  install: string[] | null;
  snippet: Snippet;
};

type PlanOptions = { level: Level; install: boolean; skill: string };

const SKILL_PATH = ".claude/skills/pomitka/SKILL.md";

const DEFAULT_PORT: Record<Framework, number> = {
  next: 3000,
  plain: 8080,
  vite: 5173,
  workspace: 8080,
};

const PORT_FLAG = /(?:--port|-p)[\s=](?<port>\d+)/u;
const PORT_ENV = /\bPORT=(?<port>\d+)/u;
const CONFIG_PORT = /\bport\s*:\s*(?<port>\d+)/u;
const MANAGER_FIELD = /^(?<name>pnpm|yarn|bun|npm)@/u;

const VITE_CONFIGS = [
  "vite.config.ts",
  "vite.config.mts",
  "vite.config.js",
  "vite.config.mjs",
];

const LOCKS: [string, Manager][] = [
  ["pnpm-lock.yaml", "pnpm"],
  ["yarn.lock", "yarn"],
  ["bun.lock", "bun"],
  ["bun.lockb", "bun"],
  ["package-lock.json", "npm"],
];

const ADD: Record<Manager, string[]> = {
  bun: ["bun", "add", "-d", "pomitka"],
  npm: ["npm", "install", "-D", "pomitka"],
  pnpm: ["pnpm", "add", "-D", "pomitka"],
  yarn: ["yarn", "add", "-D", "pomitka"],
};

const NEXT_LAYOUTS = [
  "app/layout.tsx",
  "app/layout.jsx",
  "app/layout.js",
  "src/app/layout.tsx",
  "src/app/layout.jsx",
  "src/app/layout.js",
];

const NEXT_PAGES = [
  "pages/_app.tsx",
  "pages/_app.jsx",
  "pages/_app.js",
  "src/pages/_app.tsx",
  "src/pages/_app.jsx",
  "src/pages/_app.js",
];

const VITE_ENTRIES = [
  "src/main.tsx",
  "src/main.ts",
  "src/main.jsx",
  "src/main.js",
  "src/index.tsx",
  "src/index.ts",
];

const NEXT_CODE = `import { Pomitka } from "pomitka/react";

<Pomitka />`;

const VITE_CODE = `import { start } from "pomitka";

start();`;

const PLAIN_CODE = `<script src="node_modules/pomitka/dist/pomitka.iife.js"></script>`;

type Package = {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
  workspaces?: unknown;
  packageManager?: unknown;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readPackage = (cwd: string): Package | null => {
  try {
    const raw: unknown = JSON.parse(
      readFileSync(nodePath.join(cwd, "package.json"), "utf-8")
    );

    return isRecord(raw) ? raw : null;
  } catch {
    return null;
  }
};

const hasDependency = (pkg: Package, name: string): boolean =>
  (isRecord(pkg.dependencies) && name in pkg.dependencies) ||
  (isRecord(pkg.devDependencies) && name in pkg.devDependencies);

const frameworkOf = (cwd: string, pkg: Package | null): Framework => {
  if (
    existsSync(nodePath.join(cwd, "pnpm-workspace.yaml")) ||
    (pkg !== null && pkg.workspaces !== undefined)
  ) {
    return "workspace";
  }

  if (pkg === null) {
    return "plain";
  }

  if (hasDependency(pkg, "next")) {
    return "next";
  }

  return hasDependency(pkg, "vite") ? "vite" : "plain";
};

const readText = (file: string): string => {
  try {
    return readFileSync(file, "utf-8");
  } catch {
    return "";
  }
};

const portOf = (
  cwd: string,
  pkg: Package | null,
  framework: Framework
): number => {
  const dev = isRecord(pkg?.scripts) ? pkg.scripts.dev : undefined;
  const script = typeof dev === "string" ? dev : "";
  const vite =
    framework === "vite"
      ? VITE_CONFIGS.map((file) => readText(nodePath.join(cwd, file))).join(
          "\n"
        )
      : "";
  const port =
    PORT_FLAG.exec(script)?.groups?.port ??
    PORT_ENV.exec(script)?.groups?.port ??
    CONFIG_PORT.exec(vite)?.groups?.port;

  return port === undefined ? DEFAULT_PORT[framework] : Number(port);
};

const managerOf = (cwd: string, pkg: Package): Manager => {
  const field =
    typeof pkg.packageManager === "string"
      ? MANAGER_FIELD.exec(pkg.packageManager)?.groups?.name
      : undefined;

  if (
    field === "pnpm" ||
    field === "yarn" ||
    field === "bun" ||
    field === "npm"
  ) {
    return field;
  }

  for (let dir = nodePath.resolve(cwd); ; dir = nodePath.dirname(dir)) {
    const found = LOCKS.find(([file]) => existsSync(nodePath.join(dir, file)));

    if (found) {
      return found[1];
    }

    if (
      existsSync(nodePath.join(dir, ".git")) ||
      nodePath.dirname(dir) === dir
    ) {
      return "npm";
    }
  }
};

const firstExisting = (cwd: string, files: readonly string[]): string | null =>
  files.find((file) => existsSync(nodePath.join(cwd, file))) ?? null;

const snippetOf = (cwd: string, framework: Framework): Snippet => {
  if (framework === "next") {
    const layout = firstExisting(cwd, NEXT_LAYOUTS);
    const app = firstExisting(cwd, NEXT_PAGES);

    return {
      code: NEXT_CODE,
      file: layout ?? app ?? "app/layout.tsx",
      where:
        layout === null && app !== null
          ? "next to <Component />"
          : "inside <body>, next to {children}",
    };
  }

  if (framework === "vite") {
    return {
      code: VITE_CODE,
      file: firstExisting(cwd, VITE_ENTRIES) ?? "src/main.ts",
      where: "at the top of the entry",
    };
  }

  return {
    code: PLAIN_CODE,
    file: firstExisting(cwd, ["index.html"]) ?? "index.html",
    where: "at the end of <body>",
  };
};

const configOf = (base: string, level: Level): string =>
  `${JSON.stringify({ base, level, routes: ["/"] }, null, 2)}\n`;

const planInit = (cwd: string, options: PlanOptions): Plan => {
  const pkg = readPackage(cwd);
  const framework = frameworkOf(cwd, pkg);
  const base = `http://localhost:${portOf(cwd, pkg, framework)}`;
  const installed = pkg !== null && hasDependency(pkg, "pomitka");
  const manager = pkg === null ? null : managerOf(cwd, pkg);
  const config = nodePath.join(cwd, CONFIG_NAME);
  const skill = nodePath.join(cwd, SKILL_PATH);

  return {
    base,
    framework,
    install:
      options.install && manager !== null && !installed ? ADD[manager] : null,
    manager,
    snippet: snippetOf(cwd, framework),
    writes: [
      {
        content: configOf(base, options.level),
        exists: existsSync(config),
        path: config,
      },
      { content: options.skill, exists: existsSync(skill), path: skill },
    ],
  };
};

const indent = (text: string): string =>
  text
    .split("\n")
    .map((line) => (line === "" ? line : `    ${line}`))
    .join("\n");

const notesOf = (plan: Plan): string[] => {
  if (plan.framework !== "plain") {
    return [
      "it renders nothing in production builds.",
      "start the dev server before you check.",
    ];
  }

  return [
    ...(plan.manager === null
      ? []
      : [
          "pomitka found neither next nor vite here.",
          "in another bundler, call start() from pomitka in the client entry instead.",
        ]),
    "the script only starts on localhost and private addresses.",
    ...(plan.manager === null
      ? [
          "there is no package.json here, so nothing was installed.",
          "run npm init -y and npm install -D pomitka first.",
        ]
      : []),
    `change base in ${CONFIG_NAME} if your server is not at ${plan.base}.`,
  ];
};

const formatPlan = (plan: Plan, cwd: string): string => {
  const lines = [
    `${plan.framework === "plain" ? "plain html" : plan.framework} project, dev server at ${plan.base}`,
    "",
  ];

  for (const write of plan.writes) {
    const file = nodePath.relative(cwd, write.path);

    lines.push(
      write.exists ? `  keep    ${file} (already there)` : `  create  ${file}`
    );
  }

  if (plan.install !== null) {
    lines.push(`  run     ${plan.install.join(" ")}`);
  }

  return lines.join("\n");
};

const formatResult = (
  plan: Plan,
  cwd: string,
  glyphs: { ok: string; color: (text: string) => string }
): string => {
  const done = plan.writes
    .filter((write) => !write.exists)
    .map(
      (write) =>
        `${glyphs.color(glyphs.ok)} created ${nodePath.relative(cwd, write.path)}`
    );
  const kept = plan.writes
    .filter((write) => write.exists)
    .map((write) => `  kept ${nodePath.relative(cwd, write.path)}`);
  const installed =
    plan.install === null || plan.manager === null
      ? []
      : [`${glyphs.color(glyphs.ok)} installed pomitka with ${plan.manager}`];

  return `${[
    [...done, ...kept, ...installed].join("\n"),
    `add this to ${plan.snippet.file}, ${plan.snippet.where}:`,
    indent(plan.snippet.code),
    notesOf(plan).join("\n"),
  ].join("\n\n")}\n`;
};

const keptLevel = (plan: Plan): Level | null => {
  const config = plan.writes.find((write) => write.path.endsWith(CONFIG_NAME));

  if (config === undefined || !config.exists) {
    return null;
  }

  try {
    return parseConfig(readFileSync(config.path, "utf-8")).level ?? "aa";
  } catch {
    return null;
  }
};

const writeFiles = (plan: Plan): void => {
  for (const write of plan.writes) {
    if (!write.exists) {
      mkdirSync(nodePath.dirname(write.path), { recursive: true });
      writeFileSync(write.path, write.content);
    }
  }
};

const install = (plan: Plan, cwd: string, interactive: boolean): number => {
  if (plan.install === null) {
    return 0;
  }

  const [command = "npm", ...args] = plan.install;
  const result = spawnSync(command, args, {
    cwd,
    stdio: [interactive ? "inherit" : "ignore", 2, 2],
  });

  if (result.error) {
    throw result.error;
  }

  return result.status ?? 1;
};

export type { Framework, Manager, Plan };
export { formatPlan, formatResult, install, keptLevel, planInit, writeFiles };
