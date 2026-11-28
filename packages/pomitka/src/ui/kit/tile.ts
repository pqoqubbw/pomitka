import { h } from "../dom";
import { glyphOf } from "../glyph";
import { GROUP } from "../groups";
import type { GroupId } from "../groups";

const TILE = { glyph: 12, radius: 5.5, size: 20 } as const;

const tileOf = (group: GroupId, hollow = false): HTMLSpanElement =>
  h(
    "span",
    {
      "aria-hidden": "true",
      class: "k-tile",
      "data-group": group,
      "data-hollow": hollow,
    },
    glyphOf(GROUP[group].icon, TILE.glyph)
  );

export { TILE, tileOf };
