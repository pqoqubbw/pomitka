import { createPomitka } from "../src";
import type { Instance } from "../src";
import type { Rule } from "../src/types";
import { cardSlice } from "../src/ui/card/slice";
import { cssText } from "../src/ui/sheet";
import { createShell } from "../src/ui/shell/shell";
import type { Ctx, View } from "../src/ui/shell/types";
import { frames } from "./ui-kit";

type CardMount = {
  readonly ctx: Ctx;
  readonly instance: Instance;
  readonly shadow: ShadowRoot;
  readonly card: () => HTMLElement | null;
  readonly destroy: () => void;
  readonly views: readonly View[];
};

const mountCard = async (
  markup: string,
  rules: readonly Rule[]
): Promise<CardMount> => {
  document.body.innerHTML = markup;

  const host = document.createElement("pomitka-test");
  const shadow = host.attachShadow({ mode: "open" });
  const root = document.createElement("div");
  const sheet = new CSSStyleSheet();
  const views: View[] = [];
  let ctx: Ctx | null = null;

  sheet.replaceSync(cssText(false));
  shadow.adoptedStyleSheets = [sheet];
  shadow.append(root);
  document.body.append(host);

  const instance = createPomitka({ ignore: ["pomitka-test"], rules });
  const shell = createShell({
    boxOf: (el) => el.getBoundingClientRect(),
    dock: () => false,
    instance,
    levelLocked: false,
    onHide: () => {
      host.remove();
    },
    onView: (view) => {
      views.push(view);
    },
    root,
    slices: [
      (given) => {
        ctx = given;

        return cardSlice(given);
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
  const unsubscribe = instance.subscribe(() => {
    shell.invalidate();
  });

  await instance.settled();
  shell.invalidate();
  await frames();

  if (ctx === null) {
    throw new Error("no ctx");
  }

  return {
    card: () => shadow.querySelector<HTMLElement>('[data-slice="card"]'),
    ctx,
    destroy: () => {
      unsubscribe();
      shell.destroy();
      instance.destroy();
      host.remove();
    },
    instance,
    shadow,
    views,
  };
};

export type { CardMount };
export { mountCard };
