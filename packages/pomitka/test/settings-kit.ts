import { userEvent } from "vitest/browser";

import { createPomitka } from "../src";
import type { Instance } from "../src";
import type { Target } from "../src/types";
import { h } from "../src/ui/dom";
import { loadFonts } from "../src/ui/fonts";
import type { GroupId } from "../src/ui/groups";
import { settingsSlice } from "../src/ui/settings/slice";
import { cssText } from "../src/ui/sheet";
import { createShell } from "../src/ui/shell/shell";
import type { Ctx, SliceFactory, View } from "../src/ui/shell/types";
import type { Theme } from "../src/ui/tokens";
import { frames } from "./ui-kit";

type Options = {
  readonly level?: Target;
  readonly locked?: boolean;
  readonly theme?: Theme;
  readonly off?: readonly GroupId[];
};

type Mounted = {
  readonly ctx: Ctx;
  readonly host: HTMLElement;
  readonly shadow: ShadowRoot;
  readonly instance: Instance;
  readonly views: View[];
  readonly hidden: () => number;
  readonly destroy: () => void;
};

const badge =
  (found: (ctx: Ctx) => void): SliceFactory =>
  (ctx) => {
    found(ctx);

    return {
      actions: {
        open: (node) => {
          ctx.setOpen(ctx.open() === "settings" ? "none" : "settings", node);
        },
      },
      id: "badge",
      paint: () => {
        ctx.region("badge", "", () => [
          h(
            "button",
            {
              "aria-label": "pomitka",
              "data-act": "badge:open",
              "data-key": "badge:open",
              style:
                "position:fixed;right:16px;bottom:16px;width:32px;height:32px",
              type: "button",
            },
            ""
          ),
        ]);
      },
    };
  };

const mountSettings = async (options: Options = {}): Promise<Mounted> => {
  document.body.innerHTML = "<main><p>page</p></main>";

  const host = document.createElement("pomitka-test");
  const shadow = host.attachShadow({ mode: "open" });
  const root = document.createElement("div");
  const sheet = new CSSStyleSheet();
  const views: View[] = [];
  const found: { ctx?: Ctx } = {};
  let hidden = 0;

  sheet.replaceSync(cssText(false));
  shadow.adoptedStyleSheets = [sheet];
  shadow.append(root);
  document.body.append(host);
  await loadFonts();

  const instance = createPomitka({
    ignore: ["pomitka-test"],
    level: options.level ?? "aa",
    rules: [],
  });
  const shell = createShell({
    boxOf: () => null,
    dock: () => false,
    instance,
    levelLocked: options.locked === true,
    onHide: () => {
      hidden += 1;
    },
    onView: (view) => {
      views.push(view);
    },
    root,
    slices: [
      badge((ctx) => {
        found.ctx = ctx;
      }),
      settingsSlice,
    ],
    snap: (value) => value,
    view: {
      card: null,
      corner: "bottom-right",
      halo: [],
      off: new Set(options.off),
      picked: null,
      rings: true,
      theme: options.theme ?? "light",
    },
  });

  await instance.settled();
  await frames();

  if (found.ctx === undefined) {
    throw new Error("no ctx");
  }

  return {
    ctx: found.ctx,
    destroy: () => {
      shell.destroy();
      instance.destroy();
      host.remove();
    },
    hidden: () => hidden,
    host,
    instance,
    shadow,
    views,
  };
};

const need = (shadow: ShadowRoot, key: string): HTMLElement => {
  const node = shadow.querySelector<HTMLElement>(`[data-key="${key}"]`);

  if (!node) {
    throw new Error(`no ${key}`);
  }

  return node;
};

const panelOf = (shadow: ShadowRoot): HTMLElement | null =>
  shadow.querySelector<HTMLElement>('[data-slice="settings"]');

const tap = async (shadow: ShadowRoot, key: string): Promise<void> => {
  await userEvent.click(need(shadow, key));
  await frames();
};

const settled = async (shadow: ShadowRoot): Promise<void> => {
  await Promise.allSettled(
    shadow.getAnimations().map(async (motion) => await motion.finished)
  );

  await frames();
};

export type { Mounted, Options };
export { mountSettings, need, panelOf, settled, tap };
