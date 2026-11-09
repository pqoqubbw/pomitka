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
    entry: { virka: "src/global.ts" },
    format: "iife",
    minify: true,
    platform: "browser",
  },
]);

export default config;
