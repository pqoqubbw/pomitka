import { defineConfig } from "tsdown";

export default defineConfig([
  {
    dts: true,
    entry: [
      "src/index.ts",
      "src/production.ts",
      "src/react.tsx",
      "src/react-noop.tsx",
    ],
    external: ["react"],
    format: "esm",
    platform: "neutral",
    sourcemap: true,
    unbundle: true,
  },
  {
    entry: { "virka.global": "src/global.ts" },
    format: "iife",
    minify: true,
    platform: "browser",
  },
]);
