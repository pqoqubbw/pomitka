import { afterEach, describe, expect, it } from "vitest";

import { bypass } from "../src/rules/bypass";
import { roleAllowed } from "../src/rules/role-allowed";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };

const links = (count: number): string =>
  Array.from(
    { length: count },
    (_, at) => `<a href="/page-${at}">Page ${at}</a>`
  ).join(" ");

const HEADER = `<style>.stuck .menu { display: none; }</style><header><ul class="menu"><li>${links(6)}</li></ul><nav>${links(5)}</nav></header><p style="height: 3000px">Text</p>`;

const scrollPage = async (top: number): Promise<void> => {
  const moved = new Promise((resolve) => {
    window.addEventListener("scroll", resolve, { once: true });
  });

  window.scrollTo(0, top);
  await moved;
};

const tiersOf = (engine: Engine): string[] =>
  [...engine.issues.values()].map((issue) => `${issue.rule}:${issue.tier}`);

describe("checks that look at the body", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.removeAttribute("role");
    document.body.replaceChildren();
    window.scrollTo(0, 0);
  });

  it("keeps the skip link question while a header folds its menu on scroll", async () => {
    document.body.innerHTML = HEADER;
    engine = await audit("aa", [bypass]);

    const live = engine;

    expect(tiersOf(live)).toStrictEqual(["bypass:review"]);

    window.scrollTo(0, 500);
    document.querySelector("header")?.classList.add("stuck");
    live.rescan();
    await live.flushNow();
    expect(tiersOf(live)).toStrictEqual(["bypass:review"]);

    document.querySelector(".menu")?.remove();
    await expect.poll(() => tiersOf(live), POLL).toStrictEqual([]);
  });

  it("drops the skip link question once a banner with links is closed", async () => {
    document.body.innerHTML = `<div class="banner"><ul><li>${links(6)}</li></ul></div><nav>${links(5)}</nav><p style="height: 3000px">Text</p>`;
    engine = await audit("aa", [bypass]);

    const live = engine;
    const banner = document.querySelector<HTMLElement>(".banner");
    const seen = [tiersOf(live)];

    await scrollPage(500);
    banner?.style.setProperty("display", "none");
    live.rescan();
    await live.flushNow();
    await scrollPage(0);
    await expect.poll(() => tiersOf(live), POLL).toStrictEqual([]);

    await scrollPage(500);
    live.rescan();
    await live.flushNow();
    seen.push(tiersOf(live));

    expect(seen).toStrictEqual([["bypass:review"], []]);
  });

  it("still finds the main landmark while an open menu makes it inert", async () => {
    document.body.innerHTML = `<header><ul><li>${links(6)}</li></ul><nav>${links(6)}</nav></header><main inert><h1>Shop</h1><h2>Shoes</h2></main>`;
    engine = await audit("aa", [bypass]);

    expect(tiersOf(engine)).toStrictEqual([]);
  });

  it("asks once about header cells that share a role", async () => {
    document.body.innerHTML =
      '<table role="table"><tr><th role="img">Name</th><th role="img">Age</th></tr></table>';

    engine = await audit("aa", [roleAllowed]);

    expect(tiersOf(engine)).toStrictEqual(["role-allowed:review"]);
  });

  it("leaves the button of a styleable select alone", async () => {
    const select = document.createElement("select");
    const button = document.createElement("button");

    button.setAttribute("role", "article");
    button.textContent = "Pick";
    select.append(button);
    document.body.append(select, button.cloneNode(true));
    engine = await audit("aa", [roleAllowed]);

    expect(
      [...engine.issues.values()].map(({ el }) => el.parentElement?.localName)
    ).toStrictEqual(["body"]);
  });

  it("allows no role on the body but the ones that change nothing", async () => {
    const found: Record<string, string[]> = {};

    for (const role of ["main", "document", "generic", "nonsense"]) {
      document.body.setAttribute("role", role);
      // eslint-disable-next-line no-await-in-loop
      engine = await audit("aa", [roleAllowed]);
      found[role] = tiersOf(engine);
      engine.stop();
    }

    expect(found).toStrictEqual({
      document: [],
      generic: [],
      main: ["role-allowed:certain"],
      nonsense: [],
    });
  });

  it("talks about focus only where presentation sits on a focusable element (annyblatt.com)", async () => {
    document.body.innerHTML =
      '<ul><li role="presentation">How can I pay?</li><li role="none" tabindex="0">Where is my order?</li></ul><button role="presentation">Pay</button>';

    engine = await audit("aa", [roleAllowed]);

    expect(
      [...engine.issues.values()].map(({ el, reason }) => [
        el.localName,
        reason?.includes("focusable"),
      ])
    ).toStrictEqual([
      ["li", false],
      ["li", true],
      ["button", true],
    ]);
  });
});
