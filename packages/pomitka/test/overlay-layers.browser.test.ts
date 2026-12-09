import { afterEach, describe, expect, it } from "vitest";

import { createOverlay } from "../src/ui/overlay";
import type { Overlay, Shown } from "../src/ui/overlay";

type Rect = { left: number; top: number; right: number; bottom: number };

type Fixture = {
  scroller: HTMLElement;
  rows: HTMLElement[];
  open?: () => void;
};

const ROWS = 12;
const STEP = 2;
const RING = 4;

const live: { overlay: Overlay; host: Element }[] = [];

const mountOverlay = (): { overlay: Overlay; shadow: ShadowRoot } => {
  const host = document.createElement("pomitka-root");

  document.documentElement.append(host);

  const shadow = host.attachShadow({ mode: "open" });
  const overlay = createOverlay(shadow);

  live.push({ host, overlay });

  return { overlay, shadow };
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

const rowsIn = (list: HTMLElement): HTMLElement[] => {
  const rows = Array.from({ length: ROWS }, () => {
    const row = document.createElement("div");

    row.style.cssText = "width:160px;height:20px;margin:8px 24px;";

    return row;
  });

  list.append(...rows);

  return rows;
};

const PANEL =
  "position:fixed;inset:auto;left:200px;top:320px;margin:0;padding:0;border:0;width:240px;background:white;";

const SCROLL = "overflow:auto;height:120px;";

const FIXTURES: Record<string, () => Fixture> = {
  "a modal dialog that scrolls": () => {
    const dialog = document.createElement("dialog");

    dialog.style.cssText = `${PANEL}${SCROLL}max-height:none;`;
    document.body.append(dialog);

    return {
      open: () => {
        dialog.showModal();
      },
      rows: rowsIn(dialog),
      scroller: dialog,
    };
  },
  "an open popover": () => {
    const popover = document.createElement("div");
    const clip = document.createElement("div");
    const scroller = document.createElement("div");

    popover.setAttribute("popover", "auto");
    popover.style.cssText = PANEL;
    clip.style.cssText = "overflow:clip;";
    scroller.style.cssText = SCROLL;
    clip.append(scroller);
    popover.append(clip);
    document.body.append(popover);

    return {
      open: () => {
        popover.showPopover();
      },
      rows: rowsIn(scroller),
      scroller,
    };
  },
  "a fixed panel": () => {
    const panel = document.createElement("div");
    const scroller = document.createElement("div");

    panel.style.cssText = PANEL;
    scroller.style.cssText = SCROLL;
    panel.append(scroller);
    document.body.append(panel);

    return { rows: rowsIn(scroller), scroller };
  },
  "a fixed panel that scrolls": () => {
    const panel = document.createElement("div");

    panel.style.cssText = `${PANEL}${SCROLL}`;
    document.body.append(panel);

    return { rows: rowsIn(panel), scroller: panel };
  },
};

const clipOf = (canvas: Element): Rect => {
  const r = canvas.getBoundingClientRect();
  const out = { bottom: r.bottom, left: r.left, right: r.right, top: r.top };

  for (
    let node: Node | null = canvas.parentNode;
    node && node !== document.documentElement;
    node = node instanceof ShadowRoot ? node.host : node.parentNode
  ) {
    if (!(node instanceof Element)) {
      continue;
    }

    const style = getComputedStyle(node);

    if (style.overflowX === "visible" && style.overflowY === "visible") {
      continue;
    }

    const c = node.getBoundingClientRect();

    out.left = Math.max(out.left, c.left);
    out.top = Math.max(out.top, c.top);
    out.right = Math.min(out.right, c.right);
    out.bottom = Math.min(out.bottom, c.bottom);
  }

  return out;
};

const canvasesOf = (shadow: ShadowRoot): HTMLCanvasElement[] => [
  ...shadow.querySelectorAll("canvas"),
  ...[...document.querySelectorAll("pomitka-fixed, pomitka-page")].flatMap(
    (host) => [...(host.shadowRoot?.querySelectorAll("canvas") ?? [])]
  ),
];

const inkOf = (
  shadow: ShadowRoot,
  box: Rect
): { inside: number; outside: number } => {
  const out = { inside: 0, outside: 0 };

  for (const canvas of canvasesOf(shadow)) {
    const r = canvas.getBoundingClientRect();

    if (canvas.width === 0 || canvas.height === 0 || r.width === 0) {
      continue;
    }

    const data = canvas
      .getContext("2d")
      ?.getImageData(0, 0, canvas.width, canvas.height).data;

    if (!data) {
      continue;
    }

    const shown = clipOf(canvas);
    const sx = canvas.width / r.width;
    const sy = canvas.height / r.height;

    for (let y = Math.ceil(shown.top); y < shown.bottom; y += STEP) {
      for (let x = Math.ceil(shown.left); x < shown.right; x += STEP) {
        const bx = Math.floor((x - r.left) * sx);
        const by = Math.floor((y - r.top) * sy);
        const alpha = data[(by * canvas.width + bx) * 4 + 3] ?? 0;

        if (alpha === 0) {
          continue;
        }

        const inside =
          x >= box.left && x < box.right && y >= box.top && y < box.bottom;

        out[inside ? "inside" : "outside"] += 1;
      }
    }
  }

  return out;
};

const around = (el: Element | undefined): Rect => {
  const r = el?.getBoundingClientRect() ?? new DOMRect();

  return {
    bottom: r.bottom + RING,
    left: r.left - RING,
    right: r.right + RING,
    top: r.top - RING,
  };
};

const settle = async (): Promise<void> => {
  await frames(8);
};

describe("rings in an inner scroller", () => {
  afterEach(() => {
    for (const { host, overlay } of live.splice(0)) {
      overlay.destroy();
      host.remove();
    }

    document.body.replaceChildren();
  });

  it.each(Object.keys(FIXTURES))(
    "stay inside %s at both scroll ends",
    async (name) => {
      const make = FIXTURES[name];

      if (!make) {
        throw new TypeError(name);
      }

      const { open, rows, scroller } = make();

      open?.();

      const { overlay, shadow } = mountOverlay();

      const box = (): Rect => {
        const r = scroller.getBoundingClientRect();

        return {
          bottom: r.top + scroller.clientTop + scroller.clientHeight,
          left: r.left + scroller.clientLeft,
          right: r.left + scroller.clientLeft + scroller.clientWidth,
          top: r.top + scroller.clientTop,
        };
      };

      overlay.setShown(rows.map(groupOf));
      await settle();

      const atLoad = inkOf(shadow, box());

      scroller.scrollTop = scroller.scrollHeight;
      await settle();

      const atEnd = inkOf(shadow, box());
      const last = inkOf(shadow, around(rows.at(-1))).inside;

      scroller.scrollTop = 0;
      await settle();

      const back = inkOf(shadow, box());
      const first = inkOf(shadow, around(rows[0])).inside;

      expect({
        atEnd: atEnd.outside,
        atLoad: atLoad.outside,
        back: back.outside,
        first: first > 0,
        last: last > 0,
      }).toStrictEqual({
        atEnd: 0,
        atLoad: 0,
        back: 0,
        first: true,
        last: true,
      });
    }
  );
});
