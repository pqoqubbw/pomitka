import { h } from "../dom";

const MAX_COUNT = 999;

const countText = (count: number): string =>
  count > MAX_COUNT ? `${MAX_COUNT}+` : String(count);

const countOf = (text: string): HTMLSpanElement =>
  h("span", { class: "k-count" }, text);

export { countOf, countText };
