import { describe, expect, it } from "vitest";

import { cssText } from "../src/ui/sheet";

const required = (css: string): string[] => [
  ...new Set(
    [...css.matchAll(/var\((?<name>--[\w-]+)\s*\)/gu)].map(
      (match) => match.groups?.name ?? ""
    )
  ),
];

describe("stylesheet", () => {
  it("defines every custom property it reads without a fallback", () => {
    for (const css of [cssText(false), cssText(true)]) {
      const missing = required(css).filter((name) => !css.includes(`${name}:`));

      expect(missing).toStrictEqual([]);
    }
  });
});
