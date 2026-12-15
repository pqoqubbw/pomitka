import { fileURLToPath } from "node:url";

import { defineConfig } from "tsdown";

import {
  KEEP_CONSTANTS,
  PRECOMPRESS,
  RULE_ORDER,
  STAMP_VERSION,
} from "../../packages/pomitka/tsdown.config.ts";

const CORE = fileURLToPath(
  new URL("../../packages/pomitka/src/embed.ts", import.meta.url)
);

const config = defineConfig([
  {
    alias: { "pomitka/core": CORE },
    clean: true,
    deps: { alwaysBundle: [/^pomitka/u] },
    entry: { content: "src/content.ts" },
    format: "iife",
    inputOptions: KEEP_CONSTANTS,
    minify: true,
    outputOptions: { comments: false, entryFileNames: "[name].js" },
    platform: "browser",
    plugins: [STAMP_VERSION, RULE_ORDER, PRECOMPRESS],
  },
  {
    clean: false,
    entry: { open: "src/open.ts" },
    format: "iife",
    minify: true,
    outputOptions: { entryFileNames: "[name].js" },
    platform: "browser",
  },
  {
    clean: false,
    entry: { background: "src/background.ts" },
    format: "esm",
    minify: true,
    outExtensions: () => ({ js: ".js" }),
    platform: "browser",
  },
]);

export default config;
