import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const source = (file: string): string =>
  fileURLToPath(new URL(`../../packages/pomitka/src/${file}`, import.meta.url));

const config = defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      {
        find: /^pomitka\/react$/u,
        replacement: source("adapters/react/index.tsx"),
      },
      { find: /^pomitka\/core$/u, replacement: source("embed.ts") },
      { find: /^pomitka$/u, replacement: source("index.ts") },
    ],
  },
});

export default config;
