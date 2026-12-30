import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };

const card = (name: string): string =>
  `<li class="card card--disabled"><p style="color:#999">${name}</p><p style="color:#6fba2c">${name} price</p><p>${name} note</p></li>`;

const shown = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(({ el, tier }) => `${el.textContent ?? ""}:${tier}`)
    .toSorted();

describe("cards that look disabled", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("asks once about each card and judges every text once it is enabled (netoff.co.jp)", async () => {
    document.body.innerHTML = `<ul style="background:#fff;font:14px sans-serif">${card("Book")}${card("Game")}</ul>`;
    engine = await audit("aa", [contrast]);

    const live = engine;

    expect(shown(live)).toStrictEqual(["Book:review", "Game:review"]);

    document.querySelector(".card")?.classList.remove("card--disabled");

    await expect
      .poll(() => shown(live), POLL)
      .toStrictEqual(["Book price:certain", "Book:certain", "Game:review"]);
  });
});
