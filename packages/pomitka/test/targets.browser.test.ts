import { afterEach, describe, expect, it } from "vitest";
import { server } from "vitest/browser";

import { placeholderContrast } from "../src/rules/placeholder";
import { target } from "../src/rules/target";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const RULES_UNDER_TEST = [target, placeholderContrast];

const DRAWER_LINKS = ["Alpha", "Beta"]
  .map(
    (name) =>
      `<a href="/${name}" style="display: block; width: 60px; height: 12px; margin-bottom: 4px; font: 12px/12px sans-serif">${name}</a>`
  )
  .join("");

const dot = (verdict: string): string =>
  `<a href="#" data-expect="target:${verdict}" style="display: block; width: 11px; height: 11px; background: #888"></a>`;

const columnOf = (room: number, list: string): string => `
  <style>aside { width: 300px } aside a { display: block; height: 75px } .stuck { position: fixed; top: 50px }</style>
  <nav>${DRAWER_LINKS.replaceAll("<a ", '<a data-expect="" ')}</nav>
  <main style="display: flex; height: 4000px; align-items: flex-start"><div style="width: 300px; height: ${room}px"><aside><p style="margin: 0; height: 1500px">Popular recipes</p><div style="${list}">${DRAWER_LINKS.replaceAll(/ style="[^"]*"/gu, "")}</div></aside></div></main>`;

const swatch = (name: string, tier: string): string =>
  `<button type="button" aria-label="${name}" data-expect="target:${tier}" style="display: block; width: 16px; height: 16px; padding: 0; border: 0; background: #d6d0c4"></button>`;

const productCard = (name: string): string =>
  `<div style="flex: none; width: 200px"><a href="/${name}" style="display: block; height: 150px">${name}</a><a href="/${name}" style="display: block; width: 60px; height: 12px; margin-top: 30px; font: 12px/12px sans-serif">${name}</a><a href="/save/${name}" data-expect="target:certain" style="display: block; width: 60px; height: 12px; margin-top: 4px; font: 12px/12px sans-serif">Save</a></div>`;

const tightRow = (name: string, tier: string): string =>
  `<li style="height: 14px"><a href="/${name}" data-expect="target:${tier}">${name}</a></li>`;

const FIXTURE = `
  <section id="crowded" style="display: flex; gap: 2px; margin: 8px">
    <button data-expect="target:certain" style="width: 16px; height: 16px; border: 0; background: #ddd"></button>
    <button data-expect="target:certain" style="width: 16px; height: 16px; border: 0; background: #ddd"></button>
    <input type="checkbox" aria-label="a" data-expect="target:certain" style="width: 16px; height: 16px; margin: 0" />
    <input type="checkbox" aria-label="b" data-expect="target:certain" style="width: 16px; height: 16px; margin: 0" />
  </section>
  <section id="isolated" style="margin: 120px 8px">
    <button data-expect-aaa="target:certain" style="width: 16px; height: 16px; border: 0; background: #ddd"></button>
  </section>
  <section id="medium" style="margin: 8px">
    <button data-expect-aaa="target:certain" style="width: 30px; height: 30px; border: 0; background: #ddd"></button>
  </section>
  <section id="text" style="margin: 8px">
    <p>read the <a href="#guide">guide</a> before you start</p>
    <a href="#main" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0)">skip</a>
  </section>
  <section id="skips" style="position: relative; margin: 8px">
    <a href="#main" style="position: absolute; width: 0; height: 0; padding: 5px 10px; overflow: hidden; clip: rect(1px, 1px, 1px, 1px)">skip to main content</a>
    <a href="#footer" style="position: absolute; width: 0; height: 0; padding: 5px 10px; overflow: hidden; clip: rect(1px, 1px, 1px, 1px)">skip to footer</a>
    <div style="clip-path: inset(100%)"><button style="width: 16px; height: 16px"></button><button style="width: 16px; height: 16px"></button></div>
  </section>
  <section id="twins" style="margin: 120px 8px; display: flex; gap: 2px">
    <a data-expect="target:review" href="#same" style="display: block; width: 16px; height: 16px; background: #ddd"></a>
    <button data-expect="target:certain" style="width: 16px; height: 16px; border: 0; background: #ddd; margin-right: 100px"></button>
    <a href="#same" style="display: block; width: 50px; height: 50px; background: #ddd"></a>
  </section>
  <section id="same-place" style="margin: 120px 8px; display: flex">
    <a data-expect="target:review" href="/same-place" style="display: block; width: 16px; height: 16px; background: #ddd"></a>
    <a data-expect="target:review" href="/same-place" style="display: block; width: 16px; height: 16px; background: #ddd"></a>
  </section>
  <section id="fields" style="margin: 8px">
    <input data-expect="placeholder-contrast:certain" placeholder="search" style="background: #fff; color: #000; width: 200px; height: 44px" />
    <input placeholder="search" style="background: #fff; width: 200px; height: 44px" class="dark" />
    <input disabled placeholder="search" class="faint" style="width: 200px; height: 44px" />
  </section>
  <section id="native" style="margin: 120px 8px">
    <input type="range" aria-label="volume" /><br /><input type="range" aria-label="balance" />
    <input placeholder="browser default" style="width: 200px; height: 44px" />
  </section>
  <style>
    #fields input:not(.dark)::placeholder { color: #aaa; }
    #fields .dark::placeholder { color: #555; }
    #fields .faint::placeholder { color: #ccc; }
  </style>
`;

const SWATCH =
  '<button data-expect="target:certain" style="flex: none; width: 16px; height: 16px; border: 0; background: #ddd"></button>';

const SPARE =
  '<button style="flex: none; width: 16px; height: 16px; border: 0; background: #ddd"></button>';

const CLIP_MARGIN = CSS.supports("overflow-clip-margin", "100px");

const SCROLLED_ROWS: [string, string][] = [
  [
    "a row that scrolls sideways and clips only vertically",
    `<section id="row" style="display: flex; gap: 4px; width: 200px; margin: 8px; overflow-x: auto; overflow-y: hidden">${SWATCH.repeat(12)}</section>`,
  ],
  [
    "a full-width row longer than the page",
    `<section id="row" style="display: flex; gap: 4px; overflow-x: auto">${SWATCH.repeat(200)}</section>`,
  ],
  [
    "a row whose scrollbar an overflow-hidden wrapper cuts off",
    `<div style="width: 300px; height: 16px; overflow: hidden"><section id="row" style="display: flex; gap: 4px; padding-bottom: 20px; overflow-x: auto">${SWATCH.repeat(40)}</section></div>`,
  ],
  [
    "a row wider than its overflow-hidden wrapper, whose last swatches never scroll into it",
    `<div style="width: 300px; overflow: hidden"><section id="row" style="display: flex; gap: 4px; width: 400px; overflow-x: auto">${SWATCH.repeat(35)}${SPARE.repeat(5)}</section></div>`,
  ],
  [
    "a right-to-left row",
    `<section id="row" dir="rtl" style="display: flex; gap: 4px; width: 200px; overflow-x: auto">${SWATCH.repeat(30)}</section>`,
  ],
  [
    "a chat list flipped upside down with scaleY(-1)",
    `<section id="row" style="display: flex; flex-direction: column; height: 60px; overflow-y: auto; transform: scaleY(-1)">${SWATCH.repeat(7)}</section>`,
  ],
  [
    "a row mirrored with scaleX(-1)",
    `<section id="row" style="display: flex; width: 60px; overflow-x: auto; transform: scaleX(-1)">${SWATCH.repeat(9)}</section>`,
  ],
  [
    "two short rows side by side whose hidden buttons fall under each other",
    `<div style="display: flex; gap: 4px; margin: 8px">${["row", "row-b"]
      .map(
        (id) =>
          `<section id="${id}" style="display: flex; gap: 14px; width: 40px; overflow-x: auto">${SPARE.repeat(3)}</section>`
      )
      .join("")}</div>`,
  ],
  [
    "a chat log that stacks from the bottom",
    `<section id="row" style="display: flex; flex-direction: column-reverse; gap: 4px; height: 100px; overflow-y: auto">${SWATCH.repeat(30)}</section>`,
  ],
];

const slideOf = (slide: string): string =>
  `<div id="${slide}" style="flex: none; width: 200px; display: flex; gap: 2px">${'<button style="width: 16px; height: 16px; border: 0; background: #ddd"></button>'.repeat(2)}</div>`;

const badge = (color: string): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" id="${crypto.randomUUID()}" width="80" height="24"><rect width="80" height="24" fill="${color}"/></svg>`)}`;

const suggestField = (attributes: string): string =>
  `<div style="position: relative; width: 320px; margin: 40px 8px"><input aria-label="Framework" ${attributes} style="box-sizing: border-box; width: 320px; height: 40px; margin: 0" /><div style="position: absolute; right: 12px; top: 12px; display: flex"><button aria-label="Toggle suggestions" aria-haspopup="listbox" aria-expanded="false" style="width: 16px; height: 16px; border: 0; padding: 0; background: #ddd"></button></div></div>`;

const stepped = (field: string, verdict: string, extra = ""): string => {
  const step = (name: string): string =>
    `<button ${verdict} aria-label="${name}" style="flex: none; width: 24px; height: 16px; border: 0; padding: 0; background: #ddd"></button>`;

  return `<div style="display: flex; margin: 40px 8px"><input aria-label="Count" ${field} style="box-sizing: border-box; width: 120px; height: 32px; margin: 0"><div style="display: flex; flex-direction: column">${step("Increase")}${step("Decrease")}${extra}</div></div>`;
};

const COUNT = "box-sizing: border-box; width: 60px; height: 32px; margin: 0";

const SMALL = (name: string, tier: string): string =>
  `<button data-expect="target:${tier}" aria-label="${name}" style="flex: none; width: 16px; height: 32px; border: 0; padding: 0; background: #ddd"></button>`;

const SLIDE =
  '<a href="/summer" style="display: block; flex: none; width: 320px; height: 120px; background: #ddd">Summer</a>';

describe("targets", () => {
  let engine: Engine | null = null;

  afterEach(async () => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    window.scrollTo(0, 0);
    await fetch("/__pomitka/reset/targets-");
  });

  it("flags exactly the planted problems at aa", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES_UNDER_TEST);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("adds the 44px failures at aaa", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aaa", RULES_UNDER_TEST);
    expect(mismatches(engine, "aaa")).toStrictEqual([]);

    const sizes = [...engine.issues.values()]
      .filter((issue) => issue.rule === "target" && issue.tier === "certain")
      .map((issue) => issue.wcag);

    expect(sizes).toContain("2.5.5");
  });

  it.each([
    ["hides its other slides", "hidden", 1, "certain"],
    ["scrolls to its other slides", "auto", 1, "certain"],
    ["has one slide", "hidden", 0, "certain"],
  ])(
    "judges thin bars right under a carousel that %s (vans.com.br)",
    async (_, overflow, more, tier) => {
      const slide = `<a href="/summer" style="flex: none; width: 300px; height: 120px; background: #ddd">Summer</a>`;
      const bar = `<button data-expect="target:${tier}" aria-label="Slide" style="flex: 1; height: 5px; border: 0; padding: 0; background: #000"></button>`;

      document.body.innerHTML = `<section style="width: 300px; margin: 40px 8px"><div style="display: flex; overflow: ${overflow}; scrollbar-width: none">${slide.repeat(1 + more)}</div><div style="display: flex">${bar.repeat(2)}</div></section>`;
      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each(["auto", "hidden"])(
    "says the same at every slide when one of them is no link and the strip has overflow %s",
    async (overflow) => {
      const slide = `flex: none; width: 300px; height: 120px; background: #ddd`;

      document.body.innerHTML = `<section style="width: 300px; margin: 40px 8px"><div class="strip" style="display: flex; overflow: ${overflow}; scrollbar-width: none"><a href="/summer" style="${slide}">Summer</a><div style="${slide}">Winter</div></div><div style="display: flex"><button aria-label="Slide" style="flex: 1; height: 5px; border: 0; padding: 0; background: #000"></button></div></section>`;

      for (const left of [0, 150, 300]) {
        document
          .querySelector(".strip")
          ?.scrollTo({ behavior: "instant", left });

        engine?.stop();
        engine = await audit("aa", [target]);

        expect(mismatches(engine, "aa")).toStrictEqual([]);
      }
    }
  );

  it.each([
    [
      "starts with room before its first slide",
      "padding-left: 20px; gap: 20px",
      '<a href="/summer" style="flex: none; width: 300px; height: 120px; background: #ddd">Summer</a>'.repeat(
        3
      ),
      "margin-left: 0",
      "",
    ],
    [
      "ends with a block that is no link",
      "",
      `${'<a href="/summer" style="flex: none; width: 320px; height: 120px; background: #ddd">Summer</a>'.repeat(2)}<div style="flex: none; width: 200px; height: 120px"></div>`,
      "margin-left: 250px",
      "",
    ],
    [
      "has a prev button in its track",
      "",
      `${SLIDE.repeat(3)}<button style="flex: none; width: 40px; height: 40px">Back</button>`,
      "margin-left: 150px",
      "target:certain",
    ],
    [
      "runs from right to left",
      "direction: rtl",
      SLIDE.repeat(3),
      "margin-left: 150px",
      "target:certain",
    ],
    [
      "runs backwards",
      "flex-direction: row-reverse",
      SLIDE.repeat(3),
      "margin-left: 150px",
      "target:certain",
    ],
    [
      "runs from right to left and ends with a wide block that is no link",
      "direction: rtl",
      `${SLIDE.repeat(2)}<div style="flex: none; width: 200px; height: 120px"></div>`,
      "margin-left: 50px",
      "",
    ],
    [
      "ends with a narrow block that never comes over the dot",
      "",
      `${SLIDE.repeat(3)}<div style="flex: none; width: 40px; height: 24px"></div>`,
      "margin-left: 150px",
      "target:certain",
    ],
    [
      "has a wide block before the track of links",
      "",
      `<div style="flex: none; width: 200px"></div><div style="display: flex; flex: none">${SLIDE.repeat(3)}</div>`,
      "margin-left: 150px",
      "",
    ],
    [
      "holds its links 20px to the right",
      "",
      `<div style="display: flex; flex: none; position: relative; left: 20px">${SLIDE.repeat(3)}</div>`,
      "margin-left: 0",
      "",
    ],
    [
      "has an inert slide",
      "",
      `${SLIDE}<div inert style="flex: none">${SLIDE}</div>${SLIDE}`,
      "margin-left: 150px",
      "",
    ],
    [
      "leaves 30px between slides",
      "gap: 30px",
      SLIDE.repeat(3),
      "margin-left: 150px",
      "",
    ],
    [
      "leaves 20px between slides over a dot at its edge",
      "gap: 20px",
      SLIDE.repeat(3),
      "margin-left: 0",
      "",
    ],
    [
      "draws one slide smaller",
      "",
      `${SLIDE}<div style="flex: none; transform: scale(.8)">${SLIDE}</div>${SLIDE}`,
      "margin-left: 150px",
      "",
    ],
    [
      "has padding and a gap",
      "padding: 0 16px; gap: 16px",
      '<a href="/summer" style="flex: none; width: 300px; height: 120px; background: #ddd">Summer</a>'.repeat(
        3
      ),
      "margin-left: 150px",
      "target:certain",
    ],
    [
      "holds a hidden slide",
      "",
      '<a href="/summer" style="flex: none; width: 320px; height: 120px; background: #ddd">Summer</a><a href="/summer" style="flex: none; width: 320px; height: 120px; background: #ddd; visibility: hidden">Summer</a>',
      "margin-left: 150px",
      "",
    ],
  ])(
    "gives one answer at every slide to a dot under a carousel that %s",
    async (_, strip, slides, shift, expects) => {
      document.body.innerHTML = `<section style="width: 320px; margin: 40px 8px"><div id="strip" style="display: flex; box-sizing: border-box; overflow: auto; scrollbar-width: none; ${strip}">${slides}</div><button data-expect="${expects}" aria-label="Slide" style="display: block; width: 5px; height: 5px; border: 0; padding: 0; background: #000; ${shift}"></button></section>`;

      const backwards = /rtl|reverse/u.test(strip) ? -1 : 1;

      for (const left of [0, 150, 335, 520, 700]) {
        document
          .querySelector("#strip")
          ?.scrollTo({ behavior: "instant", left: left * backwards });

        engine?.stop();
        engine = await audit("aa", [target]);

        expect(mismatches(engine, "aa")).toStrictEqual([]);
      }
    }
  );

  it("says the same at every position of a strip in a second clipping box that ends with a block that is no link", async () => {
    document.body.innerHTML = `<section style="width: 320px; margin: 40px 8px"><div style="overflow: hidden"><div id="strip" style="display: flex; overflow: auto; scrollbar-width: none">${SLIDE.repeat(2)}<div style="flex: none; width: 200px; height: 120px"></div></div></div><button aria-label="Slide" style="display: block; width: 5px; height: 5px; margin-left: 250px; border: 0; padding: 0; background: #000"></button></section>`;

    for (const left of [0, 320, 520]) {
      document.querySelector("#strip")?.scrollTo({ behavior: "instant", left });

      engine?.stop();
      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  });

  it("says the same at every position of a track that a transform moves and that ends with a block that is no link", async () => {
    for (const left of [0, -320, -520]) {
      document.body.innerHTML = `<section style="width: 320px; margin: 40px 8px"><div style="overflow: hidden"><div style="display: flex; transform: translateX(${left}px)">${SLIDE.repeat(2)}<div style="flex: none; width: 200px; height: 120px"></div></div></div><button aria-label="Slide" style="display: block; width: 5px; height: 5px; margin-left: 250px; border: 0; padding: 0; background: #000"></button></section>`;
      engine?.stop();
      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  });

  it("fails a thin bar under every slide of a carousel that a transform moves (toysrus.co.za)", async () => {
    const slide = `<a href="/summer" style="flex: none; width: 300px; height: 120px; background: #ddd">Summer</a>`;

    for (const left of [0, -130, -300, -600]) {
      document.body.innerHTML = `<section style="width: 300px; margin: 40px 8px"><div style="overflow: hidden"><div style="display: flex; transform: translateX(${left}px)">${slide.repeat(3)}</div></div><div style="display: flex"><button data-expect="target:certain" aria-label="Slide" style="flex: 1; height: 5px; border: 0; padding: 0; background: #000"></button></div></section>`;
      engine?.stop();
      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  });

  it.each([
    [
      "a list pulled to the left",
      `<ul style="margin: 0 0 0 -8px; padding: 0; list-style: none">${'<li><a href="/news" style="display: block; height: 30px">News</a></li>'.repeat(3)}</ul>`,
    ],
    [
      "a card with a shape that sticks out",
      '<div style="position: absolute; left: -20px; top: 0; width: 200px; height: 40px"></div><a href="/news" style="display: block; height: 90px">News</a>',
    ],
  ])(
    "fails a small button under a clipping box that holds %s",
    async (_, html) => {
      document.body.innerHTML = `<section style="width: 300px; margin: 40px 8px"><div style="position: relative; overflow: hidden">${html}</div><button data-expect="target:certain" aria-label="Pause" style="display: block; width: 16px; height: 16px; border: 0; padding: 0; background: #000"></button></section>`;
      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("answers the same under every slide of a centered carousel that a transform moves", async () => {
    const slide = `<a href="/summer" style="flex: none; width: 240px; height: 120px; margin-right: 10px; background: #ddd">Summer</a>`;

    for (const left of [30, -220, -470, -720]) {
      document.body.innerHTML = `<section style="width: 300px; margin: 40px 8px"><div style="overflow: hidden"><div style="display: flex; transform: translateX(${left}px)">${slide.repeat(4)}</div></div><button aria-label="Previous" style="display: block; width: 16px; height: 16px; border: 0; padding: 0; background: #000"></button></section>`;
      engine?.stop();
      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  });

  it.each([60, 200])(
    "stays silent about a small button under a marquee of logos %i px wide, wherever they are",
    async (width) => {
      const logo = `<a href="/acme" style="flex: none; width: ${width}px; height: 40px; margin-right: 60px; background: #ddd">Acme</a>`;

      for (const left of [0, -60, -120, -180]) {
        document.body.innerHTML = `<section style="width: 300px; margin: 40px 8px"><div style="overflow: hidden"><div style="display: flex; transform: translateX(${left}px)">${logo.repeat(8)}</div></div><button aria-label="Pause" style="display: block; width: 16px; height: 16px; border: 0; padding: 0; background: #000"></button></section>`;
        engine?.stop();
        engine = await audit("aa", [target]);

        expect(mismatches(engine, "aa")).toStrictEqual([]);
      }
    }
  );

  it.each([
    ["shows less than half of", "180px", "0", 'data-expect="target:certain"'],
    ["hides", "180px", "140px", ""],
  ])(
    "judges a small link over a line that %s a long name (valheim.weirdgloop.org)",
    async (_, width, indent, verdict) => {
      document.body.innerHTML = `<section style="width: 80px; margin: 40px 8px"><a ${verdict} href="/tree" style="display: block; height: 14px; background: #ddd">Tree</a><div style="overflow: hidden; height: 14px"><a href="/user" style="display: block; width: ${width}; height: 14px; margin-left: ${indent}; background: #ccc">Long name</a></div></section>`;
      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("asks about a small arrow in a group beside its combobox, and fails the same arrow beside a plain field (chakra-ui.com)", async () => {
    document.body.innerHTML = `${suggestField('role="combobox" aria-expanded="false"')}${suggestField('type="text"')}`;
    engine = await audit("aa", [target]);

    expect([...engine.issues.values()].map(({ tier }) => tier)).toStrictEqual([
      "review",
      "certain",
    ]);
  });

  it.each([
    ["asks about steppers beside a number field", 'type="number"', "review"],
    [
      "asks about steppers beside a text field that is a spinbutton (react.fluentui.dev)",
      'role="spinbutton" aria-valuenow="1"',
      "review",
    ],
    [
      "asks about steppers beside a text field with a number keyboard (rsuitejs.com)",
      'type="text" inputmode="numeric"',
      "review",
    ],
    [
      "fails steppers beside a number field nobody can type in",
      'type="number" readonly',
      "certain",
    ],
    ["fails small buttons beside a plain text field", 'type="text"', "certain"],
  ])("%s", async (_name, field, tier) => {
    document.body.innerHTML = stepped(field, `data-expect="target:${tier}"`);
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about the two steppers and fails a button that isn't one of them", async () => {
    document.body.innerHTML = stepped(
      'type="number"',
      'data-expect="target:review"',
      '<button data-expect="target:certain" aria-label="Remove" style="width: 24px; height: 16px; border: 0; padding: 0; background: #ddd"></button>'
    );

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "asks about a minus and a plus on both sides of the field",
      `${SMALL("Less", "review")}<input type="number" aria-label="Count" style="${COUNT}">${SMALL("More", "review")}`,
    ],
    [
      "fails remove and save beside a quantity",
      `<input type="number" aria-label="Quantity" style="${COUNT}">${SMALL("Remove", "certain")}${SMALL("Save", "certain")}`,
    ],
    [
      "fails a button that clears a price",
      `<input type="number" aria-label="Price" style="${COUNT}">${SMALL("Clear", "certain")}`,
    ],
  ])("%s", async (_name, row) => {
    document.body.innerHTML = `<div style="display: flex; margin: 40px 8px">${row}</div>`;
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("rechecks spacing once an image between two targets loads", async () => {
    document.body.innerHTML = '<section style="margin: 8px"></section>';
    engine = await audit("aa", [target]);

    const section = document.body.querySelector("section");
    const key = `targets-${server.browser}-${crypto.randomUUID()}`;
    const button =
      '<button style="width: 16px; height: 16px; border: 0; background: #ddd"></button>';

    section?.setAttribute("style", "margin: 8px; display: flex; gap: 2px");

    section?.insertAdjacentHTML(
      "beforeend",
      `${button}<img alt="" src="/__pomitka/hold/${key}">${button}`
    );

    const img = section?.querySelector("img");
    const loaded = new Promise<void>((resolve) => {
      img?.addEventListener("load", () => {
        resolve();
      });
    });
    const certain = (): number =>
      [...(engine?.issues.values() ?? [])].filter(
        (issue) => issue.rule === "target" && issue.tier === "certain"
      ).length;
    const pending = img?.complete === false;

    await engine.flushNow();

    const before = certain();

    await fetch(`/__pomitka/release/${key}`);
    await loaded;
    await engine.flushNow();

    expect([pending, before, certain()]).toStrictEqual([true, 2, 0]);
  });

  it("stays silent about a menu parked above a sticky header at every scroll (ettika.com)", async () => {
    document.body.innerHTML = `
      <header style="position: sticky; top: 0; height: 60px; background: #fff; z-index: 5">
        <div id="menu" style="position: absolute; top: 60px; left: 0; z-index: -1; padding: 20px; transform: translateY(-400px)">${DRAWER_LINKS}</div>
      </header>
      <div style="height: 3000px"></div>
    `;

    scrollTo(0, 0);
    engine = await audit("aa", [target]);

    const menu = document.querySelector<HTMLElement>("#menu");
    const counts: number[] = [];

    for (const top of [0, 1200, 0]) {
      scrollTo(0, top);
      menu?.style.setProperty("color", top === 0 ? "#111" : "#222");
      // eslint-disable-next-line no-await-in-loop
      await engine.flushNow();
      counts.push(engine.issues.size);
    }

    menu?.removeAttribute("style");
    await engine.flushNow();

    expect([...counts, engine.issues.size]).toStrictEqual([0, 0, 0, 2]);
  });

  it("keeps the answer about links in a sticky header that shrinks and slides away on scroll", async () => {
    document.body.innerHTML = `
      <style>#bar a { padding: 8px } #bar.small a { padding: 0 }</style>
      <header style="position: sticky; top: 0; background: #fff"><div id="bar">${DRAWER_LINKS}</div></header>
      <div style="height: 3000px"></div>
    `;

    scrollTo(0, 0);
    engine = await audit("aa", [target]);

    const bar = document.querySelector<HTMLElement>("#bar");
    const counts = [engine.issues.size];

    bar?.classList.add("small");

    for (const hidden of [false, true, false]) {
      scrollTo(0, hidden ? 1200 : 800);

      bar?.style.setProperty(
        "transform",
        hidden ? "translateY(-100%)" : "none"
      );

      // eslint-disable-next-line no-await-in-loop
      await engine.flushNow();
      counts.push(engine.issues.size);
    }

    expect(counts).toStrictEqual([0, 2, 2, 2]);
  });

  it("keeps the answer about links pinned to the side of a header bar that slides away on scroll", async () => {
    document.body.innerHTML = `
      <header style="position: sticky; top: 0"><div id="bar" style="position: relative; height: 50px; background: #fff"><div style="position: absolute; top: 8px; right: 10px">${DRAWER_LINKS}</div></div></header>
      <div style="height: 3000px"></div>
    `;

    scrollTo(0, 0);
    engine = await audit("aa", [target]);

    const bar = document.querySelector<HTMLElement>("#bar");
    const counts = [engine.issues.size];

    for (const top of [800, 0]) {
      scrollTo(0, top);
      bar?.style.setProperty("transform", `translateY(${-top / 8}px)`);
      // eslint-disable-next-line no-await-in-loop
      await engine.flushNow();
      counts.push(engine.issues.size);
    }

    expect(counts).toStrictEqual([2, 2, 2]);
  });

  it("drops the links of a menu in a sticky header once it closes on a scrolled page", async () => {
    document.body.innerHTML = `
      <header style="position: sticky; top: 0; height: 60px; background: #fff; z-index: 5">
        <div id="menu" style="position: absolute; top: 60px; left: 0; z-index: -1; padding: 20px">${DRAWER_LINKS}</div>
      </header>
      <div style="height: 3000px"></div>
    `;

    scrollTo(0, 0);
    engine = await audit("aa", [target]);

    const menu = document.querySelector<HTMLElement>("#menu");
    const counts = [engine.issues.size];

    for (const top of [800, 0]) {
      scrollTo(0, top);
      menu?.style.setProperty("transform", `translateY(${top - 1200}px)`);
      // eslint-disable-next-line no-await-in-loop
      await engine.flushNow();
      counts.push(engine.issues.size);
    }

    expect(counts).toStrictEqual([2, 0, 0]);
  });

  it("asks about two close buttons when a layer covers the edge between them", async () => {
    document.body.innerHTML = `
      <style>button { width: 20px; height: 20px; padding: 0; border: 0; background: #888 }</style>
      <div style="display: flex; gap: 3px; position: relative; margin: 20px">
        <button data-expect="target:review" aria-label="One"></button><button data-expect="target:review" aria-label="Two"></button>
        <i style="position: absolute; left: 16px; width: 5px; height: 20px; background: #fff"></i>
      </div>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("stays silent about links below a locked app that shows a cookie note", async () => {
    document.body.innerHTML = `
      <style>body { overflow: hidden; height: 100vh; margin: 0 }</style>
      <div style="position: fixed; inset: 0">
        <button style="width: 80px; height: 40px">Open</button>
        <div role="dialog" aria-label="Cookies" style="position: absolute; right: 10px; bottom: 10px"><button style="width: 80px; height: 40px">Accept</button></div>
      </div>
      <div style="position: absolute; bottom: 0; transform: translateY(100%)">${DRAWER_LINKS}</div>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("decides crowded targets below the fold and under a sticky bar the same at every scroll", async () => {
    const pair = `<button style="width: 16px; height: 16px; border: 0; background: #ddd"></button>`;

    document.body.innerHTML = `
      <header style="position: sticky; top: 0; height: 40px; background: #000; z-index: 5"></header>
      <div style="height: 3000px"></div>
      <section id="low" style="display: flex; gap: 2px; margin: 8px">${pair}${pair}</section>
      <div style="height: 2000px"></div>
    `;

    scrollTo(0, 0);
    engine = await audit("aa", [target]);

    const tiers = (): string[] =>
      [...(engine?.issues.values() ?? [])]
        .map((issue) => `${issue.el.parentElement?.id}:${issue.tier}`)
        .toSorted();

    await engine.flushNow();

    const top = tiers();

    document.querySelector("#low")?.scrollIntoView();
    await engine.flushNow();

    const low = tiers();

    scrollTo(0, 0);
    await engine.flushNow();

    expect([top, low, tiers()]).toStrictEqual([
      ["low:certain", "low:certain"],
      ["low:certain", "low:certain"],
      ["low:certain", "low:certain"],
    ]);
  });

  it("never measures a sticky bar's icon link against content scrolled under it when the check starts scrolled", async () => {
    const icon = "width: 16px; height: 16px; display: block; background: #ddd";

    document.body.innerHTML = `
      <header style="position: sticky; top: 0; height: 32px; display: flex; justify-content: flex-end; align-items: flex-end; padding: 0 8px; background: #fff; z-index: 5">
        <a id="theme" href="/settings/theme" aria-label="Theme" style="${icon}"></a>
      </header>
      <div style="height: 1200px"></div>
      <div style="display: flex; justify-content: flex-end; padding: 0 8px">
        <a id="edit" href="/edit" aria-label="Edit this page" style="${icon}"></a>
      </div>
      <div style="height: 3000px"></div>
    `;

    const edit = document.querySelector("#edit");

    scrollTo(0, (edit?.getBoundingClientRect().top ?? 0) - 34);
    engine = await audit("aa", [target]);

    const ids = (): string[] =>
      [...(engine?.issues.values() ?? [])]
        .map((issue) => `${issue.el.id}:${issue.tier}`)
        .toSorted();

    await engine.flushNow();

    const under = ids();

    scrollTo(0, 0);
    await engine.flushNow();

    expect([under, ids()]).toStrictEqual([[], []]);
  });

  it.each(SCROLLED_ROWS)(
    "judges every swatch in %s the same at each end and back",
    async (_name, html) => {
      document.body.innerHTML = html;

      engine = await audit("aa", [target]);

      const at = async (to: number): Promise<string[]> => {
        for (const row of document.querySelectorAll('[id^="row"]')) {
          row.scrollTo(to, to);
        }

        engine?.rescan();
        await engine?.flushNow();

        return engine ? mismatches(engine, "aa") : ["no engine"];
      };

      expect([
        await at(0),
        await at(100_000),
        await at(-100_000),
        await at(0),
      ]).toStrictEqual([[], [], [], []]);
    }
  );

  it("judges swatches a page with hidden horizontal overflow lets a row scroll to", async () => {
    document.body.innerHTML = `<section id="row" style="display: flex; gap: 4px; overflow-x: auto">${SWATCH.repeat(40)}</section>`;
    document.body.style.overflowX = "hidden";

    engine = await audit("aa", [target]);

    const found = mismatches(engine, "aa");

    document.body.style.overflowX = "";

    expect(found).toStrictEqual([]);
  });

  it.each([
    [
      "beside a page whose body hides its overflow",
      "body { overflow-x: hidden }",
      "top: 0; right: -300px",
    ],
    [
      "beside a page whose root hides its overflow",
      "html { overflow-x: hidden }",
      "top: 0; right: -300px",
    ],
    [
      "below an app shell that never scrolls",
      "html, body { height: 100%; overflow: hidden }",
      "top: 100%; left: 0",
    ],
  ])("skips a closed drawer parked %s", async (_name, css, place) => {
    document.body.innerHTML = `
      <style>${css}</style>
      <nav style="position: absolute; ${place}; width: 300px">${DRAWER_LINKS}</nav>
      <p>Page</p>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["skips", "under a wide scrollbar", "100%", "", ""],
    [
      "judges",
      "beside a wide scrollbar",
      "calc(100% - 60px)",
      "target:certain",
      "",
    ],
    [
      "skips",
      "under a wide scrollbar on a page that hides unknown elements",
      "100%",
      "",
      ":not(:defined) { display: none } ::-webkit-scrollbar { width: 44px }",
    ],
    [
      "skips",
      "under a wide scrollbar on a page whose root holds its fixed boxes",
      "100%",
      "",
      "html { contain: layout } ::-webkit-scrollbar { width: 48px }",
    ],
  ])("%s fixed links %s", async (_verb, _place, left, expected, css) => {
    document.body.innerHTML = `
      <style>::-webkit-scrollbar { width: 40px } body { height: 3000px } ${css}</style>
      <nav style="position: fixed; top: 0; left: ${left}">
        ${DRAWER_LINKS.replaceAll("<a ", `<a data-expect="${expected}" `)}
      </nav>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about a footer link when a small header icon that may be covered goes to the same page (lafeemaraboutee.fr)", async () => {
    document.body.innerHTML = `
      <header style="position: relative; height: 60px">
        <a href="/Alpha" aria-label="Alpha" style="display: block; width: 20px; height: 20px"></a>
        <div style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.1)"></div>
      </header>
      <main style="padding-top: 100px">${DRAWER_LINKS.replaceAll("<a ", '<a data-expect="target:certain" ').replace('"target:certain" href="/Alpha"', '"target:review" href="/Alpha"')}</main>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps one answer for a footer link while the header with the same link slides away (magnumphotos.com)", async () => {
    document.body.innerHTML = `
      <style>
        header { position: fixed; top: 0; left: 0; right: 0; height: 60px }
        header a { display: block; width: 90px; height: 40px }
        .away { transform: translateY(-100%) }
      </style>
      <header><a href="/Alpha">Shop</a></header>
      <main style="padding-top: 100px">${DRAWER_LINKS.replace('href="/Beta"', 'href="/Beta" data-expect="target:certain"')}</main>
    `;

    engine = await audit("aa", [target]);

    const shown = mismatches(engine, "aa");

    document.querySelector("header")?.classList.add("away");
    await engine.flushNow();

    expect([shown, mismatches(engine, "aa")]).toStrictEqual([[], []]);
  });

  it("keeps one answer for a footer link while a carousel moves the slide with a larger copy of it in and out (doppelganger.it)", async () => {
    document.body.innerHTML = `
      <style>
        .frame { overflow: hidden; width: 300px }
        .track { display: flex; transform: translateX(0) }
        .track a { flex: none; width: 300px; height: 80px }
        .on { transform: translateX(-300px) }
        .bar { position: fixed; bottom: 0; left: 0; width: 200px; height: 60px; background: #fff; z-index: 9 }
      </style>
      <div class="bar"></div>
      <div class="frame"><div class="track"><a href="/Alpha">Cards</a><a href="/Gamma">Shoes</a></div></div>
      <main style="padding-top: 100px">${DRAWER_LINKS.replaceAll("<a ", '<a data-expect="target:certain" ').replace('"target:certain" href="/Alpha"', '"target:review" href="/Alpha"')}</main>
    `;

    engine = await audit("aa", [target]);

    const shown = mismatches(engine, "aa");

    document.querySelector(".track")?.classList.add("on");
    await engine.flushNow();

    expect([shown, mismatches(engine, "aa")]).toStrictEqual([[], []]);
  });

  it.each([
    ["opacity", "opacity: 0", ""],
    ["opacity and visibility", "opacity: 0; visibility: hidden", ""],
    ["opacity and dots as tabs", "opacity: 0", 'role="tabpanel"'],
  ])(
    "keeps one answer for a small link while a slider fades a larger copy of it in and out with %s (myfaba.it)",
    async (_, off, role) => {
      document.body.innerHTML = `
        <style>
          .slide { float: left; position: relative; width: 300px; height: 80px; ${off} }
          .slide + .slide { left: -300px; height: 40px }
          .slide a { display: block; height: 100% }
          .track .on { opacity: 1; visibility: visible }
        </style>
        <div class="track" style="width: 600px; height: 80px"><div class="slide on" ${role}><a href="/Alpha">Cards</a></div><div class="slide" ${role}><a href="/Gamma">Shoes</a></div></div>
        <main style="padding-top: 100px">${DRAWER_LINKS.replaceAll("<a ", '<a data-expect="target:certain" ').replace('"target:certain" href="/Alpha"', '"target:review" href="/Alpha"')}</main>
      `;

      engine = await audit("aa", [target]);

      const shown = mismatches(engine, "aa");

      for (const slide of document.querySelectorAll(".slide")) {
        slide.classList.toggle("on");
      }

      await engine.flushNow();

      expect([shown, mismatches(engine, "aa")]).toStrictEqual([[], []]);
    }
  );

  it.each([
    [
      "a hover link to the same page lies over",
      '<a class="box over" href="/Alpha">Open</a>',
    ],
    [
      "hover actions lie over",
      '<div class="over box"><a href="/save">Save</a></div>',
    ],
    [
      "a badge with a link lies over",
      '<a class="box" href="/sale" style="opacity: 0.9; pointer-events: none">Sale</a>',
    ],
    [
      "has a price badge in its corner (armaf.com)",
      '<span style="position: absolute; top: 8px; left: 8px; width: 70px; height: 20px; background: #fff">Save $6.75</span>',
    ],
  ])("passes a small link whose larger copy %s", async (_, over) => {
    document.body.innerHTML = `
      <style>
        .card { position: relative; width: 300px; height: 80px }
        .box { position: absolute; inset: 0 }
        .over { opacity: 0; pointer-events: none }
      </style>
      <div class="card"><a class="box" href="/Alpha">Cards</a>${over}</div>
      <main style="padding-top: 100px">${DRAWER_LINKS.replace('href="/Beta"', 'href="/Beta" data-expect="target:certain"')}</main>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "in a clear header that sticks over the banner (convertiblecenter.fr)",
      `<div style="position: sticky; top: 0; z-index: 10"><nav style="position: relative; z-index: 10"><a href="/stock" style="display: block; width: 120px; height: 30px">In stock</a></nav></div>`,
    ],
    [
      "that itself sticks over the banner",
      `<a href="/stock" style="display: block; position: sticky; top: 0; z-index: 10; width: 120px; height: 30px">In stock</a>`,
    ],
  ])(
    "gives one answer at every scroll to a small link with a large copy %s",
    async (_, copy) => {
      document.body.innerHTML = `
        <style>body { margin: 0 }</style>
        <div style="height: 40px">Free delivery</div>
        ${copy}
        <section style="position: relative; height: 300px; margin-top: -30px; background: #eee"></section>
        <div style="height: 2000px"></div>
        <footer><a href="/stock" style="display: block; width: 60px; height: 14px">In stock</a><a href="/about" data-expect="target:certain" style="display: block; width: 60px; height: 14px">About</a></footer>
      `;

      engine = await audit("aa", [target]);

      for (const top of [0, 20, 600, 2400, 0]) {
        window.scrollTo({ behavior: "instant", top });
        await engine.flushNow();

        expect.soft(mismatches(engine, "aa")).toStrictEqual([]);
      }
    }
  );

  it("fails a row of unnamed slider dots that all go to #, and asks about a pair (coolutils.com)", async () => {
    const row = `display: flex; gap: 8px; margin: 0 0 60px; padding: 0; list-style: none`;

    document.body.innerHTML = `
      <p><a href="#" style="display: block; width: 300px; height: 36px">Smart auto settings</a></p>
      <div style="${row}">${dot("certain").repeat(4)}</div>
      <ul style="${row}">${`<li>${dot("certain")}</li>`.repeat(4)}</ul>
      <div style="${row}">${dot("review").repeat(2)}</div>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "a plate leaves only a strip of its larger copy",
      '<div style="position: relative; width: 300px; height: 80px"><a href="/Alpha" style="position: absolute; inset: 0">Cards</a><span style="position: absolute; inset: 0 30px 0 0; background: #fff">New season</span></div>',
    ],
    [
      "its larger copy shows past the plate only where the box cuts it",
      '<div style="position: relative; width: 300px; height: 80px; overflow: hidden"><a href="/Alpha" style="display: block; width: 300px; height: 140px">Cards</a><span style="position: absolute; inset: 0; background: #fff">New season</span></div>',
    ],
    [
      "its larger copy shows past the plate only beside the window",
      '<div style="position: relative; height: 80px"><a href="/Alpha" style="position: absolute; inset: 0 -60px">Cards</a><span style="position: absolute; inset: 0; background: #fff">New season</span></div>',
    ],
    ...[
      "contain: paint",
      "content-visibility: auto",
      "clip-path: inset(0)",
    ].map((crop) => [
      `its larger copy has its center past a box with ${crop}`,
      `<div style="position: relative; width: 300px; height: 80px; ${crop}"><a href="/Alpha" style="display: block; width: 300px; height: 240px">Cards</a><span style="position: absolute; inset: 0; background: #fff">New season</span></div>`,
    ]),
  ])("asks about a small link when %s", async (_, card) => {
    document.body.innerHTML = `
      <style>body { margin: 0; overflow-x: hidden }</style>
      ${card}
      <main style="padding-top: 100px">${DRAWER_LINKS.replaceAll("<a ", '<a data-expect="target:certain" ').replace('"target:certain" href="/Alpha"', '"target:review" href="/Alpha"')}</main>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("fails small links whose larger copies wait in closed menus, also in a form with a field named children", async () => {
    document.body.innerHTML = `
      <style>.menu a { position: absolute; top: 0; left: 0; width: 300px; height: 80px; opacity: 0 }</style>
      <form class="menu"><input name="children" type="hidden"><a href="/Alpha">Cards</a><a href="/Beta">Shoes</a></form>
      <div class="menu"><a href="/Alpha">Cards</a><a href="/Beta">Shoes</a></div>
      <main style="padding-top: 100px">${DRAWER_LINKS.replaceAll("<a ", '<a data-expect="target:certain" ')}</main>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("checks links around a moved form whose field is named children (bed-and-breakfast.it)", async () => {
    document.body.innerHTML = `
      <div style="overflow: hidden; width: 300px"><form style="display: flex; transform: translateX(0)">
        <a href="/Alpha" style="flex: none; width: 300px; height: 80px">Cards</a><input name="children" aria-label="Children" style="flex: none; width: 300px; height: 80px">
      </form></div>
      <main style="padding-top: 100px">${DRAWER_LINKS.replace('href="/Beta"', 'href="/Beta" data-expect="target:certain"')}</main>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["", ""],
    [
      'data-expect="target:review"',
      '<p style="position: absolute; inset: 0; margin: 0; background: #eee">Ad</p>',
    ],
  ])(
    "compares a small title with the photo link behind it when the photo sits at z-index -1 (radio5.com.pl)",
    async (expected, over) => {
      document.body.innerHTML = `
        <div style="position: relative; width: 400px; height: 286px">
          <a href="/one" aria-label="One"><div style="position: relative; z-index: 0; height: 286px"><div style="position: absolute; z-index: -1; inset: 0; background: teal"></div></div></a>${over}
          <div style="position: absolute; bottom: 0; left: 0; padding: 10px; font: 12px/14px Arial">
            <a href="/one" ${expected} style="display: block; color: #fff">One</a>
            <a href="/two" data-expect="target:certain" style="display: block; color: #fff">Two</a>
          </div>
        </div>`;

      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("fails crowded links whose boxes overlap by a pixel or two and asks when the middle is hidden (landroverusa.com)", async () => {
    document.body.innerHTML = `
      <style>ul { position: relative; margin: 20px 0 60px; padding: 0; list-style: none } li a { display: block; width: 90px; height: 16px; font: 14px/16px Arial }</style>
      <ul>${["Alpha", "Beta", "Gamma"].map((name) => tightRow(name, "certain")).join("")}</ul>
      <ul>${tightRow("Delta", "review")}${tightRow("Kappa", "review")}<i style="position: absolute; inset: 2px auto auto 0; width: 100px; height: 24px; background: #eee"></i></ul>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("passes a small title beside a photo with the same link on one slide", async () => {
    document.body.innerHTML = `
      <div style="overflow: hidden; width: 200px"><div style="display: flex; transform: translateX(0)">${productCard("Alpha")}${productCard("Beta").replaceAll("data-expect", "data-later")}</div></div>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("fails a footer link whose larger copy sits in a closed drawer inside a moved page", async () => {
    document.body.innerHTML = `
      <style>
        .shell { overflow-x: hidden }
        .page { position: relative; transform: translateX(0) }
        nav { position: absolute; top: 0; left: -300px; width: 300px }
        nav a { display: block; height: 80px }
      </style>
      <div class="shell"><div class="page"><nav><a href="/Alpha">Cards</a></nav>
      <main style="padding-top: 100px">${DRAWER_LINKS.replaceAll("<a ", '<a data-expect="target:certain" ')}</main></div></div>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("fails a footer link whose larger copy sits in a closed drawer beside the page", async () => {
    document.body.innerHTML = `
      <style>
        .page { position: relative; overflow-x: hidden }
        nav { position: absolute; top: 0; left: 0; width: 300px; transform: translateX(-100%) }
        nav a { display: block; height: 80px }
      </style>
      <div class="page"><nav><a href="/Alpha">Cards</a></nav>
      <main style="padding-top: 100px">${DRAWER_LINKS.replaceAll("<a ", '<a data-expect="target:certain" ')}</main></div>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["keeps one answer for", "on scroll (illvet.se)", 200, []],
    ["fails", "without a scroll", 0, ["certain"]],
  ])(
    "%s a small link when a pinned header folds the menu with the same link %s",
    async (_verdict, _when, y, want) => {
      document.body.innerHTML = `
        <style>
          header { position: sticky; top: 0; height: 60px; background: #fff }
          header a { display: block; width: 90px; height: 40px }
          .folded nav { opacity: 0 }
        </style>
        <header><nav><a href="/Alpha">Shop</a></nav></header>
        <main style="padding: 100px 0 3000px">${DRAWER_LINKS}</main>
      `;

      engine = await audit("aa", [target]);

      const small = document.querySelector('main a[href="/Alpha"]');
      const tiers = (): string[] =>
        [...(engine?.issues.values() ?? [])]
          .filter(({ el }) => el === small)
          .map(({ tier }) => tier);

      const shown = tiers();

      window.scrollTo(0, y);
      document.querySelector("header")?.classList.add("folded");
      await engine.flushNow();

      expect([shown, tiers()]).toStrictEqual([[], want]);
    }
  );

  it.each([
    [
      "keeps one answer for a small link when a header becomes fixed as it folds",
      "header.folded { position: fixed; top: 0; left: 0; right: 0 } .folded nav { opacity: 0 }",
      [],
      [],
    ],
    [
      "keeps one answer for a small link when a header squeezes the row with the same link to nothing (ad-magazin.de)",
      "header { position: sticky; top: 0 } .folded nav { height: 0; overflow: hidden }",
      [],
      [],
    ],
    [
      "keeps a small link a question when a header folds a partly covered link (valkexclusief.nl)",
      "header.folded { position: fixed; top: 0; left: 0; right: 0 } .folded nav { display: none } .ad { position: absolute; top: 0; left: 40px; width: 80px; height: 60px; z-index: 2; background: #fff }",
      ["review"],
      ["review"],
    ],
    [
      "fails a small link after a banner at the bottom with the same link goes away",
      "header { position: fixed; bottom: 0; left: 0 } .folded nav { display: none }",
      [],
      ["certain"],
    ],
  ])("%s", async (_name, css, before, after) => {
    document.body.innerHTML = `
      <style>header { height: 60px } header a { display: block; width: 90px; height: 40px } ${css}</style>
      <div class="ad"></div>
      <header><nav><a href="/Alpha">Shop</a></nav></header>
      <main style="padding: 100px 0 3000px">${DRAWER_LINKS}</main>
    `;

    engine = await audit("aa", [target]);

    const small = document.querySelector('main a[href="/Alpha"]');
    const tiers = (): string[] =>
      [...(engine?.issues.values() ?? [])]
        .filter(({ el }) => el === small)
        .map(({ tier }) => tier);
    const shown = tiers();

    window.scrollTo(0, 200);
    document.querySelector("header")?.classList.add("folded");
    await engine.flushNow();

    expect([shown, tiers()]).toStrictEqual([before, after]);
  });

  it.each([
    ["sticky", "header { position: sticky; top: 0 }"],
    [
      "fixed only while scrolled",
      ".stuck { position: fixed; top: 0; left: 0; right: 0 }",
    ],
  ])(
    "keeps failing a small link after someone closes the open menu at the top and scrolls, header %s",
    async (_name, css) => {
      document.body.innerHTML = `
      <style>
        ${css}
        header { height: 60px; background: #fff }
        header a { display: block; width: 90px; height: 40px }
        .folded nav { opacity: 0 }
      </style>
      <header><nav><a href="/Alpha">Shop</a></nav></header>
      <main style="padding: 300px 0 3000px">${DRAWER_LINKS}</main>
    `;

      engine = await audit("aa", [target]);

      const small = document.querySelector('main a[href="/Alpha"]');
      const failed = (): boolean =>
        [...(engine?.issues.values() ?? [])].some(({ el }) => el === small);
      const seen = [failed()];

      document.querySelector("header")?.classList.add("folded");
      await engine.flushNow();
      seen.push(failed());

      for (const y of [200, 0, 200]) {
        window.scrollTo(0, y);
        document.querySelector("header")?.classList.toggle("stuck", y > 0);
        document.querySelector("main")?.append(document.createElement("a"));
        await engine.flushNow();
        seen.push(failed());
      }

      expect(seen).toStrictEqual([false, true, true, true, true]);
    }
  );

  it.each([
    ["asks about", "shrinks to nothing", "header { height: 0 }", ["review"]],
    ["keeps passing", "keeps its height", "", []],
  ])(
    "%s a small link when a pinned header hides the same link and %s, also after both get a new address",
    async (_verdict, _how, css, want) => {
      document.body.innerHTML = `
        <style>
          header { position: fixed; top: 0; left: 0; right: 0; height: 60px }
          header a { display: block; width: 90px; height: 40px }
        </style>
        <header><nav><a href="/Alpha">Shop</a></nav></header>
        <main style="padding: 100px 0 3000px">${DRAWER_LINKS}</main>
      `;

      engine = await audit("aa", [target]);

      const small = document.querySelector('main a[href="/Alpha"]');
      const tiers = (): string[] =>
        [...(engine?.issues.values() ?? [])]
          .filter(({ el }) => el === small)
          .map(({ tier }) => tier);
      const seen = [tiers()];

      window.scrollTo(0, 200);

      document
        .querySelector("header")
        ?.insertAdjacentHTML(
          "beforebegin",
          `<style>nav { visibility: hidden } ${css}</style>`
        );

      await engine.flushNow();
      seen.push(tiers());

      for (const link of document.querySelectorAll('a[href="/Alpha"]')) {
        link.setAttribute("href", "/Alpha?next=2");
      }

      small?.parentElement?.append(document.createElement("a"));
      await engine.flushNow();
      seen.push(tiers());

      expect(seen).toStrictEqual([[], want, want]);
    }
  );

  it.each([
    [
      "link to another address (gqitalia.it)",
      '<a href="/shop?from=nav">Shop</a>',
      '<a href="/shop">Shop</a>',
    ],
    [
      "button",
      "<button>Shop</button>",
      '<button style="padding: 0; border: 0; font: 12px/14px sans-serif">Shop</button>',
    ],
  ])(
    "keeps asking about a small control when a pinned header folds a large %s with the same name",
    async (_name, large, little) => {
      document.body.innerHTML = `
        <style>
          header { position: fixed; top: 0; left: 0; right: 0; height: 60px; background: #fff }
          header a, header button { display: block; width: 90px; height: 40px }
          header.folded { height: 0 }
          .folded nav { visibility: hidden; opacity: 0 }
          main a { font: 12px/14px sans-serif }
          main div { display: flex; flex-direction: column; align-items: flex-start }
        </style>
        <header><nav>${large}</nav></header>
        <main style="padding: 100px 0 3000px"><div>${little}<button style="height: 14px; padding: 0; border: 0; font: 12px/14px sans-serif">Help</button></div></main>
      `;

      engine = await audit("aa", [target]);

      const small = document.querySelector("main div > *");
      const tiers = (): string[] =>
        [...(engine?.issues.values() ?? [])]
          .filter(({ el }) => el === small)
          .map(({ tier }) => tier);
      const seen = [tiers()];

      window.scrollTo(0, 200);
      document.querySelector("header")?.classList.add("folded");
      await engine.flushNow();
      seen.push(tiers());

      small?.replaceChildren("Cart");
      await engine.flushNow();
      seen.push(tiers());

      expect(seen).toStrictEqual([["review"], ["review"], ["certain"]]);
    }
  );

  it("gives two copies of a small link one answer after the menu closes at the top and the page scrolls", async () => {
    document.body.innerHTML = `
      <style>
        header { position: sticky; top: 0; height: 60px; background: #fff }
        header a { display: block; width: 90px; height: 40px }
        .folded nav { opacity: 0 }
      </style>
      <header><nav><a href="/Alpha">Shop</a></nav></header>
      <main style="padding: 100px 0 3000px">${DRAWER_LINKS}</main>
      <footer style="padding-bottom: 3000px">${DRAWER_LINKS}</footer>
    `;

    engine = await audit("aa", [target]);
    document.querySelector("header")?.classList.add("folded");

    await expect
      .poll(() =>
        [...(engine?.issues.values() ?? [])].some(({ el }) =>
          el.matches('main a[href="/Alpha"]')
        )
      )
      .toBe(true);

    window.scrollTo(0, 2800);
    await engine.flushNow();

    const small = [
      ...document.querySelectorAll(
        'main a[href="/Alpha"], footer a[href="/Alpha"]'
      ),
    ];
    const failed = new Set([...engine.issues.values()].map(({ el }) => el));

    expect(small.map((el) => failed.has(el))).toStrictEqual([true, true]);
  });

  it("fails a small link again after someone closes a menu that held the same link", async () => {
    document.body.innerHTML = `
      <style>
        header { position: sticky; top: 0; min-height: 60px; background: #fff }
        header a { display: block; width: 90px; height: 40px }
        nav { display: none }
        .open nav { display: block }
      </style>
      <header><nav><a href="/Alpha">Shop</a></nav></header>
      <main style="padding: 100px 0 3000px">${DRAWER_LINKS}</main>
    `;

    engine = await audit("aa", [target]);

    const header = document.querySelector("header");
    const small = document.querySelector('main a[href="/Alpha"]');
    const failed = (): boolean =>
      [...(engine?.issues.values() ?? [])].some(({ el }) => el === small);

    const seen = [failed()];

    header?.classList.add("open");
    await engine.flushNow();
    seen.push(failed());

    window.scrollTo(0, 200);
    header?.classList.remove("open");
    await engine.flushNow();
    seen.push(failed());

    expect(seen).toStrictEqual([true, false, true]);
  });

  it("fails cramped links under the scrim of a closed menu at every scroll position (mobiel.nl)", async () => {
    document.body.innerHTML = `
      <style>.menu::after { content: ""; position: fixed; inset: 0; z-index: 20; background: #000; opacity: 0; pointer-events: none; transition: opacity 400ms }</style>
      <div class="menu" style="position: relative; width: 48px; height: 32px"></div>
      <main style="padding: 100px 0 3000px">${DRAWER_LINKS}</main>
    `;

    const seen: string[][] = [];

    for (const top of [0, 800, 0]) {
      window.scrollTo(0, top);

      const running = await audit("aa", [target]);

      seen.push([...running.issues.values()].map(({ tier }) => tier));
      running.stop();
    }

    expect(seen).toStrictEqual([
      ["certain", "certain"],
      ["certain", "certain"],
      ["certain", "certain"],
    ]);
  });

  const FOLDS = ["display: none", "height: 0; overflow: hidden"];

  const foldAt = async (
    css: string,
    top: number
  ): Promise<{ failed: () => boolean; running: Engine }> => {
    document.body.innerHTML = `
      <style>
        header { position: fixed; top: 0; left: 0; right: 0; height: 60px; background: #fff }
        header a { display: block; width: 90px; height: 40px }
        .closed nav { ${css} }
      </style>
      <header><nav><a href="/Alpha">Shop</a></nav></header>
      <main style="padding: 100px 0 3000px">${DRAWER_LINKS}</main>
    `;

    const running = await audit("aa", [target]);
    const small = document.querySelector('main a[href="/Alpha"]');

    engine = running;
    window.scrollTo(0, top);
    document.querySelector("header")?.classList.add("closed");
    await running.flushNow();

    return {
      failed: () => [...running.issues.values()].some(({ el }) => el === small),
      running,
    };
  };

  it.each(FOLDS)(
    "fails a small link once the page rests at the top and the menu that was open there stays closed with %s",
    async (css) => {
      const { failed, running } = await foldAt(css, 500);
      const seen = [failed()];

      window.scrollTo(0, 0);
      document.querySelector("main")?.append(document.createElement("a"));
      await running.flushNow();
      seen.push(failed());

      expect(seen).toStrictEqual([false, false]);

      await expect.poll(failed, { timeout: 6000 }).toBe(true);
    }
  );

  it.each(FOLDS)(
    "keeps one answer for a small link when the header opens again late at the top, folded with %s",
    async (css) => {
      const { failed, running } = await foldAt(css, 500);

      window.scrollTo(0, 0);
      document.querySelector("main")?.append(document.createElement("a"));
      await running.flushNow();

      const seen = [failed()];

      document.querySelector("header")?.classList.remove("closed");
      await running.flushNow();
      seen.push(failed());

      expect(seen).toStrictEqual([false, false]);
    }
  );

  it.each([
    [
      "a skip link to the same page waits above the screen",
      '<a href="/Alpha" style="position: fixed; top: -100px; left: 0; width: 90px; height: 40px">Shop</a><a href="/Beta" style="position: fixed; top: -100px; left: 100px; width: 90px; height: 40px">Sale</a>',
    ],
    [
      "a closed drawer above the screen holds the same cramped links",
      `<nav style="position: fixed; top: 0; left: 0; right: 0; transform: translateY(-100%)">${DRAWER_LINKS}</nav>`,
    ],
  ])("fails cramped links while %s", async (_name, above) => {
    document.body.innerHTML = `${above}
      <main style="padding-top: 100px">${DRAWER_LINKS.replaceAll("<a ", '<a data-expect="target:certain" ')}</main>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["fills its own column", 2000, "", "target:review"],
    ["has no room of its own", 0, "", "target:certain"],
    [
      "keeps them in a closed box",
      2000,
      "height: 0; overflow: hidden",
      "target:certain",
    ],
  ])(
    "judges cramped links while a tall pinned list of the same links %s",
    async (_name, room, list, wanted) => {
      document.body.innerHTML = columnOf(room, list).replaceAll(
        'data-expect=""',
        `data-expect="${wanted}"`
      );

      document.querySelector("aside")?.classList.add("stuck");
      window.scrollTo(0, 600);
      engine = await audit("aa", [target]);

      const found = mismatches(engine, "aa");

      window.scrollTo(0, 0);

      expect(found).toStrictEqual([]);
    }
  );

  it("keeps cramped links quiet while a script pins the list of the same links (recipe.rakuten.co.jp)", async () => {
    document.body.innerHTML = columnOf(2000, "");
    engine = await audit("aa", [target]);

    const seen = [mismatches(engine, "aa")];

    for (const top of [600, 1800]) {
      window.scrollTo(0, top);
      document.querySelector("aside")?.classList.toggle("stuck", top === 600);
      await engine.flushNow();
      seen.push(mismatches(engine, "aa"));
    }

    window.scrollTo(0, 0);

    expect(seen).toStrictEqual([[], [], []]);
  });

  it("skips native checkboxes on a page whose root is a flex box", async () => {
    const root = document.documentElement;

    root.style.display = "flex";

    document.body.innerHTML = `
      <input type="checkbox" aria-label="Alpha" style="font-size: 17px"><input type="checkbox" aria-label="Beta" style="font-size: 17px">
    `;

    engine = await audit("aa", [target]);

    const found = mismatches(engine, "aa");

    root.style.display = "";

    expect(found).toStrictEqual([]);
  });

  it("keeps judging links far down a page while its root is locked", async () => {
    const root = document.documentElement;

    document.body.innerHTML = `
      <div style="position: absolute; top: 0; left: 0">
        <div style="height: 3000px"></div>
        ${DRAWER_LINKS.replaceAll("<a ", '<a data-expect="target:certain" ')}
      </div>
    `;

    root.style.overflow = "hidden";
    engine = await audit("aa", [target]);

    const found = mismatches(engine, "aa");

    root.style.overflow = "";

    expect(found).toStrictEqual([]);
  });

  it("skips links slotted into a closed box of a shadow root", async () => {
    document.body.innerHTML = `<div id="host">${DRAWER_LINKS}</div>`;

    const root = document
      .querySelector("#host")
      ?.attachShadow({ mode: "open" });

    if (root) {
      root.innerHTML =
        '<div style="height: 0; overflow: hidden"><slot></slot></div>';
    }

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges swatches at the bottom of a page whose root always shows its scrollbar, scrolled down", async () => {
    const root = document.documentElement;

    root.style.overflowY = "scroll";

    document.body.innerHTML = `
      <div style="height: 3000px"></div>
      <section style="display: flex; gap: 2px; margin: 8px">${SWATCH.repeat(2)}</section>
    `;

    scrollTo(0, 100_000);
    engine = await audit("aa", [target]);

    const found = mismatches(engine, "aa");

    scrollTo(0, 0);
    root.style.overflowY = "";

    expect(found).toStrictEqual([]);
  });

  it("never makes a button over a scrolling row certain by the chips that scroll past it", async () => {
    document.body.innerHTML = `
      <div style="position: relative; width: 200px; margin: 8px">
        <section id="row" style="display: flex; gap: 14px; height: 40px; overflow-x: auto">${SPARE.repeat(12)}</section>
        <button id="next" aria-label="Next" style="position: absolute; right: 0; top: 18px; width: 16px; height: 16px; border: 0; background: #ddd"></button>
      </div>
    `;

    engine = await audit("aa", [target]);

    const at = async (to: number): Promise<string[]> => {
      document.querySelector("#row")?.scrollTo(to, 0);
      engine?.rescan();
      await engine?.flushNow();

      return [...(engine?.issues.values() ?? [])]
        .filter((issue) => issue.el.id === "next" || issue.tier === "certain")
        .map((issue) => `${issue.el.id || "chip"}:${issue.tier}`);
    };

    expect([await at(0), await at(100_000), await at(0)]).toStrictEqual([
      ["next:review"],
      ["next:review"],
      ["next:review"],
    ]);
  });

  it.each(["zoom: 0.5", "transform: scale(0.5)", "html zoom"])(
    "skips a button clipped off a scaled box under %s",
    async (scaled) => {
      const button =
        "position: absolute; top: 0; width: 16px; height: 16px; border: 0; background: #ddd";
      const root = document.documentElement;

      root.style.zoom = scaled === "html zoom" ? "0.5" : "";

      document.body.innerHTML = `
        <div style="${scaled === "html zoom" ? "" : scaled}">
          <section style="width: 100px; height: 40px; overflow: hidden; position: relative">
            <button style="${button}; left: 84px"></button><button style="${button}; left: 110px"></button>
          </section>
        </div>
      `;

      engine = await audit("aa", [target]);

      const found = mismatches(engine, "aa");

      root.style.zoom = "";

      expect(found).toStrictEqual([]);
    }
  );

  it("judges the shown swatches of a cut row inside a box turned in depth", async () => {
    const chip =
      "position: absolute; top: 0; width: 16px; height: 16px; border: 0; background: #ddd";

    document.body.innerHTML = `
      <div style="transform: rotateY(20deg)">
        <section style="width: 100px; height: 40px; overflow: hidden; position: relative">
          <button data-expect="target:certain" aria-label="Red" style="${chip}; left: 20px"></button><button data-expect="target:certain" aria-label="Blue" style="${chip}; left: 37px"></button><button aria-label="Green" style="${chip}; left: 130px"></button>
        </section>
      </div>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("skips swatches in the overflow before a scroller's start, which no scroll reaches", async () => {
    document.body.innerHTML = `
      <section style="display: flex; width: 200px; margin: 8px 300px; overflow-x: auto; overflow-y: hidden">
        <div style="flex: none; margin-left: -200px; display: flex; gap: 2px">${SPARE.repeat(2)}</div>
      </section>
      <section dir="rtl" style="display: flex; width: 200px; margin: 8px 300px; overflow-x: auto; overflow-y: hidden">
        <div style="flex: none; margin-right: -200px; display: flex; gap: 2px">${SPARE.repeat(2)}</div>
      </section>
      <section style="display: flex; width: 200px; margin: 8px 300px; overflow-x: auto; overflow-y: hidden; transform: scaleX(-1)">
        <div style="flex: none; margin-left: -200px; display: flex; gap: 2px">${SPARE.repeat(2)}</div>
        <div style="flex: none; width: 1000px; height: 16px"></div>
      </section>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges swatches painted inside a clip margin and skips the ones past it, and all of them in an engine without clip margins", async () => {
    document.body.innerHTML = `
      <section style="width: 200px; height: 40px; margin: 8px; overflow: clip; overflow-clip-margin: 100px">
        <div style="display: flex; gap: 2px; margin-left: 240px">${(CLIP_MARGIN ? SWATCH : SPARE).repeat(2)}</div>
        <div style="display: flex; gap: 2px; margin-left: 340px">${SPARE.repeat(2)}</div>
      </section>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("fails a news.ycombinator.com vote arrow beside a title whose cell clips it, and passes one whose neighbor is cut off before it comes near", async () => {
    document.body.innerHTML = `
      <table cellspacing="0" cellpadding="0"><tr>
        <td><a href="#vote" aria-label="upvote" style="display: block; width: 14px; height: 10px; background: #999" data-expect="target:certain"></a></td>
        <td style="overflow: hidden"><a href="#story" style="display: block; height: 30px; font: 13px/30px Verdana">Frontier AI arrives on laptops</a></td>
      </tr></table>
      <div style="display: flex; margin-top: 40px">
        <a href="#next" aria-label="next" style="width: 14px; height: 10px; background: #999"></a>
        <div style="overflow: hidden; width: 200px; height: 40px; margin-left: 12px"><a href="#cut" style="display: block; height: 30px; margin-left: -10px">Frontier AI arrives on laptops</a></div>
      </div>`;

    engine = await audit("aa", [target]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("rechecks a clipped slider that a script scrolled to its next slide on a rescan", async () => {
    document.body.innerHTML = `
      <div id="viewport" style="display: flex; width: 200px; margin: 8px; overflow: hidden">${slideOf("one")}${slideOf("two")}</div>
    `;

    engine = await audit("aa", [target]);

    const slides = (): string[] =>
      [...(engine?.issues.values() ?? [])]
        .map((issue) => `${issue.el.parentElement?.id}:${issue.tier}`)
        .toSorted();

    await engine.flushNow();

    const first = slides();

    document.querySelector("#viewport")?.scrollTo(200, 0);
    engine.rescan();
    await engine.flushNow();

    expect([first, slides()]).toStrictEqual([
      ["one:certain", "one:certain"],
      ["two:certain", "two:certain"],
    ]);
  });

  it("cites 1.4.6 for a placeholder that passes aa but not aaa", async () => {
    document.body.innerHTML = `
      <style>#mid::placeholder { color: #666; }</style>
      <input id="mid" placeholder="search" style="background: #fff; width: 200px; height: 44px" />
    `;

    engine = await audit("aaa", [placeholderContrast]);

    expect(
      [...engine.issues.values()].map(
        (issue) => `${issue.tier}:${issue.level}:${issue.wcag}`
      )
    ).toStrictEqual(["certain:aaa:1.4.6"]);
  });

  it("judges small buttons of a dialog that opens inside a clipped wrapper", async () => {
    document.body.innerHTML = `<div style="position: absolute; clip-path: inset(50%)"><dialog style="border: 0; padding: 0">
      <button data-expect="target:certain" aria-label="a" style="width: 16px; height: 16px; padding: 0; border: 0"></button><button data-expect="target:certain" aria-label="b" style="width: 16px; height: 16px; padding: 0; border: 0"></button>
    </dialog></div>`;

    document.querySelector("dialog")?.showModal();

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("never measures a footer link against a section whose real height the browser has not laid out (tomorrow.io)", async () => {
    document.body.innerHTML = `
      <style>
        .lazy { content-visibility: auto; contain-intrinsic-size: auto 160px; }
        .lazy a { display: block; width: 28px; height: 16px; }
      </style>
      <div style="height: 6000px"></div>
      <section class="lazy"><a href="#picture" aria-label="picture" style="width: 600px; height: 460px"></a></section>
      <footer class="lazy"><a href="#blog" aria-label="blog"></a></footer>
      <section class="lazy" style="padding-top: 24px"><a data-expect="target:certain" href="#one" aria-label="one"></a><a data-expect="target:certain" href="#two" aria-label="two"></a></section>`;

    engine = await audit("aa", [target]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);

    scrollTo(0, document.documentElement.scrollHeight);
    await engine.flushNow();
    engine.rescan();
    await engine.flushNow();

    expect(mismatches(engine, "aa")).toStrictEqual([]);
    scrollTo(0, 0);
  });

  it("waits for the lazy badge in a link before it calls the link too small (versiti.org)", async () => {
    document.body.innerHTML = `
      <style>
        .row { display: flex; }
        .row a { padding: 0 4px; }
        .row img { display: block; height: 24px; }
      </style>
      <div style="height: 9000px"></div>
      <div class="row" id="badges">
        <a href="#apple"><img alt="" loading="lazy" src="${badge("red")}"></a>
        <a href="#google"><img alt="" loading="lazy" src="${badge("blue")}"></a>
      </div>
      <div class="row" style="margin-top: 60px">
        <a data-expect="target:certain" href="#one"><img alt="" loading="lazy" width="10" height="24" style="width: 10px" src="${badge("lime")}"></a>
        <a data-expect="target:certain" href="#two"><img alt="" loading="lazy" width="10" height="24" style="width: 10px" src="${badge("navy")}"></a>
      </div>`;

    engine = await audit("aa", [target]);

    const pictures = [...document.querySelectorAll("img")];

    expect({
      loaded: pictures.map((img) => img.complete),
      wrong: mismatches(engine, "aa"),
    }).toStrictEqual({ loaded: pictures.map(() => false), wrong: [] });

    document.querySelector("#badges")?.scrollIntoView();

    await expect.poll(() => pictures.every((img) => img.complete)).toBeTruthy();

    await engine.flushNow();

    expect(mismatches(engine, "aa")).toStrictEqual([]);
    scrollTo(0, 0);
  });

  it("waits for a logo that a script loads later before it calls the link too small (tygodnik-rolniczy.pl)", async () => {
    document.body.innerHTML = `
      <style>
        .row { display: grid; font: 10px/12px sans-serif; }
        .row img { display: block; }
      </style>
      <div class="row" id="logos">
        <a href="#tpr"><img alt="TPR" class="lazyload" data-src="${badge("red")}"></a>
        <a href="#tap"><img alt="TAP" class="lazyload" data-src="${badge("blue")}"></a>
      </div>
      <div class="row" style="margin-top: 60px">
        <a data-expect="target:certain" href="#one"><img alt="One" data-src="${badge("lime")}" style="width: 40px; height: 12px"></a>
        <a data-expect="target:certain" href="#two"><img alt="Two" data-src="${badge("navy")}" style="width: 40px; height: 12px"></a>
      </div>
      <div class="row" style="margin-top: 60px">
        <a data-expect="target:certain" href="#three"><img alt="Three" class="broken" src="data:image/png,three"></a>
        <a data-expect="target:certain" href="#four"><img alt="Four" class="broken" src="data:image/png,four"></a>
      </div>`;

    await Promise.allSettled(
      [...document.querySelectorAll<HTMLImageElement>(".broken")].map(
        async (img) => {
          await img.decode();
        }
      )
    );

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    const logos = [
      ...document.querySelectorAll<HTMLImageElement>("#logos img"),
    ];

    for (const logo of logos) {
      logo.src = logo.dataset.src ?? "";
    }

    await Promise.all(
      logos.map(async (logo) => {
        await logo.decode();
      })
    );

    await engine.flushNow();

    expect(logos.map((logo) => logo.offsetHeight >= 24)).toStrictEqual([
      true,
      true,
    ]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about a link with words while its lazy icon can still make it taller, and decides once the icon is there (versiti.org)", async () => {
    document.body.innerHTML = `
      <style>
        #icons a { display: flex; width: 40px; font: 10px/12px sans-serif; }
        #icons img { display: block; }
      </style>
      <div style="height: 9000px"></div>
      <div id="icons">
        <a data-expect="target:review" href="#one"><img alt="" loading="lazy" src="${badge("teal")}">One</a>
        <a data-expect="target:review" href="#two"><img alt="" loading="lazy" src="${badge("olive")}">Two</a>
      </div>`;

    engine = await audit("aa", [target]);

    const pictures = [...document.querySelectorAll("img")];

    expect({
      loaded: pictures.map((img) => img.complete),
      wrong: mismatches(engine, "aa"),
    }).toStrictEqual({ loaded: pictures.map(() => false), wrong: [] });

    document.querySelector("#icons")?.scrollIntoView();

    await expect.poll(() => pictures.every((img) => img.complete)).toBeTruthy();

    for (const link of document.querySelectorAll("#icons a")) {
      delete (link as HTMLElement).dataset.expect;
    }

    await engine.flushNow();

    expect(mismatches(engine, "aa")).toStrictEqual([]);
    scrollTo(0, 0);
  });

  it("measures a link against a skipped section as soon as the browser lays the section out", async () => {
    document.body.innerHTML = `
      <style>
        .lazy { content-visibility: auto; contain-intrinsic-size: auto 160px; }
        .small { display: block; width: 28px; height: 16px; }
      </style>
      <div style="height: 6000px"></div>
      <a id="above" class="small" href="#above" aria-label="above"></a>
      <section class="lazy"><a id="first" class="small" href="#first" aria-label="first"></a></section>
      <div style="height: 3000px"></div>`;

    engine = await audit("aa", [target]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);

    const section = document.querySelector("section");

    section?.scrollIntoView();

    await expect
      .poll(
        () =>
          section?.firstElementChild?.checkVisibility({
            contentVisibilityAuto: true,
          }) ?? false
      )
      .toBeTruthy();

    engine.rescan();
    await engine.flushNow();

    expect(
      [...engine.issues.values()].map((issue) => `${issue.el.id} ${issue.tier}`)
    ).toStrictEqual(["above certain", "first certain"]);

    scrollTo(0, 0);
  });

  it.each([
    [
      "fails a small link that sits above a photo by its z-index (scuolainforma.news)",
      "auto",
      ["certain"],
    ],
    [
      "asks about a small link when the photo is raised over it",
      "2",
      ["review"],
    ],
  ])("%s", async (_name, layer, want) => {
    document.body.innerHTML = `
      <div style="position: relative; width: 300px; height: 200px">
        <a href="/pay" style="position: absolute; z-index: 1; left: 0; bottom: 0; width: 70px; height: 18px; background: #222"></a>
        <a href="/story" style="position: absolute; z-index: ${layer}; inset: 0; background: #ccc"></a>
      </div>`;

    engine = await audit("aa", [target]);

    expect([...engine.issues.values()].map(({ tier }) => tier)).toStrictEqual(
      want
    );
  });

  it.each([
    [
      "fails a small link with an empty href that opens something else (kenamobile.it)",
      "Buy online",
      ["certain"],
    ],
    [
      "asks about a small link with an empty href when the larger one has no name",
      "",
      ["review"],
    ],
    [
      "asks about a small link with an empty href and the same name as a larger one",
      "Call me",
      ["review"],
    ],
  ])("%s", async (_name, other, want) => {
    document.body.innerHTML = `
      <a href="#!" style="display: block; width: 80px; height: 14px; font: 12px/14px sans-serif">Call me</a>
      <a href="#!" style="display: block; width: 80px; height: 14px; font: 12px/14px sans-serif">Plans</a>
      <a href="#!" style="display: block; width: 200px; height: 48px; margin-top: 200px">${other}</a>`;

    engine = await audit("aa", [target]);

    expect(
      [...engine.issues.values()]
        .filter(({ el }) => el.textContent === "Call me")
        .map(({ tier }) => tier)
    ).toStrictEqual(want);
  });

  it("asks about small links that post back to one place", async () => {
    document.body.innerHTML = `
      <a data-expect="target:review" href="javascript:__doPostBack('login','')" style="display: block; width: 80px; height: 14px; font: 12px/14px sans-serif">Log in</a>
      <a data-expect="target:certain" href="/help" style="display: block; width: 80px; height: 14px; font: 12px/14px sans-serif">Help</a>
      <a href="javascript:__doPostBack('login','')" style="display: block; width: 200px; height: 48px; margin-top: 200px">Your account</a>`;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "a sticky bar",
      `<div style="position: sticky; top: 0; height: 40px; background: #eee"></div>`,
    ],
    [
      "a fixed bar",
      `<div style="position: fixed; top: 0; left: 0; right: 0; height: 60px; background: #eee"></div>`,
    ],
    [
      "a sticky bar in a shadow root",
      `<div><template shadowrootmode="open"><div style="position: sticky; top: 0; height: 40px; background: #eee"></div></template></div>`,
    ],
  ])(
    "asks about small links that %s of the following block covers at rest",
    async (_name, bar) => {
      document.body.setHTMLUnsafe(`
        <div style="padding-top: 20px">
          <a data-expect="target:review" href="/one" aria-label="One" style="position: relative; display: block; width: 16px; height: 16px; background: #222"></a>
          <a data-expect="target:review" href="/two" aria-label="Two" style="position: relative; display: block; width: 16px; height: 16px; background: #222"></a>
        </div>
        <div style="height: 400px; margin-top: -40px; background: #fff">${bar}</div>`);

      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("asks about small links that a following text block is pulled over", async () => {
    document.body.innerHTML = `
      <div style="height: 14px">
        <a data-expect="target:review" href="/one" aria-label="One" style="display: inline-block; width: 16px; height: 14px; background: #222"></a>
        <a data-expect="target:review" href="/two" aria-label="Two" style="display: inline-block; width: 16px; height: 14px; background: #222"></a>
      </div>
      <div style="margin-top: -14px; background: #fff; font: 16px/20px sans-serif">Read the latest news from our team</div>`;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("compares paint order inside a reordered flex column, so a photo under small swatches covers nothing (baby-dump.nl)", async () => {
    document.body.innerHTML = `
      <div style="display: flex">
        <div style="order: 1; position: relative; width: 200px; height: 80px">
          <div style="position: relative; z-index: 1; width: 200px; height: 80px; background: #eee"></div>
          <div style="position: absolute; z-index: 10; top: 0; left: 0">${swatch("Sand", "certain")}${swatch("Mint", "certain")}</div>
        </div>
      </div>
      <div style="display: flex; margin-top: 20px">
        <div style="order: 2; width: 200px; height: 40px; margin-left: -200px; background: #eee"></div>
        <div style="order: 1; width: 200px">${swatch("Rose", "review")}${swatch("Plum", "review")}</div>
      </div>`;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks when display: contents or a slot stands between a reordered row and its items", async () => {
    document.body.innerHTML = `
      <div style="display: flex">
        <div style="display: contents"><div style="order: 2; width: 200px; height: 40px; margin-left: -200px; background: #eee"></div></div>
        <div style="order: 1; width: 200px">${swatch("Rose", "review")}${swatch("Plum", "review")}</div>
      </div>
      <div id="host" style="display: flex; margin-top: 20px">
        <div style="order: 2; width: 200px; height: 40px; margin-left: -200px; background: #eee"></div>
        <div style="order: 1; width: 200px">${swatch("Sand", "review")}${swatch("Mint", "review")}</div>
      </div>`;

    document
      .querySelector("#host")
      ?.attachShadow({ mode: "open" })
      .append(document.createElement("slot"));

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about small links under a block that follows them and covers them whole", async () => {
    document.body.innerHTML = `
      <div style="padding-top: 20px">
        <a data-expect="target:review" href="/one" aria-label="One" style="display: block; width: 16px; height: 16px; background: #222"></a>
        <a data-expect="target:review" href="/two" aria-label="Two" style="display: block; width: 16px; height: 16px; background: #222"></a>
      </div>
      <div style="height: 80px; margin-top: -40px; background: #fff"></div>`;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "judges links in the panel of an open section on their own",
      "tabpanel",
      0,
    ],
    ["asks about a small link inside a tab", "group", 1],
    [
      "asks about a small link right under the header of the tab that holds its panel",
      "tabpanel",
      1,
    ],
  ])("%s (lampen24.nl)", async (name, role, asked) => {
    const [top, bottom] = [
      name.includes("right under") ? 0 : 20,
      name.includes("bottom edge") ? 0 : 20,
    ];

    document.body.innerHTML = `
      <div role="tab" tabindex="0" style="width: 300px; background: #eee">
        <p style="margin: 0; font: 16px/40px sans-serif">Service</p>
        <div role="${role}" style="padding: ${top}px 20px ${bottom}px"><a href="/faq" style="display: block; width: 40px; height: 20px; font: 14px/20px sans-serif" ${asked === 0 ? "" : 'data-expect="target:review"'}>FAQ</a></div>
      </div>`;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
