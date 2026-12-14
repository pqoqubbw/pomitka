import { afterEach, describe, expect, it } from "vitest";

import { createOverlay } from "../src/ui/overlay";
import type { ChipBox, Overlay, Shown } from "../src/ui/overlay";
import { frames, until } from "./ui-kit";

const cleanups: (() => void)[] = [];

const LAYOUT_UNIT = 64;
const IDLE_FRAMES = 240;

const onGrid = (value: number): number =>
  Math.round(value * LAYOUT_UNIT) / LAYOUT_UNIT || 0;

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

const shown = (el: Element): Shown => ({
  active: false,
  chips: [
    {
      group: "contrast",
      hollow: false,
      key: null,
      text: "Contrast?",
      tier: "review",
    },
  ],
  el,
  issues: [],
  tier: "review",
});

const byId = (id: string): Element => {
  const el = document.querySelector(`#${id}`);

  if (el === null) {
    throw new Error(`missing #${id}`);
  }

  return el;
};

const build = (html: string): void => {
  document.body.style.margin = "0";
  document.body.innerHTML = html;
};

const chipOf = (overlay: Overlay, el: Element): ChipBox | null => {
  const r = el.getBoundingClientRect();

  for (let y = r.top - 40; y <= r.bottom + 40; y += 2) {
    for (let x = r.left - 160; x <= r.right + 160; x += 4) {
      const hit = overlay.chipBox(x, y);

      if (hit?.el === el) {
        return hit;
      }
    }
  }

  return null;
};

const clear = (chip: ChipBox | null, cover: Element): boolean => {
  if (chip === null) {
    return false;
  }

  const c = cover.getBoundingClientRect();

  return (
    chip.top >= c.bottom ||
    chip.top + chip.h <= c.top ||
    chip.left >= c.right ||
    chip.left + chip.w <= c.left
  );
};

const settled = async (overlay: Overlay, els: readonly Element[]) => {
  await frames(6);

  return els.map((el) => {
    const chip = chipOf(overlay, el);

    return chip && { h: chip.h, left: chip.left, top: chip.top, w: chip.w };
  });
};

const settledAt = async (overlay: Overlay, el: Element) => {
  await frames(1);

  if (!(await until(overlay.idle, IDLE_FRAMES))) {
    throw new Error("the overlay never went idle");
  }

  const chip = chipOf(overlay, el);

  return chip && { left: chip.left, top: chip.top + scrollY };
};

const offsetOf = (overlay: Overlay, el: Element) => {
  const chip = chipOf(overlay, el);
  const r = el.getBoundingClientRect();

  return (
    chip && { dx: onGrid(chip.left - r.left), dy: onGrid(chip.top - r.top) }
  );
};

const clearOf = async (overlay: Overlay, el: Element, cover: Element) => {
  await until(() => clear(chipOf(overlay, el), cover));

  return clear(chipOf(overlay, el), cover) ? offsetOf(overlay, el) : null;
};

const sameOf = async (
  overlay: Overlay,
  el: Element,
  want: { dx: number; dy: number } | null
) => {
  await until(() => {
    const now = offsetOf(overlay, el);

    return now?.dx === want?.dx && now?.dy === want?.dy;
  });

  return offsetOf(overlay, el);
};

const nudge = () => {
  document.body.classList.toggle("nudged");
};

const BAR = `
  <div id="bar" style="position:relative;z-index:90;height:44px;display:flex;justify-content:center;align-items:center;gap:16px;background:#f6f5f4">
    <span id="pill" style="display:inline-block;width:40px;height:20px;border-radius:10px;background:#000"></span>
    <span style="display:inline-block;width:200px;height:16px"></span>
    <a id="link" href="#x" style="display:inline-block;width:90px;height:18px"></a>
  </div>`;

describe("chips next to pinned layers", () => {
  afterEach(() => {
    for (const cleanup of cleanups.splice(0)) {
      cleanup();
    }

    document.body.replaceChildren();
    document.body.removeAttribute("style");
    window.scrollTo(0, 0);
  });

  it("keeps a bar's chips out from under a higher sticky header, at rest and after scrolling back", async () => {
    build(`${BAR}
      <header id="head" style="position:sticky;top:0;z-index:100;height:64px;background:#fff"></header>
      <div style="height:3000px"></div>`);

    const pill = byId("pill");
    const link = byId("link");
    const head = byId("head");
    const overlay = mount();

    overlay.setShown([shown(pill), shown(link)]);

    const before = await settled(overlay, [pill, link]);
    const visible = [pill, link].map((el) => clear(chipOf(overlay, el), head));

    window.scrollTo(0, 600);
    await frames(6);
    window.scrollTo(0, 0);

    expect({
      back: await settled(overlay, [pill, link]),
      visible,
    }).toStrictEqual({ back: before, visible: [true, true] });
  });

  it("keeps the chip of a ring in an inner scroller out from under a higher sticky header", async () => {
    build(`
      <header id="head" style="position:sticky;top:0;z-index:100;height:64px;background:#fff"></header>
      <div style="overflow-x:auto;overflow-y:hidden;height:100px;margin-top:-24px">
        <div style="position:relative;width:3000px;height:100px">
          <a id="link" href="#x" style="position:absolute;left:300px;top:40px;width:160px;height:18px"></a>
        </div>
      </div>
      <div style="height:3000px"></div>`);

    const link = byId("link");
    const head = byId("head");
    const overlay = mount();

    overlay.setShown([shown(link)]);

    const before = await clearOf(overlay, link, head);

    window.scrollTo(0, 30);

    const down = await clearOf(overlay, link, head);

    window.scrollTo(0, 0);

    const back = await clearOf(overlay, link, head);

    expect({
      back,
      found: before !== null,
      scrolledClear: down !== null,
      still: down,
    }).toStrictEqual({
      back: before,
      found: true,
      scrolledClear: true,
      still: before,
    });
  });

  it("keeps the chip of a ring in a scrolled inner scroller out from under a higher sticky header", async () => {
    build(`
      <header id="head" style="position:sticky;top:0;z-index:100;height:64px;background:#fff"></header>
      <div id="row" style="overflow-x:auto;overflow-y:hidden;height:100px;margin-top:-24px">
        <div style="position:relative;width:4000px;height:100px">
          <a id="link" href="#x" style="position:absolute;left:2300px;top:40px;width:160px;height:18px"></a>
        </div>
      </div>
      <div style="height:3000px"></div>`);

    const row = byId("row");

    row.scrollLeft = 2000;

    const link = byId("link");
    const head = byId("head");
    const overlay = mount();

    overlay.setShown([shown(link)]);

    const chip = await clearOf(overlay, link, head);

    expect(chip).not.toBeNull();
  });

  it("keeps the chip of a ring in a nested inner scroller in one place while the outer one scrolls", async () => {
    build(`
      <header id="head" style="position:fixed;left:0;right:0;top:0;z-index:100;height:64px;background:#fff"></header>
      <div id="outer" style="overflow-y:auto;height:300px;margin-top:40px">
        <div style="overflow-x:auto;overflow-y:hidden;height:100px">
          <div style="position:relative;width:3000px;height:100px">
            <a id="link" href="#x" style="position:absolute;left:300px;top:60px;width:160px;height:18px"></a>
          </div>
        </div>
        <div style="height:600px"></div>
      </div>
      <div style="height:3000px"></div>`);

    const outer = byId("outer");
    const link = byId("link");
    const head = byId("head");
    const overlay = mount();

    overlay.setShown([shown(link)]);

    const before = await clearOf(overlay, link, head);

    outer.scrollTop = 30;
    window.dispatchEvent(new Event("resize"));

    const scrolled = await sameOf(overlay, link, before);

    outer.scrollTop = 0;
    window.dispatchEvent(new Event("resize"));

    expect({
      back: await sameOf(overlay, link, before),
      found: before !== null,
      scrolled,
    }).toStrictEqual({ back: before, found: true, scrolled: before });
  });

  it("keeps the chip of a ring covered by a raised absolute panel out from under it, at rest and after scrolling back", async () => {
    build(`
      <div style="height:200px"></div>
      <div style="position:relative;width:620px;margin-left:40px;overflow:hidden;background:#191918;font:13px/22px monospace;color:#ddd">
        <div style="overflow-x:hidden;overflow-y:auto;padding:16px">
          <div>const MAP = ["......."];</div>
          <div>const MOVES = { up: [0, -1], down: [0, <span id="word">1</span>] };</div>
          <div>let x = 0;</div>
        </div>
        <div id="panel" style="position:absolute;z-index:10;left:330px;top:8px;width:208px;height:236px;border-radius:12px;background:#333"></div>
        <div style="height:200px"></div>
      </div>
      <div style="height:3000px"></div>`);

    const word = byId("word");
    const panel = byId("panel");
    const overlay = mount();

    overlay.setShown([shown(word)]);

    const before = await clearOf(overlay, word, panel);

    window.scrollTo(0, 300);
    await frames(6);
    window.scrollTo(0, 0);
    await frames(6);

    expect({
      back: await clearOf(overlay, word, panel),
      found: before !== null,
    }).toStrictEqual({ back: before, found: true });
  });

  it("keeps a chip out from under a higher fixed header", async () => {
    build(`
      <div id="head" style="position:fixed;left:0;right:0;top:64px;height:64px;z-index:50;background:#fff"></div>
      <div style="position:relative;z-index:10;padding:22px 0 0 300px">
        <span id="target" style="display:inline-block;width:120px;height:20px"></span>
      </div>
      <div style="height:3000px"></div>`);

    const target = byId("target");
    const head = byId("head");
    const overlay = mount();

    overlay.setShown([shown(target)]);

    const [before] = await settled(overlay, [target]);
    const visible = clear(chipOf(overlay, target), head);

    window.scrollTo(0, 600);
    await frames(6);
    window.scrollTo(0, 0);

    const [back] = await settled(overlay, [target]);

    expect({ back, found: Boolean(before), visible }).toStrictEqual({
      back: before,
      found: true,
      visible: true,
    });
  });

  it("keeps a fixed header with its own transform pinned to the viewport while the page scrolls", async () => {
    build(`
      <header id="head" style="position:fixed;left:0;right:0;top:0;height:64px;z-index:100;background:#fff;transform:translateY(0)"></header>
      <div style="padding:70px 0 0 300px">
        <span id="target" style="display:inline-block;width:120px;height:20px"></span>
      </div>
      <div style="height:3000px"></div>`);

    const target = byId("target");
    const head = byId("head");
    const overlay = mount();

    overlay.setShown([shown(target)]);

    const before = await settledAt(overlay, target);
    const visible = clear(chipOf(overlay, target), head);

    window.scrollTo(0, 600);
    nudge();

    const down = await settledAt(overlay, target);

    window.scrollTo(0, 0);
    nudge();

    expect({
      back: await settledAt(overlay, target),
      down,
      found: before !== null,
      visible,
    }).toStrictEqual({
      back: before,
      down: before,
      found: true,
      visible: true,
    });
  });

  it("keeps a chip in place when a header gains a background on scroll", async () => {
    build(`
      <style>#head.scrolled { background: #fff }</style>
      <header id="head" style="position:fixed;left:0;right:0;top:0;height:64px;z-index:100"></header>
      <div style="padding:70px 0 0 300px">
        <span id="target" style="display:inline-block;width:120px;height:20px"></span>
      </div>
      <div style="height:3000px"></div>`);

    const target = byId("target");
    const head = byId("head");
    const overlay = mount();

    overlay.setShown([shown(target)]);

    const before = await settledAt(overlay, target);

    window.scrollTo(0, 40);
    head.classList.add("scrolled");

    const down = await settledAt(overlay, target);

    window.scrollTo(0, 0);
    head.classList.remove("scrolled");

    expect({
      back: await settledAt(overlay, target),
      before,
      down,
    }).toStrictEqual({
      back: { left: 294, top: 38 },
      before: { left: 294, top: 38 },
      down: { left: 294, top: 38 },
    });
  });

  it("ignores a hidden mega menu inside a header", async () => {
    build(`
      <header style="position:fixed;left:0;right:0;top:0;height:64px;z-index:100">
        <div style="height:64px;background:#fff"></div>
        <div style="position:absolute;left:250px;top:64px;width:170px;height:32px;background:#fff;visibility:hidden"></div>
        <div style="position:absolute;left:250px;top:64px;width:170px;height:32px;opacity:0">
          <div style="height:32px;background:#fff"></div>
        </div>
      </header>
      <div style="padding:100px 0 0 300px">
        <span id="target" style="display:inline-block;width:120px;height:20px"></span>
      </div>
      <div style="height:3000px"></div>`);

    const target = byId("target");
    const overlay = mount();

    overlay.setShown([shown(target)]);

    const [chip] = await settled(overlay, [target]);

    expect(chip && { left: chip.left, top: chip.top }).toStrictEqual({
      left: 294,
      top: 68,
    });
  });

  it("keeps the usual spot under a transparent higher wrapper and for elements inside the header", async () => {
    build(`
      <div style="position:fixed;inset:0;z-index:500;pointer-events:none"></div>
      <header style="position:sticky;top:0;z-index:100;height:64px;background:#fff">
        <span id="inner" style="position:absolute;left:300px;top:30px;width:80px;height:20px"></span>
      </header>
      <div style="padding:200px 0 0 300px">
        <span id="plain" style="display:inline-block;width:120px;height:20px"></span>
      </div>
      <div style="height:3000px"></div>`);

    const plain = byId("plain");
    const inner = byId("inner");
    const overlay = mount();

    overlay.setShown([shown(plain), shown(inner)]);

    const [atPlain, atInner] = await settled(overlay, [plain, inner]);
    const p = plain.getBoundingClientRect();
    const i = inner.getBoundingClientRect();

    expect({
      inner: atInner && atInner.top - i.bottom,
      plain: atPlain && p.top - atPlain.top,
    }).toStrictEqual({ inner: 12, plain: 32 });
  });
});
