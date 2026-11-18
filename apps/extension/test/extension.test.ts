import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { startHarness } from "./harness";
import type { Harness } from "./harness";

const PAGE = `<!doctype html><html lang="en"><head><title>fixture</title></head>
<body><main>
  <p style="color:#bbb">faint text on white</p>
  <button></button>
  <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="40" height="40">
</main></body></html>`;

const CLEAN = `<!doctype html><html lang="en"><head><title>clean</title></head>
<body><main><p>plain text that reads well</p></main></body></html>`;

const WITH_COPY = `<!doctype html><html lang="en"><head><title>copy</title></head>
<body><main><button></button></main>
<script src="/pomitka.iife.js"></script></body></html>`;

const FRAMED = `<!doctype html><html lang="en"><head><title>framed</title></head>
<body><main><button></button><iframe src="/page" title="inner page"></iframe></main></body></html>`;

const CLOSED = `<!doctype html><html lang="en"><head><title>closed</title></head>
<body><main><x-card></x-card></main>
<script>
  const root = document.querySelector("x-card").attachShadow({ mode: "closed" });
  root.innerHTML = "<button></button>";
</script></body></html>`;

const PAGES = {
  "/clean": CLEAN,
  "/closed": CLOSED,
  "/copy": WITH_COPY,
  "/framed": FRAMED,
  "/page": PAGE,
};

const TIMEOUT_MS = 20_000;

let harness: Harness;

const HOSTS = `[...document.querySelectorAll("pomitka-root")].map((el) => el.dataset.pomitka ?? "none")`;

describe("extension", () => {
  beforeAll(async () => {
    harness = await startHarness(PAGES);
  }, 60_000);

  afterAll(async () => {
    await harness.close();
  });

  it(
    "checks a page on click and stops on the second click",
    async () => {
      const tab = await harness.open("/page");

      await harness.click(tab);

      await expect
        .poll(async () => await harness.text(tab), {
          timeout: TIMEOUT_MS,
        })
        .toBe("3");

      await expect(harness.title(tab)).resolves.toContain("3 problems");

      await expect(harness.evaluate(tab, HOSTS)).resolves.toStrictEqual([
        expect.stringMatching(/^extension@/u),
      ]);

      await harness.click(tab);

      await expect
        .poll(async () => await harness.text(tab), {
          timeout: TIMEOUT_MS,
        })
        .toBe("");

      await expect(harness.evaluate(tab, HOSTS)).resolves.toStrictEqual([]);
    },
    TIMEOUT_MS * 3
  );

  it(
    "shows zero on a clean page",
    async () => {
      const tab = await harness.open("/clean");

      await harness.click(tab);

      await expect
        .poll(async () => await harness.text(tab), {
          timeout: TIMEOUT_MS,
        })
        .toBe("0");
    },
    TIMEOUT_MS * 2
  );

  it(
    "stays on after a same-origin navigation and turns off on another site",
    async () => {
      const tab = await harness.open("/clean");

      await harness.click(tab);

      await expect
        .poll(async () => await harness.text(tab), {
          timeout: TIMEOUT_MS,
        })
        .toBe("0");

      await harness.navigate(tab, `${harness.origin}/page`);

      await expect
        .poll(async () => await harness.text(tab), {
          timeout: TIMEOUT_MS,
        })
        .toBe("3");

      await harness.navigate(tab, `${harness.other}/page`);

      await expect
        .poll(async () => await harness.title(tab), {
          timeout: TIMEOUT_MS,
        })
        .toContain("another site");

      await expect(harness.text(tab)).resolves.toBe("");
    },
    TIMEOUT_MS * 4
  );

  it(
    "leaves a page that runs its own pomitka to that copy",
    async () => {
      const tab = await harness.open("/copy");

      await expect
        .poll(async () => await harness.evaluate(tab, HOSTS), {
          timeout: TIMEOUT_MS,
        })
        .toHaveLength(1);

      await harness.click(tab);

      await expect
        .poll(async () => await harness.title(tab), {
          timeout: TIMEOUT_MS,
        })
        .toContain("This page runs pomitka");

      await expect(harness.evaluate(tab, HOSTS)).resolves.toStrictEqual([
        expect.stringMatching(/^default@/u),
      ]);

      await expect
        .poll(async () => await harness.text(tab), {
          timeout: TIMEOUT_MS,
        })
        .toBe("1");
    },
    TIMEOUT_MS * 3
  );

  it(
    "adds up the frames of a page",
    async () => {
      const tab = await harness.open("/framed");

      await harness.click(tab);

      await expect
        .poll(async () => await harness.text(tab), {
          timeout: TIMEOUT_MS,
        })
        .toBe("4");
    },
    TIMEOUT_MS * 2
  );

  it(
    "rebuilds the badge after the service worker restarts",
    async () => {
      const tab = await harness.open("/page");

      await harness.click(tab);

      await expect
        .poll(async () => await harness.text(tab), {
          timeout: TIMEOUT_MS,
        })
        .toBe("3");

      await harness.restartWorker();

      await expect
        .poll(async () => await harness.text(tab), {
          timeout: TIMEOUT_MS,
        })
        .toBe("3");
    },
    TIMEOUT_MS * 3
  );

  it(
    "looks inside closed shadow roots",
    async () => {
      const tab = await harness.open("/closed");

      await harness.click(tab);

      await expect
        .poll(async () => await harness.text(tab), { timeout: TIMEOUT_MS })
        .toBe("1");
    },
    TIMEOUT_MS * 2
  );
});
