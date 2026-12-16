import { readFileSync } from "node:fs";
import path from "node:path";

import { minify } from "terser";
import type { CompressOptions } from "terser";
import { defineConfig } from "tsdown";
import type { Rolldown } from "tsdown";

const RULE_LISTS = /[/\\]src[/\\]rules[/\\](?:index|cli)\.ts$/u;

const RULE_IMPORT = /^import \{ \w+ \} from "\.\/(?<file>[\w-]+)";$/u;

const GROUPS = [
  "element aria",
  "page names",
  "element names",
  "element structure",
  "element improve-motion",
  "element forms",
  "page improve-modes",
  "element contrast",
  "element improve-input",
  "element improve-modes",
  "element improve-media",
  "element media",
  "element improve-pointer",
  "element improve-layout",
  "element focus",
  "element improve-touch",
  "element page",
  "page focus",
  "document improve-touch",
  "document page",
  "page contrast",
  "element text",
  "page text",
  "page improve-pointer",
  "page improve-touch",
  "page page",
  "page structure",
  "page targets",
  "live motion",
  "live forms",
  "live aria",
  "live page",
  "live focus",
  "live improve-links",
  "live media",
  "live structure",
  "live targets",
];

const LOCAL = /^\s+local: true,$/mu;

const keyOf = (dir: string, file: string): string => {
  const text = readFileSync(path.join(dir, `${file}.ts`), "utf-8");
  const scope = /scope: "(?<scope>\w+)"/u.exec(text)?.groups?.scope ?? "";
  const family = /family: "(?<family>[\w-]+)"/u.exec(text)?.groups?.family;
  const group = GROUPS.indexOf(`${scope} ${family}`);
  const rank = group === -1 ? GROUPS.length : group;

  const local = LOCAL.test(text) ? "local" : "shared";

  return `${String(rank).padStart(2, "0")} ${scope} ${family ?? "~"} ${local} ${file}`;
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

const RULE_FILE = /[/\\]src[/\\]rules[/\\][\w-]+\.ts$/u;

const RULE_OBJECT = /^const \w+: Rule = \{\n[\s\S]*?^\};$/mu;

const UI_ONLY =
  /^ {2}(?:card|evidence|value(?:: \(\) => "[^"\n]*")?),\n|^ {4}(?:ask|help|label|title)(?:: [^\n]*)?,\n/gmu;

const LEFT_OVER =
  /^ {2}(?:card|evidence|value)\b|^ {4}(?:ask|help|label|title)\b/mu;

const OWN_COPY = /^ {2}fix\b[\s\S]*^ {2}headline\b/mu;

const dropUiCopy = (code: string, id: string): string | null => {
  if (!RULE_FILE.test(id) || RULE_LISTS.test(id)) {
    return null;
  }

  const rule = RULE_OBJECT.exec(code)?.[0];

  if (rule === undefined) {
    return null;
  }

  const stripped = rule.replaceAll(UI_ONLY, "");

  if (!OWN_COPY.test(rule) || LEFT_OVER.test(stripped)) {
    throw new Error(`can't strip the card copy from ${id}`);
  }

  return code.replace(rule, () => stripped);
};

const UI_COPY: Rolldown.Plugin = {
  name: "pomitka:ui-copy",
  transform: dropUiCopy,
};

const VERSION_FILE = /[/\\]src[/\\]version\.ts$/u;

const PLACEHOLDER = 'const VERSION = "0.0.0" as string;';

const PACKAGE: unknown = JSON.parse(
  readFileSync(new URL("package.json", import.meta.url), "utf-8")
);

const stampVersion = (code: string, id: string): string | null => {
  if (!VERSION_FILE.test(id)) {
    return null;
  }

  const version =
    typeof PACKAGE === "object" &&
    PACKAGE !== null &&
    "version" in PACKAGE &&
    typeof PACKAGE.version === "string"
      ? PACKAGE.version
      : "";

  if (version === "" || !code.includes(PLACEHOLDER)) {
    throw new Error(`can't stamp the package version into ${id}`);
  }

  return code.replace(
    PLACEHOLDER,
    `const VERSION = ${JSON.stringify(version)} as string;`
  );
};

const STAMP_VERSION: Rolldown.Plugin = {
  name: "pomitka:version",
  transform: stampVersion,
};

const KEEP_CONSTANTS: Rolldown.InputOptions = {
  optimization: { inlineConst: false },
};

const COMPRESS: CompressOptions = {
  inline: false,
  passes: 2,
  pure_getters: false,
};

const precompress = async (
  code: string,
  chunk: Rolldown.RenderedChunk,
  options: Rolldown.NormalizedOutputOptions
): Promise<{ code: string; map: string | null }> => {
  const result = await minify(code, {
    compress: COMPRESS,
    ecma: 2022,
    format: { comments: false },
    mangle: false,
    module: options.format === "es",
    sourceMap:
      options.sourcemap === false ? false : { filename: chunk.fileName },
  });

  return {
    code: result.code ?? code,
    map: typeof result.map === "string" ? result.map : null,
  };
};

const PRECOMPRESS: Rolldown.Plugin = {
  name: "pomitka:precompress",
  renderChunk: precompress,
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
    minify: { compress: false },
    platform: "neutral",
    plugins: [STAMP_VERSION],
    sourcemap: false,
    unbundle: true,
  },
  {
    define: { "import.meta.hot": "undefined" },
    entry: { pomitka: "src/hosts/global.ts" },
    format: "iife",
    inputOptions: KEEP_CONSTANTS,
    minify: true,
    outputOptions: { comments: false },
    platform: "browser",
    plugins: [STAMP_VERSION, RULE_ORDER, PRECOMPRESS],
  },
  {
    define: { "import.meta.hot": "undefined" },
    entry: { "pomitka.cli": "src/hosts/cli.ts" },
    format: "iife",
    inputOptions: KEEP_CONSTANTS,
    minify: true,
    outputOptions: { comments: false },
    platform: "browser",
    plugins: [STAMP_VERSION, RULE_ORDER, UI_COPY, PRECOMPRESS],
  },
  {
    entry: { "pomitka.chain": "src/hosts/chain.ts" },
    format: "iife",
    globalName: "pomitkaChain",
    minify: true,
    outputOptions: { comments: false },
    platform: "browser",
    plugins: [PRECOMPRESS],
  },
  {
    clean: false,
    dts: true,
    entry: { vite: "src/vite.ts" },
    format: "esm",
    minify: true,
    outExtensions: () => ({ dts: ".d.ts", js: ".js" }),
    platform: "node",
    plugins: [STAMP_VERSION],
    sourcemap: false,
  },
  {
    banner: "#!/usr/bin/env node",
    clean: false,
    dts: false,
    entry: { cli: "src/cli/index.ts" },
    format: "esm",
    inputOptions: KEEP_CONSTANTS,
    minify: true,
    outExtensions: () => ({ js: ".js" }),
    platform: "node",
    plugins: [STAMP_VERSION, PRECOMPRESS],
    sourcemap: false,
  },
]);

export { KEEP_CONSTANTS, PRECOMPRESS, RULE_ORDER, STAMP_VERSION };
export default config;
