import { readFileSync } from "node:fs";
import path from "node:path";

import { defineConfig } from "tsdown";
import type { Rolldown } from "tsdown";

const RULE_LISTS = /[/\\]src[/\\]rules[/\\](?:index|cli)\.ts$/u;

const RULE_IMPORT = /^import \{ \w+ \} from "\.\/(?<file>[\w-]+)";$/u;

const SCOPES = ["element", "document", "page", "live"];

const LOCAL = /^\s+local: true,$/mu;

const keyOf = (dir: string, file: string): string => {
  const text = readFileSync(path.join(dir, `${file}.ts`), "utf-8");
  const scope = /scope: "(?<scope>\w+)"/u.exec(text)?.groups?.scope ?? "";
  const family = /family: "(?<family>[\w-]+)"/u.exec(text)?.groups?.family;
  const rank = SCOPES.indexOf(scope);

  const local = LOCAL.test(text) ? "local" : "shared";

  return `${rank === -1 ? SCOPES.length : rank} ${family ?? "~"} ${local} ${file}`;
};

const groupRules = (code: string, id: string): string | null => {
  if (!RULE_LISTS.test(id)) {
    return null;
  }

  const dir = path.dirname(id);
  const lines = code.split("\n");
  const first = lines.findIndex((line) => RULE_IMPORT.test(line));
  const imports = lines
    .filter((line) => RULE_IMPORT.test(line))
    .map((line) => ({
      key: keyOf(dir, RULE_IMPORT.exec(line)?.groups?.file ?? ""),
      line,
    }))
    .toSorted((a, b) => a.key.localeCompare(b.key))
    .map((item) => item.line);
  const rest = lines.filter((line) => !RULE_IMPORT.test(line));

  return first === -1
    ? null
    : [...rest.slice(0, first), ...imports, ...rest.slice(first)].join("\n");
};

const RULE_ORDER: Rolldown.Plugin = {
  name: "pomitka:rule-order",
  transform: groupRules,
};

const config = defineConfig([
  {
    deps: { neverBundle: ["react"] },
    dts: true,
    entry: {
      core: "src/embed.ts",
      index: "src/index.ts",
      production: "src/production.ts",
      react: "src/adapters/react/index.tsx",
      "react-noop": "src/adapters/react/noop.tsx",
    },
    format: "esm",
    platform: "neutral",
    sourcemap: false,
    unbundle: true,
  },
  {
    define: { "import.meta.hot": "undefined" },
    entry: { pomitka: "src/hosts/global.ts" },
    format: "iife",
    minify: true,
    outputOptions: { comments: false },
    platform: "browser",
    plugins: [RULE_ORDER],
  },
  {
    define: { "import.meta.hot": "undefined" },
    entry: { "pomitka.cli": "src/hosts/cli.ts" },
    format: "iife",
    minify: true,
    outputOptions: { comments: false },
    platform: "browser",
    plugins: [RULE_ORDER],
  },
  {
    entry: { "pomitka.chain": "src/hosts/chain.ts" },
    format: "iife",
    globalName: "pomitkaChain",
    minify: true,
    outputOptions: { comments: false },
    platform: "browser",
  },
  {
    clean: false,
    dts: true,
    entry: { vite: "src/vite.ts" },
    format: "esm",
    outExtensions: () => ({ dts: ".d.ts", js: ".js" }),
    platform: "node",
    sourcemap: false,
  },
  {
    banner: "#!/usr/bin/env node",
    clean: false,
    dts: false,
    entry: { cli: "src/cli/index.ts" },
    format: "esm",
    minify: true,
    outExtensions: () => ({ js: ".js" }),
    platform: "node",
    sourcemap: false,
  },
]);

export default config;
