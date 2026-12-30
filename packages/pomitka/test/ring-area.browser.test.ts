import { afterEach, describe, expect, it } from "vitest";

import { nextFrame } from "../src/live/keyboard";
import type { Issue } from "../src/types";
import { areasOf, modeOf } from "../src/ui/area";
import { createOverlay } from "../src/ui/overlay";
import type { Overlay, Shown } from "../src/ui/overlay";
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
  .clear::after { content: " "; display: table; }
  .more::after { content: "more"; }
  .wrap { position: absolute; left: 40px; top: 100px; width: 200px; margin: 0; }
</style>`;

const shownOf = (el: Element, issues: Issue[], text = "2.30:1"): Shown => ({
  active: false,
  chips: [{ group: "names", hollow: false, key: null, text, tier: "certain" }],
  el,
  issues,
  tier: "certain",
});

const mount = (): Overlay => {
  const host = document.createElement("pomitka-root");

  document.documentElement.append(host);

  const overlay = createOverlay(host.attachShadow({ mode: "open" }));

  live.push({ host, overlay });

  return overlay;
};

const ringsWords = (overlay: Overlay, el: Element): boolean => {
  const box = el.getBoundingClientRect();

  return (
    overlay.pick(box.left + 8, box.top + 35) === el &&
    overlay.pick(box.left + 200, box.top + 35) === null
  );
};

const calm = async (frames = 40): Promise<void> => {
  if (frames > 0) {
    await nextFrame();
    await calm(frames - 1);
  }
};

describe("the area a ring goes around", () => {
  afterEach(() => {
    for (const { host, overlay } of live.splice(0)) {
      overlay.destroy();
      host.remove();
    }

    document.body.innerHTML = "";
    scrollTo(0, 0);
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

  it("an inline link is rung around the picture it holds, not around its line", () => {
    const icon =
      '<svg width="40" height="40" style="vertical-align: middle"></svg>';

    document.body.innerHTML = `${STYLE}
      <p><a href="/a" id="svg">${icon}</a></p>
      <p><a href="/b" id="nested"><span><canvas width="200" height="120"></canvas></span></a></p>
      <p><a href="/c" id="lifted">Menu<canvas width="200" height="120" style="position: absolute"></canvas></a></p>
      <p><a href="/d" id="unseen">Menu<canvas width="200" height="120" style="opacity: 0"></canvas></a></p>
      <p><a href="/e" id="label" class="clear">${icon}<span style="display: none">Menu</span></a></p>`;

    const heights = (id: string, issues: Issue[]): number[] =>
      areasOf(byId(id), modeOf(byId(id), issues)).map(({ height }) =>
        Math.round(height)
      );

    expect(["svg", "label"].map((id) => sizes(byId(id), MIXED))).toStrictEqual([
      ["40x40"],
      ["40x40"],
    ]);

    expect(heights("svg", CONTRAST)).toStrictEqual(heights("lifted", CONTRAST));
    expect(sizes(byId("nested"), MIXED)).toStrictEqual(["200x120"]);
    expect(heights("lifted", MIXED)).toStrictEqual(heights("lifted", CONTRAST));
    expect(heights("unseen", MIXED)).toStrictEqual(heights("unseen", CONTRAST));
  });

  it("an inline link with an icon and generated words is rung around both", () => {
    document.body.innerHTML = `${STYLE}
      <p><a href="/a" id="link" class="more"><canvas width="40" height="40"></canvas></a></p>`;

    const link = byId("link");

    expect(sizes(link, MIXED).map((size) => size.split("x")[0])).toStrictEqual([
      String(Math.round(link.getBoundingClientRect().width)),
    ]);
  });

  it.each([
    ["first", "", " Read the whole story about the garden and the old house"],
    ["middle", "Read the whole story about ", " the garden and the old house"],
    ["last", "Read the whole story about the garden and the old ", ""],
  ])(
    "an inline link that wraps keeps its lines in order and grows only the %s one, which holds the picture",
    (_, before, after) => {
      document.body.innerHTML = `${STYLE}
        <p class="wrap" style="line-height: 18px"><a href="/a" id="link">${before}<canvas width="30" height="40"></canvas>${after}</a></p>`;

      const link = byId("link");
      const rows = areasOf(link, modeOf(link, MIXED));
      const tops = rows.map(({ top }) => top);
      const plain = areasOf(link, modeOf(link, CONTRAST));

      expect(rows).toHaveLength(plain.length);
      expect(tops).toStrictEqual(tops.toSorted((a, b) => a - b));
      expect(rows.filter(({ height }) => height >= 40)).toHaveLength(1);
    }
  );

  it("a hidden checkbox is rung around the box drawn in its place", () => {
    const hidden =
      "position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0, 0, 0, 0); border: 0";

    document.body.innerHTML = `${STYLE}
      <label style="position: relative; display: flex"><input type="checkbox" id="drawn" style="${hidden}"><span style="width: 20px; height: 20px; border: 1px solid #ccc; box-sizing: border-box"></span>Pack</label>
      <label><input type="checkbox" id="own" style="width: 16px; height: 16px; margin: 0"><span>Pack</span></label>`;

    expect(sizes(byId("drawn"), CONTRAST)).toStrictEqual(["20x20"]);
    expect(sizes(byId("own"), MIXED)).toStrictEqual(["16x16"]);
  });

  it("a hidden input that toggles something larger keeps its own ring, and so does a scroller", () => {
    const hidden =
      "position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0, 0, 0, 0); border: 0";

    document.body.innerHTML = `${STYLE}
      <div><input type="checkbox" id="menu" style="${hidden}"><div style="width: 300px; height: 400px"></div></div>
      <div><input type="radio" id="words" style="${hidden}"><span>Pack</span></div>
      <div><input type="file" id="file" style="${hidden}"><span style="display: block; width: 20px; height: 20px"></span></div>
      <div id="scroller" style="width: 300px; height: 90px; overflow: auto">Intro<div style="height: 900px"></div></div>`;

    expect(
      ["menu", "words", "file", "scroller"].map((id) =>
        sizes(byId(id), CONTRAST)
      )
    ).toStrictEqual([["1x1"], ["1x1"], ["1x1"], ["300x90"]]);
  });

  it.each<{
    change: (el: HTMLElement, overlay: Overlay) => void;
    name: string;
    wide: boolean;
  }>([
    {
      change: (el) => {
        if (el.firstChild instanceof Text) {
          el.firstChild.data = "Words that are much longer now";
        }
      },
      name: "a new text",
      wide: false,
    },
    {
      change: (el) => {
        el.classList.add("on");
      },
      name: "a background that fades in",
      wide: true,
    },
    {
      change: (el, overlay) => {
        el.dataset.state = "on";
        overlay.applyShown([shownOf(el, [...CONTRAST])], []);
      },
      name: "a background set by a data attribute",
      wide: true,
    },
    {
      change: (el, overlay) => {
        overlay.applyShown([shownOf(el, MIXED, "Name")], []);
      },
      name: "another kind of finding",
      wide: true,
    },
  ])("a ring around words follows $name", async ({ change, wide }) => {
    document.body.innerHTML = `${STYLE}
      <style>
        .pad.on { background-color: #eee; transition: background-color 0.1s; }
        .pad[data-state="on"] { background-color: #eee; }
      </style>
      <div class="pad" id="words">Go</div>`;

    const el = byId("words");
    const overlay = mount();

    overlay.setShown([shownOf(el, CONTRAST)]);

    await expect(until(() => ringsWords(overlay, el))).resolves.toBe(true);

    await calm();
    change(el, overlay);

    await expect(
      until(() => {
        const box = el.getBoundingClientRect();

        return wide
          ? overlay.pick(box.right - 4, box.bottom - 4) === el
          : overlay.pick(box.left + 150, box.top + 35) === el;
      })
    ).resolves.toBe(true);
  });

  it("a finding that changes after a scroll is rung where the element is", async () => {
    document.body.innerHTML = `${STYLE}
      <div class="pad" id="kind" style="margin-top: 140px">Go</div>
      <div style="height: 3000px"></div>`;

    const el = byId("kind");
    const overlay = mount();

    overlay.setShown([shownOf(el, CONTRAST)]);

    await expect(until(() => ringsWords(overlay, el))).resolves.toBe(true);

    await calm();
    scrollTo(0, 60);
    await calm(3);
    overlay.applyShown([shownOf(el, MIXED, "Name")], []);
    await calm();

    const box = el.getBoundingClientRect();

    expect([
      overlay.pick(box.left + 200, box.top - 30),
      overlay.pick(box.right - 4, box.bottom - 4),
    ]).toStrictEqual([null, el]);
  });

  it.each([
    ["a centered dialog", "translate: -50% -50%"],
    ["a dialog lifted by a transform", "transform: translate(-50%, -50%)"],
  ])("rows scrolled out of %s have no ring", async (_, move) => {
    document.body.innerHTML = `${STYLE}
      <div id="dialog" style="position: fixed; left: 200px; top: 200px; ${move}; width: 200px; height: 200px; overflow-y: auto">
        <div style="height: 60px" id="first">First</div>
        <div style="height: 120px">Middle</div>
        <div style="height: 60px" id="cut">Cut</div>
        <div style="height: 60px" id="last">Last</div>
      </div>`;

    const overlay = mount();
    const rows = ["first", "cut", "last"].map(byId);
    const seen = (): (string | null)[] =>
      [80, 110, 190, 270, 290, 330, 370].map(
        (y) => overlay.pick(200, y)?.id ?? null
      );
    const shows = async (want: (string | null)[]): Promise<boolean> =>
      await until(() => seen().join(",") === want.join(","));

    overlay.setShown(rows.map((el) => shownOf(el, MIXED)));

    await expect(
      shows([null, "first", null, null, "cut", null, null])
    ).resolves.toBe(true);

    byId("dialog").scrollTop = 100;

    await expect(
      shows([null, null, "cut", "last", "last", null, null])
    ).resolves.toBe(true);
  });

  it("a chip cut off by a scroller takes no clicks from the page around it", async () => {
    document.body.innerHTML = `${STYLE}
      <div id="list" style="margin: 60px 40px 0; width: 200px; height: 150px; overflow-y: auto">
        ${["one", "two", "three", "four", "five"].map((id) => `<div id="${id}" style="height: 80px">${id}</div>`).join("")}
      </div>
      <div style="height: 600px">Page</div>`;

    const overlay = mount();
    const list = byId("list");

    const spots = (from: number, to: number): string[] => {
      const found = new Set<string>();

      for (let y = from; y < to; y += 6) {
        for (let x = 2; x < 280; x += 6) {
          found.add(overlay.chipBox(x, y)?.el.id ?? "");
        }
      }

      return [...found].filter((id) => id !== "");
    };

    overlay.setShown([...list.children].map((el) => shownOf(el, MIXED)));

    await expect(until(() => spots(60, 210).includes("one"))).resolves.toBe(
      true
    );

    await calm();
    expect(spots(216, 600)).toStrictEqual([]);

    list.scrollTop = 250;

    await expect(until(() => spots(60, 210).includes("five"))).resolves.toBe(
      true
    );

    expect(spots(0, 54)).toStrictEqual([]);
  });

  it("a wrapped link is rung and picked line by line", async () => {
    document.body.innerHTML = `${STYLE}<p class="wrap">Most of the text <a href="#a" id="link">climate<br>models</a> and more words.</p>`;

    const link = byId("link");
    const rows = areasOf(link, modeOf(link, MIXED));

    expect(rows).toHaveLength(2);

    const overlay = mount();

    overlay.setShown([shownOf(link, MIXED)]);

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
