import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { BLANK_MS } from "../src/core/placeholder";
import { clippedText } from "../src/rules/clipped-text";
import { contrast } from "../src/rules/contrast";
import { name } from "../src/rules/name";
import { nonTextContrast } from "../src/rules/non-text-contrast";
import { placeholderLabel } from "../src/rules/placeholder-label";
import { userSelect } from "../src/rules/user-select";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

const BLANK_WAIT = { interval: 100, timeout: BLANK_MS * 2 };

const SHADOW_WAIT = { interval: 100, timeout: 10_000 };

const engines: Engine[] = [];

const found = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(({ el, rule, tier }) => `${el.id}:${rule}:${tier}`)
    .toSorted();

const started = async (
  html: string,
  rules: Parameters<typeof audit>[1],
  level: Parameters<typeof audit>[0] = "aa"
): Promise<Engine> => {
  document.body.innerHTML = html;

  const engine = await audit(level, rules);

  engines.push(engine);
  await settle(engine);

  return engine;
};

const byId = (id: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(`#${id}`);

  if (el === null) {
    throw new Error(`no #${id} in the fixture`);
  }

  return el;
};

const paused = (el: Element, frames: Keyframe[]): Animation => {
  const animation = el.animate(frames, {
    duration: 1000,
    iterations: Infinity,
  });

  animation.currentTime = 500;
  animation.pause();

  return animation;
};

const card = (id: string, color: string): string =>
  `<p id="${id}" style="flex:none;width:100px;height:60px;margin:0 0 40px;font:16px/20px sans-serif;color:${color}">A quote</p>`;

describe("findings that follow the page without a rescan", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
  });

  it("drops the finding of a button when a class shows text inside it", async () => {
    const engine = await started(
      `<style>#ask{background:#fff;border:0;padding:12px;color:#111}.off{display:none}</style>
      <button id="ask"><svg width="20" height="20"><path d="M2 2h16v16H2z" fill="#ddd"/></svg><span id="word" class="off">Ask</span></button>`,
      [name, nonTextContrast]
    );
    const before = found(engine);

    byId("word").className = "";
    await settle(engine);

    expect({ after: found(engine), before }).toStrictEqual({
      after: [],
      before: ["ask:name:certain", "ask:non-text-contrast:certain"],
    });
  });

  it.each([
    ["the top", 0],
    ["the middle", 1400],
  ])(
    "judges a see-through button fixed to the corner the same when the check starts at %s (mecshopping.it)",
    async (_, top) => {
      document.body.innerHTML = `<div style="position:fixed;right:20px;top:40px;z-index:2"><button id="up" aria-label="Back to top" style="display:flex;padding:8px;border:0;background:rgba(0,0,0,.8);color:#fff;opacity:.5"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M2 2h20v20H2z" fill="currentColor"/></svg></button></div>
        <div style="height:1200px;background:#fff"></div><div style="height:3000px;background:#123"></div>`;

      window.scrollTo(0, top);

      const engine = await audit("aa", [nonTextContrast]);

      engines.push(engine);
      await settle(engine);

      const verdicts = found(engine);

      window.scrollTo(0, 0);

      expect(verdicts).toStrictEqual(["up:non-text-contrast:certain"]);
    }
  );

  const ICON =
    '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M2 2h20v20H2z" fill="currentColor"/></svg>';

  const upButton = (style: string): string =>
    `<button id="up" aria-label="Back to top" style="display:flex;padding:8px;border:0;background:none;color:#fff;${style}">${ICON}</button>`;

  const inBar = (style: string, section: string): string =>
    `<div style="position:fixed;left:0;top:0;width:200px;padding:20px;background:rgba(0,0,0,.4);z-index:2">${upButton(style)}</div>${section}`;

  it.each([
    [
      "a section as gray as the page under the bar and the button",
      inBar(
        "background:rgba(255,255,255,.25)",
        '<div style="height:4000px;background:rgb(179,179,179)"></div>'
      ),
    ],
    [
      "a section as gray as the page under the bar",
      inBar(
        "",
        '<div style="height:4000px;background:rgb(153,153,153)"></div>'
      ),
    ],
    [
      "a white section in a group with a blend mode",
      inBar(
        "",
        '<div style="height:4000px;mix-blend-mode:difference"><div style="height:4000px;background:#fff"></div></div>'
      ),
    ],
    [
      "a white section in an inverted group",
      inBar(
        "",
        '<div style="height:4000px;filter:invert(1)"><div style="height:4000px;background:#fff"></div></div>'
      ),
    ],
    [
      "a layer in a half clear group",
      `<div style="background:#000;height:300px"><div style="position:relative;opacity:.5;height:80px;background:#999"><div style="position:absolute;inset:0;background:rgb(77,77,77)"></div><div style="position:relative">${upButton("")}</div></div></div>`,
    ],
    [
      "a white layer between a see-through bar and the button",
      `<div style="padding:20px;height:40px;background:rgba(0,0,0,.4)">${upButton("position:relative;z-index:2;color:#666")}</div><div style="position:absolute;inset:0;z-index:1;background:#fff"></div>`,
    ],
  ])("never fails a clear icon over %s", async (_, html) => {
    document.body.innerHTML = html;

    const engine = await audit("aa", [nonTextContrast]);

    engines.push(engine);
    await settle(engine);

    expect(found(engine)).not.toContain("up:non-text-contrast:certain");
  });

  it("keeps the answer for a cross in a button that scrolls with its box", async () => {
    document.body.innerHTML = `<style>#up::before{content:"×";position:absolute;margin:8px}</style><div id="box" style="position:relative;overflow:auto;height:200px"><button id="up" aria-label="Close" style="display:block;width:40px;height:40px;margin-top:120px;padding:0;border:0;background:#fff;font:24px/1 Arial;color:#bbb"></button><div style="height:900px"></div></div>`;
    document.querySelector("#box")?.scrollTo(0, 100);

    const engine = await audit("aa", [nonTextContrast]);

    engines.push(engine);
    await settle(engine);

    expect(found(engine)).toStrictEqual(["up:non-text-contrast:certain"]);
  });

  it("ignores text parked below its box by a reveal animation", async () => {
    const engine = await started(
      `<div id="box" style="overflow:hidden;height:56px;font:40px/56px sans-serif"><div style="transform:translateY(100%);opacity:0">3 billion users</div></div>`,
      [clippedText]
    );

    expect(found(engine)).toStrictEqual([]);
  });

  it("asks about text a loop does not carry through the box", async () => {
    const lines = "one two three four five six seven eight nine ten ".repeat(4);
    const box = (id: string, frames: string): string =>
      `<style>@keyframes ${id} { ${frames} }</style><div id="${id}" style="overflow:hidden;height:20px;width:200px;font:16px/20px sans-serif"><div style="animation:${id} 9s linear infinite">${lines}</div></div>`;
    const engine = await started(
      box("ticker", "to { transform: translateY(-50%) }") +
        box("pulse", "50% { transform: scale(1) }"),
      [clippedText]
    );

    expect(found(engine)).toStrictEqual(["pulse:clipped-text:review"]);
  });

  it.each([
    ["column", "translateY(-600px)"],
    ["row", "translateX(-600px)"],
  ])(
    "judges text once a loop in a %s carries it into view (oximy.com)",
    async (direction, end) => {
      const engine = await started(
        `<div style="overflow:hidden;width:300px;height:300px;background:#fff"><div id="track" style="display:flex;flex-direction:${direction}">${card("near", "#aaa")}${card("dark", "#111").repeat(4)}${card("far", "#aaa")}${card("fine", "#111")}</div></div>`,
        []
      );

      engine.stop();

      const loop = paused(byId("track"), [
        { transform: "none" },
        { transform: end },
      ]);

      loop.currentTime = 0;

      const watched = await audit("aa", [contrast]);

      engines.push(watched);
      await settle(watched);

      const before = found(watched);

      loop.currentTime = 650;

      await expect
        .poll(() => found(watched))
        .toStrictEqual(["far:contrast:certain", "near:contrast:certain"]);

      loop.currentTime = 0;
      await settle(watched);

      expect({ after: found(watched), before }).toStrictEqual({
        after: ["far:contrast:certain", "near:contrast:certain"],
        before: ["near:contrast:certain"],
      });
    }
  );

  it.each(["scale(0.02)", "scale(0)", "none"])(
    "gives the same user-select answer for a slide under %s",
    async (transform) => {
      const engine = await started(
        `<div style="transform:${transform};overflow:hidden;width:300px"><p id="quote" style="user-select:none;overflow:hidden">A quote from a customer that people may want to copy into a message or a document.</p></div>`,
        [userSelect]
      );

      expect(found(engine)).toStrictEqual(["quote:user-select:improve"]);
    }
  );

  it("keeps one answer while a script deletes and types a placeholder", async () => {
    const engine = await started(
      `<textarea id="ask" placeholder="Ask anything"></textarea>`,
      [name, placeholderLabel]
    );

    byId("ask").setAttribute("placeholder", "Ask any");
    await settle(engine);

    const before = found(engine);

    byId("ask").setAttribute("placeholder", "");
    await settle(engine);

    const during = found(engine);

    expect({ before, during }).toStrictEqual({ before, during: before });

    byId("ask").removeAttribute("placeholder");

    await expect
      .poll(async () => {
        await settle(engine);

        return found(engine);
      }, BLANK_WAIT)
      .toStrictEqual(["ask:name:certain"]);
  });

  it("keeps one answer while a script swaps a placeholder for the first time and reports the field once it stays empty", async () => {
    const engine = await started(`<input id="find" placeholder="Search">`, [
      name,
      placeholderLabel,
    ]);
    const before = found(engine);

    byId("find").setAttribute("placeholder", "");
    await settle(engine);

    expect({ before, during: found(engine) }).toStrictEqual({
      before: ["find:placeholder-label:review"],
      during: before,
    });

    await expect
      .poll(async () => {
        await settle(engine);

        return found(engine);
      }, BLANK_WAIT)
      .toStrictEqual(["find:name:certain"]);
  });

  it.each([
    [
      "matkahuolto.fi",
      "<noscript><p>A photo of the staff at the depot</p></noscript>",
    ],
    [
      "a closed note",
      '<p style="display: none">A photo of the staff at the depot</p>',
    ],
  ])(
    "leaves words that are never drawn out of a cut box above the screen: %s",
    async (_name, words) => {
      document.body.innerHTML = `<div style="width: 300px; height: 60px; overflow: hidden"><div style="height: 90px"></div>${words}</div><div style="height: 4000px"></div>`;
      window.scrollTo(0, 2000);

      const engine = await audit("aa", [clippedText]);

      engines.push(engine);
      await settle(engine);
      window.scrollTo(0, 0);

      expect(found(engine)).toStrictEqual([]);
    }
  );

  it("asks about clipped text that a transform does not move out of its box", async () => {
    const lines = "one two three four five six seven eight nine ten ".repeat(4);
    const engine = await started(
      ["translateZ(0)", "translateY(2px)", "translateY(-100%)"]
        .map(
          (move, at) =>
            `<div id="box${at}" style="overflow:hidden;height:20px;width:200px;font:16px/20px sans-serif"><div style="transform:${move}">${lines}</div></div>`
        )
        .join(""),
      [clippedText]
    );

    expect(found(engine)).toStrictEqual([
      "box0:clipped-text:review",
      "box1:clipped-text:review",
      "box2:clipped-text:review",
    ]);
  });

  it.each([
    { frames: [{ opacity: 0 }, { opacity: 1 }], move: "fades", style: "" },
    {
      frames: [
        { transform: "translateY(0)" },
        { transform: "translateY(300px)" },
      ],
      move: "slides inside a clip",
      style: "overflow:hidden",
    },
    {
      frames: [
        { transform: "translateY(0)" },
        { transform: "translateY(300px)" },
      ],
      move: "slides freely",
      style: "",
    },
  ])(
    "keeps a certain icon below a pinned layer while a part of it $move",
    async ({ frames, style }) => {
      const engine = await started(
        `<div style="height:1600px"><div style="position:sticky;top:0;height:100vh;z-index:2;background:#fff;${style}"><div id="part" style="position:absolute;top:100px;width:80px;height:80px;background:#000"></div></div></div>
        <div style="height:1500px"></div>
        <button id="icon" aria-label="Add" style="background:#fff;border:0;padding:12px"><svg width="20" height="20"><path d="M2 2h16v16H2z" fill="#ddd"/></svg></button>`,
        [nonTextContrast]
      );
      const before = found(engine);

      paused(byId("part"), frames);
      engine.rescan();
      await settle(engine);

      expect({ before, during: found(engine) }).toStrictEqual({
        before: ["icon:non-text-contrast:certain"],
        during: ["icon:non-text-contrast:certain"],
      });
    }
  );

  it("follows the choice in a select that styles its placeholder option", async () => {
    const engine = await started(
      `<style>#pick{appearance:none;border:1px solid #ddd;padding:8px;font:14px Arial;color:#111;background:#fff}#pick:has(option[value=""]:checked){color:#aaa}</style><select id="pick"><option value="">Country</option><option value="ua">Ukraine</option></select>`,
      [contrast]
    );

    const choose = async (value: string): Promise<string[]> => {
      await userEvent.selectOptions(byId("pick"), value);
      await settle(engine);

      return found(engine);
    };

    expect([found(engine), await choose("ua"), await choose("")]).toStrictEqual(
      [["pick:contrast:certain"], [], ["pick:contrast:certain"]]
    );
  });

  it("checks a form again after a reset", async () => {
    const engine = await started(
      `<style>select{appearance:none;background:#fff;color:#111}select:has(option[value=""]:checked),label:has(:checked){color:#bbb}label{background:#fff;color:#111}</style><form><select id="pick" aria-label="Country"><option value="">Country</option><option value="ua" selected>Ukraine</option></select><p><label id="news"><input type="checkbox" id="tick">News</label></p><button type="reset" id="undo">Undo</button></form>`,
      [contrast]
    );
    const before = found(engine);

    await userEvent.selectOptions(byId("pick"), "");
    byId("tick").click();
    await settle(engine);

    const changed = found(engine);

    byId("undo").click();

    await expect.poll(() => found(engine)).toStrictEqual([]);

    expect([before, changed]).toStrictEqual([
      [],
      ["news:contrast:certain", "pick:contrast:certain"],
    ]);
  });

  it("checks a control again that belongs to the form from outside", async () => {
    const engine = await started(
      `<style>select{appearance:none;background:#fff;color:#111}select:has(option[value=""]:checked){color:#bbb}</style><form id="f"><input name="querySelectorAll" type="hidden"><button type="reset" id="undo">Undo</button></form><select id="pick" form="f" aria-label="Country"><option value="">Country</option><option value="ua" selected>Ukraine</option></select>`,
      [contrast]
    );

    await userEvent.selectOptions(byId("pick"), "");
    await settle(engine);

    const changed = found(engine);

    byId("undo").click();

    await expect.poll(() => found(engine)).toStrictEqual([]);

    expect(changed).toStrictEqual(["pick:contrast:certain"]);
  });

  it("decides on text below a photo once the photo has loaded", async () => {
    const engine = await started(
      `<div style="position:relative;width:300px;height:420px;background:#fff"><img id="photo" data-src="/a.jpg" alt="Shoe" style="width:100%"><span id="price" style="position:absolute;right:8px;bottom:8px;color:#bbb">$120</span></div>`,
      [contrast]
    );
    const before = found(engine);
    const canvas = new OffscreenCanvas(30, 30);

    canvas.getContext("2d")?.fillRect(0, 0, 30, 30);

    const url = URL.createObjectURL(await canvas.convertToBlob());

    byId("photo").setAttribute("src", url);

    await expect
      .poll(() => found(engine), SHADOW_WAIT)
      .toStrictEqual(["price:contrast:certain"]);

    URL.revokeObjectURL(url);

    expect(before).toStrictEqual(["price:contrast:review"]);
  });

  it("checks a select in a shadow root when someone picks an option", async () => {
    const engine = await started(`<div id="host"></div>`, [contrast]);
    const shadow = byId("host").attachShadow({ mode: "open" });

    shadow.innerHTML = `<style>select{appearance:none;background:#fff;color:#111}select:has(option[value=""]:checked){color:#bbb}</style><select id="pick" aria-label="Country"><option value="">Country</option><option value="ua">Ukraine</option></select>`;
    byId("host").toggleAttribute("data-ready");

    await expect
      .poll(() => found(engine), SHADOW_WAIT)
      .toStrictEqual(["pick:contrast:certain"]);

    const select = shadow.querySelector("select");

    if (select === null) {
      throw new Error("no select");
    }

    await userEvent.selectOptions(select, "ua");

    await expect.poll(() => found(engine), SHADOW_WAIT).toStrictEqual([]);
  });

  it.each([
    ["certain", "a bar it fails on over any color", 0.9],
    ["review", "a bar that lets the page through", 0.3],
  ])(
    "answers %s at every scroll position for an icon in %s (ae.studio)",
    async (tier, _name, alpha) => {
      const html = `<div style="display:flex;flex-direction:column;height:4000px;background:#f4f2ee"><noscript>No script</noscript><nav style="position:sticky;top:16px;z-index:5;height:60px;margin:16px 0 0;background:rgba(244,242,238,${alpha})"><button id="more" aria-label="More" style="margin:20px;width:24px;height:24px;border:0;padding:0;background:none;color:#aaa"><svg width="24" height="24" style="display:block"><path d="M2 8h20v4H2z" fill="currentColor"/></svg></button></nav><section style="position:relative;height:400px;margin-top:-80px;background:linear-gradient(#fff,#333)"></section></div>`;
      const seen: string[][] = [];

      for (const y of [0, 1500]) {
        // eslint-disable-next-line no-await-in-loop
        const engine = await started(html, [nonTextContrast]);

        scrollTo(0, y);
        // eslint-disable-next-line no-await-in-loop
        await settle(engine);
        seen.push(found(engine));
        engine.stop();

        // eslint-disable-next-line no-await-in-loop
        const fresh = await audit("aa", [nonTextContrast]);

        engines.push(fresh);
        seen.push(found(fresh));
        scrollTo(0, 0);
      }

      expect(seen).toStrictEqual(
        Array.from({ length: 4 }, () => [`more:non-text-contrast:${tier}`])
      );
    }
  );

  it("keeps a failure in a sticky bar whose painting cannot be read, at any scroll position", async () => {
    document.body.innerHTML = `<div style="height:4000px;background:#fff"><header style="position:sticky;top:0;height:60px"><div style="position:absolute;inset:0;background:navy;-webkit-box-reflect:below 0px"></div><p id="tagline" style="position:relative;margin:0;padding:20px;color:rgb(119,119,119)">Free shipping today</p></header></div>`;

    const seen: string[][] = [];

    for (const y of [1500, 0]) {
      scrollTo(0, y);
      // eslint-disable-next-line no-await-in-loop
      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      seen.push(found(engine));
    }

    expect(seen).toStrictEqual([
      ["tagline:contrast:certain"],
      ["tagline:contrast:certain"],
    ]);
  });

  it("keeps the answer about a text once a scroll script changes what is behind it off screen (pulse.red)", async () => {
    const engine = await started(
      `<div style="position:relative;height:4000px"><div id="disc" style="position:absolute;left:0;top:0;width:600px;height:400px;background:#d0021b"></div><p style="position:relative;margin:0;padding:20px"><a id="login" href="/login" style="color:#fefefe">Log in</a></p></div>`,
      [contrast]
    );
    const disc = byId("disc");

    const shrink = (): void => {
      disc.style.width = scrollY > 100 ? "0px" : "600px";
    };

    const seen = [found(engine)];

    addEventListener("scroll", shrink);

    try {
      for (const [y, width] of [
        [2000, "0px"],
        [0, "600px"],
      ] as const) {
        scrollTo(0, y);
        // eslint-disable-next-line no-await-in-loop
        await expect.poll(() => disc.style.width).toBe(width);
        // eslint-disable-next-line no-await-in-loop
        await settle(engine);
        seen.push(found(engine));
      }
    } finally {
      removeEventListener("scroll", shrink);
    }

    expect(seen[0]).not.toContain("login:contrast:certain");
    expect(seen).toStrictEqual([seen[0], seen[0], seen[0]]);
  });

  it("checks a text again when it comes back over what a scroll script changed for good", async () => {
    const engine = await started(
      `<div style="position:relative;height:4000px"><div id="disc" style="position:absolute;left:0;top:0;width:600px;height:400px;background:#d0021b"></div><p style="position:relative;margin:0;padding:20px"><a id="login" href="/login" style="color:#fefefe">Log in</a></p></div>`,
      [contrast]
    );
    const seen = [found(engine)];

    addEventListener(
      "scroll",
      () => {
        byId("disc").style.width = "0px";
      },
      { once: true }
    );

    scrollTo(0, 2000);
    await expect.poll(() => byId("disc").style.width).toBe("0px");
    await settle(engine);
    seen.push(found(engine));
    scrollTo(0, 0);

    expect(seen[1]).toStrictEqual(seen[0]);

    await expect
      .poll(() => found(engine), SHADOW_WAIT)
      .toStrictEqual(["login:contrast:certain"]);
  });

  it("reports a text off screen when a change without scrolling breaks it", async () => {
    const engine = await started(
      `<div style="position:relative;height:4000px"><div id="disc" style="position:absolute;left:0;top:0;width:600px;height:400px;background:#d0021b"></div><p style="position:relative;margin:0;padding:20px"><a id="login" href="/login" style="color:#fefefe">Log in</a></p></div>`,
      [contrast]
    );

    scrollTo(0, 2000);
    await settle(engine);

    byId("disc").dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true })
    );

    byId("disc").style.width = "0px";

    await expect
      .poll(() => found(engine), SHADOW_WAIT)
      .toStrictEqual(["login:contrast:certain"]);

    scrollTo(0, 0);
  });

  it.each([
    [
      "a new stylesheet",
      (): void => {
        const sheet = document.createElement("style");

        sheet.textContent = "#disc{background:#fff!important}";
        document.head.append(sheet);
      },
    ],
    [
      "a stylesheet in the body",
      (): void => {
        const sheet = document.createElement("style");

        sheet.textContent = "#disc{background:#fff!important}";
        document.body.append(sheet);
      },
    ],
    [
      "a removed layer",
      (): void => {
        byId("disc").remove();
      },
    ],
    [
      "a move to another box",
      (): void => {
        byId("white").append(byId("login"));
      },
    ],
  ])(
    "reports a text off screen after a scroll script touched the page and %s broke it",
    async (_, change) => {
      const sheets = document.head.childElementCount;
      const engine = await started(
        `<div style="position:relative;height:4000px"><div id="disc" style="position:absolute;left:0;top:0;width:600px;height:200px;background:#d0021b"></div><p style="position:relative;margin:0;padding:20px"><a id="login" href="/login" style="color:#fefefe">Log in</a></p><p id="white" style="position:absolute;top:400px;background:#fff"></p></div>`,
        [contrast]
      );

      addEventListener(
        "scroll",
        () => {
          byId("disc").style.width = "599px";
        },
        { once: true }
      );

      scrollTo(0, 2000);
      await expect.poll(() => byId("disc").style.width).toBe("599px");
      await settle(engine);

      byId("disc").dispatchEvent(
        new PointerEvent("pointerdown", { bubbles: true })
      );

      change();

      try {
        await expect
          .poll(() => found(engine), SHADOW_WAIT)
          .toStrictEqual(["login:contrast:certain"]);
      } finally {
        for (const node of [...document.head.children].slice(sheets)) {
          node.remove();
        }

        scrollTo(0, 0);
      }
    }
  );

  it("checks a text that comes back in every instance on the page", async () => {
    const engine = await started(
      `<div style="position:relative;height:4000px"><div id="disc" style="position:absolute;left:0;top:0;width:600px;height:400px;background:#d0021b"></div><p style="position:relative;margin:0;padding:20px"><a id="login" href="/login" style="color:#fefefe">Log in</a></p></div>`,
      [contrast]
    );
    const other = await audit("aa", [contrast]);

    engines.push(other);
    await settle(other);

    addEventListener(
      "scroll",
      () => {
        byId("disc").style.width = "0px";
      },
      { once: true }
    );

    scrollTo(0, 2000);
    await expect.poll(() => byId("disc").style.width).toBe("0px");
    await settle(engine);
    await settle(other);
    scrollTo(0, 0);

    await expect
      .poll(() => [found(engine), found(other)], SHADOW_WAIT)
      .toStrictEqual([["login:contrast:certain"], ["login:contrast:certain"]]);
  });

  it("checks a panel that css opens when a radio is ticked", async () => {
    const engine = await started(
      `<style>.panel{display:none;color:#bbb;background:#fff}#one:checked~#first,#two:checked~#second{display:block}label:has(:checked){color:#bbb}label{background:#fff;color:#111}</style><input type="radio" name="tab" id="one" aria-label="One" checked><input type="radio" name="tab" id="two" aria-label="Two"><p class="panel" id="first" style="color:#111">First</p><p class="panel" id="second">Second</p><p><label id="weekly"><span><input type="radio" name="plan" checked></span>Weekly</label></p><p><label id="daily"><span><input type="radio" name="plan" id="day"></span>Daily</label></p>`,
      [contrast]
    );

    const tick = async (id: string): Promise<string[]> => {
      byId(id).click();
      await settle(engine);

      return found(engine);
    };

    expect([
      found(engine),
      await tick("two"),
      await tick("day"),
      await tick("one"),
    ]).toStrictEqual([
      ["weekly:contrast:certain"],
      ["second:contrast:certain", "weekly:contrast:certain"],
      ["daily:contrast:certain", "second:contrast:certain"],
      ["daily:contrast:certain"],
    ]);
  });
});
