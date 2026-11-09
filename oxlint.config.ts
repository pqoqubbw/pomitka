import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import react from "ultracite/oxlint/react";
import vitest from "ultracite/oxlint/vitest";

import { PADDING } from "./lint/padding.mjs";

export default defineConfig({
  env: core.env ?? {},
  extends: [core, react, vitest],
  ignorePatterns: [...(core.ignorePatterns ?? []), "**/fixtures/**"],
  options: { typeAware: true },
  overrides: [
    {
      files: ["apps/**", "packages/*/src/**", "packages/*/test/**"],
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
