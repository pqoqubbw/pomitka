import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { attachOverlay, createPomitka } from "../src";
import { name } from "../src/rules/name";
import { SEL } from "./ui-kit";

const PAGE = `
<style>#under:hover { background: rgb(255, 0, 0) }</style>
<div id="under" style="position:absolute;left:60px;top:200px;width:320px;height:80px;cursor:text"></div>
<button id="target" style="position:absolute;left:100px;top:220px;width:120px;height:40px"></button>
`;

const cleanups: (() => void)[] = [];

const frames = async (count = 4): Promise<void> => {
  for (let index = 0; index < count; index += 1) {
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  }
};

const until = async (check: () => boolean): Promise<void> => {
  for (let tries = 0; tries < 100 && !check(); tries += 1) {
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  }
};

const mount = async (): Promise<{ host: Element; root: ShadowRoot }> => {
  document.body.innerHTML = PAGE;

  const instance = createPomitka({ rules: [name] });
  const detach = attachOverlay(instance);

  cleanups.push(() => {
    detach();
    instance.destroy();
  });

  await instance.settled();

  const host = document.querySelector("pomitka-root");
  const root = host?.shadowRoot;

  if (!host || !root) {
    throw new Error("ui did not mount");
  }

  await until(() => root.querySelector(SEL.badge) !== null);
  await frames();

  return { host, root };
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

  await frames();
};

const chipPoint = (): { x: number; y: number } => {
  const box = document.querySelector("#target")?.getBoundingClientRect();

  if (!box) {
    throw new Error("no target");
  }

  return { x: box.right + 20, y: box.top + 20 };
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
    await frames();

    expect([before, document.elementFromPoint(x, y) === host]).toStrictEqual([
      true,
      false,
    ]);
  });
});
