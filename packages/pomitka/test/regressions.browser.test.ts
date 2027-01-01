import { afterEach, describe, expect, it } from "vitest";
import { server } from "vitest/browser";

import { start } from "../src";
import { behindModal, isFocusable, textOf } from "../src/core/dom";
import { contrast } from "../src/rules/contrast";
import { imageAlt } from "../src/rules/image-alt";
import { langValid } from "../src/rules/lang-valid";
import { list } from "../src/rules/list";
import { name } from "../src/rules/name";
import { nested } from "../src/rules/nested";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const FIXTURE = `
  <section>
    <a href="#post" data-expect="nested:review">post <div aria-hidden="true"><button>bookmark</button></div></a>
    <div style="position: relative">
      <button>upload</button>
      <input type="file" data-expect="name:review" style="position: absolute; inset: 0; opacity: 0" />
    </div>
    <input type="image" src="go.png" value="go" data-expect="image-alt:review" />
    <span lang="i-klingon" data-expect="lang-valid:certain">qapla</span>
    <menu data-expect="list:review"><button>bold</button></menu>
    <div aria-labelledby=":r0:" role="button" tabindex="0" data-expect="name:certain"></div>
  </section>
`;

describe("review findings", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("keeps doubtful cases out of the certain tier", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", [name, imageAlt, nested, list, langValid]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});

const PASS_CAP = 20;
const SETTLE_MS = 3000;
const TALL = 1.2;
const SCROLLED = 0.3;
const SPACE = 3;
const HUGE = 3;
const MIDDLE = 1.5;

describe("pending findings", () => {
  afterEach(() => {
    scrollTo(0, 0);
    document.body.replaceChildren();
  });

  it("settles while a tall element is half in view and its text is not", async () => {
    document.body.innerHTML = `
      <p style="color: rgb(170 170 170); margin: 0; height: ${Math.round(innerHeight * TALL)}px">faint words at the top</p>
      <div style="height: ${innerHeight * SPACE}px"></div>
    `;

    scrollTo(0, Math.round(innerHeight * SCROLLED));

    const pomitka = start({ overlay: false, rules: [contrast] });
    const done = await pomitka.settled(SETTLE_MS);
    const { passes } = pomitka.stats();

    pomitka.destroy();

    expect(done).toBe(true);
    expect(passes).toBeLessThan(PASS_CAP);
  });

  it("confirms text in a huge element without waiting for its line to scroll into view", async () => {
    document.body.innerHTML = `
      <p style="color: rgb(170 170 170); margin: 0; height: ${innerHeight * HUGE}px">faint words at the top</p>
      <div style="height: ${innerHeight * SPACE}px"></div>
    `;

    scrollTo(0, Math.round(innerHeight * MIDDLE));

    const pomitka = start({ overlay: false, rules: [contrast] });

    await pomitka.settled(SETTLE_MS);

    const before = pomitka.issues().map((issue) => issue.tier);

    scrollTo(0, 0);
    await pomitka.settled(SETTLE_MS);

    const after = pomitka.issues().map((issue) => issue.tier);

    pomitka.destroy();

    expect([before, after]).toStrictEqual([["certain"], ["certain"]]);
  });
});

describe("native controls", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("leaves safari's natively drawn buttons to review and keeps styled ones certain", async () => {
    document.body.innerHTML = `
      <button id="native" type="button" style="color: rgb(150 150 150)">native</button>
      <button id="styled" type="button" style="color: rgb(150 150 150); background: rgb(240 240 240); border: 0">styled</button>
    `;

    const engine = await audit("aa", [contrast]);
    const tiers = Object.fromEntries(
      [...engine.issues.values()].map((issue) => [issue.el.id, issue.tier])
    );

    engine.stop();

    expect(tiers).toStrictEqual({
      native: server.browser === "webkit" ? "review" : "certain",
      styled: "certain",
    });
  });
});

describe("disabled ancestors", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("rechecks descendants when aria-disabled changes on an ancestor", async () => {
    document.body.innerHTML = `
      <div id="box" style="background: rgb(255 255 255)">
        <span style="color: rgb(187 187 187)">faint text</span>
      </div>
    `;

    const engine = await audit("aa", [contrast]);
    const count = (): number =>
      [...engine.issues.values()].filter((issue) => issue.rule === "contrast")
        .length;

    expect(count()).toBe(1);

    document.querySelector("#box")?.setAttribute("aria-disabled", "true");
    await engine.flushNow();

    expect(count()).toBe(0);

    document.querySelector("#box")?.removeAttribute("aria-disabled");
    await engine.flushNow();

    expect(count()).toBe(1);

    engine.stop();
  });
});

const elementById = (id: string): Element => {
  const el = document.querySelector(`#${id}`);

  if (!el) {
    throw new Error(`fixture is missing #${id}`);
  }

  return el;
};

describe("dom helpers", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("focuses the details summary even after a nested one", () => {
    document.body.innerHTML = `
      <details><div><details><summary id="inner">inner</summary></details></div><summary id="outer">outer</summary></details>
      <details><summary>first</summary><summary id="second">second</summary></details>
    `;

    expect(isFocusable(elementById("inner"))).toBe(true);
    expect(isFocusable(elementById("outer"))).toBe(true);
    expect(isFocusable(elementById("second"))).toBe(false);
  });

  it("reads the words of markup with deep indentation", () => {
    const indent = `\n${" ".repeat(80)}`;

    document.body.innerHTML = `<p>${indent}<b>${indent}Photo</b>${indent}<i>by${indent}Ana</i>${indent}</p>`;

    const words = document.querySelector("p");

    expect(words && textOf(words)).toBe("Photo by Ana");
  });

  it("finds a modal dialog in the element's own document", () => {
    const frame = document.createElement("iframe");

    document.body.append(frame);

    const doc = frame.contentDocument;

    if (!doc) {
      throw new Error("the frame has no document");
    }

    doc.body.innerHTML = "<dialog>open</dialog><button>behind</button>";
    doc.querySelector("dialog")?.showModal();

    const button = doc.querySelector("button");

    expect(button && behindModal(button)).toBe(true);
  });
});
