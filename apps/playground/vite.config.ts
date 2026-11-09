import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const source = (file: string): string =>
  fileURLToPath(new URL(`../../packages/virka/src/${file}`, import.meta.url));

const config = defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^virka\/react$/u, replacement: source("react.tsx") },
      { find: /^virka$/u, replacement: source("index.ts") },
    ],
  },
});

export default config;
