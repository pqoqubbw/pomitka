import { createPomitka } from "../src";
import type { Instance } from "../src";
import { idOf } from "../src/report/json";
import type { Rule, Tier } from "../src/types";
import { h } from "../src/ui/dom";
import { listSlice } from "../src/ui/list/slice";
import { cssText } from "../src/ui/sheet";
import { createShell } from "../src/ui/shell/shell";
import type { Ctx, SliceFactory } from "../src/ui/shell/types";
import { frames } from "./ui-kit";

const NOTHING = (): void => undefined;

type Spec = readonly [id: string, tier: Tier, family?: string];

type ListMount = {
  readonly ctx: Ctx;
  readonly instance: Instance;
  readonly shadow: ShadowRoot;
  readonly destroy: () => void;
};

const ruleOf = ([id, tier, family = "names"]: Spec): Rule => ({
  check: (el) =>
    el instanceof HTMLElement && (el.dataset.f ?? "").split(" ").includes(id)
      ? { rule: id, tier }
      : null,
  meta: {
    family,
    help: "help",
    id,
    label: id,
    level: "a",
    source: "WCAG 2.2",
    tier,
    title: `rule ${id}`,
    wcag: "4.1.2",
  },
  scope: "element",
});

const badge: SliceFactory = (ctx) => ({
  actions: {
    open: (node) => {
      ctx.setOpen(ctx.open() === "list" ? "none" : "list", node);
    },
  },
  id: "badge",
  paint: () =>
    ctx.region("badge", "", () => [
      h(
        "button",
        {
          "aria-label": "pomitka",
          "data-act": "badge:open",
          "data-key": "badge:open",
          style:
            "position:fixed;right:16px;bottom:16px;width:32px;height:32px;pointer-events:auto",
          type: "button",
        },
        ""
      ),
    ]),
});

const card: SliceFactory = (ctx) => ({
  id: "card",
  paint: () => {
    const el = ctx.view().card;

    return ctx.region("card", el ? "open" : "", () => [
      el
        ? h(
            "div",
            {
              "data-key": "card:root",
              "data-slice": "card",
              style: "width:200px;height:60px;background:white",
            },
            h(
              "button",
              { "data-key": "card:copy", type: "button" },
              "Copy prompt"
            )
          )
        : null,
    ]);
  },
});

const mountList = async (
  markup: string,
  specs: readonly Spec[]
): Promise<ListMount> => {
  document.body.innerHTML = markup;

  const host = document.createElement("pomitka-test");
  const shadow = host.attachShadow({ mode: "open" });
  const root = document.createElement("div");
  const sheet = new CSSStyleSheet();
  let ctx: Ctx | null = null;

  sheet.replaceSync(cssText(false));
  shadow.adoptedStyleSheets = [sheet];
  shadow.append(root);
  document.body.append(host);

  const instance = createPomitka({
    ignore: ["pomitka-test"],
    rules: specs.map(ruleOf),
  });
  const shell = createShell({
    boxOf: (el) => el.getBoundingClientRect(),
    dock: () => false,
    instance,
    levelLocked: false,
    onHide: NOTHING,
    onView: NOTHING,
    root,
    slices: [
      badge,
      listSlice,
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

  const unsubscribe = instance.subscribe((event) => {
    if (event.type === "change" || event.type === "pass") {
      shell.invalidate();
    }
  });

  await instance.settled();
  shell.invalidate();
  await frames();

  if (ctx === null) {
    throw new Error("no ctx");
  }

  return {
    ctx,
    destroy: () => {
      unsubscribe();
      shell.destroy();
      instance.destroy();
      host.remove();
    },
    instance,
    shadow,
  };
};

const ignore = (instance: Instance, el: Element, rule: string): void => {
  const issue = instance
    .issues()
    .find((item) => item.el === el && item.rule === rule);

  if (issue) {
    instance.answer(idOf(issue), "fine");
  }
};

const byKey = (shadow: ShadowRoot, key: string): HTMLElement => {
  const node = shadow.querySelector<HTMLElement>(`[data-key="${key}"]`);

  if (!node) {
    throw new Error(`no ${key}`);
  }

  return node;
};

const nameOf = (node: Node): string => {
  if (!(node instanceof Element)) {
    return node.textContent ?? "";
  }

  return node.getAttribute("aria-hidden") === "true"
    ? ""
    : [...node.childNodes].map(nameOf).join("");
};

const texts = (shadow: ShadowRoot, selector: string): string[] =>
  [...shadow.querySelectorAll(selector)].map((node) => nameOf(node).trim());

export type { ListMount, Spec };
export { byKey, ignore, mountList, texts };
