import { readFileSync } from "node:fs";
import path from "node:path";

import {
  BASE,
  COPIED,
  EASE,
  FAST,
  LAYOUT,
  SLOW,
  SNAP_MAX,
  SWAP_BLUR,
  SWAP_SCALE,
} from "../../../packages/pomitka/src/ui/metrics";
import { ROOT, SITE } from "./docs/source";

const TOKEN_FILES = [
  path.join(ROOT, "packages", "pomitka", "design", "tokens.css"),
  path.join(SITE, "app", "docs-tokens.css"),
];

const NAME = /--(?<name>[a-z0-9-]+)\s*:/gu;

const tokenNames = (): Set<string> => {
  const names = new Set<string>();

  for (const file of TOKEN_FILES) {
    for (const match of readFileSync(file, "utf-8").matchAll(NAME)) {
      if (match.groups?.name !== undefined) {
        names.add(match.groups.name);
      }
    }
  }

  return names;
};

const darkPairs = (): [string, string][] => {
  const names = tokenNames();

  return [...names]
    .filter((name) => name.startsWith("color-dark-"))
    .map((dark): [string, string] => [`color-${dark.slice(11)}`, dark])
    .filter(([light]) => names.has(light));
};

const themeCss = (): string => {
  const dark = darkPairs()
    .map(([light, twin]) => `--${light}:var(--${twin})`)
    .join(";");

  return [
    `:root{--ease:${EASE};--fast:${FAST}ms;--base:${BASE}ms;--slow:${SLOW}ms;--snap:${SNAP_MAX}ms;--layout:${LAYOUT};--copied:${COPIED}ms;--swap-scale:${SWAP_SCALE};--swap-blur:${SWAP_BLUR}px}`,
    `@media (prefers-color-scheme:dark){:root{${dark}}}`,
  ].join("\n");
};

export { darkPairs, themeCss };
