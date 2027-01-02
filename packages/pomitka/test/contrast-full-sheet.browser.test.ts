import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, HOME, mismatches } from "./helpers";
import { settle } from "./settle";

const FAIL = "contrast:certain";

const ASK = "contrast:review";

const pale = (expects: string, text: string, more = ""): string =>
  `<p style="margin: 0; font: 16px/24px Arial; color: #999; ${more}" data-expect="${expects}">${text}</p>`;

const page = (behind: string): string => `
  <main style="height: 3000px; background: #fff">
    ${pale(behind, "Tooltip")}
    <div style="position: relative; background: rgba(255, 255, 255, 0.7); backdrop-filter: blur(64px)">${pale(behind, "delayDuration")}</div>
    ${pale(behind, "skipDelayDuration", "margin-top: 2000px")}
    ${HOME}
  </main>`;

const LOCK = "<style>body { overflow: hidden }</style>";

const sheet = (more: string, link = FAIL, own = ""): string => `
  <div id="sheet" data-expect="${own}" style="position: fixed; inset: 0; z-index: 1; padding-top: 48px; box-sizing: border-box; background: #fff; ${more}">
    ${pale(link, "Homepage")}
  </div>`;

const HEADER = `<header style="position: fixed; inset: 0 0 auto; z-index: 2; background: #fff">${pale(FAIL, "Primitives")}</header>`;

describe("text behind a menu that fills the screen", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    {
      html: LOCK + page("") + sheet("") + HEADER,
      name: "keeps quiet about the page and checks the menu and the bar above it (radix-ui.com)",
    },
    {
      html: LOCK + page(FAIL) + sheet("opacity: 0.9"),
      name: "checks the page behind a menu that lets it through as if the menu were closed",
    },
    {
      html: LOCK + page(ASK) + sheet("border-radius: 60px"),
      name: "asks about the page when the menu has cut corners",
    },
    {
      html: page("") + sheet("", FAIL, ASK),
      name: "asks once about the menu while the page can still scroll, since a script may fade the menu in",
    },
    {
      html: `${page(FAIL)}<div aria-hidden="true" style="position: fixed; inset: 0; z-index: 1; background: rgba(2, 6, 23, 0.05)"></div>`,
      name: "fails the page behind a faint scrim that catches every click (primeng.org)",
    },
    {
      html: `${page(FAIL)}<div style="position: fixed; inset: 0; z-index: 1; pointer-events: none; background: rgba(2, 6, 23, 0.05)"></div>`,
      name: "fails the page under a faint tint that lets clicks through",
    },
    {
      html: `${LOCK}${page(FAIL)}<div style="position: fixed; inset: 0; z-index: -1; background: #fff"></div>`,
      name: "fails the page over a sheet that lies under it",
    },
  ])("$name", async ({ html }) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("checks the page once the menu closes", async () => {
    document.body.innerHTML = LOCK + page(FAIL) + sheet("", "");
    engine = await audit("aa", [contrast]);
    await settle(engine);

    document
      .querySelector<HTMLElement>("#sheet")
      ?.style.setProperty("display", "none");

    await expect
      .poll(() => (engine === null ? null : mismatches(engine, "aa")), {
        timeout: 5000,
      })
      .toStrictEqual([]);
  });
});
