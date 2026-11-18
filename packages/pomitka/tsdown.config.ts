import { defineConfig } from "tsdown";

const config = defineConfig([
  {
    deps: { neverBundle: ["react"] },
    dts: true,
    entry: [
      "src/index.ts",
      "src/production.ts",
      "src/react.tsx",
      "src/react-noop.tsx",
    ],
    format: "esm",
    platform: "neutral",
    sourcemap: true,
    unbundle: true,
  },
  {
    entry: { pomitka: "src/global.ts" },
    format: "iife",
    minify: true,
    platform: "browser",
  },
  {
    banner: "#!/usr/bin/env node",
    clean: false,
    dts: false,
    entry: { cli: "src/cli/index.ts" },
    format: "esm",
    outExtensions: () => ({ js: ".js" }),
    platform: "node",
    sourcemap: false,
  },
]);

export default config;
