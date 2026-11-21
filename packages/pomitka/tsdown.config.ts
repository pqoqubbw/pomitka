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
  },
  {
    define: { "import.meta.hot": "undefined" },
    entry: { "pomitka.cli": "src/hosts/cli.ts" },
    format: "iife",
    minify: true,
    outputOptions: { comments: false },
    platform: "browser",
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
