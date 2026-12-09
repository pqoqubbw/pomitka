import { afterEach, describe, expect, it } from "vitest";

import { createOverlay } from "../src/ui/overlay";
import type { ChipBox, Overlay, Shown } from "../src/ui/overlay";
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
    await settled(overlay, [target]);

    expect(clear(chipOf(overlay, target), head)).toBeTruthy();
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
      inner: (atInner?.top ?? 0) < i.top,
      plain: (atPlain?.top ?? 0) < p.top,
    }).toStrictEqual({ inner: true, plain: true });
  });
});
