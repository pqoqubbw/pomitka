import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const FAILS = 'data-expect="contrast:certain"';

const PASSES = 'data-expect=""';

const PHOTO =
  "background-image: url(data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEKAAAALAAAAAABAAEAAAICRAEAIfkEAQoAAAAsAAAAAAEAAQAAAgJEAQA7)";

const ASKS = 'data-expect="contrast:review"';

const slide = (inside: string, own = "", want = FAILS, by = 100): string => `
  <div style="position: relative; width: 400px; height: 200px; overflow: hidden; background: #fff">
    <div style="position: absolute; inset: 0; transform: translateY(${by}px); ${own}">${inside}</div>
    <p style="position: absolute; left: 10px; top: 10px; margin: 0; font: 16px Arial; color: #bbb" ${want}>Some words here</p>
  </div>`;

describe("text outside the box that holds it", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    [
      "text placed outside a query container that clips",
      `<div style="position: relative; height: 100px; background: #fff"><div style="container-type: inline-size; overflow: hidden; height: 50px; width: 200px; background: #eee"><span style="position: absolute; right: 0; bottom: 0; color: #ccc" ${FAILS}>New today</span></div></div>`,
    ],
    [
      "a tooltip inside an inline link with hidden overflow",
      `<div style="height: 100px; background: #fff"><a href="#menu" style="position: relative; overflow: hidden; color: #111" ${PASSES}>Menu<span style="position: absolute; left: 0; top: 26px; background: #eee; color: #bbb" ${FAILS}>Open the menu</span></a></div>`,
    ],
    [
      "a tooltip inside an inline button with hidden overflow",
      `<div style="height: 100px; background: #fff"><button type="button" style="display: inline; position: relative; overflow: hidden; border: 0; background: #fff; color: #111; font: 16px/20px Arial" ${PASSES}>Menu<span style="position: absolute; left: 0; top: 60px; color: #bbb" ${PASSES}>Open the menu</span></button></div>`,
    ],
    [
      "white text that leaves a white scroller for a dark page",
      `<div style="position: relative; height: 120px; background: #111"><nav style="overflow-y: auto; height: 40px; background: #fff"><div style="position: absolute; top: 50px; color: #fff" ${PASSES}>Our products</div></nav></div>`,
    ],
    [
      "dark text that leaves a white scroller for a dark page",
      `<div style="position: relative; height: 120px; background: #111"><nav style="overflow-y: auto; height: 40px; background: #fff"><div style="position: absolute; top: 50px; color: #333" ${FAILS}>Our products</div></nav></div>`,
    ],
    [
      "a variable opacity that another rule replaces",
      `<style>.fade { opacity: var(--shown) } .still { opacity: 0.24 }</style><div style="background: #fff"><p class="fade still" style="--shown: 1; color: rgb(17, 17, 17);" ${FAILS}>Some words here</p></div>`,
    ],
    [
      "a variable opacity for print only",
      `<style>.still { opacity: 0.24 } @media print { .still { opacity: var(--shown) } }</style><div style="background: #fff"><p class="still" style="--shown: 1; color: rgb(17, 17, 17);" ${FAILS}>Some words here</p></div>`,
    ],
    [
      "a moved photo that nobody sees",
      slide(
        `<div style="width: 400px; height: 200px; ${PHOTO}"></div>`,
        "visibility: hidden"
      ),
    ],
    [
      "a hidden photo a whole slide away",
      slide(
        `<div style="width: 400px; height: 200px; ${PHOTO}"></div>`,
        "opacity: 0",
        FAILS,
        200
      ),
    ],
    [
      "a hidden photo one slide away in whole pixels",
      slide(
        `<div style="width: 400px; height: 200px; ${PHOTO}"></div>`,
        "opacity: 0",
        FAILS,
        199.6
      ),
    ],
    [
      "a hidden photo that still has to move under the text",
      slide(
        `<div style="width: 400px; height: 200px; ${PHOTO}"></div>`,
        "opacity: 0",
        ASKS
      ),
    ],
    [
      "a moved slide with a small icon",
      slide(
        '<img alt="" width="16" height="16" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEKAAAALAAAAAABAAEAAAICRAEAIfkEAQoAAAAsAAAAAAEAAQAAAgJEAQA7">'
      ),
    ],
    [
      "an opaque panel between a moved photo and the text",
      `<div style="position: relative; width: 400px; height: 200px; overflow: hidden; background: #fff"><div style="position: absolute; inset: 0; transform: translateY(100px); ${PHOTO}"></div><div style="position: absolute; left: 0; top: 0; width: 200px; height: 60px; background: #fff"></div><p style="position: absolute; left: 10px; top: 10px; margin: 0; font: 16px Arial; color: #bbb" ${FAILS}>Some words here</p></div>`,
    ],
    [
      "a white caption above a dark table on a white page",
      `<main style="background: #fff"><table style="width: 200px; background: #111"><caption style="color: #fff" ${FAILS}>Plans</caption><tbody><tr><td style="color: #fff" ${PASSES}>Free</td></tr></tbody></table></main>`,
    ],
    [
      "a white caption above a white table on a dark page",
      `<main style="background: #111"><table style="width: 200px; background: #fff"><caption style="color: #fff" ${PASSES}>Plans</caption><tbody><tr><td style="color: #bbb" ${FAILS}>Free</td></tr></tbody></table></main>`,
    ],
    [
      "a white caption below a dark table on a white page",
      `<main style="background: #fff"><table style="width: 200px; background: #111; caption-side: bottom"><caption style="color: #fff" ${FAILS}>Plans</caption><tbody><tr><td style="color: #fff" ${PASSES}>Free</td></tr></tbody></table></main>`,
    ],
    [
      "a caption that fails, with a faint sheet over the page",
      `<main style="position: relative; background: #fff"><table style="width: 200px; background: #111"><caption style="color: #fff" ${FAILS}>Plans</caption><tbody><tr><td style="height: 20px"></td></tr></tbody></table><i style="position: absolute; inset: 0; background: rgba(128, 128, 128, 0.02)"></i></main>`,
    ],
    [
      "a legend that stands across the top edge of its fieldset",
      `<main style="background: #fff"><fieldset style="width: 200px; border: 1px solid #111; background: #111"><legend style="color: #fff" data-expect="contrast:review">Plan</legend><p style="margin: 0; color: #fff" ${PASSES}>Free</p></fieldset></main>`,
    ],
    [
      "a dark legend across the edge of a pale fieldset",
      `<main style="background: #fff"><fieldset style="width: 200px; background: #f5f5f5"><legend style="color: #222" ${PASSES}>Plan</legend><p style="margin: 0; color: #bbb" ${FAILS}>Free</p></fieldset></main>`,
    ],
    [
      "a floated legend inside a dark fieldset",
      `<main style="background: #fff"><fieldset style="width: 200px; border: 0; background: #111"><legend style="float: left; color: #fff" ${PASSES}>Plan</legend></fieldset></main>`,
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
