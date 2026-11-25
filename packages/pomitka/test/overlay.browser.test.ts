import { afterEach, describe, expect, it, vi } from "vitest";

import { loadFonts } from "../src/ui/fonts";
import { createOverlay } from "../src/ui/overlay";
import type { Overlay, Shown } from "../src/ui/overlay";

const required = <T>(value: T | undefined): T => {
  if (value === undefined) {
    throw new TypeError("missing");
  }

  return value;
};

const live: { overlay: Overlay; host: Element }[] = [];

const mountOverlay = (): Overlay => {
  const host = document.createElement("pomitka-root");

  document.documentElement.append(host);

  const overlay = createOverlay(host.attachShadow({ mode: "open" }));

  live.push({ host, overlay });

  return overlay;
};

const frames = async (count = 4): Promise<void> => {
  for (let i = 0; i < count; i += 1) {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  }
};

const groupOf = (el: Element): Shown => ({
  active: false,
  chips: [{ icon: "names", text: "Name", tier: "certain" }],
  el,
  issues: [],
  tier: "certain",
});

const tierGroup = (el: Element, tier: Shown["tier"]): Shown => ({
  active: false,
  chips: [{ icon: "media", text: "No playsinline", tier }],
  el,
  issues: [],
  tier,
});

const canvasesOf = (): HTMLCanvasElement[] =>
  [...document.querySelectorAll("*")].flatMap((el) => [
    ...(el.shadowRoot?.querySelectorAll("canvas") ?? []),
  ]);

const huesOf = (): { red: number; teal: number } => {
  const tally = { red: 0, teal: 0 };

  for (const canvas of canvasesOf()) {
    const ctx = canvas.getContext("2d");

    if (ctx === null || canvas.width < 2) {
      continue;
    }

    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < data.length; i += 4) {
      const [r = 0, g = 0, b = 0, a = 0] = data.subarray(i, i + 4);

      if (a > 200 && g > r + 60 && b > r + 40) {
        tally.teal += 1;
      } else if (a > 200 && r > g + 80 && r > b + 60) {
        tally.red += 1;
      }
    }
  }

  return tally;
};

const boxes = (count: number, css: (i: number) => string): HTMLElement[] => {
  const list: HTMLElement[] = [];

  for (let i = 0; i < count; i += 1) {
    const el = document.createElement("div");

    el.style.cssText = `position:absolute;${css(i)}`;
    list.push(el);
  }

  document.body.append(...list);

  return list;
};

const centre = (el: Element): [number, number] => {
  const r = el.getBoundingClientRect();

  return [r.left + r.width / 2, r.top + r.height / 2];
};

const QUIET_FRAMES = 12;
const QUIET_MS = 400;
const QUIET_LIMIT_MS = 10_000;

const quiet = async (spy: { mock: { calls: unknown[] } }): Promise<void> => {
  const end = performance.now() + QUIET_LIMIT_MS;
  let still = 0;
  let since = performance.now();

  while (performance.now() < end) {
    const before = spy.mock.calls.length;

    await frames(1);

    if (spy.mock.calls.length === before) {
      still += 1;
    } else {
      still = 0;
      since = performance.now();
    }

    if (still >= QUIET_FRAMES && performance.now() - since >= QUIET_MS) {
      return;
    }
  }

  throw new Error("the overlay kept reading rects");
};

const readsOf = (
  spy: { mock: { contexts: unknown[] } },
  els: readonly Element[]
): number[] => {
  const index = new Map<unknown, number>(els.map((el, i) => [el, i]));
  const counts = els.map(() => 0);

  for (const context of spy.mock.contexts) {
    const i = index.get(context);

    if (i !== undefined) {
      counts[i] = (counts[i] ?? 0) + 1;
    }
  }

  return counts;
};

const sum = (counts: readonly number[]): number =>
  counts.reduce((total, count) => total + count, 0);

describe("overlay at scale", () => {
  afterEach(() => {
    for (const { host, overlay } of live.splice(0)) {
      overlay.destroy();
      host.remove();
    }

    document.body.replaceChildren();
    scrollTo(0, 0);
  });

  it("draws only findings near the viewport", async () => {
    const list = boxes(
      5000,
      (i) => `left:8px;top:${i * 40}px;width:30px;height:30px;`
    );
    const overlay = mountOverlay();

    overlay.setShown(list.map(groupOf));
    await frames(6);

    const { items } = overlay.stats();

    expect(items).toBeGreaterThan(0);
    expect(items).toBeLessThan((innerHeight * 2) / 40 + 4);

    scrollTo(0, 100_000);
    await frames(6);

    const visible = required(
      list[Math.round((100_000 + innerHeight / 2) / 40)]
    );

    expect(overlay.pick(...centre(visible))).toBe(visible);
    expect(overlay.stats().items).toBeLessThan((innerHeight * 2) / 40 + 4);
  });

  it("reads no finding rects when it only redraws", async () => {
    const list = boxes(
      5000,
      (i) => `left:8px;top:${i * 40}px;width:30px;height:30px;`
    );
    const overlay = mountOverlay();
    const reads = vi.spyOn(Element.prototype, "getBoundingClientRect");

    try {
      overlay.setShown(list.map(groupOf));
      await quiet(reads);
      reads.mockClear();

      overlay.request();
      await quiet(reads);

      expect(sum(readsOf(reads, list))).toBe(0);
      expect(reads.mock.calls.length).toBeLessThan(5);

      reads.mockClear();
      scrollTo(0, innerHeight * 3);
      await quiet(reads);

      const scrolled = readsOf(reads, list);

      expect(sum(scrolled)).toBeLessThan(list.length / 20);
      expect(Math.max(...scrolled)).toBeLessThanOrEqual(1);

      reads.mockClear();
      overlay.request();
      await quiet(reads);

      expect(sum(readsOf(reads, list))).toBe(0);
    } finally {
      reads.mockRestore();
    }
  });

  it("measures every finding once again after a layout signal", async () => {
    const list = boxes(
      5000,
      (i) => `left:8px;top:${i * 40}px;width:30px;height:30px;`
    );
    const overlay = mountOverlay();
    const reads = vi.spyOn(Element.prototype, "getBoundingClientRect");

    try {
      overlay.setShown(list.map(groupOf));
      await quiet(reads);
      reads.mockClear();

      dispatchEvent(new Event("resize"));
      await quiet(reads);

      expect(new Set(readsOf(reads, list))).toStrictEqual(new Set([1]));
    } finally {
      reads.mockRestore();
    }
  });

  it("merges neighbours into rings with a count only when dense", async () => {
    const few = boxes(
      16,
      (i) =>
        `left:${8 + (i % 4) * 8}px;top:${104 + Math.floor(i / 4) * 8}px;width:6px;height:6px;`
    );
    const overlay = mountOverlay();

    overlay.setShown(few.map(groupOf));
    await frames(4);

    expect(overlay.stats()).toStrictEqual({ items: 16, merged: 0, rings: 16 });

    const dense = boxes(
      400,
      (i) =>
        `left:${(i % 20) * 8}px;top:${96 + Math.floor(i / 20) * 8}px;width:6px;height:6px;`
    );
    const apart = boxes(
      2,
      (i) => `left:${200 + i * 100}px;top:400px;width:200px;height:30px;`
    );

    overlay.setShown([...dense, ...apart].map(groupOf));
    await frames(4);

    expect(overlay.stats()).toStrictEqual({ items: 402, merged: 4, rings: 6 });
    expect(overlay.pick(...centre(required(dense[45])))).toBe(dense[45]);
  });

  it("outlines a finding in a scroller inside a scroller", async () => {
    document.body.innerHTML = `
      <div style="overflow:auto;height:200px;width:300px">
        <div id="inner" style="overflow:auto;height:150px;margin-top:40px">
          <button style="display:block;margin-top:300px;width:40px;height:20px"></button>
          <div style="height:400px"></div>
        </div>
        <div style="height:400px"></div>
      </div>
    `;

    const inner = required(document.querySelector("#inner") ?? undefined);
    const target = required(document.querySelector("button") ?? undefined);

    inner.scrollTop = 280;

    const overlay = mountOverlay();

    overlay.setShown([groupOf(target)]);
    await frames(4);

    expect(overlay.layerKind(target)).toBe("scroller");
    expect(overlay.pick(...centre(target))).toBe(target);

    const before = overlay.stats();

    await frames(3);

    expect(overlay.stats()).toStrictEqual(before);
    expect(overlay.stats().rings).toBe(1);
  });

  it("never draws a stale rect on a recycled node", async () => {
    const [row] = boxes(1, () => "left:8px;top:40px;width:60px;height:24px;");
    const el = required(row);
    const overlay = mountOverlay();

    overlay.setShown([groupOf(el)]);
    await frames(3);

    const before = centre(el);

    expect(overlay.pick(...before)).toBe(el);

    el.style.top = "400px";
    el.textContent = "recycled";
    await frames(2);

    expect(overlay.pick(...before)).toBeNull();
    expect(overlay.pick(...centre(el))).toBe(el);
  });

  it("measures only around a mutation that moves nothing", async () => {
    document.body.innerHTML = `<p id="tick">0</p>${'<div style="height:30px;width:30px;margin:4px"></div>'.repeat(200)}`;

    const list = [...document.body.querySelectorAll("div")];
    const tick = required(document.querySelector("#tick") ?? undefined);
    const overlay = mountOverlay();

    overlay.setShown(list.map(groupOf));
    await frames(6);

    const reads = vi.spyOn(Element.prototype, "getBoundingClientRect");

    try {
      for (let i = 0; i < 5; i += 1) {
        tick.className = i % 2 === 0 ? "up" : "down";
        await frames(2);
      }

      expect(reads.mock.calls.length).toBeLessThan(80);
    } finally {
      reads.mockRestore();
    }
  });

  it("follows a layout shift from a mutation above the findings", async () => {
    document.body.innerHTML = `<p id="top">x</p>${'<div style="height:30px;width:30px;margin:4px"></div>'.repeat(20)}`;

    const last = required([...document.body.querySelectorAll("div")].at(-1));
    const overlay = mountOverlay();

    overlay.setShown([groupOf(last)]);
    await frames(6);

    const before = centre(last);

    required(
      document.querySelector<HTMLElement>("#top") ?? undefined
    ).style.height = "120px";

    await frames(6);

    expect(overlay.pick(...before)).toBeNull();
    expect(overlay.pick(...centre(last))).toBe(last);
  });

  it("re-measures far findings a mutation moved once they come near", async () => {
    document.body.innerHTML =
      '<div style="height:30px;width:30px;margin:4px"></div>'.repeat(300);

    const list = [...document.body.querySelectorAll("div")];
    const last = required(list.at(-1));
    const overlay = mountOverlay();

    overlay.setShown([groupOf(required(list[0])), groupOf(last)]);
    await frames(6);

    const spacer = document.createElement("p");

    spacer.style.height = "300px";
    required(list.at(-5)).after(spacer);
    await frames(6);

    last.scrollIntoView({ block: "center" });
    await frames(6);

    expect(overlay.pick(...centre(last))).toBe(last);
  });

  it("draws improve rings and chips in teal and certain ones in red", async () => {
    const [el] = boxes(
      1,
      () => "left:120px;top:160px;width:120px;height:40px;"
    );
    const overlay = mountOverlay();

    overlay.setShown([tierGroup(required(el), "improve")]);
    await frames(4);

    const improve = huesOf();

    overlay.setShown([tierGroup(required(el), "certain")]);
    await frames(4);

    const certain = huesOf();

    expect([
      improve.teal > 20,
      improve.red,
      certain.red > 20,
      certain.teal,
    ]).toStrictEqual([true, 0, true, 0]);
  });

  it("draws chips made mostly of digits with tabular figures", async () => {
    await loadFonts();

    const fonts = new Map<string, string>();
    const spy = vi
      .spyOn(CanvasRenderingContext2D.prototype, "fillText")
      .mockImplementation(function record(
        this: CanvasRenderingContext2D,
        text: string
      ) {
        fonts.set(text, this.font);
      });
    const [el] = boxes(
      1,
      () => "left:120px;top:160px;width:120px;height:40px;"
    );
    const overlay = mountOverlay();

    overlay.setShown([
      {
        active: false,
        chips: [
          { icon: "contrast", text: "1 px, 1.61:1", tier: "certain" },
          { icon: "names", text: "Focus style?", tier: "review" },
          { icon: "media", text: "0 flashes/s", tier: "certain" },
        ],
        el: required(el),
        issues: [],
        tier: "certain",
      },
    ]);

    await frames(4);
    spy.mockRestore();

    const canvas = document.createElement("canvas").getContext("2d");

    if (!canvas) {
      throw new TypeError("no canvas");
    }

    canvas.font = required(fonts.get("1 px, 1.61:1"));

    const ones = canvas.measureText("1111").width;
    const zeros = canvas.measureText("0000").width;

    expect({
      flashes: fonts.get("0 flashes/s")?.includes("pomitka-tnum"),
      focus: fonts.get("Focus style?")?.includes("pomitka-tnum"),
      numeric: fonts.get("1 px, 1.61:1")?.includes("pomitka-tnum"),
      tabular: Math.abs(ones - zeros) < 0.1,
    }).toStrictEqual({
      flashes: false,
      focus: false,
      numeric: true,
      tabular: true,
    });
  });
});
