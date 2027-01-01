import { afterEach, describe, expect, it, vi } from "vitest";

import { replayIdle } from "../src/core/replay";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";

type Case = {
  after: string;
  change: () => void;
  html: string;
  name: string;
  rest: string;
  top?: number;
};

const DRAWN = REPLAYS ? "" : "review";

const FADED = REPLAYS ? "certain" : "review";

const AFTER_SCROLL_MS = 1100;

const AFTER_GLIDE_MS = 300;

const LONG = '<div style="height: 4000px"></div>';

const BAR = "position: fixed; inset: 0 0 auto 0; height: 60px";

const pause = async (ms: number): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

const words = (ink: string, css = ""): string =>
  `<span id="text" style="color: ${ink}; font: 700 16px/20px Arial; ${css}">Open an account</span>`;

const styleOf = (selector: string): CSSStyleDeclaration | undefined =>
  document.querySelector<HTMLElement>(selector)?.style;

const setStyle =
  (selector: string, name: string, value: string): (() => void) =>
  () => {
    styleOf(selector)?.setProperty(name, value);
  };

const stage = (panel: string): string =>
  `<section style="height: 3000px; background: #fff">
    <div style="position: sticky; top: 0; height: 300px; overflow: hidden">
      <div id="panel" style="position: absolute; inset: 0; background: #111; ${panel}"></div>
      <p style="position: relative; margin: 20px">${words("#222")}</p>
    </div>
  </section>${LONG}`;

const CASES: readonly Case[] = [
  {
    after: DRAWN,
    change: setStyle("#bar", "visibility", "visible"),
    html: `<div style="height: 600px; background: #fff"></div>${LONG}
      <div id="bar" style="${BAR}; z-index: 8; background: #111; visibility: hidden"></div>
      <header style="${BAR}; z-index: 9">${words("#ddd")}</header>`,
    name: "a dark bar appears behind pale words",
    rest: "certain",
  },
  {
    after: "review",
    change: setStyle("#bar", "visibility", "visible"),
    html: `<div style="height: 600px; background: #111"></div>${LONG}
      <div id="bar" style="${BAR}; z-index: 8; background: #fff; visibility: hidden"></div>
      <header style="${BAR}; z-index: 9">${words("#fff")}</header>`,
    name: "a white bar appears behind white words",
    rest: DRAWN,
  },
  {
    after: "certain",
    change: setStyle("aside", "transform", "none"),
    html: `<div style="background: #fff">${LONG}</div>
      <aside style="position: fixed; left: 0; top: 0; width: 260px; height: 300px; background: #fff; transform: translateX(-100%)">${words("#bbb")}</aside>`,
    name: "a drawer slides in",
    rest: "",
  },
  {
    after: "certain",
    change: setStyle("#text", "-webkit-text-fill-color", "#ccc"),
    html: `${LONG}<header style="${BAR}; background: #fff">${words("#222", "-webkit-text-fill-color: #222")}</header>`,
    name: "the text fill turns pale",
    rest: "",
  },
  {
    after: "review",
    change: setStyle("#panel", "translate", "0 0"),
    html: stage("translate: 0 100%"),
    name: "a dark panel moves behind the words of a sticky stage",
    rest: "",
  },
  {
    after: "review",
    change: setStyle("#panel", "clip-path", "inset(0)"),
    html: stage("clip-path: inset(100% 0 0 0)"),
    name: "a clip opens a dark panel behind the words of a sticky stage",
    rest: "",
  },
  {
    after: "review",
    change: setStyle("header", "box-shadow", "inset 0 0 0 100px #111"),
    html: `${LONG}<header style="${BAR}; background: #fff">${words("#222")}</header>`,
    name: "an inset shadow fills the header",
    rest: "",
  },
  {
    after: "review",
    change: () => {
      document.documentElement.classList.add("dark-theme");
    },
    html: `<style>main { background: #fff } .dark-theme main { background: #111 }</style>
      <main>${LONG}</main><header style="${BAR}">${words("#222")}</header>`,
    name: "a theme class turns the page dark under a clear header",
    rest: "",
  },
  {
    after: "review",
    change: () => {
      const next = document.createElement("main");

      next.style.background = "#111";
      next.innerHTML = LONG;
      document.querySelector("main")?.replaceWith(next);
    },
    html: `<main style="background: #fff">${LONG}</main><header style="${BAR}">${words("#222")}</header>`,
    name: "a router swaps the page under a clear header",
    rest: "",
  },
  ...(
    [
      ["dark", "light", "#111", "#fff", "#fff", "certain", DRAWN],
      ["light", "dark", "#fff", "#111", "#ccc", DRAWN, "certain"],
    ] as const
  ).map(([from, to, first, second, ink, after, rest]) => ({
    after,
    change: setStyle("#track", "transform", "translateX(-100%)"),
    html: `<header style="${BAR}; z-index: 9">${words(ink)}</header>
      <div style="position: relative; overflow: hidden; height: 600px">
        <div id="track" style="display: flex; height: 100%">
          <div style="flex: 0 0 100%; background: ${first}"></div>
          <div style="flex: 0 0 100%; background: ${second}"></div>
        </div>
      </div>${LONG}`,
    name: `a carousel turns from a ${from} slide to a ${to} one`,
    rest,
  })),
  {
    after: DRAWN,
    change: () => {
      document.querySelector("section")?.classList.add("on");
    },
    html: `<style>.bg { position: fixed; inset: 0; background: #fff; z-index: -1 } body:has(section.on) .bg { background: #111 }</style>
      <header style="${BAR}; z-index: 9">${words("#ccc")}</header>
      <div class="bg"></div><div style="height: 1200px"></div><section style="height: 3000px"></section>`,
    name: "a class far below darkens the page through :has()",
    rest: "certain",
  },
  {
    after: DRAWN,
    change: () => {
      const [rule] =
        document.querySelector<HTMLStyleElement>("body style")?.sheet
          ?.cssRules ?? [];

      if (rule instanceof CSSStyleRule) {
        rule.style.setProperty("background", "#111");
      }
    },
    html: `<style>main { background: #fff }</style><main>${LONG}</main><header style="${BAR}">${words("#ccc")}</header>`,
    name: "a script rewrites the rule that paints the page",
    rest: "certain",
  },
  {
    after: DRAWN,
    change: () => {
      document
        .querySelector("#bar")
        ?.animate({ opacity: [0, 1] }, { duration: 1, fill: "forwards" })
        .finish();
    },
    html: `<div style="height: 600px; background: #fff"></div>${LONG}
      <div id="bar" style="${BAR}; z-index: 8; background: #111; opacity: 0"></div>
      <header style="${BAR}; z-index: 9">${words("#ccc")}</header>`,
    name: "an animation without a mutation shows a dark bar",
    rest: "certain",
  },
  {
    after: "review",
    change: setStyle("#panel", "transform", "translateY(100%)"),
    html: `<header style="${BAR}; z-index: 9">${words("#fff")}</header>
      <div style="position: relative; overflow: hidden; height: 600px; background: #fff">
        <div id="panel" style="position: absolute; inset: 0; background: #111"></div>
      </div>${LONG}`,
    name: "a dark panel leaves the words over a white block",
    rest: DRAWN,
  },
  {
    after: "review",
    change: () => {
      document.querySelector("#art")?.classList.add("dark");
    },
    html: `<style>#art path { fill: #fff } #art.dark path { fill: #111 }</style>
      <header style="${BAR}; z-index: 9">${words("#222")}</header>
      <svg id="art" viewBox="0 0 100 60" preserveAspectRatio="none" style="display: block; width: 100%; height: 600px"><path d="M0 0h100v60H0z"/></svg>${LONG}`,
    name: "a drawing under a clear header turns dark",
    rest: "",
    top: 200,
  },
  {
    after: "review",
    change: setStyle("#sheet", "background-position", "0 100%"),
    html: `<header style="${BAR}; z-index: 9">${words("#222")}</header>
      <div id="sheet" style="height: 600px; background: linear-gradient(#fff 50%, #111 50%) 0 0 / 100% 200%"></div>${LONG}`,
    name: "a gradient slides to its dark half",
    rest: DRAWN,
  },
  {
    after: "",
    change: setStyle("#top", "visibility", "visible"),
    html: `<div style="height: 600px; background: #fff"></div>${LONG}
      <button id="top" style="position: fixed; right: 20px; bottom: 20px; visibility: hidden; color: #111; background: #fff; border: 0">Up</button>
      <header style="${BAR}; z-index: 9">${words("#222")}</header>`,
    name: "a button far from the words appears",
    rest: "",
  },
];

const scrolledTo = async (top: number): Promise<void> => {
  const moved = new Promise((resolve) => {
    window.addEventListener("scroll", resolve, { once: true });
  });

  window.scrollTo(0, top);
  await moved;
};

const press = (): void => {
  document.body.dispatchEvent(
    new PointerEvent("pointerdown", { bubbles: true })
  );
};

const spy = (): void => {
  const on = window.scrollY > 40;

  document.querySelector("header")?.classList.toggle("on", on);
  window.history.replaceState(null, "", on ? "#s1" : "#s0");
};

const photoOf = (color: string): string => {
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");

  if (pen) {
    pen.fillStyle = color;
    pen.fillRect(0, 0, canvas.width, canvas.height);
  }

  return canvas.toDataURL();
};

const verdict = async (engine: Engine): Promise<string> => {
  engine.rescan();
  await engine.flushNow();
  await replayIdle();
  await engine.flushNow();

  return [...engine.issues.values()].map(({ tier }) => tier).join(" ");
};

const hero = (ink: string, fades: boolean, page = "#234"): string =>
  `<style>html { background: ${page} }</style>
    <header style="${BAR}; z-index: 9">${words(ink)}</header>
    <div id="hero" data-fades="${fades}" style="height: 600px; background: #111"></div>${LONG}`;

const drift = (): void => {
  const at = document.querySelector<HTMLElement>("#hero");
  const photo = document.querySelector<HTMLElement>("#photo");

  if (photo) {
    photo.style.backgroundPositionY = `${50 - window.scrollY / 15}%`;
  }

  if (at) {
    at.style.transform = `translateY(${window.scrollY * 0.4}px)`;

    at.style.opacity =
      at.dataset.fades === "true"
        ? String(Math.max(0, 1 - window.scrollY / 600))
        : "1";
  }
};

describe("pinned text over a hero that a script moves on scroll", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    window.removeEventListener("scroll", drift);
    document.body.replaceChildren();
    window.scrollTo(0, 0);
  });

  it.each([
    ["moves", "#fff", false, ""],
    ["fades out", "#fff", true, ""],
    ["moves under failing words", "#333", false, "certain"],
  ])("keeps one verdict while it %s", async (_, ink, fades, rest) => {
    document.body.innerHTML = hero(ink, fades);
    window.addEventListener("scroll", drift);
    engine = await audit("aa", [contrast]);

    const seen = [await verdict(engine)];

    for (const top of [100, 200, 700, 1500, 0]) {
      await scrolledTo(top);
      seen.push(await verdict(engine));
    }

    expect(new Set(seen)).toStrictEqual(new Set([rest]));
  });

  it("keeps one verdict while a script slides the photo behind them", async () => {
    document.body.innerHTML = `<div style="position: sticky; top: 0; z-index: 9"><nav style="position: absolute; inset: 16px 20px auto; height: 60px; background: rgba(255, 255, 255, 0.8); backdrop-filter: saturate(2) blur(30px)">${words("#fff", "display: inline-block; padding: 6px; background: linear-gradient(310deg, #1995d3, #53bceb)")}</nav></div>
      <div id="photo" style="position: relative; height: 600px; background: url(${photoOf("#fff")}) 50% 50% / cover"><span style="position: absolute; inset: 0; opacity: 0.8; background: linear-gradient(310deg, #2152ff, #21d4fd)"></span></div>${LONG}`;

    window.addEventListener("scroll", drift);
    engine = await audit("aa", [contrast]);

    const seen = [await verdict(engine)];

    for (const top of [10, 200, 0]) {
      await scrolledTo(top);
      seen.push(await verdict(engine));
    }

    expect(new Set(seen)).toStrictEqual(new Set(["certain"]));
  });

  it("drops the verdict when a slide turns soon after a scroll", async () => {
    document.body.innerHTML = `<header style="${BAR}; z-index: 9">${words("#222")}</header>
      <div id="sheet" style="height: 600px; background: linear-gradient(#111 50%, #fff 50%) 0 0 / 100% 200%"></div>${LONG}`;

    engine = await audit("aa", [contrast]);

    const seen = [await verdict(engine)];

    await scrolledTo(30);
    seen.push(await verdict(engine));
    await pause(AFTER_GLIDE_MS);
    setStyle("#sheet", "background-position", "0 100%")();
    seen.push(await verdict(engine));

    expect(seen).toStrictEqual([FADED, FADED, DRAWN]);
  });

  it("asks when the check starts on a scrolled page", async () => {
    document.body.innerHTML = hero("#fff", false, "#fff");
    window.addEventListener("scroll", drift);

    await scrolledTo(700);
    engine = await audit("aa", [contrast]);

    await expect(verdict(engine)).resolves.toBe("review");
  });
});

describe("pinned text whose surroundings change while the page is scrolled", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.documentElement.classList.remove("dark-theme");
    document.body.replaceChildren();
    window.scrollTo(0, 0);
  });

  it.each(CASES)("$name", async ({ after, change, html, rest, top = 800 }) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    const checked = engine;

    await expect(verdict(checked)).resolves.toBe(rest);

    await scrolledTo(top);
    press();
    change();

    await expect
      .poll(async () => await verdict(checked), { timeout: 5000 })
      .toBe(after);
  });

  it("keeps the verdict of a sticky header that sticks long before the next check", async () => {
    document.body.innerHTML = `<div style="height: 100px; background: #fff"></div>
      <header style="position: sticky; top: 0; height: 60px; background: rgba(255, 255, 255, 0.5)">${words("#5f5f66")}</header>
      <div style="height: 300px; margin-top: -60px; background: #000"></div>${LONG}`;

    engine = await audit("aa", [contrast]);

    const seen = [await verdict(engine)];

    await scrolledTo(300);
    press();
    seen.push(await verdict(engine));

    expect(seen).toStrictEqual([FADED, FADED]);
  });

  it("stays silent about a menu that folded up at the top of the page (shop.vtwonen.nl)", async () => {
    document.body.innerHTML = `<style>header.on { background: #fefefe }</style>${LONG}
      <header style="${BAR}"><div style="background: #fff"><div id="menu" style="height: 40px; overflow: hidden">${words("#ccc")}</div></div></header>`;

    window.addEventListener("scroll", spy);
    engine = await audit("aa", [contrast]);

    const seen = [await verdict(engine)];

    setStyle("#menu", "height", "0")();
    seen.push(await verdict(engine));

    for (const top of [800, 0]) {
      await scrolledTo(top);
      seen.push(await verdict(engine));
    }

    window.removeEventListener("scroll", spy);

    expect(seen).toStrictEqual(["certain", "", "", ""]);
  });

  it("judges a header that turns pale long after the page stopped", async () => {
    document.body.innerHTML = `${LONG}<header style="${BAR}; background: #fff">${words("#222")}</header>`;
    engine = await audit("aa", [contrast]);

    const seen = [await verdict(engine)];

    await scrolledTo(800);

    await new Promise((resolve) => {
      setTimeout(resolve, AFTER_SCROLL_MS);
    });

    setStyle("#text", "color", "#ccc")();
    seen.push(await verdict(engine));

    expect(seen).toStrictEqual(["", "certain"]);
  });

  it("judges a header again once another photo has loaded under it", async () => {
    document.body.innerHTML = `<header style="${BAR}; z-index: 9">${words("#222")}</header>
      <img alt="" id="photo" src="${photoOf("#fff")}" style="display: block; width: 100%; height: 600px">${LONG}`;

    const photo = document.querySelector<HTMLImageElement>("#photo");

    await photo?.decode();
    engine = await audit("aa", [contrast]);

    const rest = await verdict(engine);

    await scrolledTo(200);
    photo?.setAttribute("src", photoOf("#111"));
    await photo?.decode();

    const checked = engine;

    expect(rest).toBe(DRAWN);

    await expect
      .poll(async () => await verdict(checked), { timeout: 5000 })
      .toBe("review");
  });

  it("keeps the verdict of a header that a script restyles on scroll while the hash changes", async () => {
    document.body.innerHTML = `<style>header { color: #999 } header.on { background: #111; color: #fff }</style>
      <header style="${BAR}"><span style="font: 700 16px/20px Arial">Open an account</span></header>${LONG}`;

    window.addEventListener("scroll", spy);
    engine = await audit("aa", [contrast]);

    const seen = [await verdict(engine)];

    for (const top of [300, 900, 0]) {
      await scrolledTo(top);
      seen.push(await verdict(engine));
    }

    window.removeEventListener("scroll", spy);
    window.history.replaceState(null, "", " ");

    expect(new Set(seen)).toStrictEqual(new Set(["certain"]));
  });

  it.each(["30%", "calc(30% + 40px)"])(
    "asks when a hero shifted by %s may cover the words at the top",
    async (shift) => {
      document.body.innerHTML = `<header style="${BAR}; z-index: 9">${words("#fff")}</header>
      <div style="height: 600px; background: #111; translate: 0 ${shift}"></div>${LONG}`;

      await scrolledTo(600);
      engine = await audit("aa", [contrast]);

      await expect(verdict(engine)).resolves.toBe("review");
    }
  );
});

const tiersIn = (engine: Engine): string =>
  [...engine.issues.values()].map(({ tier }) => tier).join(" ");

const LOOK_MS = 40;

const seenFor = async (engine: Engine, ms: number): Promise<string[]> => {
  const seen = new Set<string>();

  const watch = window.setInterval(() => {
    seen.add(tiersIn(engine));
  }, LOOK_MS);

  await pause(ms);
  window.clearInterval(watch);

  return [...seen];
};

const SWAPPED = `<style>
    html, header { background: #111 }
    header { color: #fff }
    header.on { background: #fff; color: #999 }
    header.slow { transition: color 0.8s, background-color 0.8s }
    html.pale, html.pale header { background: #fff }
    html.pale header { color: #ccc }
  </style>
  <header style="${BAR}"><span style="font: 700 16px/20px Arial">Open an account</span></header>${LONG}`;

const header = (): HTMLElement | null => document.querySelector("header");

const toggle = (): void => {
  header()?.classList.toggle("on", window.scrollY > 40);
};

const stick = (): void => {
  header()?.classList.toggle("stuck", window.scrollY > 0);
};

const turn = (): void => {
  document.documentElement.classList.toggle("pale", window.scrollY > 100);
};

describe("the cause of a change under pinned text", () => {
  let engine: Engine | null = null;
  let timer = 0;

  const answer = (ms: number) => (): void => {
    window.clearTimeout(timer);
    timer = window.setTimeout(toggle, ms);
  };

  const soon = answer(200);
  const later = answer(500);

  afterEach(() => {
    engine?.stop();
    engine = null;
    window.clearTimeout(timer);
    window.removeEventListener("scroll", toggle);
    window.removeEventListener("scroll", soon);
    window.removeEventListener("scroll", later);
    document.documentElement.classList.remove("pale");
    delete document.documentElement.dataset.note;
    document.body.replaceChildren();
    window.scrollTo(0, 0);
  });

  it.each([
    ["at once", ""],
    ["over 300 ms", "html { transition: background-color 0.3s }"],
  ])(
    "keeps the verdict when the scroll itself turns the whole page %s",
    async (_, css) => {
      document.body.innerHTML = `${SWAPPED}<style>${css}</style>`;

      window.addEventListener("scroll", turn);

      try {
        engine = await audit("aa", [contrast]);
        await pause(1200);
        await scrolledTo(300);
        const down = await seenFor(engine, 1600);

        await scrolledTo(0);
        const up = await seenFor(engine, 600);

        await scrolledTo(300);
        const again = await seenFor(engine, 1600);

        expect([...down, ...up, ...again]).toStrictEqual(["", "", ""]);
      } finally {
        window.removeEventListener("scroll", turn);
      }
    }
  );

  it("judges a theme picked right after the scroll turned the page", async () => {
    document.body.innerHTML = `${SWAPPED}<style>
      html.dim, html.dim header { background: #777 }
      html.dim header { color: #888 }
    </style>`;

    window.addEventListener("scroll", turn);

    try {
      engine = await audit("aa", [contrast]);

      const checked = engine;

      await pause(1200);
      await scrolledTo(300);
      await pause(60);
      press();
      document.documentElement.classList.add("dim");

      await expect
        .poll(() => tiersIn(checked), { timeout: 5000 })
        .toBe("certain");
    } finally {
      window.removeEventListener("scroll", turn);
    }
  });

  it("judges a theme picked just before the page scrolls on", async () => {
    document.body.innerHTML = SWAPPED;
    engine = await audit("aa", [contrast]);

    const checked = engine;

    await scrolledTo(200);
    await pause(AFTER_SCROLL_MS);
    press();
    document.documentElement.classList.add("pale");
    await pause(100);
    await scrolledTo(300);

    await expect
      .poll(() => tiersIn(checked), { timeout: 5000 })
      .toBe("certain");
  });

  it("keeps the verdict when a key or a click follows the scroll", async () => {
    document.body.innerHTML = SWAPPED;
    window.addEventListener("scroll", toggle);
    engine = await audit("aa", [contrast]);

    await scrolledTo(300);
    await pause(60);
    press();

    await expect(seenFor(engine, 2500)).resolves.toStrictEqual([""]);
  });

  it("keeps the verdict when the clock is too coarse to part the check from the scroll", async () => {
    const clock = vi
      .spyOn(performance, "now")
      .mockReturnValue(Number(document.timeline.currentTime));

    try {
      document.body.innerHTML = SWAPPED;
      window.addEventListener("scroll", toggle);
      engine = await audit("aa", [contrast]);
      await engine.flushNow();
      await scrolledTo(300);
    } finally {
      clock.mockRestore();
    }

    press();

    await expect(seenFor(engine, 2500)).resolves.toStrictEqual([""]);
  });

  it.each([
    [
      "a script sets on the root",
      SWAPPED,
      () => {
        document.documentElement.classList.add("pale");
      },
    ],
    [
      "a new stylesheet brings",
      SWAPPED,
      () => {
        document.body.append(
          Object.assign(document.createElement("style"), {
            textContent:
              "html, header { background: #fff !important } header { color: #ccc !important }",
          })
        );
      },
    ],
    [
      "only the sections of the page take",
      `${SWAPPED}<style>
        html, html.pale { background: none }
        main { position: absolute; top: 0; width: 200px }
        section { height: 300px; background: #111 }
        html.pale section { background: #fff }
      </style><main><section></section><section></section><section></section></main>`,
      () => {
        document.documentElement.classList.add("pale");
      },
    ],
  ])("judges a theme that %s soon after a scroll", async (_, page, change) => {
    document.body.innerHTML = page;
    engine = await audit("aa", [contrast]);

    const checked = engine;

    await scrolledTo(200);
    await pause(300);
    change();

    await expect
      .poll(() => tiersIn(checked), { timeout: 5000 })
      .toBe("certain");

    await pause(1500);
    await scrolledTo(260);

    await expect(seenFor(checked, 1500)).resolves.toStrictEqual(["certain"]);
  });

  it("keeps the verdict of a header that answers late after a press while the root keeps changing", async () => {
    document.body.innerHTML = SWAPPED;

    let count = 0;

    const beat = window.setInterval(() => {
      count += 1;
      document.documentElement.dataset.note = String(count);
    }, 100);

    window.addEventListener("scroll", soon);

    try {
      engine = await audit("aa", [contrast]);
      press();
      document.documentElement.dataset.note = "pressed";
      await scrolledTo(300);

      await expect(seenFor(engine, 3000)).resolves.toStrictEqual([""]);
    } finally {
      window.clearInterval(beat);
    }
  });

  it("keeps the verdict of a header that answers the scroll late and slowly", async () => {
    document.body.innerHTML = SWAPPED;
    header()?.classList.add("slow");
    window.addEventListener("scroll", later);
    engine = await audit("aa", [contrast]);

    await scrolledTo(300);

    await expect(seenFor(engine, 3000)).resolves.toStrictEqual([""]);
  });

  it("keeps the verdict when a harmless attribute changed long before the scroll", async () => {
    document.body.innerHTML = SWAPPED;
    window.addEventListener("scroll", toggle);
    engine = await audit("aa", [contrast]);

    await pause(AFTER_SCROLL_MS);
    document.documentElement.dataset.note = "seen";
    await pause(1500);
    await scrolledTo(300);

    await expect(seenFor(engine, 2500)).resolves.toStrictEqual([""]);
  });

  it("asks about a header that sticks on scroll over a banner the page moves through its stylesheet", async () => {
    document.body.innerHTML = `<style>
        header { position: absolute; inset: 0 0 auto 0; z-index: 10 }
        header.stuck { position: fixed }
        .banner { height: 600px; background: #111; transform: translateY(0px) }
      </style>
      <header>${words("#999")}</header>
      <div class="banner"></div>
      <div style="background: #fff">${LONG}</div>`;

    const rule = [...document.styleSheets]
      .flatMap((sheet) => [...sheet.cssRules])
      .find(
        (item): item is CSSStyleRule =>
          item instanceof CSSStyleRule && item.selectorText === ".banner"
      );

    const lag = (): void => {
      stick();

      rule?.style.setProperty(
        "transform",
        `translateY(${-window.scrollY * 0.4}px)`
      );
    };

    window.addEventListener("scroll", lag);

    try {
      engine = await audit("aa", [contrast]);

      expect(tiersIn(engine)).toBe(REPLAYS ? "" : "review");

      await scrolledTo(500);

      await expect(seenFor(engine, 1500)).resolves.not.toContain("certain");
    } finally {
      window.removeEventListener("scroll", lag);
    }
  });

  it("keeps the failure of a button in a header that sticks on scroll while a tucked panel over it stays where it is (innovativelearninghub.com)", async () => {
    document.body.innerHTML = `<style>
        header { position: absolute; inset: 0 0 auto 0; z-index: 10 }
        header.stuck { position: fixed }
        aside { position: absolute; inset: 0 0 auto 0; height: 34px; background: #222; z-index: 11; transform: translateY(-34px) }
        a { display: inline-block; padding: 6px 20px; background: #fec20b }
      </style>
      <aside></aside>
      <header><a>${words("#fff")}</a></header>
      <div style="background: #fff">${LONG}</div>`;

    window.addEventListener("scroll", stick);

    try {
      engine = await audit("aa", [contrast]);

      expect(tiersIn(engine)).toBe("certain");

      await scrolledTo(300);

      await expect(seenFor(engine, 1500)).resolves.toStrictEqual(["certain"]);
    } finally {
      window.removeEventListener("scroll", stick);
    }
  });
});
