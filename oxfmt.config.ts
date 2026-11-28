import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  ignorePatterns: [
    ...(ultracite.ignorePatterns ?? []),
    "**/fixtures/**",
    "packages/pomitka/design/**",
    "**/test/act/**",
    "**/test/axe/**",
    "**/test/gds/**",
    "**/test/ibm/**",
    "**/test/wpt/**",
  ],
});
