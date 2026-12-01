import { afterEach, describe, expect, it } from "vitest";
import { commands, userEvent } from "vitest/browser";

import { name } from "../src/rules/name";
import { SEL, frames, mount as mountUi, until } from "./ui-kit";

const PAGE = `
<style>#under:hover { background: rgb(255, 0, 0) }</style>
<div id="under" style="position:absolute;left:60px;top:200px;width:320px;height:80px;cursor:text"></div>
<button id="target" style="position:absolute;left:100px;top:220px;width:120px;height:40px"></button>
`;

type Step =
  | readonly ["move", number, number, number?]
  | readonly ["down" | "up"];

const pointer = async (steps: readonly Step[]): Promise<void> => {
  await (
    commands as unknown as {
      pointer: (steps: readonly Step[]) => Promise<void>;
    }
  ).pointer(steps);
};

const cleanups: (() => void)[] = [];

const mount = async (): Promise<{ host: Element; root: ShadowRoot }> => {
  const mounted = await mountUi(PAGE, [name]);

  cleanups.push(mounted.detach);

  await until(() => mounted.shadow.querySelector(SEL.badge) !== null);
  await frames(4);

  return { host: mounted.shadow.host, root: mounted.shadow };
};

const cardOpen = (): boolean =>
  [...document.querySelectorAll("*")].some(
    (el) =>
      el.tagName.startsWith("POMITKA") &&
      el.shadowRoot?.querySelector(SEL.card) !== null &&
      el.shadowRoot !== null
  );

const at = async (x: number, y: number): Promise<void> => {
  const under = document.querySelector("#under");

  if (!under) {
    throw new Error("no page element");
  }

  const box = under.getBoundingClientRect();

  await userEvent.hover(under, {
    force: true,
    position: { x: x - box.left, y: y - box.top },
  });

  await frames(4);
};

const chipPoint = (): { x: number; y: number } => {
  const box = document.querySelector("#target")?.getBoundingClientRect();

  if (!box) {
    throw new Error("no target");
  }

  return { x: box.left + 30, y: box.top - 15 };
};

describe("pointer over a chip", () => {
  afterEach(() => {
    for (const cleanup of cleanups.splice(0)) {
      cleanup();
    }

    document.body.replaceChildren();
  });

  it("keeps the page's hover and cursor off the element under the chip", async () => {
    const { host } = await mount();
    const under = document.querySelector("#under");
    const { x, y } = chipPoint();

    await at(x + 110, y);

    const beside = under?.matches(":hover");

    await at(x, y);
    await at(x + 1, y);

    const hit = document.elementFromPoint(x, y);
    const shield = host.shadowRoot?.firstElementChild;

    expect({
      beside,
      cursor: shield ? getComputedStyle(shield).cursor : "",
      hit: hit === host,
      over: under?.matches(":hover"),
    }).toStrictEqual({
      beside: true,
      cursor: "default",
      hit: true,
      over: false,
    });
  });

  it("opens the card on a click on the chip", async () => {
    await mount();
    const under = document.querySelector("#under");
    const { x, y } = chipPoint();
    let clicks = 0;

    under?.addEventListener("click", () => {
      clicks += 1;
    });

    await at(x, y);

    const box = under?.getBoundingClientRect();

    if (!under || !box) {
      throw new Error("no page element");
    }

    await userEvent.click(under, {
      force: true,
      position: { x: x - box.left, y: y - box.top },
    });

    await until(cardOpen);

    expect({
      card: cardOpen(),
      clicks,
    }).toStrictEqual({ card: true, clicks: 0 });
  });

  it("keeps the card open when a text selection starts inside it and ends outside", async () => {
    await mount();
    const under = document.querySelector("#under");
    const { x, y } = chipPoint();
    const box = under?.getBoundingClientRect();

    if (!under || !box) {
      throw new Error("no page element");
    }

    await at(x, y);

    await userEvent.click(under, {
      force: true,
      position: { x: x - box.left, y: y - box.top },
    });

    await until(cardOpen);

    const title = [...document.querySelectorAll("*")]
      .map((el) =>
        el.shadowRoot?.querySelector(`${SEL.card} h2, ${SEL.card} p`)
      )
      .find((el) => el !== null && el !== undefined);

    if (!title) {
      throw new Error("no card text");
    }

    const from = title.getBoundingClientRect();

    await pointer([
      ["move", from.left + 4, from.top + from.height / 2],
      ["down"],
      ["move", box.right - 10, box.bottom - 10, 8],
      ["up"],
    ]);

    await frames(30);

    expect(cardOpen()).toBeTruthy();

    await userEvent.click(under, { force: true, position: { x: 5, y: 5 } });
    await until(() => !cardOpen());

    expect(cardOpen()).toBeFalsy();
  });

  it("drops the shield when the page scrolls", async () => {
    document.documentElement.style.height = "3000px";

    cleanups.push(() => {
      document.documentElement.style.height = "";
      scrollTo(0, 0);
    });

    const { host } = await mount();
    const { x, y } = chipPoint();

    await at(x, y);

    const before = document.elementFromPoint(x, y) === host;

    scrollBy(0, 40);
    await frames(4);

    expect([before, document.elementFromPoint(x, y) === host]).toStrictEqual([
      true,
      false,
    ]);
  });
});
