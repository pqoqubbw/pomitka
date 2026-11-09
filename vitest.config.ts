import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const config = defineConfig({
  test: {
    maxWorkers: 2,
    projects: [
      {
        test: {
          environment: "node",
          exclude: ["**/*.browser.test.ts", "**/node_modules/**"],
          include: ["packages/*/test/**/*.test.ts"],
          name: "unit",
        },
      },
      {
        test: {
          browser: {
            enabled: true,
            headless: true,
            instances: [{ browser: "chromium" }],
            provider: playwright(),
          },
          include: ["packages/*/test/**/*.browser.test.ts"],
          name: "browser",
        },
      },
    ],
  },
});

export default config;
