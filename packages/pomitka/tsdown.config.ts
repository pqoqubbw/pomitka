import { defineConfig } from "tsdown";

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
    sourcemap: true,
    unbundle: true,
  },
  {
    entry: { pomitka: "src/hosts/global.ts" },
    format: "iife",
    minify: true,
    platform: "browser",
  },
  {
    entry: { "pomitka.chain": "src/hosts/chain.ts" },
    format: "iife",
    globalName: "pomitkaChain",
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
