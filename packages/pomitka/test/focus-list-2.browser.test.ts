import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { ariaAttr } from "../src/rules/aria-attr";
import { name } from "../src/rules/name";
import { role } from "../src/rules/role";
import { videoInline } from "../src/rules/video-inline";
import {
  CHECK,
  FIX,
  IMPROVE,
  LONG,
  bucketsOf,
  byKey,
  cleanup,
  click,
  focusedKey,
  frames,
  headOf,
  lineDrawn,
  lines,
  linesOf,
  motion,
  mount,
  need,
  peekOf,
  press,
  problemsOf,
  rectOf,
  rolling,
  scrollerOf,
  switchesOf,
  trailOf,
  valuesOf,
} from "./focus-list-kit";

describe("settings checks", () => {
  afterEach(cleanup);

  it("lists WCAG categories without counts and hides the ones turned off", async () => {
    const { shadow } = await mount(`${FIX}${CHECK}${IMPROVE}`);

    await press(byKey(shadow, "bar:settings"), "{Enter}");

    expect([
      trailOf(shadow, "main:wcag"),
      trailOf(shadow, "main:improve"),
      shadow.querySelector('[role="menu"], [aria-haspopup]'),
    ]).toStrictEqual(["7 of 7", "8 of 8", null]);

    await click(need(shadow, "main:wcag"));

    expect([
      switchesOf(shadow),
      [...shadow.querySelectorAll(".settings .trail")].some((node) =>
        /\d/u.test(node.textContent ?? "")
      ),
    ]).toStrictEqual([
      [
        "contrast:true",
        "names:true",
        "targets:true",
        "focus:true",
        "aria:true",
        "structure:true",
        "page:true",
      ],
      false,
    ]);

    await click(need(shadow, "rule:names"));

    expect([
      need(shadow, "rule:names").getAttribute("aria-checked"),
      trailOf(shadow, "rule:names"),
    ]).toStrictEqual(["false", "Off"]);

    await click(need(shadow, "back"));
    await click(need(shadow, "bar:list"));

    expect([
      problemsOf(shadow),
      bucketsOf(shadow),
      byKey(shadow, "home") === null,
    ]).toStrictEqual([["role"], [], false]);
  });

  it("turns improve categories off apart from WCAG ones", async () => {
    const { shadow, views } = await mount(`${FIX}${IMPROVE}`);

    await press(byKey(shadow, "bar:settings"), "{Enter}");
    await click(need(shadow, "main:improve"));

    expect(switchesOf(shadow)).toStrictEqual([
      "improve-media:true",
      "improve-touch:true",
      "improve-input:true",
      "improve-motion:true",
      "improve-links:true",
      "improve-pointer:true",
      "improve-modes:true",
      "improve-layout:true",
    ]);

    await click(need(shadow, "rule:improve-media"));
    await click(need(shadow, "back"));

    expect([
      trailOf(shadow, "main:improve"),
      trailOf(shadow, "main:wcag"),
      [...(views.at(-1)?.off ?? [])],
    ]).toStrictEqual(["7 of 8", "7 of 7", ["improve-media"]]);

    await click(need(shadow, "bar:list"));

    expect([headOf(shadow), byKey(shadow, "home")]).toStrictEqual([
      "To fix1",
      null,
    ]);
  });

  it("goes back from a subpage with ArrowLeft to the row it came from", async () => {
    const { shadow } = await mount(FIX);

    await press(byKey(shadow, "bar:settings"), "{Enter}");
    await press(byKey(shadow, "main:improve"), "{ArrowRight}");

    expect(focusedKey(shadow)).toBe("back");

    await press(byKey(shadow, "rule:improve-touch"), "{ArrowLeft}");

    expect(focusedKey(shadow)).toBe("main:improve");
  });
});

describe("wcag level", () => {
  afterEach(cleanup);

  it("toggles in place and rolls the value on a click", async () => {
    const { instance, shadow } = await mount(FIX);

    await press(byKey(shadow, "bar:settings"), "{Enter}");

    const row = need(shadow, "main:level");

    expect([
      row.localName,
      row.getAttribute("aria-label"),
      valuesOf(shadow),
    ]).toStrictEqual(["button", "WCAG level, AA", ["AA"]]);

    await click(row);

    expect([
      instance.level(),
      need(shadow, "main:level").getAttribute("aria-label"),
      valuesOf(shadow),
      rolling(shadow) > 0,
      need(shadow, "main:level") === row,
    ]).toStrictEqual(["aaa", "WCAG level, AAA", ["AAA", "AA"], true, true]);

    await motion(shadow);
    await frames();

    expect(valuesOf(shadow)).toStrictEqual(["AAA"]);

    await click(row);

    expect([instance.level(), valuesOf(shadow)]).toStrictEqual([
      "aa",
      ["AA", "AAA"],
    ]);
  });

  it("ends three rapid clicks on the right value without leftover text", async () => {
    const { instance, shadow } = await mount(FIX);

    await press(byKey(shadow, "bar:settings"), "{Enter}");

    const row = need(shadow, "main:level");
    const most: number[] = [];

    await userEvent.tripleClick(row);

    for (let step = 0; step < 12; step += 1) {
      most.push(valuesOf(shadow).length);
      await frames(1);
    }

    await motion(shadow);
    await frames();

    expect([
      instance.level(),
      valuesOf(shadow),
      Math.max(...most),
      shadow.querySelector("[data-rolling]"),
    ]).toStrictEqual(["aaa", ["AAA"], 2, null]);
  });

  it("toggles without motion from the keyboard", async () => {
    const { instance, shadow } = await mount(FIX);

    await press(byKey(shadow, "bar:settings"), "{Enter}");
    await press(byKey(shadow, "main:level"), "{Enter}");

    expect([
      instance.level(),
      valuesOf(shadow),
      rolling(shadow),
      shadow.activeElement?.getAttribute("aria-label"),
    ]).toStrictEqual(["aaa", ["AAA"], 0, "WCAG level, AAA"]);

    await press(byKey(shadow, "main:level"), " ");

    expect([instance.level(), valuesOf(shadow)]).toStrictEqual(["aa", ["AA"]]);
  });

  it("crossfades in place under reduced motion", async () => {
    const original = globalThis.matchMedia.bind(globalThis);

    vi.spyOn(globalThis, "matchMedia").mockImplementation((query) => {
      const list = original(query);

      return query.includes("prefers-reduced-motion")
        ? Object.assign(Object.create(list) as MediaQueryList, {
            matches: true,
          })
        : list;
    });

    const { instance, shadow } = await mount(FIX);

    await press(byKey(shadow, "bar:settings"), "{Enter}");
    await click(need(shadow, "main:level"));

    const moved = [...shadow.querySelectorAll(".slot > span")]
      .flatMap((node) => node.getAnimations())
      .flatMap((animation) =>
        animation.effect instanceof KeyframeEffect
          ? animation.effect.getKeyframes()
          : []
      )
      .filter((frame) => "transform" in frame || "filter" in frame);

    expect([
      instance.level(),
      valuesOf(shadow),
      rolling(shadow),
      moved,
    ]).toStrictEqual(["aaa", ["AAA", "AA"], 2, []]);
  });

  it("stays put when the level is locked", async () => {
    const { instance, shadow } = await mount(FIX, { levelLocked: true });

    await press(byKey(shadow, "bar:settings"), "{Enter}");

    const row = need(shadow, "panel:settings").querySelector<HTMLElement>(
      ".row"
    );

    expect([
      byKey(shadow, "main:level")?.getAttribute("aria-label"),
      byKey(shadow, "main:level")?.getAttribute("aria-disabled"),
      shadow.querySelector('[data-act="level"]'),
      row?.textContent,
    ]).toStrictEqual(["WCAG level, AA, locked", "true", null, "WCAG levelAA"]);

    row?.click();
    await frames();

    expect(instance.level()).toBe("aa");
  });
});

describe("list height", () => {
  afterEach(cleanup);

  it("caps the list at half the viewport with a half row peeking", async () => {
    const { shadow } = await mount(LONG, { rules: [name, role, ariaAttr] });

    await click(need(shadow, "bar:list"));

    const scroller = scrollerOf(shadow);
    const list = need(shadow, "panel:list").getBoundingClientRect();
    const { bottom } = scroller.getBoundingClientRect();
    const cut = [...shadow.querySelectorAll<HTMLElement>(".rows > button")]
      .map((row) => row.getBoundingClientRect())
      .find((box) => box.top < bottom && box.bottom > bottom);

    expect([
      list.height <= Math.round(innerHeight / 2) + 0.5,
      list.height > innerHeight / 2 - 32,
      cut ? Math.abs(bottom - cut.top - cut.height / 2) < 1 : false,
    ]).toStrictEqual([true, true, true]);
  });

  it("shows a line where the rows can scroll and moves nothing", async () => {
    const { shadow } = await mount(LONG, { rules: [name, role, ariaAttr] });

    await click(need(shadow, "bar:list"));
    await motion(shadow);

    const head = rectOf(shadow.querySelector(".list .top"));
    const foot = rectOf(shadow.querySelector(".list .foot"));
    const seen = [
      linesOf(shadow),
      await lines(shadow, 40),
      await lines(shadow, 100_000),
      await lines(shadow, 0),
    ];

    expect(seen).toStrictEqual([
      ["false", "true"],
      ["true", "true"],
      ["true", "false"],
      ["false", "true"],
    ]);

    expect([
      rectOf(shadow.querySelector(".list .top")),
      rectOf(shadow.querySelector(".list .foot")),
    ]).toStrictEqual([head, foot]);
  });

  it("keeps the footer still and a half row peeking while rows expand", async () => {
    const { shadow } = await mount(LONG, { rules: [name, role, ariaAttr] });

    await click(need(shadow, "bar:list"));
    await motion(shadow);

    const foot = JSON.stringify(rectOf(shadow.querySelector(".list .foot")));
    const seen: string[] = [];

    for (const id of ["role", "aria-attr", "role", "name"]) {
      await click(need(shadow, `problem:${id}`));
      await motion(shadow);
      await frames();

      seen.push(
        `${JSON.stringify(rectOf(shadow.querySelector(".list .foot")))} ${peekOf(shadow)}`
      );
    }

    expect(seen).toStrictEqual(Array.from({ length: 4 }, () => `${foot} half`));
  });

  it("draws the scroll lines right in the first frame of a page switch", async () => {
    const { shadow } = await mount(`${LONG}${CHECK}`, {
      rules: [name, role, ariaAttr],
    });

    await click(need(shadow, "bar:list"));
    await motion(shadow);

    const bottom = await lines(shadow, 100_000);
    const samples: string[] = [];

    const sample = (): void => {
      samples.push(linesOf(shadow).join(","));
    };

    await userEvent.click(need(shadow, "home"));

    for (let index = 0; index < 4; index += 1) {
      await new Promise((resolve) => {
        requestAnimationFrame(() => {
          sample();

          setTimeout(() => {
            sample();
            resolve(null);
          }, 0);
        });
      });
    }

    expect([bottom, headOf(shadow), [...new Set(samples)]]).toStrictEqual([
      ["true", "false"],
      "Findings",
      ["false,"],
    ]);
  });

  it("hides the scroll lines while the panel height animates", async () => {
    const { shadow } = await mount(`${LONG}${CHECK}`, {
      rules: [name, role, ariaAttr],
    });

    await click(need(shadow, "bar:list"));
    await motion(shadow);
    await click(need(shadow, "home"));
    await motion(shadow);

    const shadows: string[] = [];
    const done = performance.now() + 400;

    await userEvent.click(need(shadow, "bucket:certain"));

    while (performance.now() < done) {
      await frames(1);

      const list = shadow.querySelector<HTMLElement>(".list");

      if (list?.dataset.sizing === "true") {
        for (const node of shadow.querySelectorAll(".list :is(.cap,.foot)")) {
          shadows.push(getComputedStyle(node, "::after").opacity);
        }
      }
    }

    expect([shadows.length > 0, [...new Set(shadows)]]).toStrictEqual([
      true,
      ["0"],
    ]);
  });
});

describe("frame by frame", () => {
  afterEach(cleanup);

  it("never draws a scroll line without scroll and keeps the footer put", async () => {
    const { shadow } = await mount(`${LONG}${CHECK}`, {
      rules: [name, role, ariaAttr],
    });

    const wrong: string[] = [];
    const feet = new Set<number>();

    const watch = async (label: string, act: () => Promise<void>) => {
      feet.clear();

      const done = performance.now() + 500;

      await act();

      while (performance.now() < done) {
        await frames(1);

        const list = shadow.querySelector<HTMLElement>(".list");
        const scroll = list?.querySelector<HTMLElement>(".scroll");
        const foot = list?.querySelector<HTMLElement>(".foot");
        const cap = list?.querySelector<HTMLElement>(".cap");

        if (!(list && scroll)) {
          continue;
        }

        const up = scroll.scrollTop > 0.5;
        const down =
          scroll.scrollTop + scroll.clientHeight < scroll.scrollHeight - 0.5;

        if (lineDrawn(cap) && !up) {
          wrong.push(`${label}: header line`);
        }

        if (lineDrawn(foot) && !down) {
          wrong.push(`${label}: footer line`);
        }

        if (foot) {
          feet.add(Math.round(foot.getBoundingClientRect().bottom));
        }
      }

      if (label.startsWith("toggle") && feet.size > 1) {
        wrong.push(`${label}: footer moved ${[...feet].join(",")}`);
      }
    };

    await click(need(shadow, "bar:list"));
    await motion(shadow);

    const rows = shadow.querySelectorAll("[data-act='problem']").length;

    for (let index = 0; index < rows; index += 1) {
      await watch(`toggle ${index}`, async () => {
        await userEvent.click(
          shadow.querySelectorAll<HTMLElement>("[data-act='problem']")[index] ??
            document.body
        );
      });
    }

    for (const [label, key] of [
      ["home", "home"],
      ["check", "bucket:review"],
      ["home again", "home"],
      ["fix", "bucket:certain"],
    ] as const) {
      await watch(label, async () => {
        await userEvent.click(need(shadow, key));
      });
    }

    expect([...new Set(wrong)]).toStrictEqual([]);
  });
});

describe("card head", () => {
  afterEach(cleanup);

  it("shows the badges of the current finding and never overflows", async () => {
    const { panel, shadow } = await mount(
      '<video id="m" autoplay muted role="buton" aria-pressd="true" aria-chekced="true"></video>',
      { rules: [role, ariaAttr, videoInline] }
    );

    panel.openCard(document.querySelector("#m") ?? document.body);
    await frames();

    const pages: string[] = [];

    for (;;) {
      const head = shadow.querySelector<HTMLElement>(".card-head");
      const card = shadow.querySelector(".card")?.getBoundingClientRect();
      const box = head?.getBoundingClientRect();
      const pager = head?.querySelector(".pager")?.getBoundingClientRect();
      const title = shadow.querySelector(".card .title b")?.textContent ?? "";

      pages.push(
        `${[...(head?.querySelectorAll(".badge") ?? [])].map((badge) => badge.textContent).join("+")}|${title}|${head && box && card && pager ? head.scrollWidth <= head.clientWidth && box.right <= card.right && Math.abs(pager.right - box.right) < 1 : false}`
      );

      const next = byKey(shadow, "card:next");

      if (!(next instanceof HTMLButtonElement) || next.disabled) {
        break;
      }

      await click(next);
    }

    expect(pages).toStrictEqual([
      "ARIA|ARIA attribute does not exist|true",
      "ARIA|ARIA attribute does not exist|true",
      "ARIA|Role is not a valid ARIA role|true",
      "Media+Improve|Video opens full screen on iPhone|true",
    ]);
  });
});
