import { afterEach, describe, expect, it, vi } from "vitest";

import { createPomitka } from "../src";
import { SCRIPT_BUDGET_MS, contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, sleep } from "./helpers";

const REVEAL = "a script sets its opacity, so it may still be fading in";

const DISABLED = "the text looks disabled, and inactive components are exempt";

const FAINT = "it is almost faded out, so it may still be fading in";

const FADE_STEP_MS = 100;

const reasons = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.tier}:${issue.reason ?? ""}`)
    .toSorted();

const turnOff = (): void => {
  const back = document.querySelector<HTMLElement>("#back");

  if (back) {
    back.style.opacity = "0.5";
    back.style.pointerEvents = "none";
  }
};

describe("contrast while a script keeps changing the opacity", () => {
  let current: Engine | null = null;

  afterEach(() => {
    current?.stop();
    current = null;
    document.body.replaceChildren();
  });

  it.each([
    ["0.6", "1", "#555", [`review:${REVEAL}`]],
    ["0.6", "0.8", "#555", [`review:${REVEAL}`]],
    ["0.6", "0.8", "#777", ["certain:"]],
    ["0", "1", "#555", []],
  ])(
    "settles when a script keeps flipping the opacity between %s and %s on %s",
    async (one, other, color, verdicts) => {
      document.body.innerHTML = `<p id="blink" style="color:${color}">Blinking</p>`;

      const blink = document.querySelector<HTMLElement>("#blink");
      const timer = window.setInterval(() => {
        if (blink) {
          blink.style.opacity = blink.style.opacity === one ? other : one;
        }
      }, 100);
      const instance = createPomitka();

      try {
        const quiet = await instance.settled(15_000);

        expect([
          quiet,
          instance
            .issues()
            .filter((issue) => issue.rule === "contrast")
            .map((issue) => `${issue.tier}:${issue.reason ?? ""}`),
        ]).toStrictEqual([true, verdicts]);
      } finally {
        window.clearInterval(timer);
        instance.destroy();
      }
    },
    20_000
  );

  it.each([
    ["#bbb", "before the first check"],
    ["#bbb", "after it"],
    ["#444", "before the first check"],
    ["#444", "after it"],
  ])(
    "takes a %s arrow that a script fades and closes to the pointer %s for a disabled one",
    async (color, when) => {
      document.body.innerHTML = `<button id="back" type="button" style="border:0;background:#fff;font:14px sans-serif;color:${color}">Back</button>`;

      if (when === "before the first check") {
        turnOff();
      }

      current = await audit("aa", [contrast]);
      turnOff();

      await vi.waitFor(() => {
        expect(current && reasons(current)).toStrictEqual([
          `back:review:${DISABLED}`,
        ]);
      }, 3000);
    }
  );

  it("keeps one answer for a disabled button that a script pulses", async () => {
    document.body.innerHTML = `<button id="back" type="button" style="border:0;background:#fff;font:14px sans-serif;color:#444;pointer-events:none">Back</button>`;

    const back = document.querySelector<HTMLElement>("#back");
    const pulse = (): void => {
      if (back) {
        back.style.opacity = back.style.opacity === "0.4" ? "0.9" : "0.4";
      }
    };

    pulse();

    const timer = window.setInterval(pulse, FADE_STEP_MS * 7);
    const seen = new Set<string>();

    try {
      current = await audit("aa", [contrast]);

      const engine = current;

      await vi.waitFor(() => {
        expect(reasons(engine)).toStrictEqual([`back:review:${DISABLED}`]);
      }, SCRIPT_BUDGET_MS + 3000);

      for (let step = 0; step < 20; step += 1) {
        await sleep(FADE_STEP_MS);
        seen.add(reasons(engine).join());
      }
    } finally {
      window.clearInterval(timer);
    }

    expect([...seen]).toStrictEqual([`back:review:${DISABLED}`]);
  }, 20_000);

  it("stays quiet about a button that waits off its place for a reveal", async () => {
    document.body.innerHTML = `<div style="background:#fff;font:14px sans-serif"><section style="opacity:0.15;transform:translateY(20px);pointer-events:none"><button id="soon" type="button" style="border:0;background:#fff;color:#444">Soon</button></section></div>`;

    const section = document.querySelector("section");

    if (section) {
      section.style.opacity = "";
      section.style.opacity = "0.15";
    }

    current = await audit("aa", [contrast]);

    expect(reasons(current)).toStrictEqual([]);
  });

  it("does not take the links of a page locked under a dialog for disabled ones", async () => {
    document.body.innerHTML = `<p style="background:#fff;font:14px sans-serif"><a id="link" href="#x" style="color:#444;opacity:0.5">Terms</a></p>`;
    document.body.style.pointerEvents = "none";

    try {
      current = await audit("aa", [contrast]);

      expect(reasons(current)).toStrictEqual(["link:certain:"]);
    } finally {
      document.body.style.pointerEvents = "";
    }
  });

  it.each(["html", "script"])(
    "never fails text that waits off its place for a reveal, with the style set by %s",
    async (source) => {
      document.body.innerHTML = `
        <style>div { background: rgb(255, 255, 255); font: 16px/24px sans-serif } p { margin: 0 } section { margin-bottom: 80px }</style>
        <div>
          <section style="opacity:0.12;transform:translateY(46px)"><p id="waits">Waits for its turn</p><p id="faint" style="color: rgb(190, 190, 190)">Faint in the end too</p></section>
          <section style="opacity:0.12"><p id="dimmed">Dimmed in place</p></section>
          <section style="opacity:0.4;transform:translateY(46px)"><p id="half">Half way there</p></section>
        </div>`;

      if (source === "script") {
        for (const section of document.querySelectorAll("section")) {
          const { opacity } = section.style;

          section.style.opacity = "";
          section.style.opacity = opacity;
        }
      }

      current = await audit("aa", [contrast]);
      await current.flushNow();

      const dimmed =
        source === "script" ? `review:${REVEAL}` : `review:${FAINT}`;

      await vi.waitFor(() => {
        expect(current && reasons(current)).toStrictEqual([
          `dimmed:${dimmed}`,
          "faint:certain:",
          `half:review:${REVEAL}`,
          ...(source === "script" ? [] : [`waits:review:${REVEAL}`]),
        ]);
      });

      for (const section of document.querySelectorAll("section")) {
        section.style.opacity = "1";
        section.style.transform = "none";
      }

      await vi.waitFor(() => {
        expect(current && reasons(current)).toStrictEqual(["faint:certain:"]);
      }, SCRIPT_BUDGET_MS);
    }
  );

  it("keeps a failure while a script fades the text that has it (hellobonsai.com)", async () => {
    document.body.innerHTML = `
      <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <p id="faint" style="margin: 0; color: rgb(190, 190, 190)">Some words</p>
        <p id="good" style="margin: 0; color: rgb(85, 85, 85)">Some other words</p>
      </div>`;

    current = await audit("aa", [contrast]);

    const seen = new Set<string>();
    const watch = window.setInterval(() => {
      seen.add(JSON.stringify(current && reasons(current)));
    }, FADE_STEP_MS);

    for (const line of document.querySelectorAll("p")) {
      line.style.opacity = "0.4";
    }

    await sleep(SCRIPT_BUDGET_MS / 2);
    window.clearInterval(watch);

    expect(seen).toStrictEqual(
      new Set([
        JSON.stringify(["faint:certain:"]),
        JSON.stringify(["faint:certain:", `good:review:${REVEAL}`]),
      ])
    );
  });

  it("asks again about a step that a script dims for good", async () => {
    document.body.innerHTML = `
      <ul style="margin: 0; background: rgb(255, 255, 255); color: rgb(68, 68, 68); font: 16px/24px sans-serif">
        <li id="first" style="opacity: 0.35">Step one</li>
        <li id="second">Step two</li>
      </ul>`;

    const [first, second] = document.querySelectorAll("li");
    const verdicts = (): string[] | null => current && reasons(current);
    const wait = { interval: 50, timeout: SCRIPT_BUDGET_MS };

    current = await audit("aa", [contrast]);

    first?.style.setProperty("opacity", "1");
    second?.style.setProperty("opacity", "0.35");

    await vi.waitFor(() => {
      expect(verdicts()).toStrictEqual([`second:review:${REVEAL}`]);
    }, wait);

    first?.style.setProperty("opacity", "0.35");
    second?.style.setProperty("opacity", "1");

    await vi.waitFor(() => {
      expect(verdicts()).toStrictEqual([`first:review:${REVEAL}`]);
    }, wait);
  }, 20_000);

  it("asks about a scroll reveal once and keeps the answer when the text dims again (pocketworlds.com)", async () => {
    document.body.innerHTML = `
      <div id="ground" style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <p id="good" style="margin: 0; color: rgb(85, 85, 85)">Some words</p>
        <p id="faint" style="margin: 0; color: rgb(190, 190, 190)">Some other words</p>
      </div>
      <div style="height: 3000px"></div>`;

    const lines = [...document.querySelectorAll("p")];

    const fadeTo = (opacity: string): void => {
      for (const line of lines) {
        line.style.opacity = opacity;
      }
    };

    const verdicts = (): string[] | null => current && reasons(current);
    const wait = { interval: 50, timeout: SCRIPT_BUDGET_MS };

    fadeTo("0.4");

    current = await audit("aa", [contrast]);

    await vi.waitFor(() => {
      expect(verdicts()).toStrictEqual([
        "faint:certain:",
        `good:review:${REVEAL}`,
      ]);
    }, wait);

    fadeTo("1");

    await vi.waitFor(() => {
      expect(verdicts()).toStrictEqual(["faint:certain:"]);
    }, wait);

    const seen = new Set<string>();

    await new Promise((resolve) => {
      window.addEventListener("scroll", resolve, { once: true });
      window.scrollBy(0, 40);
    });

    fadeTo("0.4");

    const watch = window.setInterval(() => {
      seen.add(JSON.stringify(verdicts()));
    }, FADE_STEP_MS);

    await sleep(SCRIPT_BUDGET_MS / 2);
    window.clearInterval(watch);

    expect([...seen]).toStrictEqual([JSON.stringify(["faint:certain:"])]);

    const ground = document.querySelector<HTMLElement>("#ground");

    if (ground) {
      ground.style.background = "rgb(120, 120, 120)";
    }

    await vi.waitFor(() => {
      expect(verdicts()).toContain("good:certain:");
    }, wait);
  }, 20_000);

  it("asks about faint text that a transform centers or scales", async () => {
    document.body.innerHTML = `
      <style>.stage { position: relative; height: 90px; background: #fff } .stage p { margin: 0; color: #111; font: 700 60px Arial }</style>
      <div class="stage"><p id="moved" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);opacity:.12">404</p></div>
      <div class="stage"><p id="placed" style="position:absolute;left:50%;top:50%;translate:-50% -50%;opacity:.15">404</p></div>
      <div class="stage"><div style="transform:scale(1.01);opacity:.2"><p id="scaled">404</p></div></div>`;

    current = await audit("aa", [contrast]);

    await vi.waitFor(() => {
      expect(current && reasons(current)).toStrictEqual([
        `moved:review:${FAINT}`,
        `placed:review:${FAINT}`,
        `scaled:review:${REVEAL}`,
      ]);
    }, SCRIPT_BUDGET_MS);
  });

  it("asks about slides a focusable carousel has not shown yet, but keeps failing a faint control (hyperice.es)", async () => {
    document.body.innerHTML = `
      <style>p { margin: 0; font: 18px/22px Arial; color: #0d0d0d } .faint { opacity: 0.1; background: #f7f5f5 }</style>
      <div role="group" tabindex="0" style="display: flex; overflow: auto hidden"><div class="faint" style="flex: none; width: 150vw"><p id="slide">Venom 2 Back</p></div></div>
      <div tabindex="0"><div class="faint"><p id="control">Add to cart</p></div></div>
      <div tabindex="0"><div style="overflow: auto" tabindex="0"><div class="faint"><p id="nested">Add to cart</p></div></div></div>`;

    current = await audit("aa", [contrast]);
    await current.flushNow();

    expect(reasons(current)).toStrictEqual([
      "control:certain:",
      "nested:certain:",
      `slide:review:${FAINT}`,
    ]);
  });

  it("reports the ratio a faint block ends on when it fades in (starburst.io)", async () => {
    document.body.innerHTML = `
      <style>section { background: #fff; font: 11px/16px Arial } p { margin: 0; color: rgb(150, 150, 150) }</style>
      <section style="opacity: 0.08; transition: opacity 0.5s"><p id="fades">Icehouse LakeOps</p></section>
      <section style="opacity: 0.08"><p id="stays">Icehouse Ingest</p></section>`;

    current = await audit("aa", [contrast]);
    await current.flushNow();

    const ratios = [...current.issues.values()].map(
      ({ data, el, tier }) => `${el.id} ${tier} ${data?.ratio}`
    );

    expect(ratios.toSorted()).toStrictEqual([
      "fades certain 2.95",
      "stays certain 1.07",
    ]);
  });

  it.each([
    ["fails", "0.6", "rgb(119, 119, 119)", "certain:"],
    ["passes", "0.6", "rgb(89, 89, 89)", `review:${REVEAL}`],
    ["fails", "1", "rgb(119, 119, 119)", "certain:"],
  ])(
    "keeps one verdict for text a script flips away and back between checks when it %s at the opacity it ends on, starting at %s",
    async (_, start, color, verdict) => {
      document.body.innerHTML = `
        <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
          <p id="blink" style="margin: 0; color: ${color}">Blinking</p>
        </div>`;

      const blink = document.querySelector<HTMLElement>("#blink");

      if (blink) {
        blink.style.opacity = start;
      }

      const engine = await audit("aa", [contrast]);

      current = engine;

      const seen = new Set<string>();
      const timer = window.setInterval(() => {
        for (const reason of reasons(engine)) {
          seen.add(reason);
        }

        if (blink) {
          blink.style.opacity = "0.6";

          queueMicrotask(() => {
            queueMicrotask(() => {
              blink.style.opacity = "1";
            });
          });
        }
      }, FADE_STEP_MS);

      try {
        await vi.waitFor(
          () => {
            expect(reasons(engine)).toStrictEqual([`blink:${verdict}`]);
          },
          { interval: 50, timeout: SCRIPT_BUDGET_MS * 2 }
        );
      } finally {
        window.clearInterval(timer);
      }

      expect(
        [...seen].filter((reason) => reason !== `blink:${verdict}`)
      ).toStrictEqual([]);
    },
    20_000
  );
});
