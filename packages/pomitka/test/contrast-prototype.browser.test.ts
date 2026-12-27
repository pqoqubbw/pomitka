import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { withPrototype } from "./prototype";
import { settle } from "./settle";

const PHOTO =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAEklEQVR4nGP4/5+hHhkzkC4AAF4nJ9HuDHadAAAAAElFTkSuQmCC";

describe("contrast on a page that replaces array methods", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("goodreads.com keeps checking text over a photo on a page whose Prototype 1.7 replaced entries", async () => {
    document.body.innerHTML = `<section style="background: #fff"><p data-expect="contrast:certain" style="margin: 0; color: #999; font: 12px sans-serif">Terms of Service</p><div style="position: relative; width: 300px; height: 60px"><img alt="" src="${PHOTO}" style="position: absolute; inset: 0; width: 300px; height: 60px"><p data-expect="contrast:certain" data-expect-webkit="contrast:review" style="position: relative; margin: 0; padding: 20px; color: #999; font: 14px/20px sans-serif">Over a photo</p></div></section>`;

    await document.images[0]?.decode();

    engine = await withPrototype(async () => {
      const started = await audit("aa", [contrast]);

      await settle(started);

      return started;
    });

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
