import { h } from "../dom";
import type { Attrs, Child } from "../dom";

const classOf = (base: string, extra: Attrs[string]): string =>
  typeof extra === "string" && extra !== "" ? `${base} ${extra}` : base;

const rowOf = (attrs: Attrs, ...children: Child[]): HTMLButtonElement =>
  h(
    "button",
    { type: "button", ...attrs, class: classOf("k-row", attrs.class) },
    ...children
  );

const labelOf = (text: string): HTMLSpanElement =>
  h("span", { class: "k-label" }, text);

const trailOf = (...children: Child[]): HTMLSpanElement =>
  h("span", { class: "k-trail" }, ...children);

const sepOf = (): HTMLElement =>
  h("i", { "aria-hidden": "true", class: "k-sep" });

export { classOf, labelOf, rowOf, sepOf, trailOf };
