import { EDGE } from "../dock";
import { h } from "../dom";
import { glyphOf } from "../glyph";
import { ICON_NEW_TAB } from "../icon-data";

type TipOptions = { readonly code?: string; readonly newTab?: boolean };

const TIP = { arrow: 12, gap: 6, height: 24 } as const;

const tipOf = (label: string, options: TipOptions = {}): HTMLSpanElement =>
  h(
    "span",
    {
      "aria-hidden": "true",
      class: "k-tip",
      "data-new-tab": options.newTab === true,
    },
    h("span", { class: "k-tip-label" }, label),
    options.code === undefined
      ? null
      : h("span", { class: "k-tip-code" }, options.code),
    options.newTab === true
      ? glyphOf(ICON_NEW_TAB, TIP.arrow, "glyph k-tip-arrow")
      : null
  );

const clipTop = (node: Element | null): number => {
  if (node === null) {
    return EDGE;
  }

  return getComputedStyle(node).overflowY === "visible"
    ? clipTop(node.parentElement)
    : Math.max(EDGE, node.getBoundingClientRect().top);
};

const placeTip = (trigger: HTMLElement): void => {
  const below =
    trigger.getBoundingClientRect().top - TIP.gap - TIP.height <
    clipTop(trigger.parentElement);

  if (below) {
    trigger.dataset.below = "";
  } else {
    delete trigger.dataset.below;
  }
};

export type { TipOptions };
export { TIP, placeTip, tipOf };
