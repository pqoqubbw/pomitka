import { describe, expect, it } from "vitest";

import {
  FOLLOW_MS as ACTIVATION_MS,
  keyActivation,
} from "../src/rules/key-activation";
import {
  ADD,
  LONG,
  ON_KEYS,
  POLL,
  click,
  press,
  run,
  useKeyPage,
} from "./focus-keys";
import { mismatches } from "./helpers";

describe("keyboard contracts", () => {
  useKeyPage();

  describe("key activation", () => {
    it(
      "stays quiet on controls that handle their keys or do nothing on click",
      async () => {
        const current = await run(
          `<section>
          <div id="out"></div>
          <div id="good" role="button" tabindex="0" onclick="${ADD}" onkeydown="${ON_KEYS}">good</div>
          <div id="up" role="button" tabindex="0" onclick="${ADD}" onkeyup="if (event.key === 'Enter' || event.key === ' ') this.click()">keyup</div>
          <div id="late" role="button" tabindex="0" onclick="${ADD}" onkeydown="if (event.key === 'Enter' || event.key === ' ') setTimeout(() => this.click(), 600)">late</div>
          <button id="native" onclick="${ADD}">native</button>
          <div id="noop" role="button" tabindex="0" onclick="">noop</div>
          <div id="ripple" role="button" tabindex="0" onpointerdown="this.append(document.createElement('span'))">ripple</div>
          <div id="handle" role="button" tabindex="0" aria-roledescription="sortable" onclick="${ADD}">drag</div>
          <div id="grip" role="button" tabindex="0" style="cursor: grab" onclick="${ADD}">grip</div>
          <div id="off" role="button" tabindex="0" aria-disabled="true" onclick="${ADD}">off</div>
          <div id="tab" role="tab" tabindex="0" onclick="${ADD}">tab</div>
        </section>`,
          [keyActivation]
        );

        for (const id of [
          "#good",
          "#up",
          "#late",
          "#native",
          "#noop",
          "#ripple",
          "#handle",
          "#grip",
          "#off",
          "#tab",
        ]) {
          await click(id);
          await press(id, ["{Enter}"], ACTIVATION_MS);
        }

        await press("#good", [" "], ACTIVATION_MS);
        await current.flushNow();

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);

        expect([...current.issues.values()]).toStrictEqual([]);
      },
      LONG
    );
  });
});
