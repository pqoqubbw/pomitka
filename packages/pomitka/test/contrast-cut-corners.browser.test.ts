import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const photo = (alpha: number): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 32;
  canvas.height = 32;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = `rgba(90, 90, 160, ${alpha})`;
    paint.fillRect(0, 0, 32, 32);
  }

  return canvas.toDataURL("image/png");
};

const round = (stops: string): string =>
  `-webkit-mask-image: radial-gradient(circle at calc(100% - 5px) calc(100% - 5px), ${stops}); mask-image: radial-gradient(circle at calc(100% - 5px) calc(100% - 5px), ${stops})`;

const CUT = round("transparent 5.75px, #fff 6.25px");

const SOFT = round("transparent 5.75px, #fff 26px");

const EATEN = round("transparent 25px, #fff 25.5px");

const PASSES = 'data-expect=""';

const ASKS = 'data-expect="contrast:review"';

const FAILS = 'data-expect="contrast:certain"';

const avatar = (
  color: string,
  mask: string,
  expects: string,
  over = ""
): string => `
  <span style="position: relative; display: inline-block; width: 32px; height: 32px">
    <span style="position: absolute; inset: 0; border-radius: 99px; background: #e6e6e6; color: ${color}; font: 600 11px/32px Arial; text-align: center; ${mask}" ${expects}>MB</span>
    ${over}
  </span>`;

const cover = (alpha: number, mask: string, fill = "none"): string =>
  `<img alt="" src="${photo(alpha)}" style="position: absolute; inset: 0; width: 32px; height: 32px; border-radius: 99px; background: ${fill}; ${mask}">`;

const field = (top: number, expects: string): string => `
  <style>.frame { position: relative; width: 300px; height: 32px; background: #fff } .frame::before { content: ""; position: absolute; inset: ${top}px 0 0; border: 1px solid #616161; pointer-events: none }</style>
  <div class="frame"><input value="10" aria-label="Size" style="box-sizing: border-box; width: 200px; height: 32px; margin: 0; padding: 0 10px; border: 0; background: none; font: 14px/20px Arial; color: #242424" ${expects}></div>`;

const ICON =
  '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" style="position: absolute; top: 12px; left: LEFTpx"><path d="M0 0h16v16H0z" fill="#161616"></path></svg>';

const picker = (left: number, expects: string, style = ""): string => `
  <div style="position: relative; width: 288px; height: 40px; background: #fff">
    <input value="10/12/2026" aria-label="Date" style="box-sizing: border-box; width: 288px; height: 40px; margin: 0; padding: 0 16px; border: 0; background: none; font: 14px/18px Arial; color: #8d8d8d; ${style}" ${expects}>
    ${ICON.replace("LEFT", String(left))}
  </div>`;

const DROP = "filter: drop-shadow(0 1px 3px rgb(0 0 0 / 0.1))";

const nested = (inner: string, expects: string): string => `
  <div style="${DROP}"><div style="${inner}">
    <p style="margin: 0; background: #fff; color: #333; font: 14px/20px Arial" ${expects}>Name of the prop</p>
  </div></div>`;

const cells = (group: string, expects: string, own = ""): string => `
  <div style="${group}"><div style="background: #fff; color: #666; font: 14px/18px Arial">
    <span style="display: block" ${expects}>'16x9'</span>
    <span style="display: block; ${own}" ${own === "" ? PASSES : ASKS}>'9x16'</span>
  </div></div>`;

describe("avatars with a cut corner, framed fields and stacked shadows", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    [
      "passes initials with a corner cut for a badge (fluentui.dev)",
      avatar("#424242", CUT, PASSES),
    ],
    [
      "fails faint initials with a corner cut for a badge",
      avatar("#9a9a9a", CUT, FAILS),
    ],
    [
      "asks about initials that a soft round fade reaches",
      avatar("#616161", SOFT, ASKS),
    ],
    [
      "asks about initials that the cut takes away",
      avatar("#424242", EATEN, ASKS),
    ],
    [
      "passes initials under a photo with the same cut",
      avatar("#424242", CUT, PASSES, cover(1, CUT)),
    ],
    [
      "passes initials under a filled photo with the same cut",
      avatar("#424242", CUT, PASSES, cover(1, CUT, "#e6e6e6")),
    ],
    [
      "asks about initials under a see-through photo with a cut",
      avatar("#424242", CUT, ASKS, cover(0.5, CUT)),
    ],
    [
      "passes a value inside a frame drawn over the field (fluentui.dev)",
      field(0, PASSES),
    ],
    ["asks about a value that the frame crosses", field(14, ASKS)],
    [
      "fails a pale value beside an icon at the end of the field (carbon)",
      picker(256, FAILS),
    ],
    ["asks about a pale value under an icon", picker(60, ASKS)],
    [
      "asks about a pale value set to the end of the field, under an icon",
      picker(236, ASKS, "text-align: right"),
    ],
    [
      "passes a table inside two stacked drop shadows (storybook)",
      nested(DROP, PASSES),
    ],
    [
      "passes a value above another one in a shadowed table (carbon)",
      cells(DROP, PASSES),
    ],
    [
      "asks about a value above one that casts its own shadow",
      cells("", ASKS, "filter: drop-shadow(0 -4px 3px rgb(0 0 0 / 0.9))"),
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
