import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { createOverlay } from "../src/ui/overlay";
import type { Overlay, Shown } from "../src/ui/overlay";

type Case = {
  html: string;
  root?: string;
  dir?: "rtl";
  act?: () => void;
};

const WIDE = { height: 700, width: 1000 };
const NARROW = { height: 600, width: 640 };
const OWN = "pomitka-root, pomitka-page, pomitka-fixed";

const live: { overlay: Overlay; host: Element }[] = [];

const LINES = "<p data-ring>Faint text</p>".repeat(40);

const strip = (css: string): string =>
  `<div style="position:absolute;width:420px;height:60px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;${css}"><div style="display:flex;width:900px">${'<button data-ring style="flex:none;width:150px;height:40px">Tab</button>'.repeat(6)}</div></div>`;

const shrink = (): void => {
  document.querySelector("#tall")?.remove();
};

const CASES: Record<string, Case> = {
  "a button at the edge": {
    html: `<button data-ring style="position:absolute;right:0;top:120px">Edge</button>${LINES}`,
  },
  "a page that gets shorter": {
    act: shrink,
    html: `<div id="tall">${LINES.repeat(3)}</div><p data-ring>End</p>`,
  },
  "a page wider than the window": {
    html: `<div style="width:2400px;height:60px"><b data-ring style="position:absolute;left:2200px">Far</b></div>${LINES}`,
  },
  "a page wider than the window that gets narrower": {
    act: shrink,
    html: `<div id="tall" style="width:2400px;height:60px"><b data-ring style="position:absolute;left:2200px">Far</b></div>${LINES}`,
  },
  "a root pushed down by an admin bar": {
    html: `${strip("right:0;top:200px")}${LINES}`,
    root: "position:relative;margin-top:32px",
  },
  "a shell that scrolls in body": {
    html: `<style>body { height: 100%; overflow: auto }</style>${strip("right:0;top:200px")}${LINES}`,
    root: "height:100%;overflow:hidden",
  },
  "a sticky aside": {
    html: `<aside data-ring style="position:sticky;top:0;margin-left:auto;width:200px">Aside</aside>${LINES}`,
  },
  "a strip at the bottom": {
    html: `${LINES}<div style="position:relative;height:40px">${strip("right:0;top:0;height:40px")}</div>`,
  },
  "a strip at the edge": {
    html: `${strip("right:0;top:200px")}${LINES}`,
  },
  "a strip at the edge of a right-to-left page": {
    dir: "rtl",
    html: `${strip("left:0;top:200px")}${LINES}`,
  },
  "a zoomed page that gets a little shorter": {
    act: shrink,
    html: `<style>body { margin-bottom: 200px }</style>${LINES}<div id="tall" style="height:120px"></div>`,
    root: "zoom:0.5",
  },
  "text placed below the body": {
    html: `<p data-ring style="position:absolute;top:3000px">Below</p>${LINES}`,
  },
};

const painted = async (count = 2): Promise<void> => {
  for (let i = 0; i < count; i += 1) {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        setTimeout(resolve, 0);
      });
    });
  }
};

const sizeOf = (): number[] =>
  [document.documentElement, document.body].flatMap((el) => [
    el.scrollWidth,
    el.scrollHeight,
    el.clientWidth,
    el.clientHeight,
  ]);

const alone = (): number[] => {
  const own = [...document.querySelectorAll<HTMLElement>(OWN)];

  for (const el of own) {
    el.style.setProperty("display", "none", "important");
  }

  const size = sizeOf();

  for (const el of own) {
    el.style.setProperty("display", "block", "important");
  }

  return size;
};

const shownOf = (el: Element): Shown => ({
  active: false,
  chips: [
    { group: "names", hollow: false, key: null, text: "Name", tier: "certain" },
  ],
  el,
  issues: [],
  tier: "certain",
});

const cardOf = (): HTMLElement => {
  const card = document.createElement("div");

  card.style.cssText = "position:absolute;width:340px;height:260px;";

  return card;
};

describe("the page keeps its own size", () => {
  afterEach(async () => {
    for (const { host, overlay } of live.splice(0)) {
      overlay.destroy();
      host.remove();
    }

    document.body.replaceChildren();
    document.documentElement.removeAttribute("style");
    document.documentElement.removeAttribute("dir");
    await page.viewport(414, 896);
  });

  it.each(Object.entries(CASES))("on %s", async (_name, made) => {
    await page.viewport(WIDE.width, WIDE.height);

    document.documentElement.style.cssText = made.root ?? "";
    document.documentElement.dir = made.dir ?? "";
    document.body.innerHTML = made.html;

    const host = document.createElement("pomitka-root");

    host.style.cssText = "position:fixed;inset:0;";
    document.documentElement.append(host);

    const overlay = createOverlay(host.attachShadow({ mode: "open" }));

    live.push({ host, overlay });

    const seen: Record<string, number[]> = {};
    const own: Record<string, number[]> = {};

    const look = (step: string): void => {
      seen[step] = sizeOf();
      own[step] = alone();
    };

    const ringed = [...document.querySelectorAll("[data-ring]")];
    const scroller = document.scrollingElement ?? document.documentElement;

    overlay.setShown(ringed.map(shownOf));
    await painted(4);
    look("start");

    expect(overlay.stats().items).not.toBe(0);

    const [first] = ringed;

    if (first) {
      overlay.dock(first, cardOf());
      await painted();
      look("card");
    }

    for (const part of [0.5, 1]) {
      scroller.scrollTop = scroller.scrollHeight * part;
      await painted(3);
      look(`scrolled ${part}`);
    }

    made.act?.();
    await painted(1);
    look("changed");

    await page.viewport(NARROW.width, NARROW.height);
    await painted();
    look("narrow");

    expect(seen).toStrictEqual(own);
  });
});
