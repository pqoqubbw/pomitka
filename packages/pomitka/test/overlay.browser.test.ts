import { afterEach, describe, expect, it, vi } from "vitest";

import { createOverlay } from "../src/ui/overlay";
import type { ChipBox, Overlay, Shown } from "../src/ui/overlay";
import { until } from "./ui-kit";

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
  chips: [
    { group: "names", hollow: false, key: null, text: "Name", tier: "certain" },
  ],
  el,
  issues: [],
  tier: "certain",
});

const ownersIn = (
  overlay: Overlay,
  right: number,
  top: number,
  bottom: number
): Set<Element> => {
  const owners = new Set<Element>();

  for (let x = 0; x < right; x += 4) {
    for (let y = top; y < bottom; y += 4) {
      const hit = overlay.chipBox(x, y);

      if (hit) {
        owners.add(hit.el);
      }
    }
  }

  return owners;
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

type Point = { x: number; y: number };

type Edges = { bottom: number; left: number; right: number; top: number };

const NOWHERE: Edges = {
  bottom: -Infinity,
  left: Infinity,
  right: -Infinity,
  top: Infinity,
};

const RING_ROOM = 8;

const redDots = (canvas: HTMLCanvasElement): Point[] => {
  const { height, width } = canvas;
  const context = canvas.getContext("2d");
  const dots: Point[] = [];

  if (!context || width === 0 || height === 0) {
    return dots;
  }

  const box = canvas.getBoundingClientRect();
  const { data } = context.getImageData(0, 0, width, height);

  for (let i = 0; i < data.length; i += 4) {
    const [r = 0, g = 0, b = 0, a = 0] = data.subarray(i, i + 4);

    if (a > 200 && r > 150 && g < 60 && b < 60) {
      dots.push({
        x: box.left + (((i / 4) % width) * box.width) / width,
        y: box.top + (Math.floor(i / 4 / width) * box.height) / height,
      });
    }
  }

  return dots;
};

const redIn = (canvas: HTMLCanvasElement): Edges => {
  const at = { ...NOWHERE };

  for (const { x, y } of redDots(canvas)) {
    at.left = Math.min(at.left, x);
    at.right = Math.max(at.right, x);
    at.top = Math.min(at.top, y);
    at.bottom = Math.max(at.bottom, y);
  }

  return at;
};

const cutTo = (red: Edges, canvas: Element): Edges => {
  const cut = { ...red };

  for (let up = canvas.parentElement; up; up = up.parentElement) {
    if (getComputedStyle(up).overflowX !== "visible") {
      const box = up.getBoundingClientRect();

      cut.left = Math.max(cut.left, box.left);
      cut.right = Math.min(cut.right, box.right);
    }
  }

  return cut;
};

const canvases = (): HTMLCanvasElement[] =>
  [
    ...document.querySelectorAll("pomitka-root, pomitka-fixed, pomitka-page"),
  ].flatMap((host) => [...(host.shadowRoot?.querySelectorAll("canvas") ?? [])]);

const ringEdges = (): Edges => {
  for (const canvas of canvases()) {
    const red = cutTo(redIn(canvas), canvas);

    if (red.right > red.left && red.bottom > red.top) {
      return red;
    }
  }

  return NOWHERE;
};

const cornerGap = (el: Element): number => {
  const { bottom, right } = el.getBoundingClientRect();

  return Math.min(
    ...canvases()
      .flatMap(redDots)
      .map(({ x, y }) => Math.hypot(right - x, bottom - y))
  );
};

const ringOff = (el: Element): number => {
  const ring = ringEdges();
  const box = el.getBoundingClientRect();

  return Math.max(
    Math.abs(ring.left - box.left),
    Math.abs(ring.right - box.right),
    Math.abs(ring.top - box.top),
    Math.abs(ring.bottom - box.bottom)
  );
};

const center = (el: Element): [number, number] => {
  const r = el.getBoundingClientRect();

  return [r.left + r.width / 2, r.top + r.height / 2];
};

const chipsNear = (overlay: Overlay, el: Element): ChipBox[] => {
  const r = el.getBoundingClientRect();
  const chips: ChipBox[] = [];

  for (let x = r.left - 40; x < r.right + 160; x += 4) {
    for (let y = r.top - 60; y < r.bottom + 60; y += 4) {
      const hit = overlay.chipBox(x, y);

      if (hit?.el === el) {
        chips.push(hit);
      }
    }
  }

  return chips;
};

const fitsIn = (
  chips: readonly ChipBox[],
  scroller: Element
): { chip: boolean; clipped: boolean } => {
  const box = scroller.getBoundingClientRect();
  const open = scroller.scrollHeight <= scroller.clientHeight;

  return {
    chip: chips.length > 0,
    clipped: chips.some(
      (chip) =>
        chip.left < box.left ||
        chip.left + chip.w > box.right ||
        (!open && (chip.top < box.top || chip.top + chip.h > box.bottom))
    ),
  };
};

const ROW_PX = 40;

const nearViewport = (): number => (innerHeight * 2) / ROW_PX + 4;

const REDRAW_READ_BUDGET = 5;

const SCROLL_READ_SHARE = 20;

const MUTATION_READ_BUDGET = 80;

const QUIET_FRAMES = 24;
const QUIET_LIMIT_FRAMES = 600;

const quiet = async (
  spy: { mock: { calls: unknown[] } },
  still = 0,
  left = QUIET_LIMIT_FRAMES
): Promise<void> => {
  if (still >= QUIET_FRAMES) {
    return;
  }

  if (left === 0) {
    throw new Error("the overlay kept reading rects");
  }

  const before = spy.mock.calls.length;

  await frames(1);
  await quiet(spy, spy.mock.calls.length === before ? still + 1 : 0, left - 1);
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

const ended = async (el: Element): Promise<void> => {
  await new Promise<void>((resolve) => {
    el.addEventListener(
      "transitionend",
      () => {
        resolve();
      },
      { once: true }
    );
  });
};

const sheet = new CSSStyleSheet();

document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];

describe("overlay at scale", () => {
  afterEach(() => {
    sheet.replaceSync("");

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
    expect(items).toBeLessThan(nearViewport());

    scrollTo(0, 100_000);
    await frames(6);

    const visible = required(
      list[Math.round((100_000 + innerHeight / 2) / 40)]
    );

    expect(overlay.pick(...center(visible))).toBe(visible);
    expect(overlay.stats().items).toBeLessThan(nearViewport());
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
      expect(reads.mock.calls.length).toBeLessThan(REDRAW_READ_BUDGET);

      reads.mockClear();
      scrollTo(0, innerHeight * 3);
      await quiet(reads);

      const scrolled = readsOf(reads, list);

      expect(sum(scrolled)).toBeLessThan(list.length / SCROLL_READ_SHARE);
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

  it("draws no chip for a ring scrolled out of an inner scroller", async () => {
    const track = document.createElement("div");

    track.style.cssText =
      "position:absolute;left:20px;top:100px;width:300px;height:120px;overflow-x:auto;display:flex;gap:16px;";

    const slides = Array.from({ length: 5 }, () => {
      const slide = document.createElement("div");

      slide.style.cssText = "flex:none;width:260px;height:120px;";

      return slide;
    });

    track.append(...slides);
    document.body.append(track);

    const overlay = mountOverlay();

    overlay.setShown(slides.map(groupOf));
    await frames(6);

    const owners = ownersIn(overlay, 360, 60, 260);

    expect({
      far: slides.slice(2).some((slide) => owners.has(slide)),
      near: owners.size > 0,
    }).toStrictEqual({ far: false, near: true });
  });

  it("keeps a chip inside a scroller that clips its other axis", async () => {
    document.body.innerHTML = `
      <div id="track" style="position:absolute;left:20px;top:100px;width:400px;height:80px;overflow-x:auto;overflow-y:clip">
        <div style="position:relative;width:1200px;height:80px">
          <p style="position:absolute;left:8px;top:4px;width:300px;height:32px;margin:0"></p>
          <a style="position:absolute;left:8px;top:44px;width:200px;height:20px"></a>
        </div>
      </div>
    `;

    const track = required(document.querySelector("#track") ?? undefined);
    const text = required(document.querySelector("p") ?? undefined);
    const link = required(document.querySelector("a") ?? undefined);
    const overlay = mountOverlay();

    overlay.setShown([groupOf(text), groupOf(link)]);

    await until(() => chipsNear(overlay, link).length > 0);

    expect(fitsIn(chipsNear(overlay, link), track)).toStrictEqual({
      chip: true,
      clipped: false,
    });
  });

  it("keeps the chip of a single line scroller fully in view", async () => {
    document.body.innerHTML = `
      <pre id="track" style="position:absolute;left:20px;top:100px;width:400px;height:27px;margin:0;overflow-x:auto;overflow-y:hidden"><span style="display:inline-block;width:1200px;height:17px;margin-top:5px"></span></pre>
    `;

    const track = required(document.querySelector("#track") ?? undefined);
    const line = required(document.querySelector("span") ?? undefined);
    const overlay = mountOverlay();

    overlay.setShown([groupOf(line)]);

    await until(() => chipsNear(overlay, line).length > 0);

    expect(fitsIn(chipsNear(overlay, line), track)).toStrictEqual({
      chip: true,
      clipped: false,
    });
  });

  it("mintlify.design collapsed code block keeps chips in its box and none for the lines it hides", async () => {
    document.body.innerHTML = `
      <div style="position:absolute;left:20px;top:100px;width:400px;display:flex;flex-direction:column;gap:4px">
        <div style="position:relative;display:flex;flex-direction:column;overflow:hidden;contain:layout paint">
          <div id="track" role="group" style="max-height:120px;overflow-x:auto;overflow-y:hidden">
            <pre style="margin:0"><span id="code" style="display:block"></span></pre>
          </div>
        </div>
        <button type="button" aria-controls="track" aria-expanded="false">Show all</button>
      </div>
    `;

    const track = required(document.querySelector("#track") ?? undefined);
    const code = required(document.querySelector("#code") ?? undefined);
    const shadow = code.attachShadow({ mode: "open" });

    shadow.innerHTML = [
      '<code style="display:block;position:relative;height:600px">',
      '<z0 style="position:absolute;left:8px;top:20px;width:60px;height:16px"></z0>',
      '<z0 style="position:absolute;left:8px;top:112px;width:60px;height:16px"></z0>',
      '<z0 style="position:absolute;left:200px;top:123px;width:60px;height:16px"></z0>',
      '<z0 style="position:absolute;left:300px;top:150px;width:60px;height:16px"></z0>',
      "</code>",
    ].join("");

    const lines = [...shadow.querySelectorAll("z0")];
    const overlay = mountOverlay();

    overlay.setShown(lines.map((el) => groupOf(el)));

    await until(() => overlay.idle() && overlay.stats().rings === 4);

    expect(
      lines.map((el) => fitsIn(chipsNear(overlay, el), track))
    ).toStrictEqual([
      { chip: true, clipped: false },
      { chip: true, clipped: false },
      { chip: true, clipped: false },
      { chip: false, clipped: false },
    ]);
  });

  it("shows a chip only for the lines a script scrolls into a hidden-overflow box", async () => {
    document.body.innerHTML = `
      <div id="track" style="position:absolute;left:20px;top:100px;width:400px;height:80px;overflow-x:auto;overflow-y:hidden">
        <div style="position:relative;width:1200px;height:240px">
          <a id="above" style="position:absolute;left:8px;top:10px;width:200px;height:20px"></a>
          <a id="below" style="position:absolute;left:8px;top:110px;width:200px;height:20px"></a>
          <a id="edge" style="position:absolute;left:240px;top:58px;width:100px;height:19px"></a>
        </div>
      </div>
    `;

    const track = required(document.querySelector("#track") ?? undefined);
    const above = required(document.querySelector("#above") ?? undefined);
    const below = required(document.querySelector("#below") ?? undefined);
    const edge = required(document.querySelector("#edge") ?? undefined);
    const overlay = mountOverlay();

    overlay.setShown([groupOf(above), groupOf(below), groupOf(edge)]);

    await until(() => overlay.idle() && overlay.stats().rings === 3);

    expect(
      [above, below].map((el) => fitsIn(chipsNear(overlay, el), track))
    ).toStrictEqual([
      { chip: true, clipped: false },
      { chip: false, clipped: false },
    ]);

    track.scrollTop = 80;

    await until(() => chipsNear(overlay, below).length > 0);

    expect(
      [above, below, edge].map((el) => fitsIn(chipsNear(overlay, el), track))
    ).toStrictEqual([
      { chip: false, clipped: false },
      { chip: true, clipped: false },
      { chip: true, clipped: false },
    ]);
  });

  it("keeps findings below the first screen while a modal locks body scroll", async () => {
    const html = document.documentElement;
    const { body } = document;

    document.body.innerHTML = `
      <div style="position:relative;height:3000px">
        <button id="deep" style="position:absolute;left:20px;top:1500px;width:120px;height:24px"></button>
      </div>
    `;

    const deep = required(document.querySelector("#deep") ?? undefined);

    html.style.height = "100%";
    body.style.height = "100%";
    scrollTo(0, 1300);
    body.style.overflow = "hidden";

    try {
      const overlay = mountOverlay();

      overlay.setShown([groupOf(deep)]);

      await until(() => overlay.idle() && overlay.stats().rings === 1);

      expect(chipsNear(overlay, deep)).not.toStrictEqual([]);
    } finally {
      html.style.height = "";
      body.style.height = "";
      body.style.overflow = "";
      scrollTo(0, 0);
    }
  });

  it("follows an inner scroller wider than one canvas to its far end", async () => {
    const track = document.createElement("div");

    track.style.cssText =
      "position:absolute;left:20px;top:100px;width:600px;height:120px;overflow-x:auto;display:flex;gap:16px;";

    const slides = Array.from({ length: 12 }, () => {
      const slide = document.createElement("div");

      slide.style.cssText = "flex:none;width:560px;height:120px;";

      return slide;
    });

    track.append(...slides);
    document.body.append(track);

    const overlay = mountOverlay();

    overlay.setShown(slides.map(groupOf));
    await frames(6);

    track.scrollLeft = track.scrollWidth;

    await until(() =>
      ownersIn(overlay, 640, 100, 240).has(slides.at(-1) ?? track)
    );

    const owners = ownersIn(overlay, 640, 100, 240);

    expect({
      first: owners.has(slides[0] ?? track),
      last: owners.has(slides.at(-1) ?? track),
    }).toStrictEqual({ first: false, last: true });
  });

  it("keeps the chip on a sticky card that nothing makes stick (webull.com)", async () => {
    const { body, documentElement: root } = document;
    const [stage] = boxes(
      1,
      () => "position:static;width:300px;height:3000px;"
    );
    const card = document.createElement("div");

    card.style.cssText =
      "position:sticky;top:225px;margin-top:400px;width:200px;height:60px;";

    required(stage).append(card);
    root.style.overflow = "hidden auto";
    body.style.overflow = "hidden";

    const overlay = mountOverlay();

    overlay.setShown([groupOf(card)]);
    await frames(4);

    const layers = [
      ...document.querySelectorAll("pomitka-fixed, pomitka-page"),
    ].flatMap((host) => [
      ...(host.shadowRoot?.querySelectorAll("canvas") ?? []),
    ]);
    const gaps = (): number[] =>
      layers.map(
        (layer) =>
          layer.getBoundingClientRect().y - card.getBoundingClientRect().y
      );
    const before = gaps();

    root.scrollTop = 300;
    await frames(4);

    const moved = root.scrollTop;
    const after = gaps();

    root.style.overflow = "";
    body.style.overflow = "";
    root.scrollTop = 0;

    expect({ drawn: before.length > 0, moved }).toStrictEqual({
      drawn: true,
      moved: 300,
    });

    expect(after).toStrictEqual(before);
  });

  it("draws the ring where the element is in a zoomed scroller (zenky.io)", async () => {
    const scroller = document.createElement("div");
    const track = document.createElement("div");
    const card = document.createElement("p");

    scroller.style.cssText =
      "position:absolute;left:0;top:200px;width:300px;height:120px;overflow:auto hidden;zoom:1.2;";

    track.style.cssText = "display:flow-root;width:900px;height:100px;";
    card.style.cssText = "margin:30px 0 0 690px;width:200px;height:40px;";

    track.append(card);
    scroller.append(track);
    document.body.append(scroller);

    const overlay = mountOverlay();

    scroller.scrollLeft = scroller.scrollWidth;
    overlay.setShown([groupOf(card)]);
    await frames(6);

    const off = ringOff(card);

    scroller.remove();

    expect(off).toBeLessThan(RING_ROOM);
  });

  it("draws the ring where the element is on a zoomed page", async () => {
    const { documentElement: root } = document;
    const [box] = boxes(
      1,
      () => "left:100px;top:300px;width:200px;height:40px;"
    );
    const element = required(box);

    root.style.zoom = "0.8";

    const before = [root.scrollWidth, root.scrollHeight];
    const overlay = mountOverlay();

    overlay.setShown([groupOf(element)]);
    await frames(6);

    const after = [root.scrollWidth, root.scrollHeight];
    const off = ringOff(element);

    root.style.zoom = "";

    expect(after).toStrictEqual(before);
    expect(off).toBeLessThan(RING_ROOM);
  });

  it("rounds the ring like the element on a zoomed page", async () => {
    const [box] = boxes(
      1,
      () => "left:20px;top:150px;width:150px;height:60px;border-radius:20px;"
    );
    const element = required(box);

    const gapAt = async (zoom: number): Promise<number> => {
      document.documentElement.style.zoom = String(zoom);

      const overlay = mountOverlay();

      overlay.setShown([groupOf(element)]);
      await frames(6);

      return cornerGap(element);
    };

    const plain = await gapAt(1);
    const doubled = await gapAt(2);

    document.documentElement.style.zoom = "";

    expect(doubled - plain).toBeGreaterThan(plain / 2);
  });

  it("keeps the page as wide as it was", async () => {
    const edge = document.createElement("aside");

    edge.style.cssText =
      "position:sticky;top:0;margin-left:auto;width:0;height:200px;overflow:hidden;";

    document.body.append(edge);

    const before = document.documentElement.scrollWidth;
    const overlay = mountOverlay();

    overlay.setShown([groupOf(edge)]);
    await frames(6);

    expect(document.documentElement.scrollWidth).toBe(before);
  });

  it("draws no ring around a box with no width or no height", async () => {
    const [shut, flat, open] = boxes(
      3,
      (i) =>
        [
          "right:0;top:0;width:0;height:300px;",
          "left:20px;top:40px;width:200px;height:0;",
          "left:20px;top:80px;width:40px;height:20px;",
        ][i] ?? ""
    );
    const overlay = mountOverlay();

    overlay.setShown([shut, flat, open].map((el) => groupOf(required(el))));
    await frames(4);

    expect(overlay.stats()).toStrictEqual({ items: 1, merged: 0, rings: 1 });
  });

  it("merges neighbors into rings with a count only when dense", async () => {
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
    expect(overlay.pick(...center(required(dense[45])))).toBe(dense[45]);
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

    expect(overlay.pick(...center(target))).toBe(target);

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

    const before = center(el);

    expect(overlay.pick(...before)).toBe(el);

    el.style.top = "400px";
    el.textContent = "recycled";
    await frames(2);

    expect(overlay.pick(...before)).toBeNull();
    expect(overlay.pick(...center(el))).toBe(el);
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

      expect(reads.mock.calls.length).toBeLessThan(MUTATION_READ_BUDGET);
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

    const before = center(last);

    required(
      document.querySelector<HTMLElement>("#top") ?? undefined
    ).style.height = "120px";

    await frames(6);

    expect(overlay.pick(...before)).toBeNull();
    expect(overlay.pick(...center(last))).toBe(last);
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

    expect(overlay.pick(...center(last))).toBe(last);
  });

  it("follows a transform transition by reading only inside its target", async () => {
    const list = boxes(
      2000,
      (i) => `left:8px;top:${i * 40}px;width:30px;height:30px;`
    );
    const moving = required(list[3]);
    const overlay = mountOverlay();
    const reads = vi.spyOn(Element.prototype, "getBoundingClientRect");

    try {
      moving.className = "moving";
      overlay.setShown(list.map(groupOf));
      await quiet(reads);
      reads.mockClear();

      const done = ended(moving);

      sheet.replaceSync(
        ".moving{transition:transform 120ms linear;transform:translateX(200px)}"
      );

      await done;
      await quiet(reads);

      const counts = readsOf(reads, list);

      expect(counts[3]).toBeGreaterThan(0);
      expect(sum(counts) - (counts[3] ?? 0)).toBe(0);
      expect(overlay.pick(...center(moving))).toBe(moving);
    } finally {
      reads.mockRestore();
    }
  });

  it("reads no finding rects for a color transition outside them", async () => {
    const list = boxes(
      2000,
      (i) => `left:8px;top:${i * 40}px;width:30px;height:30px;`
    );
    const [lamp] = boxes(1, () => "left:80px;top:0;width:30px;height:30px;");
    const overlay = mountOverlay();
    const reads = vi.spyOn(Element.prototype, "getBoundingClientRect");

    try {
      required(lamp).className = "lamp";
      overlay.setShown(list.map(groupOf));
      await quiet(reads);
      reads.mockClear();

      sheet.replaceSync(
        ".lamp{transition:background-color 80ms linear;background-color:red}"
      );

      await frames(2);
      await quiet(reads);

      expect(sum(readsOf(reads, list))).toBe(0);
    } finally {
      reads.mockRestore();
    }
  });

  it("follows a layout transition everywhere", async () => {
    document.body.innerHTML = `<p id="grow" style="height:10px;margin:0;transition:height 120ms linear"></p>${'<div style="height:30px;width:30px;margin:4px"></div>'.repeat(20)}`;

    const last = required([...document.body.querySelectorAll("div")].at(-1));
    const grow = required(
      document.querySelector<HTMLElement>("#grow") ?? undefined
    );
    const overlay = mountOverlay();

    overlay.setShown([groupOf(last)]);
    await frames(6);

    const before = center(last);

    const done = ended(grow);

    grow.style.height = "130px";

    await done;
    await frames(6);

    expect(overlay.pick(...before)).toBeNull();
    expect(overlay.pick(...center(last))).toBe(last);
  });
});
