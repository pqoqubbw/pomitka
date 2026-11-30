import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { createPomitka } from "../src";
import { name } from "../src/rules/name";
import { h } from "../src/ui/dom";
import { labelOf, rowOf } from "../src/ui/kit/row";
import { COPIED } from "../src/ui/metrics";
import { cssText } from "../src/ui/sheet";
import { createShell } from "../src/ui/shell/shell";
import type { Ctx, SliceFactory, View } from "../src/ui/shell/types";
import { need } from "./settings-kit";
import { frames } from "./ui-kit";

type Mounted = {
  readonly ctx: Ctx;
  readonly shadow: ShadowRoot;
  readonly views: View[];
};

const cleanups: (() => void)[] = [];

const badge: SliceFactory = (ctx) => ({
  actions: {
    open: (node) => {
      ctx.setOpen(ctx.open() === "list" ? "none" : "list", node);
    },
  },
  id: "badge",
  menu: (_event, node) => {
    ctx.setOpen("settings", node);

    return true;
  },
  paint: () => {
    ctx.region("badge", "", () => [
      h(
        "button",
        {
          "aria-label": "pomitka",
          class: "k-surface",
          "data-act": "badge:open",
          "data-key": "badge:open",
          style: "position:fixed;right:16px;bottom:16px;width:32px;height:32px",
          type: "button",
        },
        ""
      ),
    ]);
  },
});

const panelOf =
  (id: "list" | "settings"): SliceFactory =>
  (ctx) => ({
    actions: {
      card: () => {
        const [el] = ctx.data().tiers.certain.open[0]?.els ?? [];

        if (el) {
          ctx.openCard(el, { from: "list" });
        }
      },
      copy: () => {
        ctx.copy("prompt", `${id}:copy`);
      },
    },
    id,
    paint: () => {
      ctx.region("panel", `${id}|${ctx.copied(`${id}:copy`)}`, () => [
        h(
          "div",
          {
            class: "k-surface k-panel sh-anchor",
            "data-key": `${id}:root`,
            "data-scope": "",
            "data-slice": id,
            role: "dialog",
            style: "width:240px",
          },
          rowOf(
            { "data-act": `${id}:card`, "data-key": `${id}:card` },
            labelOf("Open card")
          ),
          rowOf(
            {
              "data-act": `${id}:copy`,
              "data-copied": ctx.copied(`${id}:copy`),
              "data-key": `${id}:copy`,
            },
            labelOf("Copy")
          )
        ),
      ]);
    },
  });

const card: SliceFactory = (ctx) => ({
  id: "card",
  paint: () => {
    const el = ctx.view().card;

    ctx.region("card", el ? "open" : "", () => [
      el
        ? h(
            "div",
            {
              class: "k-surface",
              "data-key": "card:root",
              "data-slice": "card",
              role: "dialog",
              style: "width:200px;height:80px;background:white",
            },
            h(
              "button",
              {
                "data-act": "card:copy",
                "data-key": "card:copy",
                type: "button",
              },
              "Copy prompt"
            )
          )
        : null,
    ]);
  },
});

const mount = async (mode: ShadowRootMode = "open"): Promise<Mounted> => {
  document.body.innerHTML = '<main><button id="fix"></button></main>';

  const host = document.createElement("pomitka-test");
  const shadow = host.attachShadow({ mode });
  const root = document.createElement("div");
  const sheet = new CSSStyleSheet();
  const views: View[] = [];
  let ctx: Ctx | null = null;

  sheet.replaceSync(cssText(false));
  shadow.adoptedStyleSheets = [sheet];
  shadow.append(root);
  document.body.append(host);

  const instance = createPomitka({ ignore: ["pomitka-test"], rules: [name] });
  const shell = createShell({
    boxOf: () => null,
    dock: () => false,
    instance,
    levelLocked: false,
    onHide: () => {},
    onView: (view) => {
      views.push(view);
    },
    root,
    slices: [
      badge,
      panelOf("list"),
      panelOf("settings"),
      (given) => {
        ctx = given;

        return card(given);
      },
    ],
    snap: (value) => value,
    view: {
      card: null,
      corner: "bottom-right",
      halo: [],
      off: new Set(),
      picked: null,
      rings: true,
      theme: "light",
    },
  });

  cleanups.push(() => {
    shell.destroy();
    instance.destroy();
    host.remove();
  });

  await instance.settled();
  shell.invalidate();
  await frames();

  if (ctx === null) {
    throw new Error("no ctx");
  }

  return { ctx, shadow, views };
};

const activeKey = (shadow: ShadowRoot): string | undefined =>
  shadow.activeElement instanceof HTMLElement
    ? shadow.activeElement.dataset.key
    : undefined;

const press = async (key: string): Promise<void> => {
  await userEvent.keyboard(key);
  await frames();
};

const cleanup = (): void => {
  for (const done of cleanups.splice(0)) {
    done();
  }

  vi.restoreAllMocks();
  document.body.innerHTML = "";
};

describe("shell", () => {
  afterEach(cleanup);

  it("runs namespaced actions from trusted clicks only", async () => {
    const { ctx, shadow } = await mount();

    need(shadow, "badge:open").click();
    await frames();

    expect(ctx.open()).toBe("none");

    await userEvent.click(need(shadow, "badge:open"));
    await frames();

    expect([
      ctx.open(),
      shadow.querySelector('[data-slice="list"]') !== null,
    ]).toStrictEqual(["list", true]);
  });

  it("opens from the keyboard into the panel and Escape walks back card, panel, opener", async () => {
    const { ctx, shadow } = await mount();

    need(shadow, "badge:open").focus();
    await press("{Enter}");

    expect([ctx.open(), activeKey(shadow)]).toStrictEqual([
      "list",
      "list:card",
    ]);

    await press("{ArrowDown}");

    expect(activeKey(shadow)).toBe("list:copy");

    await press("{ArrowUp}");
    await press("{Enter}");

    expect([
      ctx.view().card !== null,
      ctx.card()?.from,
      activeKey(shadow),
    ]).toStrictEqual([true, "list", "list:card"]);

    await press("{Escape}");

    expect([ctx.view().card, ctx.open(), activeKey(shadow)]).toStrictEqual([
      null,
      "list",
      "list:card",
    ]);

    await press("{Escape}");

    expect([ctx.open(), activeKey(shadow)]).toStrictEqual([
      "none",
      "badge:open",
    ]);
  });

  it("tabs from the opener row into the card and back, and Escape in the card returns to the row", async () => {
    const { ctx, shadow } = await mount();

    need(shadow, "badge:open").focus();
    await press("{Enter}");
    await press("{Enter}");
    await press("{Tab}");

    const inCard = activeKey(shadow);

    await press("{Shift>}{Tab}{/Shift}");

    const back = activeKey(shadow);

    await press("{Tab}");
    await press("{Escape}");

    expect([inCard, back, ctx.view().card, activeKey(shadow)]).toStrictEqual([
      "card:copy",
      "list:card",
      null,
      "list:card",
    ]);
  });

  it("tabs from the card's last control to the row after its opener", async () => {
    const { ctx, shadow } = await mount();

    need(shadow, "badge:open").focus();
    await press("{Enter}");
    await press("{Enter}");
    await press("{Tab}");

    const inCard = activeKey(shadow);

    await press("{Tab}");

    expect([inCard, ctx.view().card !== null, activeKey(shadow)]).toStrictEqual(
      ["card:copy", true, "list:copy"]
    );
  });

  it("leaves focus on a page control clicked while the list is open", async () => {
    const { ctx, shadow } = await mount();
    const input = document.createElement("input");

    input.setAttribute("aria-label", "field");
    document.body.prepend(input);
    need(shadow, "badge:open").focus();
    await press("{Enter}");

    const before = activeKey(shadow);

    await userEvent.click(input);
    await frames(2);

    expect([
      before,
      ctx.open(),
      document.activeElement === input,
    ]).toStrictEqual(["list:card", "none", true]);
  });

  it("closes the list on Escape in a page input and keeps the focus there", async () => {
    const { ctx, shadow } = await mount();
    const input = document.createElement("input");

    input.setAttribute("aria-label", "field");
    document.body.prepend(input);
    await userEvent.click(need(shadow, "badge:open"));
    await frames();
    input.focus();
    await press("{Escape}");
    await frames(2);

    expect([ctx.open(), document.activeElement === input]).toStrictEqual([
      "none",
      true,
    ]);
  });

  it("opens the list over a canvas card and closes the card, not the list", async () => {
    const { ctx, shadow } = await mount();
    const fix = document.querySelector("#fix");

    if (!fix) {
      throw new Error("no fix");
    }

    ctx.openCard(fix);
    await frames();

    need(shadow, "card:root").style.cssText +=
      ";position:fixed;right:16px;bottom:64px;width:240px;height:80px";

    await userEvent.click(need(shadow, "badge:open"));
    await frames(4);

    expect([
      ctx.open(),
      shadow.querySelector('[data-slice="list"]') !== null,
      ctx.view().card,
    ]).toStrictEqual(["list", true, null]);
  });

  it("closes the list when a canvas card opens over it", async () => {
    const { ctx, shadow } = await mount();
    const fix = document.querySelector("#fix");

    if (!fix) {
      throw new Error("no fix");
    }

    await userEvent.click(need(shadow, "badge:open"));
    await frames();
    ctx.openCard(fix);
    await frames();

    need(shadow, "card:root").style.cssText +=
      ";position:fixed;right:16px;bottom:64px;width:240px;height:80px";

    ctx.schedule();
    await frames(4);

    expect([ctx.open(), ctx.view().card === fix]).toStrictEqual(["none", true]);
  });

  it("routes the context menu to the owning slice", async () => {
    const { ctx, shadow } = await mount();

    await userEvent.click(need(shadow, "badge:open"), { button: "right" });
    await frames();

    expect(ctx.open()).toBe("settings");
  });

  it("anchors panels to the corner and closes them on an outside press", async () => {
    const { ctx, shadow } = await mount();

    ctx.setView({ corner: "top-left" });
    ctx.setOpen("list");
    await frames();

    const panel = need(shadow, "list:root");
    const style = getComputedStyle(panel);

    expect([
      shadow.querySelector<HTMLElement>(".ui")?.dataset.corner,
      style.left,
      style.top,
    ]).toStrictEqual(["top-left", "16px", "64px"]);

    await userEvent.click(document.body, { position: { x: 400, y: 400 } });
    await frames();

    expect(ctx.open()).toBe("none");
  });

  it("keeps a panel in a closed root open on a press inside it", async () => {
    const { ctx, shadow } = await mount("closed");

    ctx.setOpen("list");
    await frames();
    const panel = need(shadow, "list:root").getBoundingClientRect();
    const page = document.body.getBoundingClientRect();

    await userEvent.click(document.body, {
      position: { x: panel.left - page.left + 8, y: panel.top - page.top + 4 },
    });

    await frames();

    const kept = ctx.open();

    await userEvent.click(document.body, { position: { x: 400, y: 400 } });
    await frames();

    expect([kept, ctx.open()]).toStrictEqual(["list", "none"]);
  });

  it("marks a copy, announces it, and drops the mark once the copied time is over", async () => {
    vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();

    const { ctx, shadow } = await mount();

    ctx.setOpen("list");
    await frames();
    await userEvent.click(need(shadow, "list:copy"));

    await vi.waitFor(() => {
      expect(ctx.copied("list:copy")).toBeTruthy();
    });

    await frames(4);

    expect([
      need(shadow, "list:copy").dataset.copied,
      shadow.querySelector('[role="status"]')?.textContent,
    ]).toStrictEqual(["", "Copied"]);

    const now = performance.now();

    vi.spyOn(performance, "now").mockReturnValue(now + COPIED);
    ctx.schedule();
    await frames();

    expect([
      ctx.copied("list:copy"),
      need(shadow, "list:copy").dataset.copied,
    ]).toStrictEqual([false, undefined]);
  });
});
