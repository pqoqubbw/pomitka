import { describe, expect, it } from "vitest";

import { RULES } from "../src/rules";
import { understandingOf } from "../src/ui/wcag";

describe("understanding links", () => {
  it("has a slug for every criterion a rule cites", () => {
    const missing = RULES.filter((rule) => rule.meta.tier !== "improve")
      .map((rule) => rule.meta.wcag.trim())
      .filter((criterion) => understandingOf(criterion) === null);

    expect(missing).toStrictEqual([]);
  });

  it("links to the wcag 2.2 understanding page", () => {
    expect(understandingOf("2.5.7")).toBe(
      "https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html"
    );
  });
});
