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

  it("asks about each link and button inside a block that looks disabled", async () => {
    document.body.innerHTML = `<div class="swiper swiper-navigation-disabled" style="background:#fff;font:14px sans-serif;color:#bbb"><p>Lamps</p><p>Chairs</p><a href="#a" style="color:#bbb"><span>Lamp</span> <b>$20</b></a><button type="button" style="color:#bbb;background:#fff">Notify me</button><div role="radio" aria-checked="false" tabindex="0">Small</div><details><summary>More</summary></details></div>`;
    engine = await audit("aa", [contrast]);

    expect(shown(engine)).toStrictEqual([
      "Lamp:review",
      "Lamps:review",
      "More:review",
      "Notify me:review",
      "Small:review",
    ]);
  });

  it("asks about the next text when the first one is hidden or ignored", async () => {
    document.body.innerHTML = `<ul style="background:#fff;font:14px sans-serif">${card("Book")}</ul>`;
    engine = await audit("aa", [contrast]);

    const live = engine;
    const first = document.querySelector("p");

    first?.toggleAttribute("data-pomitka-ignore", true);

    await expect
      .poll(() => shown(live), POLL)
      .toStrictEqual(["Book price:review"]);

    first?.toggleAttribute("data-pomitka-ignore", false);

    await expect.poll(() => shown(live), POLL).toStrictEqual(["Book:review"]);

    first?.style.setProperty("display", "none");

    await expect
      .poll(() => shown(live), POLL)
      .toStrictEqual(["Book price:review"]);
  });
});
