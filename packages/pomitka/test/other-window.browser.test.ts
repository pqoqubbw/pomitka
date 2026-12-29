import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const FAINT = "margin: 0; font: 14px/20px Arial; color: #aaa; background: #fff";

const fromFrame = (html: string): Element => {
  const frame = document.createElement("iframe");

  document.body.append(frame);

  const inner = frame.contentDocument;

  if (inner === null) {
    throw new TypeError("no frame document");
  }

  inner.body.innerHTML = html;

  const made = [...inner.body.querySelectorAll("*")];
  const [top] = made;

  if (top === undefined) {
    throw new TypeError("no element");
  }

  (document.querySelector("ins") ?? document.body).prepend(top);
  frame.remove();

  if (made.some((el) => el instanceof Element)) {
    throw new TypeError("the elements belong to this window");
  }

  return top;
};

const told = (engine: Engine): string[] =>
  [...engine.issues.values()].map(
    (issue) => `${issue.rule}:${issue.tier} ${issue.el.textContent}`
  );

describe("elements an iframe script made and moved into the page", () => {
  let engine: Engine | null = null;

  let made: Element | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    made?.remove();
    made = null;
    document.body.replaceChildren();
  });

  it("checks the page behind them (businessinsider.com.pl)", async () => {
    document.body.innerHTML = `<p style="${FAINT}">News</p>`;
    made = fromFrame(`<div><p style="${FAINT}">Advert</p></div>`);
    engine = await audit("aa", [contrast]);

    expect(told(engine)).toStrictEqual(["contrast:certain News"]);
  });

  it("checks the text beside them and after them", async () => {
    document.body.innerHTML = `<p style="${FAINT}">One</p><ins></ins><p style="${FAINT}">Two</p><div><p style="${FAINT}">Three</p></div>`;
    made = fromFrame("<div>Advert</div>");
    document.querySelector("ins")?.replaceWith(made);
    engine = await audit("aa", [contrast]);

    expect(told(engine)).toStrictEqual([
      "contrast:certain One",
      "contrast:certain Two",
      "contrast:certain Three",
    ]);
  });

  it("leaves the page's own elements to this window", async () => {
    const own = document.createElement("template");

    own.innerHTML = "<section><p>News</p></section>";
    document.body.append(own.content.cloneNode(true));
    made = fromFrame("<div>Advert</div>");
    engine = await audit("aa", [contrast]);

    expect(
      [...document.querySelectorAll("section, p")].map(
        (el) => el instanceof HTMLElement
      )
    ).toStrictEqual([true, true]);
  });

  it("counts one that arrives later and covers the text", async () => {
    document.body.innerHTML = `<p style="${FAINT}">News</p>`;
    engine = await audit("aa", [contrast]);

    const before = told(engine);

    made = fromFrame(
      '<div style="position: absolute; inset: 0; z-index: 9; background: #fff"></div>'
    );

    await engine.flushNow();

    expect([before, told(engine)]).toStrictEqual([
      ["contrast:certain News"],
      [],
    ]);
  });
});
