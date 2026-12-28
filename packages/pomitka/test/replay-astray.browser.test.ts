import { afterEach, describe, expect, it } from "vitest";

import { replayIdle } from "../src/core/replay";
import { undoable } from "../src/core/undo";
import { contrast } from "../src/rules/contrast";
import type { RuleContext, RuleResult } from "../src/types";

const CARDS = 24;
const ENTERING = 4;
const MOVING_PX = [-110, -115, -120, -125, -130];
const REST_PX = -140;
const CARD =
  '<div style="position: relative; flex: none; width: 100px; height: 40px"><i style="position: absolute; inset: 0; background: #111"></i><p style="position: relative; margin: 0; font: 16px/24px sans-serif; color: #fff">Card</p></div>';

const memoOf = () => {
  const known = new Map<string, unknown>();

  return {
    clear: (): void => {
      known.clear();
    },
    store: <T>(key: string, create: () => T): T => {
      if (!known.has(key)) {
        known.set(key, create());
      }

      return known.get(key) as T;
    },
  };
};

const setup = () => {
  const pass = memoOf();
  const slice = memoOf();

  const ctx: RuleContext = {
    byId: (_el, id) => document.querySelector(`#${id}`),
    doc: document,
    hosts: false,
    isOwn: () => false,
    pass: pass.store,
    passthrough: new Set(),
    shadowRootOf: (el) => el.shadowRoot,
    slice: slice.store,
    target: "aa",
    win: window,
  };

  return { ctx, pass, slice };
};

const tierOf = (result: RuleResult | undefined): string | null =>
  [result ?? []].flat()[0]?.tier ?? null;

describe("a text that moved away from where the layer index has it", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("is not judged later by scenes drawn while it was moving", async () => {
    document.body.innerHTML = `<main style="overflow: hidden; background: #fff"><div style="display: flex; gap: 20px">${CARD.repeat(CARDS)}</div></main>`;

    const row = document.querySelector<HTMLElement>("main > div");
    const text = document.querySelectorAll("p")[ENTERING];

    if (!row || !text) {
      throw new Error("missing row");
    }

    const { ctx, pass, slice } = setup();

    contrast.check?.(text, ctx);
    await replayIdle();

    for (const moved of MOVING_PX) {
      row.style.transform = `translateX(${moved}px)`;
      slice.clear();
      undoable(() => contrast.check?.(text, ctx)).undo();
      await replayIdle();
    }

    row.style.transform = `translateX(${REST_PX}px)`;
    pass.clear();
    slice.clear();

    const first = tierOf(contrast.check?.(text, ctx));

    await replayIdle();
    slice.clear();

    expect([first, tierOf(contrast.check?.(text, ctx))]).toStrictEqual([
      null,
      null,
    ]);
  });
});
