import { afterEach, describe, expect, it } from "vitest";

import type { Issue } from "../src";
import { createOverlay } from "../src/ui/overlay";
import type { ChipSpec, Overlay, Shown } from "../src/ui/overlay";

const cleanups: (() => void)[] = [];

const frames = async (count = 4): Promise<void> => {
  for (let index = 0; index < count; index += 1) {
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  }
};

const mount = (): Overlay => {
  const host = document.createElement("pomitka-root");

  document.documentElement.append(host);

  const overlay = createOverlay(host.attachShadow({ mode: "open" }));

  cleanups.push(() => {
    overlay.destroy();
    host.remove();
  });

  return overlay;
};

const box = (): HTMLElement => {
  const el = document.createElement("div");

  el.style.cssText =
    "position:absolute;left:120px;top:160px;width:120px;height:40px;border-radius:8px";

  document.body.append(el);

  return el;
};

const issueOf = (
  el: Element,
  key: string,
  rule: string,
  tier: Issue["tier"],
  fine = false
): Issue =>
  ({
    el,
    key,
    rule,
    tier,
    ...(fine ? { answered: "fine" } : {}),
  }) as Issue;

const shownOf = (el: Element, issues: Issue[], chips: ChipSpec[]): Shown => ({
  active: false,
  chips,
  el,
  issues,
  tier: chips[0]?.tier ?? "review",
});

const tilePoint = (el: Element, index: number): [number, number] => {
  const r = el.getBoundingClientRect();

  return [r.left - 5.5 + index * 20 + 10, r.top - 5.5 - 6 - 10];
};

type Hue = "fix" | "gray" | "improve";

const HUES: Record<Hue, (r: number, g: number, b: number) => boolean> = {
  fix: (r, g, b) => r > 150 && g < 60 && b < 60,
  gray: (r, g, b) =>
    Math.abs(r - 118) < 8 && Math.abs(g - 118) < 8 && Math.abs(b - 118) < 8,
  improve: (r, g, b) => r < 60 && g > 100 && b > 100,
};

const pixels = (hue: Hue): number => {
  let count = 0;

  for (const host of document.querySelectorAll("*")) {
    for (const canvas of host.shadowRoot?.querySelectorAll("canvas") ?? []) {
      const ctx = canvas.getContext("2d");

      if (ctx === null || canvas.width < 2) {
        continue;
      }

      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < data.length; i += 4) {
        if (
          data[i + 3] === 255 &&
          HUES[hue](data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0)
        ) {
          count += 1;
        }
      }
    }
  }

  return count;
};

describe("canvas chips", () => {
  afterEach(() => {
    for (const cleanup of cleanups.splice(0)) {
      cleanup();
    }

    document.body.replaceChildren();
  });

  it("puts one chip above the ring with a tile per finding that opens it", async () => {
    const el = box();
    const overlay = mount();
    const issues = [
      issueOf(el, "a", "contrast", "review"),
      issueOf(el, "b", "name", "certain"),
      issueOf(el, "c", "name", "review", true),
    ];

    overlay.setShown([
      shownOf(el, issues, [
        {
          group: "names",
          hollow: false,
          key: "b",
          text: "No name",
          tier: "certain",
        },
        {
          group: "contrast",
          hollow: false,
          key: "a",
          text: "Contrast?",
          tier: "review",
        },
        {
          group: "names",
          hollow: true,
          key: "c",
          text: "Ignored",
          tier: "review",
        },
      ]),
    ]);

    await frames();

    const r = el.getBoundingClientRect();
    const first = overlay.chipBox(...tilePoint(el, 0));

    expect({
      gap: Math.abs((first?.top ?? 0) + 20 + 6 + 5.5 - r.top) <= 0.5,
      keys: [0, 1, 2].map((i) => overlay.chipBox(...tilePoint(el, i))?.key),
      left: Math.abs((first?.left ?? 0) + 5.5 - r.left) <= 0.5,
      width: first?.w,
    }).toStrictEqual({
      gap: true,
      keys: ["b", "a", "c"],
      left: true,
      width: 60,
    });

    overlay.setLook({ rings: false, theme: "light" });
    await frames();

    expect(overlay.chipBox(...tilePoint(el, 0))).toBeNull();
  });

  it("shows four tiles and a count from five findings, a label for one", async () => {
    const many = box();
    const one = box();

    one.style.top = "320px";

    const overlay = mount();
    const chip: ChipSpec = {
      group: "names",
      hollow: false,
      key: null,
      text: "No name",
      tier: "certain",
    };

    overlay.setShown([
      shownOf(
        many,
        [],
        Array.from({ length: 6 }, () => chip)
      ),
      shownOf(one, [], [chip]),
    ]);

    await frames();

    expect([
      overlay.chipBox(...tilePoint(many, 0))?.w,
      (overlay.chipBox(...tilePoint(one, 0))?.w ?? 0) > 40,
    ]).toStrictEqual([100, true]);
  });

  it("strokes rings in the tier color and gray when every finding is ignored", async () => {
    const el = box();
    const overlay = mount();

    const draw = async (fine: boolean, tier: Issue["tier"]) => {
      overlay.setShown([
        shownOf(
          el,
          [issueOf(el, "a", "contrast", tier, fine)],
          [
            fine
              ? {
                  group: "contrast",
                  hollow: true,
                  key: null,
                  text: "2.08:1",
                  tier,
                }
              : {
                  group: "contrast",
                  hollow: false,
                  key: null,
                  text: "2.08:1",
                  tier,
                },
          ]
        ),
      ]);

      await frames();

      return {
        fix: pixels("fix") > 40,
        gray: pixels("gray") > 40,
        improve: pixels("improve") > 40,
      };
    };

    expect([
      await draw(false, "certain"),
      await draw(false, "improve"),
      await draw(true, "review"),
    ]).toStrictEqual([
      { fix: true, gray: false, improve: false },
      { fix: false, gray: false, improve: true },
      { fix: false, gray: true, improve: false },
    ]);
  });
});
