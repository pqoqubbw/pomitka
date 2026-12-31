import { afterEach, describe, expect, it } from "vitest";
import { server } from "vitest/browser";

import { replayIdle, RESTLESS_MS, RESTLESS_TRIES } from "../src/core/replay";
import { undoable } from "../src/core/undo";
import { contrast } from "../src/rules/contrast";
import type { RuleContext, RuleResult } from "../src/types";
import { REPLAYS } from "./helpers";

const CARDS = 24;
const ENTERING = 4;
const MOVING_PX = [-110, -115, -120, -125, -130];
const REST_PX = -140;
const EDGE_PX = 400;
const CROSSING_PX = [60, 80, 100];
const FAINT = "#333";
const READABLE = "#fff";
const PHOTO =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='4'%3E%3Crect width='4' height='4' fill='%23e8e8e8'/%3E%3C/svg%3E";

const ANSWER = server.browser === "firefox" ? "review" : "certain";

const SCRIMMED = `<main style="position: relative; width: 300px; height: 60px"><img alt="" src="${PHOTO}" style="position: absolute; inset: 0; width: 100%; height: 100%"><i style="position: absolute; inset: 0"></i><p style="position: relative; margin: 0; font: 16px/24px sans-serif; color: ${READABLE}">Card</p></main>`;

const FAINT_SCRIMS = [10, 12];
const DARK_SCRIM = 90;

const cardOf = (color: string): string =>
  `<div style="position: relative; flex: none; width: 100px; height: 40px"><i style="position: absolute; inset: 0; background: #111"></i><p style="position: relative; margin: 0; font: 16px/24px sans-serif; color: ${color}">Card</p></div>`;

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

const checkerOf = (): ((alpha: number) => string | null) => {
  const { ctx, pass, slice } = setup();

  return (alpha) => {
    document
      .querySelector("i")
      ?.style.setProperty("background", `rgb(0 0 0 / ${alpha}%)`);

    pass.clear();
    slice.clear();

    const text = document.querySelector("p");

    return text && tierOf(contrast.check?.(text, ctx));
  };
};

describe.skipIf(!REPLAYS)(
  "a text that moved away from where the layer index has it",
  () => {
    afterEach(() => {
      document.body.innerHTML = "";
    });

    it.each([
      { color: READABLE, expected: [null, null] },
      { color: FAINT, expected: [null, "certain"] },
    ])(
      "is judged at rest by scenes drawn at rest, $color",
      async ({ color, expected }) => {
        document.body.innerHTML = `<main style="overflow: hidden; background: #fff"><div style="display: flex; gap: 20px">${cardOf(color).repeat(CARDS)}</div></main>`;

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

        expect([first, tierOf(contrast.check?.(text, ctx))]).toStrictEqual(
          expected
        );
      }
    );

    it.each([
      { color: FAINT, expected: [null, null], name: "failed before" },
      {
        color: READABLE,
        expected: ["certain", "certain"],
        name: "passed before",
      },
    ])(
      "takes no answer from the layer it left behind, $name",
      async ({ color, expected }) => {
        document.body.innerHTML = `<main style="position: relative; width: 900px; height: 60px; background: #777"><i style="position: absolute; left: 0; top: 0; width: ${EDGE_PX}px; height: 60px; background: #111"></i><i style="position: absolute; left: ${EDGE_PX}px; top: 0; width: 500px; height: 60px; background: #fff"></i><div style="position: relative; width: 60px"><p style="margin: 0; font: 16px/24px sans-serif; color: ${color}">Card</p></div></main>`;

        const card = document.querySelector<HTMLElement>("main > div");
        const text = document.querySelector("p");

        if (!card || !text) {
          throw new Error("missing card");
        }

        const { ctx, pass, slice } = setup();

        undoable(() => contrast.check?.(text, ctx)).undo();
        await replayIdle();

        for (const moved of CROSSING_PX) {
          card.style.transform = `translateX(${moved}px)`;
          slice.clear();
          undoable(() => contrast.check?.(text, ctx)).undo();
          await replayIdle();
        }

        card.style.transform = `translateX(${EDGE_PX + 200}px)`;
        pass.clear();
        slice.clear();

        const first = tierOf(contrast.check?.(text, ctx));

        await replayIdle();
        slice.clear();

        expect([first, tierOf(contrast.check?.(text, ctx))]).toStrictEqual(
          expected
        );
      }
    );
  }
);

describe.skipIf(!REPLAYS)(
  "a scene that changes before its render is read",
  () => {
    afterEach(() => {
      document.body.innerHTML = "";
    });

    it("gets an answer from the states it was drawn in, as on aiub.edu", async () => {
      document.body.innerHTML = SCRIMMED;

      await document.querySelector("img")?.decode();

      const scrim = document.querySelector("i");
      const text = document.querySelector("p");

      if (!scrim || !text) {
        throw new Error("missing scene");
      }

      const { ctx, pass, slice } = setup();
      const seen: (string | null)[] = [];

      await expect
        .poll(
          async () => {
            scrim.style.background = `rgb(0 0 0 / ${10 + seen.length}%)`;
            pass.clear();
            slice.clear();

            const tier = tierOf(contrast.check?.(text, ctx));

            seen.push(tier);
            await replayIdle();

            return tier;
          },
          { interval: RESTLESS_MS / 2, timeout: RESTLESS_MS * 3 }
        )
        .toBe(ANSWER);

      expect(seen.slice(0, 2)).toStrictEqual([null, null]);
    });

    it("forgets the states of a scene that held still in between", async () => {
      document.body.innerHTML = SCRIMMED;

      await document.querySelector("img")?.decode();

      const check = checkerOf();
      const shown: (string | null)[] = [];

      for (const alpha of FAINT_SCRIMS) {
        shown.push(check(alpha));
        // eslint-disable-next-line no-await-in-loop
        await replayIdle();
      }

      let rests = 0;

      await expect
        .poll(
          () => {
            rests += 1;

            return rests;
          },
          { interval: RESTLESS_MS + 500, timeout: RESTLESS_MS * 2 }
        )
        .toBe(2);

      shown.push(check(DARK_SCRIM));

      expect(shown).toStrictEqual([null, null, null]);
    });

    it("drops the failure of a moving scene soon after it stops in a readable state", async () => {
      document.body.innerHTML = SCRIMMED;

      await document.querySelector("img")?.decode();

      const check = checkerOf();

      for (let alpha = 0; alpha <= RESTLESS_TRIES; alpha += 1) {
        check(alpha);
        // eslint-disable-next-line no-await-in-loop
        await replayIdle();
      }

      expect(check(RESTLESS_TRIES + 1)).toBe(ANSWER);

      await expect
        .poll(() => check(DARK_SCRIM), {
          interval: RESTLESS_MS / 20,
          timeout: RESTLESS_MS * 0.7,
        })
        .toBe("review");
    });

    it("keeps its answer when a moving scene returns to the last state it was drawn in", async () => {
      document.body.innerHTML = SCRIMMED;

      await document.querySelector("img")?.decode();

      const check = checkerOf();

      for (const alpha of [DARK_SCRIM, 1, 2, 3]) {
        check(alpha);
        // eslint-disable-next-line no-await-in-loop
        await replayIdle();
      }

      expect([4, 3, 4, 3].map(check)).toStrictEqual([
        "review",
        "review",
        "review",
        "review",
      ]);
    });
  }
);
