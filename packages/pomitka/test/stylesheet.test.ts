import { describe, expect, it } from "vitest";

import { cssText } from "../src/ui/styles";

const SET_BY_SCRIPT = new Set(["--page-ring"]);

const required = (css: string): string[] => [
  ...new Set(
    [...css.matchAll(/var\((?<name>--[\w-]+)\s*\)/gu)].map(
      (match) => match.groups?.name ?? ""
    )
  ),
];

describe("stylesheet", () => {
  it("defines every custom property it reads without a fallback", () => {
    for (const wide of [false, true]) {
      const css = cssText(wide);
      const missing = required(css).filter(
        (name) => !(SET_BY_SCRIPT.has(name) || css.includes(`${name}:`))
      );

      expect(missing).toStrictEqual([]);
    }
  });
});
