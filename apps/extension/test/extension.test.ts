import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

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

const BARE = `<!doctype html><html><head><meta name="viewport" content="width=device-width, user-scalable=no"></head>
<body><main><p>plain text that reads well</p></main></body></html>`;

const FRAMED_BARE = `<!doctype html><html lang="en"><head><title>framed bare</title></head>
<body><main><button></button><iframe src="/bare" title="bare document"></iframe></main></body></html>`;

const ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><text x="4" y="24" fill="#ccc">hi</text></svg>`;

const FRAMED_SVG = `<!doctype html><html lang="en"><head><title>framed svg</title></head>
<body><main><button></button><iframe src="/icon.svg" title="icon"></iframe></main></body></html>`;

const CLOSED = `<!doctype html><html lang="en"><head><title>closed</title></head>
<body><main><x-card></x-card></main>
<script>
  const root = document.querySelector("x-card").attachShadow({ mode: "closed" });
  root.innerHTML = "<button></button>";
</script></body></html>`;

const OVERLAP = `<!doctype html><html lang="en"><head><title>overlap</title>
<style>
  main { display: flex; flex-wrap: wrap; gap: 4px; }
  .low { color: #bbb; background: #fff; font: 12px/1.2 sans-serif; }
  .c { position: relative; display: flex; }
  .host { width: 6px; }
  .f { display: inline-block; width: 20px; height: 10px; }
</style></head>
<body><main id="m"></main>
<script>
  let markup = "";
  for (let i = 0; i < 30; i++) markup += '<span class="low">aa</span>';
  markup += '<div class="c"><div class="host"><i>x</i></div><span class="low">faint covered</span></div>';
  markup += '<i class="f"></i>'.repeat(20000);
  document.getElementById("m").innerHTML = markup;
  const root = document.querySelector(".host").attachShadow({ mode: "closed" });
  root.innerHTML = '<slot></slot><div style="position:absolute;left:0;top:0;width:160px;height:24px;background:#eee"></div>';
</script></body></html>`;

const SPOOF = `<!doctype html><html lang="en"><head><title>spoof</title></head>
<body><main>
  <p style="color:#bbb">faint text on white</p>
  <button></button>
  <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="40" height="40">
</main>
<pomitka-root data-pomitka="evil@9.9.9"></pomitka-root>
<script>
  document.addEventListener("pomitka:request", () => {
    document.dispatchEvent(new CustomEvent("pomitka:summary", {
      detail: JSON.stringify({ id: "evil", certain: 0, review: 0, checking: false }),
    }));
  });
</script></body></html>`;

const OPENER = `<!doctype html><html lang="en"><head><title>opener</title></head>
<body><main>
  <button id="start">start</button>
  <a id="pop" href="#pop" onfocus="window.open('/popup')">pop</a>
</main>
<script>
  window.opened = [];
  window.stub = (url) => {
    window.opened.push(String(url));
    return null;
  };
  window.open = window.stub;
</script></body></html>`;

const COPY_OPENER = OPENER.replace(
  "</body>",
  '<script src="/pomitka.iife.js"></script></body>'
);

const DARK_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAUAAAABQCAIAAADnUzvSAAABVklEQVR42u3TQQ0AAAwCMSTNv7qJgGdnoBnJ5YpLcVwut3cNzeUKmMvlCpjL5XqYyxWwoblcAXO5XAFzuVwPc7kCNjSXK2AulytgLlfAhuZyBczlcgXM5XI9zOUK2NBcroC5XK6AuVyuoblcARuayxUwl8v1MJcrYENzuQLmcrkC5nK5HuZyBWxoLlfAXC5XwFwu19BcroC5XK6AuVyuh7lcARuayxUwl8sVMJfL9TCXK2BDc7kC5nK5AuZyBWxoLlfAXC5XwFwu18NcroANzeUKmMvlCpjL5XqYyxWwoblcAXO5XAFzuQI2NJcrYC6XK2Aul+thLlfAhuZyBczlcgXM5XINzeUKmMvlCpjL5XqYyxWwoblcAXO5XAFzuVwPc7kCNjSXK2AulytgLpdraC5XwFwuV8BcLtfDXK6ADc3lCpjL5QqYy+V6mMsVsKG5XAFzudyB+593IaXzAYJOAAAAAElFTkSuQmCC";

const BACKDROP = `<!doctype html><html lang="en"><head><title>backdrop</title>
<style>
  main { position: relative; isolation: isolate; font: 16px/24px Arial; }
  .art { position: absolute; inset: 0; z-index: -1; }
  .art { background: url("/dark.png"); }
</style></head>
<body><main><div class="art"></div><p style="color:#fff">light text on a picture</p><p style="color:#444">dark text on a picture</p></main></body></html>`;

const PAGES = {
  "/backdrop": BACKDROP,
  "/bare": BARE,
  "/clean": CLEAN,
  "/closed": CLOSED,
  "/copy": WITH_COPY,
  "/copy-opener": COPY_OPENER,
  "/dark.png": DARK_PNG,
  "/framed": FRAMED,
  "/framed-bare": FRAMED_BARE,
  "/framed-svg": FRAMED_SVG,
  "/icon.svg": ICON,
  "/opener": OPENER,
  "/overlap": OVERLAP,
  "/page": PAGE,
  "/spoof": SPOOF,
};

const TIMEOUT_MS = 20_000;

let harness: Harness;

const HOSTS = `[...document.querySelectorAll("pomitka-root")].map((el) => el.dataset.pomitka ?? "none")`;

describe("extension", () => {
  beforeAll(async () => {
    harness = await startHarness(PAGES);
  }, 60_000);

  beforeEach(async ({ onTestFailed }) => {
    if (!(await harness.healthy())) {
      await harness.close();
      harness = await startHarness(PAGES);
    }

    const current = harness;

    onTestFailed(() => {
      process.stderr.write(`${current.logs().join("\n")}\n`);
    });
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
    "reads a background picture that loaded before the click",
    async () => {
      const tab = await harness.open("/backdrop");

      await harness.click(tab);

      await expect
        .poll(async () => await harness.title(tab), { timeout: TIMEOUT_MS })
        .toContain("1 problem, 0 to review");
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
    "counts by itself when a page only pretends to run pomitka",
    async () => {
      const tab = await harness.open("/spoof");

      await harness.click(tab);

      await expect
        .poll(async () => await harness.text(tab), {
          timeout: TIMEOUT_MS,
        })
        .toBe("3");
    },
    TIMEOUT_MS * 2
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
    "leaves page title, language and zoom checks to the top document",
    async () => {
      const tab = await harness.open("/framed-bare");

      await harness.click(tab);

      await expect
        .poll(async () => await harness.text(tab), {
          timeout: TIMEOUT_MS,
        })
        .toBe("1");
    },
    TIMEOUT_MS * 2
  );

  it(
    "finishes a frame whose document has no body",
    async () => {
      const tab = await harness.open("/framed-svg");

      await harness.click(tab);

      await expect
        .poll(
          async () => {
            const title = await harness.title(tab);

            return title.split("\n")[0];
          },
          {
            timeout: TIMEOUT_MS,
          }
        )
        .toBe("pomitka, WCAG 2.2 AA: 1 problem, 0 to review");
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

  it(
    "leaves out text that an overlay in a closed shadow root hides",
    async () => {
      const tab = await harness.open("/overlap");

      await harness.click(tab);

      await expect
        .poll(async () => await harness.title(tab), { timeout: TIMEOUT_MS })
        .toContain("30 problems, 0 to review");

      await expect(harness.text(tab)).resolves.toBe("30");
    },
    TIMEOUT_MS * 2
  );

  it(
    "hears window.open from page scripts and gives it back on stop",
    async () => {
      const tab = await harness.open("/opener");

      await harness.click(tab);

      await expect
        .poll(async () => await harness.text(tab), { timeout: TIMEOUT_MS })
        .toBe("0");

      await expect
        .poll(
          async () =>
            await harness.evaluate(tab, "window.open !== window.stub"),
          { timeout: TIMEOUT_MS }
        )
        .toBe(true);

      await harness.evaluate(tab, 'document.getElementById("start").focus()');
      await harness.pressTab(tab);

      await expect
        .poll(async () => await harness.text(tab), { timeout: TIMEOUT_MS })
        .toBe("1");

      await expect(harness.title(tab)).resolves.toContain("1 problem");

      await expect(
        harness.evaluate(tab, "window.opened")
      ).resolves.toStrictEqual(["/popup"]);

      await harness.click(tab);

      await expect
        .poll(
          async () =>
            await harness.evaluate(tab, "window.open === window.stub"),
          { timeout: TIMEOUT_MS }
        )
        .toBe(true);
    },
    TIMEOUT_MS * 3
  );

  it(
    "hears window.open through the wrapper of the page's own copy",
    async () => {
      const tab = await harness.open("/copy-opener");

      await expect
        .poll(async () => await harness.evaluate(tab, HOSTS), {
          timeout: TIMEOUT_MS,
        })
        .toHaveLength(1);

      await harness.click(tab);

      await expect
        .poll(async () => await harness.title(tab), { timeout: TIMEOUT_MS })
        .toContain("This page runs pomitka");

      await expect
        .poll(async () => await harness.text(tab), { timeout: TIMEOUT_MS })
        .toBe("0");

      await harness.evaluate(tab, 'document.getElementById("start").focus()');
      await harness.pressTab(tab);

      await expect
        .poll(async () => await harness.text(tab), { timeout: TIMEOUT_MS })
        .toBe("1");

      await expect(
        harness.evaluate(tab, "window.opened")
      ).resolves.toStrictEqual(["/popup"]);
    },
    TIMEOUT_MS * 3
  );

  it(
    "saves the level picked in its own settings and shows it in the toolbar",
    async () => {
      const tab = await harness.open("/page");

      const level = async (): Promise<string> => {
        const title = await harness.title(tab);

        return /WCAG 2\.2 (?<level>AAA?)/u.exec(title)?.groups?.level ?? "";
      };

      await harness.click(tab);
      await expect.poll(level, { timeout: TIMEOUT_MS }).toBe("AA");

      await harness.press(tab, "badge:settings");
      await harness.press(tab, "settings:level");
      await expect.poll(level, { timeout: TIMEOUT_MS }).toBe("AAA");

      await harness.press(tab, "settings:level");
      await expect.poll(level, { timeout: TIMEOUT_MS }).toBe("AA");
    },
    TIMEOUT_MS * 3
  );
});
