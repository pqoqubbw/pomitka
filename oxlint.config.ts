import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import react from "ultracite/oxlint/react";
import vitest from "ultracite/oxlint/vitest";

import { PADDING } from "./lint/padding.mjs";

const REPLACED = ["scrollX", "scrollY", "innerWidth", "innerHeight"];

const REPLACED_MESSAGE =
  "A page's own global of that name replaces the window's. Use WIN from core/win.ts.";

export default defineConfig({
  env: core.env ?? {},
  extends: [core, react, vitest],
  ignorePatterns: [
    ...(core.ignorePatterns ?? []),
    "**/fixtures/**",
    "**/test/act/**",
    "**/test/apg/**",
    "**/test/axe/**",
    "**/test/gds/**",
    "**/test/ibm/**",
    "**/test/wpt/**",
  ],
  options: { typeAware: true },
  overrides: [
    {
      files: [
        "apps/**",
        "packages/*/src/**",
        "packages/*/test/**",
        "scripts/**",
      ],
      jsPlugins: ["@stylistic/eslint-plugin", "./lint/style.mjs"],
      rules: {
        "@stylistic/padding-line-between-statements": PADDING,
        "import/exports-last": "error",
        "import/group-exports": "error",
        "style/constant-case": "error",
        "style/export-list": "error",
        "style/no-class-variable": "error",
        "style/props-type": "error",
        "typescript/consistent-type-definitions": ["error", "type"],
      },
    },
    {
      files: [
        "packages/pomitka/src/watch/engine.ts",
        "packages/pomitka/src/live/keyboard.ts",
        "packages/pomitka/src/core/schedule.ts",
        "packages/pomitka/src/core/accname.ts",
        "packages/pomitka/src/core/epoch.ts",
        "packages/pomitka/src/core/pixels.ts",
        "packages/pomitka/src/rules/skip-link.ts",
      ],
      rules: {
        "eslint/no-await-in-loop": "off",
        "eslint/no-use-before-define": ["error", { variables: false }],
        "promise/avoid-new": "off",
        "typescript/no-unsafe-type-assertion": "off",
        "unicorn/prefer-query-selector": "off",
      },
    },
    {
      files: [
        "packages/pomitka/src/cli/cdp.ts",
        "packages/pomitka/src/cli/chrome.ts",
        "packages/pomitka/src/cli/login.ts",
        "packages/pomitka/src/cli/run.ts",
        "packages/pomitka/src/cli/server.ts",
        "packages/pomitka/src/cli/live/reader.ts",
        "packages/pomitka/src/cli/live/service.ts",
        "packages/pomitka/src/cli/live/hub.ts",
        "packages/pomitka/src/cli/live/peer.ts",
        "packages/pomitka/src/cli/util.ts",
      ],
      rules: { "eslint/no-await-in-loop": "off", "promise/avoid-new": "off" },
    },
    {
      files: [
        "packages/pomitka/src/embed.ts",
        "packages/pomitka/src/index.ts",
        "packages/pomitka/src/production.ts",
      ],
      rules: { "oxc/no-barrel-file": "off" },
    },
    {
      files: [
        "packages/pomitka/src/core/doc.ts",
        "packages/pomitka/src/core/el.ts",
      ],
      rules: {
        "typescript/no-unnecessary-type-parameters": "off",
        "typescript/no-unsafe-type-assertion": "off",
        "typescript/unbound-method": "off",
      },
    },
    {
      files: ["packages/pomitka/src/**"],
      excludeFiles: ["packages/pomitka/src/cli/**"],
      rules: {
        "eslint/no-restricted-globals": [
          "error",
          ...REPLACED.map((name) => ({ message: REPLACED_MESSAGE, name })),
        ],
        "eslint/no-restricted-properties": [
          "error",
          {
            message:
              "Old pages replace String#replaceAll with a version that knows no patterns. Use replace with a /g pattern.",
            property: "replaceAll",
          },
          {
            message:
              "Old pages replace String#startsWith with a version that reads the prefix as a pattern. Use hasPrefix from core/native.ts.",
            property: "startsWith",
          },
          {
            message:
              "Old pages replace String#endsWith. Use hasSuffix from core/native.ts.",
            property: "endsWith",
          },
          {
            message:
              "Prototype.js and MooTools replace Array.from. Use times from core/native.ts or a spread.",
            object: "Array",
            property: "from",
          },
          ...REPLACED.map((property) => ({
            message: REPLACED_MESSAGE,
            object: "window",
            property,
          })),
        ],
        "unicorn/prefer-string-replace-all": "off",
      },
    },
    {
      files: ["packages/pomitka/src/live/hot.ts"],
      rules: {
        "eslint/prefer-destructuring": "off",
        "typescript/no-unsafe-type-assertion": "off",
      },
    },
    {
      files: ["lint/**"],
      rules: { "typescript/consistent-type-definitions": ["error", "type"] },
    },
    {
      files: ["packages/*/test/**", "apps/*/test/**"],
      rules: {
        "style/named-skip": "error",
        "style/no-literal-wait": "error",
        "style/no-loose-count": "warn",
      },
    },
    {
      files: ["**/*.test.ts"],
      plugins: ["vitest"],
      rules: {
        "vitest/no-restricted-matchers": [
          "error",
          {
            toBeFalsy:
              "Assert the exact value: toBe(false), toBeNull(), toBeUndefined() or toStrictEqual(...).",
            toBeTruthy:
              "Assert the exact value: toBe(true), toStrictEqual(...) or an exact count.",
            toMatchInlineSnapshot:
              "Assert the exact findings (rule:tier through data-expect, toStrictEqual), not a snapshot nobody reviews.",
            toMatchSnapshot:
              "Assert the exact findings (rule:tier through data-expect, toStrictEqual), not a snapshot nobody reviews.",
          },
        ],
        "vitest/prefer-to-be-falsy": "off",
        "vitest/prefer-to-be-truthy": "off",
        "vitest/valid-title": ["error", { ignoreTypeOfDescribeName: true }],
      },
    },
    {
      files: ["**/*.browser.test.ts"],
      rules: {
        "eslint/no-restricted-properties": [
          "error",
          {
            message:
              "Browser tests never read the clock. Wait for a signal, and name unique keys with a counter.",
            object: "performance",
            property: "now",
          },
          {
            message:
              "Browser tests never read the clock. Wait for a signal, and name unique keys with a counter.",
            object: "Date",
            property: "now",
          },
        ],
        "vitest/no-restricted-vi-methods": [
          "error",
          {
            useFakeTimers:
              "Fake timers don't fake rendering, observers or WAAPI. Wait for the rule's own window instead.",
          },
        ],
      },
    },
    {
      files: [
        "**/*-bench.browser.test.ts",
        "packages/pomitka/test/busy.browser.test.ts",
        "packages/pomitka/test/focus-shell.browser.test.ts",
      ],
      rules: { "eslint/no-restricted-properties": "off" },
    },
    {
      files: [
        "packages/pomitka/src/cli/live/frames.ts",
        "packages/pomitka/src/core/sign.ts",
      ],
      rules: { "eslint/no-bitwise": "off" },
    },
    {
      files: ["apps/extension/src/content.ts"],
      rules: { "promise/avoid-new": "off" },
    },
    {
      files: [
        "packages/pomitka/src/noop.ts",
        "packages/pomitka/src/adapters/react/noop.tsx",
        "packages/pomitka/src/ui/headless.ts",
      ],
      rules: { "eslint/no-empty-function": "off" },
    },
    {
      files: ["apps/site/app/**/page.tsx", "apps/site/app/**/route.ts"],
      rules: { "import/exports-last": "off", "import/group-exports": "off" },
    },
    {
      files: ["apps/site/components/search.tsx"],
      rules: {
        "jsx-a11y/click-events-have-key-events": "off",
        "jsx-a11y/no-noninteractive-element-interactions": "off",
        "jsx-a11y/no-noninteractive-element-to-interactive-role": "off",
        "jsx-a11y/prefer-tag-over-role": "off",
      },
    },
    {
      files: ["apps/playground/src/app.tsx", "apps/playground/src/fresh.tsx"],
      rules: {
        "jsx-a11y/alt-text": "off",
        "jsx-a11y/aria-role": "off",
        "jsx-a11y/click-events-have-key-events": "off",
        "jsx-a11y/media-has-caption": "off",
        "jsx-a11y/no-noninteractive-tabindex": "off",
        "jsx-a11y/prefer-tag-over-role": "off",
        "jsx-a11y/role-has-required-aria-props": "off",
      },
    },
    {
      files: [
        "scripts/**",
        "apps/extension/test/harness.ts",
        "**/*.browser.test.ts",
        "packages/*/test/helpers.ts",
        "packages/*/test/oracle.ts",
        "packages/*/test/act-all.ts",
        "packages/*/test/oracle-probe.ts",
        "packages/*/test/invariance*.ts",
        "packages/*/test/copy-kit.ts",
        "packages/*/test/cli.integration.test.ts",
        "packages/*/test/cli-passes.integration.test.ts",
        "packages/*/test/cli-loop.integration.test.ts",
        "packages/*/test/cli-auth.integration.test.ts",
        "packages/*/test/cli-auth-kit.ts",
        "packages/*/test/cli-redirect.integration.test.ts",
        "packages/*/test/cli-trust.integration.test.ts",
        "packages/*/test/cli-server.integration.test.ts",
        "packages/*/test/cli-pages.integration.test.ts",
        "packages/*/test/cli-kit.ts",
        "packages/*/test/live.integration.test.ts",
        "packages/*/test/live-diff.integration.test.ts",
        "packages/*/test/live-kit.ts",
        "packages/*/test/live-vite.integration.test.ts",
      ],
      rules: {
        "eslint/no-await-in-loop": "off",
        "promise/avoid-new": "off",
        "typescript/no-unsafe-type-assertion": "off",
      },
    },
    {
      files: ["lint/**"],
      rules: {
        "typescript/no-unsafe-argument": "off",
        "typescript/no-unsafe-assignment": "off",
        "typescript/no-unsafe-call": "off",
        "typescript/no-unsafe-member-access": "off",
        "typescript/no-unsafe-return": "off",
        "typescript/strict-boolean-expressions": "off",
      },
    },
  ],
});
