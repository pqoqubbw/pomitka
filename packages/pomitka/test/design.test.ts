import { describe, expect, it } from "vitest";

import { stale } from "../../../scripts/design.ts";
import { compact } from "../../../scripts/icons.ts";
import { gamutMap, hexOf } from "../../../scripts/tokens.ts";
import { IMPROVE_CATEGORIES } from "../src/core/improve";
import { RULES } from "../src/rules";
import { GROUP, GROUPS, IMPROVE_GROUPS, groupIdOf } from "../src/ui/groups";
import type { Role } from "../src/ui/token-data";
import { COLORS, colorOf, tokenCss } from "../src/ui/tokens";

const NARROW = false;
const isRole = (name: string): name is Role => name.startsWith("--color-");
const WIDE = true;

describe("design data", () => {
  it("matches design/ and the token names the ui uses", () => {
    expect(stale()).toStrictEqual([]);
  });

  it("maps p3 steps into srgb with the css color 4 algorithm", () => {
    expect(hexOf(gamutMap([0.716, 0, 0.048]))).toBe("#c60000");
    expect(hexOf(gamutMap([0.688, 0.32, 0]))).toBe("#bd4a00");
    expect(hexOf(gamutMap([0.082, 0.514, 0.491]))).toBe("#00847d");
    expect(hexOf(gamutMap([0, 0.516, 0.17]))).toBe("#008329");
  });

  it("keeps colours inside srgb and the extremes unchanged", () => {
    expect(hexOf(gamutMap([1, 1, 1]))).toBe("#ffffff");
    expect(hexOf(gamutMap([0, 0, 0]))).toBe("#000000");
    expect(hexOf(gamutMap([0.5, 0.5, 0.5]))).toBe("#808080");
  });
});

describe("icon paths", () => {
  it("keeps arc flags that are packed without separators", () => {
    expect(compact("M2 2a1 1 0 012 2")).toBe("M2 2a1 1 0 0 1 2 2");
  });

  it("drops leading zeros and spaces before negative numbers", () => {
    expect(compact("M0.5,0.5 L-1.25 -2 l.5.5z")).toBe("M.5 .5L-1.25-2l.5 .5z");
  });

  it("refuses path data it cannot read", () => {
    expect(() => compact("M1 1 Q")).toThrow("can't read path data");
  });
});

describe("tokens", () => {
  it("sends p3 values only to wide screens", () => {
    const narrow = tokenCss(".ui", NARROW);
    const wide = tokenCss(".ui", WIDE);

    expect(narrow).not.toContain("display-p3");
    expect(narrow).toContain("--color-fix:#c60000;");
    expect(wide).toContain("--color-fix:color(display-p3 0.716 0 0.048);");
  });

  it("repeats only the roles that change in the dark block", () => {
    const dark = tokenCss(".ui", NARROW).split('[data-theme="dark"]')[1] ?? "";

    expect(dark).toContain("--color-group-names:");
    expect(dark).not.toContain("--color-fix:");
  });

  it("gives canvas the same values as css", () => {
    for (const [role] of COLORS) {
      expect(role).toMatch(/^--color-[a-z0-9-]+$/u);

      if (!isRole(role)) {
        continue;
      }

      for (const gamut of [NARROW, WIDE]) {
        expect(tokenCss(".ui", gamut)).toContain(
          `${role}:${colorOf(role, "light", gamut)};`
        );
      }
    }

    expect(colorOf("--color-fix", "light", NARROW, 0.16)).toBe(
      "rgb(198 0 0 / 0.16)"
    );

    expect(colorOf("--color-fix", "light", WIDE, 0.16)).toBe(
      "color(display-p3 0.716 0 0.048 / 0.16)"
    );
  });
});

describe("groups", () => {
  it("lists the improve groups in the order core uses", () => {
    expect(IMPROVE_GROUPS).toStrictEqual(IMPROVE_CATEGORIES);
  });

  it("gives every group its own icon and label", () => {
    const icons = new Set(GROUPS.map((id) => GROUP[id].icon));
    const labels = new Set(GROUPS.map((id) => GROUP[id].label));

    expect(icons.size).toBe(GROUPS.length);
    expect(labels.size).toBe(GROUPS.length);
  });

  it("puts every rule in a group of its own tier", () => {
    for (const rule of RULES) {
      const id = groupIdOf(rule);
      const improve = (IMPROVE_GROUPS as readonly string[]).includes(id);

      expect(GROUPS).toContain(id);
      expect(improve).toBe(rule.meta.tier === "improve");
    }
  });
});
