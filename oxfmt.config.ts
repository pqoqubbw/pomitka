import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  ignorePatterns: [
    ...(ultracite.ignorePatterns ?? []),
    "**/fixtures/**",
    "**/test/act/**",
    "**/test/axe/**",
    "**/test/gds/**",
    "**/test/ibm/**",
    "**/test/wpt/**",
  ],
});
