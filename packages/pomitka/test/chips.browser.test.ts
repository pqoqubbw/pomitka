import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import type { Issue } from "../src";
import { createOverlay } from "../src/ui/overlay";
import type { ChipSpec, Overlay, Shown } from "../src/ui/overlay";
import { frames } from "./ui-kit";

const cleanups: (() => void)[] = [];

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

const place = (
  css: string,
  parent: HTMLElement = document.body
): HTMLElement => {
  const el = document.createElement("div");

  el.style.cssText = `position:absolute;${css}`;
  parent.append(el);

  return el;
};

const aboveLeft = (el: Element): [number, number] => {
  const r = el.getBoundingClientRect();

  return [r.left - 5.5 + 10, r.top - 5.5 - 6 - 10];
};

const belowLeft = (el: Element): [number, number] => {
  const r = el.getBoundingClientRect();

  return [r.left - 5.5 + 10, r.bottom + 5.5 + 6 + 10];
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

const NAME: ChipSpec = {
  group: "names",
  hollow: false,
  key: "n",
  text: "No name",
  tier: "certain",
};

const named = (el: Element, active = false): Shown => ({
  ...shownOf(el, [], [{ ...NAME, key: el.id || null }]),
  active,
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

    await frames(4);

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
    await frames(4);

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

    await frames(4);

    expect([
      overlay.chipBox(...tilePoint(many, 0))?.w,
      (overlay.chipBox(...tilePoint(one, 0))?.w ?? 0) > 40,
    ]).toStrictEqual([100, true]);
  });

  it("keeps a chip in place when its ring gets the hover halo", async () => {
    const el = box();
    const overlay = mount();

    overlay.setShown([
      shownOf(
        el,
        [],
        [
          {
            group: "names",
            hollow: false,
            key: "a",
            text: "No name",
            tier: "certain",
          },
        ]
      ),
    ]);

    await frames(4);

    const chipAt = (): [number, number] | null => {
      const chip = overlay.chipBox(...tilePoint(el, 0));

      return chip === null ? null : [chip.left, chip.top];
    };

    const before = chipAt();

    overlay.setHover([el], null);
    await frames(4);

    expect([before !== null, chipAt()]).toStrictEqual([true, before]);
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

      await frames(4);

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

  it("keeps every chip in place while an element is hovered or picked", async () => {
    const top = place("left:120px;top:34px;width:120px;height:40px;");
    const side = place("left:300px;top:60px;width:120px;height:40px;");

    top.id = "top";
    side.id = "side";

    const overlay = mount();
    const read = () =>
      [top, side].map((el) => {
        const hit = overlay.chipBox(...aboveLeft(el));

        return hit && [hit.el === el, hit.left, hit.top];
      });

    overlay.setShown([named(top), named(side)]);
    await frames(4);

    const rest = read();

    overlay.setHover([top], top);
    await frames(4);

    const hovered = read();

    overlay.setHover([], null);
    overlay.setShown([named(top, true), named(side)]);
    await frames(4);

    expect({
      above: rest.map((hit) => hit?.[0]),
      hovered,
      picked: read(),
    }).toStrictEqual({ above: [true, true], hovered: rest, picked: rest });
  });

  it("keeps a nested chip off the ring of the element around it", async () => {
    const outer = place("left:100px;top:100px;width:300px;height:200px;");
    const inner = place("left:150px;top:16px;width:80px;height:30px;", outer);

    outer.id = "outer";
    inner.id = "inner";

    const overlay = mount();

    overlay.setShown([named(outer), named(inner)]);
    await frames(4);

    expect([
      overlay.chipBox(...aboveLeft(outer))?.el === outer,
      overlay.chipBox(...aboveLeft(inner)) === null,
      overlay.chipBox(...belowLeft(inner))?.el === inner,
    ]).toStrictEqual([true, true, true]);
  });

  it("leaves at least 4 px between a chip and another ring", async () => {
    const upper = place("left:120px;top:60px;width:120px;height:40px;");
    const lower = place("left:120px;top:137.5px;width:120px;height:40px;");

    upper.id = "upper";
    lower.id = "lower";

    const overlay = mount();

    overlay.setShown([named(upper), named(lower)]);
    await frames(4);

    expect([
      overlay.chipBox(...aboveLeft(upper))?.el === upper,
      overlay.chipBox(...aboveLeft(lower))?.el === lower,
      overlay.chipBox(...belowLeft(lower))?.el === lower,
    ]).toStrictEqual([true, false, true]);
  });

  it("keeps the chip off other rings when no free spot is left", async () => {
    const boxed = place("left:120px;top:2px;width:120px;height:30px;");
    const others = [
      place("left:120px;top:44px;width:120px;height:30px;"),
      place("left:260px;top:2px;width:60px;height:30px;"),
      place("left:0;top:2px;width:104px;height:30px;"),
    ];

    boxed.id = "boxed";

    const overlay = mount();

    overlay.setShown([boxed, ...others].map((el) => named(el)));
    await frames(4);

    const r = boxed.getBoundingClientRect();
    const hits: [number, number][] = [];

    for (let y = 0; y < 90; y += 1) {
      for (let x = 0; x < 340; x += 1) {
        if (overlay.chipBox(x, y)?.el === boxed) {
          hits.push([x, y]);
        }
      }
    }

    const onOthers = hits.filter(([x, y]) =>
      others.some((other) => {
        const o = other.getBoundingClientRect();

        return x > o.left && x < o.right && y > o.top && y < o.bottom;
      })
    );

    expect({
      found: hits.length > 0,
      onOthers,
      onOwn: hits.some(
        ([x, y]) => x > r.left && x < r.right && y > r.top && y < r.bottom
      ),
    }).toStrictEqual({ found: true, onOthers: [], onOwn: true });
  });

  it("gives every ring a chip even when no free spot is left anywhere", async () => {
    const all: HTMLElement[] = [];

    for (let row = 0; row < 12; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const el = place(
          `left:${col * 134}px;top:${row * 34}px;width:130px;height:30px;`
        );

        el.id = `cell-${row}-${col}`;
        all.push(el);
      }
    }

    const overlay = mount();

    overlay.setShown(all.map((el) => named(el)));
    await frames(4);

    const seen = new Set<Element>();

    for (let y = 0; y < 440; y += 2) {
      for (let x = 0; x < innerWidth; x += 2) {
        const hit = overlay.chipBox(x, y)?.el;

        if (hit) {
          seen.add(hit);
        }
      }
    }

    expect(all.filter((el) => !seen.has(el)).map((el) => el.id)).toStrictEqual(
      []
    );
  });

  it("gives every ring a chip inside a horizontal scroller with clipped rows", async () => {
    const keys = ["a", "b", "c", "d", "e"];
    const scroller = place("left:20px;top:60px;width:380px;overflow-x:auto;");

    scroller.innerHTML = `<table style="border-collapse:collapse;white-space:nowrap;font:14px/1 sans-serif">${keys
      .map(
        (k) =>
          `<tr style="height:40px"><td style="width:120px;padding:0 8px">--${k}</td><td style="padding:0 8px"><p id="${k}" style="margin:0">The width of the positioner, set it when you animate size changes</p></td></tr>`
      )
      .join("")}</table>`;

    const els = keys.map((k) => document.querySelector(`#${k}`) ?? scroller);
    const overlay = mount();

    overlay.setShown(els.map((el) => named(el)));
    await frames(6);

    const seen = new Set<string>();

    for (let y = 0; y < 320; y += 2) {
      for (let x = 0; x < innerWidth; x += 2) {
        const hit = overlay.chipBox(x, y)?.el;

        if (hit) {
          seen.add(hit.id);
        }
      }
    }

    expect([...seen].toSorted()).toStrictEqual(keys);
  });

  it("puts the chip above a tab in a strip that scrolls only sideways", async () => {
    const strip = place(
      "left:40px;top:160px;width:300px;height:36px;overflow-x:scroll;overflow-y:hidden;white-space:nowrap;scrollbar-width:none;"
    );

    strip.innerHTML = ["a", "b", "c", "d", "e", "f"]
      .map(
        (k) =>
          `<span id="tab-${k}" style="display:inline-block;width:110px;height:36px">${k}.tsx</span>`
      )
      .join("");

    const tab = strip.querySelector("#tab-b") ?? strip;
    const overlay = mount();

    overlay.setShown([named(tab)]);
    await frames(6);

    expect(overlay.chipBox(...aboveLeft(tab))?.el).toBe(tab);
  });

  it("shows rings and chips of fixed elements", async () => {
    const fixed = place(
      "position:fixed;left:200px;top:200px;width:80px;height:30px;"
    );
    const overlay = mount();

    overlay.setShown([named(fixed)]);
    await frames(4);

    const clip =
      document.querySelector("pomitka-fixed")?.shadowRoot?.firstElementChild
        ?.firstElementChild;

    expect([
      clip?.getBoundingClientRect().width === innerWidth,
      overlay.chipBox(...aboveLeft(fixed))?.el === fixed,
    ]).toStrictEqual([true, true]);
  });

  it("puts the chip of an element at the top of a scroller below it", async () => {
    const scroller = place(
      "left:60px;top:120px;width:300px;height:200px;overflow:auto;"
    );
    const first = place("left:16px;top:4px;width:120px;height:30px;", scroller);

    place("left:0;top:0;width:10px;height:800px;", scroller);

    const overlay = mount();

    overlay.setShown([named(first)]);
    await frames(8);

    expect(overlay.chipBox(...belowLeft(first))?.el).toBe(first);
  });

  it("keeps the device ratio on a large page band", async () => {
    const width = innerWidth;
    const height = innerHeight;
    const ratio = Object.getOwnPropertyDescriptor(window, "devicePixelRatio");

    Object.defineProperty(window, "devicePixelRatio", {
      configurable: true,
      value: 2,
    });

    cleanups.push(() => {
      if (ratio) {
        Object.defineProperty(window, "devicePixelRatio", ratio);
      }
    });

    await page.viewport(1728, 1000);

    try {
      const el = place("left:120px;top:160px;width:120px;height:40px;");

      place("left:0;top:0;width:10px;height:20000px;");

      const overlay = mount();

      overlay.setShown([named(el)]);
      await frames(4);

      const canvas = document
        .querySelector("pomitka-page")
        ?.shadowRoot?.querySelector("canvas");

      expect((canvas?.width ?? 0) / (canvas?.clientWidth ?? 1)).toBe(2);
    } finally {
      await page.viewport(width, height);
    }
  });
});
