import { h } from "../dom";
import type { Attrs } from "../dom";
import { glyphOf } from "../glyph";
import { ICON_CHECK, ICON_COPY } from "../icon-data";
import type { Glyph } from "../icon-data";
import { classOf } from "./row";

const CHECK_SIZE = 12;

const copyMark = (
  copied: boolean,
  glyph: Glyph = ICON_COPY,
  size: number = CHECK_SIZE
): HTMLSpanElement =>
  h(
    "span",
    { "aria-hidden": "true", class: "k-copy", "data-copied": copied },
    glyphOf(glyph, size, "glyph k-copy-from"),
    glyphOf(ICON_CHECK, CHECK_SIZE, "glyph k-copy-to")
  );

const copyButton = (
  attrs: Attrs,
  label: string,
  copied: boolean
): HTMLButtonElement =>
  h(
    "button",
    { type: "button", ...attrs, class: classOf("k-copy-row", attrs.class) },
    h("span", { class: "k-copy-slot" }, copyMark(copied)),
    h("span", { class: "k-label" }, label)
  );

export { copyButton, copyMark };
