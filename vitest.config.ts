import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const ALL = ["chromium", "firefox", "webkit"] as const;

const BROWSERS = ALL.filter((name) =>
  (process.env.POMITKA_BROWSERS ?? ALL.join(",")).split(",").includes(name)
);

const FOCUS = [
  "packages/*/test/focus*.browser.test.ts",
  "packages/*/test/live-2.browser.test.ts",
];

const CHROMIUM_ARGS = ["--js-flags=--expose-gc"];

const browserOptions = () => ({
  enabled: true,
  headless: true,
  instances: BROWSERS.map((browser) =>
    browser === "chromium"
      ? {
          browser,
          provider: playwright({ launchOptions: { args: CHROMIUM_ARGS } }),
        }
      : { browser }
  ),
  provider: playwright(),
});

const config = defineConfig({
  test: {
    maxWorkers: 2,
    projects: [
      {
        test: {
          environment: "node",
          exclude: ["**/*.browser.test.ts", "**/node_modules/**"],
          include: ["packages/*/test/**/*.test.ts", "apps/*/test/**/*.test.ts"],
          name: "unit",
        },
      },
      {
        test: {
          browser: browserOptions(),
          exclude: [...FOCUS, "**/node_modules/**"],
          include: ["packages/*/test/**/*.browser.test.ts"],
          name: "browser",
        },
      },
      {
        test: {
          browser: browserOptions(),
          fileParallelism: false,
          include: FOCUS,
          name: "focus",
        },
      },
    ],
  },
});

export default config;
