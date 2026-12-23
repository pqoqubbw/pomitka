import { afterEach, describe, expect, it } from "vitest";

import type { Issue } from "../src/types";
import { areasOf, modeOf } from "../src/ui/area";
import { createOverlay } from "../src/ui/overlay";
import type { Overlay } from "../src/ui/overlay";
import { until } from "./ui-kit";

const CONTRAST = [{ rule: "contrast" }] as unknown as Issue[];

const MIXED = [{ rule: "contrast" }, { rule: "target" }] as unknown as Issue[];

const live: { overlay: Overlay; host: Element }[] = [];

const byId = (id: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(`#${id}`);

  if (el === null) {
    throw new TypeError(id);
  }

  return el;
};

const sizes = (el: Element, issues: Issue[]): string[] =>
  areasOf(el, modeOf(el, issues)).map(
    ({ height, width }) => `${Math.round(width)}x${Math.round(height)}`
  );

const STYLE = `<style>
  body { margin: 0; font: 16px/30px Arial, sans-serif; }
  .pad { display: block; box-sizing: border-box; width: 300px; height: 60px; padding: 20px 0 0; }
  .fill { background: #eee; }
  .fore { position: relative; }
  .fore::before { content: ""; position: absolute; inset: 0; background: #eee; z-index: -1; }
  .cut { width: 40px; overflow: hidden; white-space: nowrap; }
  .wrap { position: absolute; left: 40px; top: 100px; width: 200px; margin: 0; }
</style>`;

describe("the area a ring goes around", () => {
  afterEach(() => {
    for (const { host, overlay } of live.splice(0)) {
      overlay.destroy();
      host.remove();
    }

    document.body.innerHTML = "";
  });

  it("text findings ring the words, and a box that is painted or judged as a box keeps its size", () => {
    document.body.innerHTML = `${STYLE}
      <span class="pad" id="bare">Read More</span>
      <span class="pad fill" id="fill">Read More</span>
      <span class="pad fore" id="fore">Read More</span>
      <span class="pad" id="mixed">Read More</span>
      <span class="pad" id="empty"><b>Read More</b></span>
      <div class="cut" id="cut">Words that are cut</div>`;

    const [bare = ""] = sizes(byId("bare"), CONTRAST);
    const [width = 0, height = 0] = bare.split("x").map(Number);

    expect(width).toBeLessThan(120);
    expect(height).toBeLessThan(24);

    expect({
      cut: sizes(byId("cut"), CONTRAST)[0]?.split("x")[0],
      empty: sizes(byId("empty"), CONTRAST),
      fill: sizes(byId("fill"), CONTRAST),
      fore: sizes(byId("fore"), CONTRAST),
      mixed: sizes(byId("mixed"), MIXED),
    }).toStrictEqual({
      cut: "40",
      empty: ["300x60"],
      fill: ["300x60"],
      fore: ["300x60"],
      mixed: ["300x60"],
    });
  });

  it("a hidden checkbox is rung around the box drawn in its place", () => {
    const hidden =
      "position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0, 0, 0, 0); border: 0";

    document.body.innerHTML = `${STYLE}
      <label style="position: relative; display: flex"><input type="checkbox" id="drawn" style="${hidden}"><span style="width: 20px; height: 20px; border: 1px solid #ccc; box-sizing: border-box"></span>Pack</label>
      <label><input type="checkbox" id="own" style="width: 16px; height: 16px; margin: 0"><span>Pack</span></label>`;

    expect(sizes(byId("drawn"), CONTRAST)).toStrictEqual(["20x20"]);
    expect(sizes(byId("own"), MIXED)).toStrictEqual(["16x16"]);
  });

  it("a wrapped link is rung and picked line by line", async () => {
    document.body.innerHTML = `${STYLE}<p class="wrap">Most of the text <a href="#a" id="link">climate<br>models</a> and more words.</p>`;

    const link = byId("link");
    const rows = areasOf(link, modeOf(link, MIXED));

    expect(rows).toHaveLength(2);

    const host = document.createElement("pomitka-root");

    document.documentElement.append(host);

    const overlay = createOverlay(host.attachShadow({ mode: "open" }));

    live.push({ host, overlay });

    overlay.setShown([
      {
        active: false,
        chips: [
          {
            group: "names",
            hollow: false,
            key: null,
            text: "Name",
            tier: "certain",
          },
        ],
        el: link,
        issues: MIXED,
        tier: "certain",
      },
    ]);

    const middles = rows.map(
      (row) => [row.left + row.width / 2, row.top + row.height / 2] as const
    );

    const picked = await until(() =>
      middles.every(([x, y]) => overlay.pick(x, y) === link)
    );

    expect(picked).toBe(true);

    const box = link.getBoundingClientRect();
    const [first] = rows;

    expect(first?.left).toBeGreaterThan(box.left + 40);
    expect(overlay.pick(box.left + 8, box.top + 8)).toBeNull();
  });
});
