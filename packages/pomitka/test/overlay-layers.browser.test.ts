import { afterEach, describe, expect, it } from "vitest";

import { createOverlay } from "../src/ui/overlay";
import type { Overlay, Shown } from "../src/ui/overlay";
import { frames, until } from "./ui-kit";

type Rect = { left: number; top: number; right: number; bottom: number };

type Fixture = {
  scroller: HTMLElement;
  rows: HTMLElement[];
  pinned?: HTMLElement;
  open?: (drawn: () => Promise<void>) => Promise<void> | void;
};

type Ink = { inside: number; outside: number };

type Snap = { outside: number; ringed: boolean };

const ROWS = 12;
const STEP = 2;
const RING = 4;
const WATCH_FRAMES = 60;
const CALM_CANVASES = 6;

const live: { overlay: Overlay; host: Element }[] = [];

const mountOverlay = (): { overlay: Overlay; shadow: ShadowRoot } => {
  const host = document.createElement("pomitka-root");

  document.documentElement.append(host);

  const shadow = host.attachShadow({ mode: "open" });
  const overlay = createOverlay(shadow);

  live.push({ host, overlay });

  return { overlay, shadow };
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

const PLACE =
  "inset:auto;left:200px;top:320px;margin:0;padding:0;border:0;width:240px;background:white;";

const PANEL = `position:fixed;${PLACE}`;

const SCROLL = "overflow:auto;height:120px;max-height:none;";

const dialogOf = (css: string): HTMLDialogElement => {
  const dialog = document.createElement("dialog");

  dialog.style.cssText = css;
  document.body.append(dialog);

  return dialog;
};

const popoverOf = (css: string): HTMLElement => {
  const popover = document.createElement("div");

  popover.setAttribute("popover", "auto");
  popover.style.cssText = css;
  document.body.append(popover);

  return popover;
};

const FIXTURES: Record<string, () => Fixture> = {
  "a dialog opened with show()": () => {
    const dialog = dialogOf(`${PLACE}${SCROLL}`);

    return {
      open: () => {
        dialog.show();
      },
      rows: rowsIn(dialog),
      scroller: dialog,
    };
  },
  "a dialog shown, then made modal": () => {
    const dialog = dialogOf(`${PLACE}${SCROLL}`);

    return {
      open: async (drawn) => {
        dialog.show();
        await drawn();
        dialog.close();
        dialog.showModal();
      },
      rows: rowsIn(dialog),
      scroller: dialog,
    };
  },
  "a dialog with a list, shown, then made modal": () => {
    const dialog = dialogOf(PLACE);
    const scroller = document.createElement("div");

    scroller.style.cssText = SCROLL;
    dialog.append(scroller);

    return {
      open: async (drawn) => {
        dialog.show();
        await drawn();
        dialog.close();
        dialog.showModal();
      },
      rows: rowsIn(scroller),
      scroller,
    };
  },
  "a dialog with nested lists, shown, then made modal": () => {
    const dialog = dialogOf(PLACE);
    const outer = document.createElement("div");
    const scroller = document.createElement("div");
    const tail = document.createElement("div");

    outer.style.cssText = "overflow:auto;height:160px;";
    scroller.style.cssText = SCROLL;
    tail.style.cssText = "height:200px;";
    outer.append(scroller, tail);
    dialog.append(outer);

    return {
      open: async (drawn) => {
        dialog.show();
        await drawn();
        dialog.close();
        dialog.showModal();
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
  "a modal dialog that scrolls": () => {
    const dialog = dialogOf(`${PANEL}${SCROLL}`);

    return {
      open: () => {
        dialog.showModal();
      },
      rows: rowsIn(dialog),
      scroller: dialog,
    };
  },
  "a modal dialog with a sticky header": () => {
    const dialog = dialogOf(`${PANEL}${SCROLL}`);
    const header = document.createElement("div");

    header.style.cssText =
      "position:sticky;top:40px;width:160px;height:20px;margin:48px 24px 8px;background:white;";

    dialog.append(header);

    return {
      open: () => {
        dialog.showModal();
      },
      pinned: header,
      rows: rowsIn(dialog),
      scroller: dialog,
    };
  },
  "a popover that scrolls": () => {
    const popover = popoverOf(`${PANEL}${SCROLL}`);

    return {
      open: () => {
        popover.showPopover();
      },
      rows: rowsIn(popover),
      scroller: popover,
    };
  },
  "a popover in a shadow root": () => {
    const host = document.createElement("div");
    const root = host.attachShadow({ mode: "open" });
    const popover = document.createElement("div");
    const scroller = document.createElement("div");

    popover.setAttribute("popover", "auto");
    popover.style.cssText = PANEL;
    scroller.style.cssText = SCROLL;
    popover.append(scroller);
    root.append(popover);
    document.body.append(host);

    return {
      open: () => {
        popover.showPopover();
      },
      rows: rowsIn(scroller),
      scroller,
    };
  },
  "an open popover": () => {
    const popover = popoverOf(PANEL);
    const clip = document.createElement("div");
    const scroller = document.createElement("div");

    clip.style.cssText = "overflow:clip;";
    scroller.style.cssText = SCROLL;
    clip.append(scroller);
    popover.append(clip);

    return {
      open: () => {
        popover.showPopover();
      },
      rows: rowsIn(scroller),
      scroller,
    };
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

const inkOf = (shadow: ShadowRoot, box: Rect): Ink => {
  const out = { inside: 0, outside: 0 };
  const topOpen = document.querySelector(":modal, :popover-open") !== null;

  for (const canvas of canvasesOf(shadow)) {
    if (!canvas.checkVisibility({ visibilityProperty: true })) {
      continue;
    }

    const buried = topOpen && canvas.getRootNode() !== shadow;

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
          !buried &&
          x >= box.left &&
          x < box.right &&
          y >= box.top &&
          y < box.bottom;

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

const boxOf = (scroller: Element): Rect => {
  const r = scroller.getBoundingClientRect();

  return {
    bottom: r.top + scroller.clientTop + scroller.clientHeight,
    left: r.left + scroller.clientLeft,
    right: r.left + scroller.clientLeft + scroller.clientWidth,
    top: r.top + scroller.clientTop,
  };
};

const reach = async (
  shadow: ShadowRoot,
  scroller: Element,
  targets: readonly (Element | undefined)[]
): Promise<Snap> => {
  const look = (): Snap => ({
    outside: inkOf(shadow, boxOf(scroller)).outside,
    ringed: targets.every(
      (el) => el === undefined || inkOf(shadow, around(el)).inside > 0
    ),
  });
  let snap = look();

  await until(() => {
    snap = look();

    return snap.outside === 0 && snap.ringed;
  });

  return snap;
};

const MODES = ["opened before", "opened after"] as const;

const CASES = Object.keys(FIXTURES).flatMap((name) =>
  MODES.map((mode) => [name, mode] as const)
);

describe("rings in an inner scroller", () => {
  afterEach(() => {
    for (const { host, overlay } of live.splice(0)) {
      overlay.destroy();
      host.remove();
    }

    document.body.replaceChildren();
  });

  it.each(CASES)(
    "stay inside %s at both scroll ends, %s",
    async (name, mode) => {
      const make = FIXTURES[name];

      if (!make) {
        throw new TypeError(name);
      }

      const { open, pinned, rows, scroller } = make();
      const { overlay, shadow } = mountOverlay();

      const drawn = async (): Promise<void> => {
        await until(() => inkOf(shadow, around(rows[0])).inside > 0);
      };

      if (mode === "opened before") {
        await open?.(drawn);
      }

      const shown = [...rows, ...(pinned ? [pinned] : [])];

      overlay.setShown(shown.map(groupOf));

      if (mode === "opened after") {
        await frames(6);
        await open?.(drawn);
      }

      const atLoad = await reach(shadow, scroller, [rows[0], pinned]);

      scroller.scrollTop = scroller.scrollHeight;

      const atEnd = await reach(shadow, scroller, [rows.at(-1), pinned]);

      scroller.scrollTop = 0;

      const back = await reach(shadow, scroller, [rows[0], pinned]);

      expect({
        atEnd,
        atLoad,
        back,
        doubled: overlay.stats().items > shown.length,
      }).toStrictEqual({
        atEnd: { outside: 0, ringed: true },
        atLoad: { outside: 0, ringed: true },
        back: { outside: 0, ringed: true },
        doubled: false,
      });
    }
  );

  it("draws nothing for a field its collapsed box clips away and rings it once the box opens", async () => {
    const box = document.createElement("div");
    const field = document.createElement("textarea");

    box.style.cssText =
      "position:absolute;left:200px;top:200px;width:280px;height:48px;overflow:hidden;";

    field.style.cssText =
      "display:block;margin:56px 8px 0;width:260px;height:100px;";

    box.append(field);
    document.body.append(box);

    const { overlay, shadow } = mountOverlay();
    const page = { bottom: innerHeight, left: 0, right: innerWidth, top: 0 };

    overlay.setShown([groupOf(field)]);
    await frames(WATCH_FRAMES);

    const collapsed = inkOf(shadow, page);

    box.style.height = "200px";

    const opened = await until(() => inkOf(shadow, around(field)).inside > 0);

    box.style.height = "48px";

    const closed = await until(() => {
      const ink = inkOf(shadow, page);

      return ink.inside + ink.outside === 0;
    });

    expect({ closed, collapsed, opened }).toStrictEqual({
      closed: true,
      collapsed: { inside: 0, outside: 0 },
      opened: true,
    });
  });

  it.each([
    [
      "a display: contents wrapper",
      `<div style="display:contents;overflow:hidden"><button id="target" style="margin:200px;width:120px;height:60px">Send</button></div>`,
    ],
    [
      "an inline wrapper",
      `<p style="margin:200px"><span style="overflow:hidden;font-size:12px"><button id="target" style="display:inline-block;width:120px;height:60px">Send</button></span></p>`,
    ],
    [
      "a fixed slot wrapper in a shadow root",
      `<div id="host" style="overflow:hidden;height:10px"><button id="target" style="width:120px;height:60px">Send</button></div>`,
    ],
    [
      "a fixed slot wrapper in a closed shadow root of a custom element",
      `<side-panel id="host" data-root="closed" style="display:block;overflow:hidden;height:10px"><button id="target" style="width:120px;height:60px">Send</button></side-panel>`,
    ],
  ])(
    "rings the whole field under %s whose overflow clips nothing",
    async (_name, html) => {
      document.body.innerHTML = html;

      const host = document.querySelector<HTMLElement>("#host");

      host
        ?.attachShadow({
          mode: host.dataset.root === "closed" ? "closed" : "open",
        })
        .append(
          Object.assign(document.createElement("div"), {
            innerHTML: "<slot></slot>",
            style: "position:fixed;left:300px;top:400px",
          })
        );

      const field = document.querySelector("#target");

      if (field === null) {
        throw new TypeError("#target");
      }

      const { overlay, shadow } = mountOverlay();

      overlay.setShown([groupOf(field)]);

      const edge = around(field);
      const ringed = await until(
        () => inkOf(shadow, { ...edge, top: edge.bottom - RING * 2 }).inside > 0
      );

      expect(ringed).toBe(true);
    }
  );

  it("rings a logo in a strip that an infinite animation carries through its clipping box", async () => {
    document.body.innerHTML = `<style>@keyframes strip { 0%, 50% { transform: translateX(0); } 100% { transform: translateX(-400px); } }</style>
      <div style="margin:200px 20px;overflow:hidden;width:200px;height:60px">
        <div style="display:flex;width:800px;animation:strip 20s linear infinite">
          <span style="flex:none;width:250px"></span>
          <button id="target" style="flex:none;width:100px;height:60px">Acme</button>
        </div>
      </div>`;

    const logo = document.querySelector("#target");

    if (logo === null) {
      throw new TypeError("#target");
    }

    const { overlay, shadow } = mountOverlay();
    const page = { bottom: innerHeight, left: 0, right: innerWidth, top: 0 };

    overlay.setShown([groupOf(logo)]);

    const ringed = await until(() => inkOf(shadow, page).inside > 0);

    expect(ringed).toBe(true);
  });

  it("keeps the rings of a transformed fixed panel through a page scroll when a box inside it cuts one at the top", async () => {
    document.body.innerHTML = `<div style="height:3000px"></div>
      <div style="position:fixed;left:300px;top:100px;width:300px;height:300px;transform:translateX(0)">
        <div style="overflow:hidden;height:100px">
          <button id="target" style="display:block;margin-top:-20px;width:120px;height:60px">Send</button>
        </div>
      </div>`;

    const field = document.querySelector("#target");

    if (field === null) {
      throw new TypeError("#target");
    }

    const { overlay, shadow } = mountOverlay();
    const page = { bottom: innerHeight, left: 0, right: innerWidth, top: 0 };

    overlay.setShown([groupOf(field)]);
    const shown = await until(() => inkOf(shadow, page).inside > 0);

    await frames(WATCH_FRAMES);

    const before = inkOf(shadow, page).inside;

    scrollTo(0, 10);
    await frames(3);

    const during = inkOf(shadow, page).inside;

    scrollTo(0, 0);

    expect({ during, shown }).toStrictEqual({ during: before, shown: true });
  });

  it("keeps the ring of a fixed child of a popover that scrolls", async () => {
    const popover = popoverOf(`${PANEL}${SCROLL}`);
    const badge = document.createElement("div");

    badge.style.cssText =
      "position:fixed;left:40px;top:40px;width:60px;height:20px;";

    rowsIn(popover);
    popover.append(badge);
    popover.showPopover();

    const { overlay, shadow } = mountOverlay();

    overlay.setShown([groupOf(badge)]);

    await until(() => inkOf(shadow, around(badge)).inside > 0);

    expect(inkOf(shadow, around(badge)).inside).toBeGreaterThan(0);
  });

  it("keeps one layer for a scroller whose rows sit at different z", async () => {
    const panel = document.createElement("div");

    panel.style.cssText = `${PANEL}${SCROLL}`;
    document.body.append(panel);

    const rows = rowsIn(panel);

    rows[1]?.style.setProperty("position", "relative");
    rows[1]?.style.setProperty("z-index", "1");

    const { overlay, shadow } = mountOverlay();

    overlay.setShown(rows.map(groupOf));

    await until(() => inkOf(shadow, around(rows[0])).inside > 0);

    const seen = new Set<HTMLCanvasElement>();
    let blinks = 0;

    for (let i = 0; i < WATCH_FRAMES; i += 1) {
      await frames(1);

      for (const canvas of canvasesOf(shadow)) {
        seen.add(canvas);
      }

      if (inkOf(shadow, around(rows[0])).inside === 0) {
        blinks += 1;
      }
    }

    expect({ blinks, calm: seen.size <= CALM_CANVASES }).toStrictEqual({
      blinks: 0,
      calm: true,
    });
  });
});
