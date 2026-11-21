import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { autoAdvance } from "../src/rules/auto-advance";
import { routeTitle } from "../src/rules/route-title";
import { timedRedirect } from "../src/rules/timed-redirect";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, parkPointer } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };
const LONG = 60_000;

const pause = async (ms: number): Promise<void> => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

const element = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return el;
};

const findings = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(
      (issue) =>
        `${issue.el.id || issue.el.localName}:${issue.rule}:${issue.tier}`
    )
    .toSorted();

const startUrl = location.href;
const startTitle = document.title;

const ROUTE = (url: string, heading: string, title = ""): string =>
  `history.pushState(null, '', '${url}'); document.getElementById('heading').textContent = '${heading}';${title}`;

const timers: number[] = [];

const later = (ms: number, task: () => void): void => {
  timers.push(window.setTimeout(task, ms));
};

const every = (ms: number, task: (tick: number) => void): void => {
  let tick = 0;

  timers.push(
    window.setInterval(() => {
      tick += 1;
      task(tick);
    }, ms)
  );
};

const attempts: string[] = [];

const guard = (event: NavigateEvent): void => {
  if (!event.destination.sameDocument) {
    attempts.push(new URL(event.destination.url).pathname);
    event.preventDefault();
  }
};

const SLIDES = (prefix: string, style: string): string =>
  [0, 1, 2]
    .map(
      (index) =>
        `<div id="${prefix}-${index}" class="slide${index === 0 ? " active" : ""}" style="${style}">slide ${index}</div>`
    )
    .join("");

const cycle =
  (selector: string): ((tick: number) => void) =>
  (tick) => {
    const slides = [...document.querySelectorAll(`${selector} > .slide`)];

    for (const [index, slide] of slides.entries()) {
      slide.classList.toggle("active", index === tick % slides.length);
    }
  };

const FADE_CSS =
  ".fade .slide { position: absolute; inset: 0; opacity: 0; } .fade .slide.active { opacity: 1; }";

const ADVANCE_MS = 7500;

let engine: Engine | null = null;

const run = async (html: string, rules: readonly Rule[]): Promise<Engine> => {
  document.body.innerHTML = html;
  engine = await audit("aa", rules);

  return engine;
};

const clickOn = async (selector: string, ms = 1800): Promise<void> => {
  await userEvent.click(element(selector));
  await pause(ms);
};

describe("live timing and route checks", () => {
  beforeEach(async () => {
    await parkPointer();
    window.navigation.addEventListener("navigate", guard);
  });

  afterEach(() => {
    for (const id of timers) {
      clearTimeout(id);
      clearInterval(id);
    }

    timers.length = 0;
    attempts.length = 0;
    window.navigation.removeEventListener("navigate", guard);
    document.head.querySelector("style[data-test]")?.remove();
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    history.replaceState(null, "", startUrl);
    document.title = startTitle;
  });

  describe("route title", () => {
    it(
      "asks about a route whose heading changes but whose title does not",
      async () => {
        document.title = "acme";

        const current = await run(
          `<h1 id="heading">home</h1>
           <button id="go" onclick="${ROUTE("/docs/install", "install")}">install</button>`,
          [routeTitle]
        );

        await clickOn("#go");

        await expect
          .poll(() => findings(current), POLL)
          .toStrictEqual(["heading:route-title:review"]);
      },
      LONG
    );

    it(
      "stays quiet when the title follows, or the route is a hash, query or tab",
      async () => {
        document.title = "acme";

        const current = await run(
          `<h1 id="heading">home</h1>
           <button id="sync" onclick="${ROUTE("/docs/a", "page a", "document.title = 'page a | acme';")}">a</button>
           <button id="late" onclick="${ROUTE("/docs/b", "page b", "setTimeout(() => { document.title = 'page b | acme'; }, 500);")}">b</button>
           <button id="hash" onclick="${ROUTE("#faq", "faq")}">faq</button>
           <button id="query" onclick="${ROUTE("?page=2", "results page 2")}">next</button>
           <button id="tab" onclick="history.pushState(null, '', '/settings/billing')">billing</button>
           <button id="same" onclick="${ROUTE("/settings/team", "results page 2")}">team</button>`,
          [routeTitle]
        );

        for (const id of [
          "#sync",
          "#late",
          "#hash",
          "#query",
          "#tab",
          "#same",
        ]) {
          await clickOn(id);
        }

        expect(findings(current)).toStrictEqual([]);
      },
      LONG
    );
  });

  describe("timed redirect", () => {
    it(
      "asks about a script that moves the page on by itself",
      async () => {
        performance.clearResourceTimings();

        const current = await run("<p>your session ends soon</p>", [
          timedRedirect,
        ]);

        later(1500, () => {
          location.href = "/expired";
        });

        await pause(2000);

        await expect
          .poll(() => findings(current), POLL)
          .toStrictEqual(["html:timed-redirect:review"]);

        expect(attempts).toStrictEqual(["/expired"]);
      },
      LONG
    );

    it(
      "asks about a client route that changes by itself",
      async () => {
        performance.clearResourceTimings();

        const current = await run("<p>step one</p>", [timedRedirect]);

        later(1500, () => {
          history.pushState(null, "", "/step-two");
        });

        await expect
          .poll(() => findings(current), POLL)
          .toStrictEqual(["html:timed-redirect:review"]);
      },
      LONG
    );

    it(
      "stays quiet after a click, a response, a hash or a filter",
      async () => {
        performance.clearResourceTimings();

        const current = await run(
          `<button id="save" onclick="setTimeout(() => { location.href = '/saved' }, 600)">save</button>`,
          [timedRedirect]
        );

        later(1200, () => {
          void fetch(location.href).then(() => {
            location.href = "/after-fetch";

            return null;
          });
        });

        later(1400, () => {
          location.hash = "#later";
        });

        later(1600, () => {
          history.pushState(null, "", "?page=2");
        });

        later(1800, () => {
          history.replaceState(null, "", location.pathname);
        });

        await pause(2600);
        await userEvent.click(element("#save"));
        await pause(1500);

        expect(attempts).toStrictEqual(["/after-fetch", "/saved"]);
        expect(findings(current)).toStrictEqual([]);
      },
      LONG
    );
  });

  describe("auto advance", () => {
    it(
      "asks about slides that keep moving with no pause control",
      async () => {
        const style = document.createElement("style");

        style.dataset.test = "";
        style.textContent = FADE_CSS;
        document.head.append(style);

        const current = await run(
          `<div style="overflow: hidden; width: 200px; height: 80px"><div id="track" style="display: flex; width: 600px; height: 80px">${SLIDES("t", "flex: 0 0 200px")}</div></div>
           <div id="fade" class="fade" style="position: relative; width: 200px; height: 80px">${SLIDES("f", "")}</div>
           <section aria-roledescription="carousel" aria-label="news"><div id="news" style="width: 200px; height: 80px">${SLIDES("n", "height: 80px")}</div><button>next slide</button></section>`,
          [autoAdvance]
        );

        await userEvent.click(element("#fade"));

        every(800, (tick) => {
          element("#track").style.transform =
            `translateX(-${(tick % 3) * 200}px)`;

          cycle("#fade")(tick);

          for (const [index, slide] of [
            ...document.querySelectorAll("#news > .slide"),
          ].entries()) {
            slide.toggleAttribute("hidden", index !== tick % 3);
          }
        });

        for (const slide of document.querySelectorAll(
          "#news > .slide:not(.active)"
        )) {
          slide.toggleAttribute("hidden", true);
        }

        await pause(ADVANCE_MS);

        expect(findings(current)).toStrictEqual([
          "fade:auto-advance:review",
          "news:auto-advance:review",
          "track:auto-advance:review",
        ]);
      },
      LONG
    );

    it(
      "stays quiet with a pause button, flashing rows, lazy images or a short run",
      async () => {
        const style = document.createElement("style");

        style.dataset.test = "";
        style.textContent = `${FADE_CSS} .up { color: green; } .lazy { opacity: 0; } .lazy.loaded { opacity: 1; }`;
        document.head.append(style);

        const current = await run(
          `<div class="embla"><div style="overflow: hidden; width: 200px; height: 80px"><div id="embla" style="display: flex; width: 600px; height: 80px">${SLIDES("e", "flex: 0 0 200px")}</div></div><button aria-label="Stop autoplay">||</button></div>
           <div><div id="toggle" class="fade" style="position: relative; width: 200px; height: 80px">${SLIDES("g", "")}</div><button aria-pressed="true">autoplay</button></div>
           <table><tbody id="rows"><tr><td>acme</td><td>12</td></tr><tr><td>globex</td><td>14</td></tr><tr><td>initech</td><td>9</td></tr></tbody></table>
           <div id="gallery" style="display: flex; width: 300px; height: 80px">${[0, 1, 2, 3].map((index) => `<img id="i-${index}" class="lazy" alt="photo ${index}" style="width: 60px; height: 60px">`).join("")}</div>
           <div id="short" class="fade" style="position: relative; width: 200px; height: 80px">${SLIDES("s", "")}</div>`,
          [autoAdvance]
        );

        every(800, (tick) => {
          element("#embla").style.transform =
            `translateX(-${(tick % 3) * 200}px)`;

          cycle("#toggle")(tick);

          for (const [index, row] of [...element("#rows").children].entries()) {
            row.classList.toggle("up", (index + tick) % 2 === 0);
          }

          element(`#i-${Math.min(tick, 3)}`).classList.add("loaded");

          if (tick < 3) {
            cycle("#short")(tick);
          }
        });

        await pause(ADVANCE_MS);

        expect(findings(current)).toStrictEqual([]);
      },
      LONG
    );
  });
});
