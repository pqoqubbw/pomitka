import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { nextFrame, wait } from "../src/live/keyboard";
import { fakeLink, SETTLE_MS } from "../src/rules/fake-link";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, parkPointer } from "./helpers";

const POLL = { interval: 50, timeout: 6000 };

const START = location.href;

const push = (path: string): string => `history.pushState(null, '', '${path}')`;

const FIXTURE = `
  <section>
    <button id="pushes" type="button" onclick="${push("/fake-link/a")}" data-expect="fake-link:improve">pricing</button>
    <div id="card" style="cursor: pointer; padding: 4px" onclick="${push("/fake-link/b")}" data-expect="fake-link:improve"><span id="card-text">open the card</span></div>
    <span id="roled" role="button" tabindex="0" onclick="${push("/fake-link/c")}" data-expect="fake-link:improve">roled</span>
    <form onsubmit="event.preventDefault()"><button id="in-form" type="button" onclick="${push("/fake-link/d")}" data-expect="fake-link:improve">next step</button></form>
    <a id="link" href="/fake-link/e" onclick="event.preventDefault(); ${push("/fake-link/e")}">a real link</a>
    <form onsubmit="event.preventDefault(); ${push("/fake-link/f")}"><button id="submit">save</button></form>
    <button id="query" type="button" onclick="${push("?tab=2")}">filter</button>
    <button id="hash" type="button" onclick="${push("#later")}">jump</button>
    <button id="replace" type="button" onclick="history.replaceState(null, '', '/fake-link/g')">replace</button>
    <button id="slow" type="button" onclick="setTimeout(() => { ${push("/fake-link/h")} }, 400)">slow</button>
    <div role="tablist"><button id="tab" role="tab" type="button" onclick="${push("/fake-link/i")}">tab</button></div>
    <button id="pressed" type="button" aria-pressed="false" onclick="${push("/fake-link/j")}">toggle</button>
    <button id="still" type="button">nothing</button>
    <div id="with-link" style="cursor: pointer; padding: 4px" onclick="${push("/fake-link/k")}"><span id="with-link-text">card body</span> <a href="/fake-link/k">title</a></div>
    <div id="plain" onclick="${push("/fake-link/l")}"><span id="plain-text">no pointer cursor</span></div>
    <button id="synthetic" type="button" onclick="${push("/fake-link/m")}">synthetic</button>
  </section>
`;

const CLICKS = [
  "#pushes",
  "#card-text",
  "#roled",
  "#in-form",
  "#link",
  "#submit",
  "#query",
  "#hash",
  "#replace",
  "#slow",
  "#tab",
  "#pressed",
  "#still",
  "#with-link-text",
  "#plain-text",
];

const element = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return el;
};

describe("fake-link", () => {
  let engine: Engine | null = null;

  beforeEach(async () => {
    await parkPointer();
  });

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    history.replaceState(null, "", START);
  });

  it("flags controls whose click opens another page and nothing else", async () => {
    document.body.innerHTML = FIXTURE;
    const current = await audit("aa", [fakeLink]);

    engine = current;

    for (const selector of CLICKS) {
      await userEvent.click(element(selector));

      await vi.waitFor(() => {
        if (selector === "#slow" && location.href === START) {
          throw new Error("the slow control has not navigated yet");
        }
      }, POLL);

      await nextFrame();
      history.replaceState(null, "", START);
    }

    element("#synthetic").click();
    history.replaceState(null, "", START);

    await expect.poll(() => mismatches(current, "aa"), POLL).toStrictEqual([]);
    await wait(SETTLE_MS);
    await current.flushNow();

    expect(mismatches(current, "aa")).toStrictEqual([]);

    expect(
      [...current.issues.values()].map((issue) => issue.tier)
    ).toStrictEqual(["improve", "improve", "improve", "improve"]);
  });

  it("works from the keyboard too", async () => {
    document.body.innerHTML = `<section><button id="go" type="button" onclick="${push("/fake-link/n")}" data-expect="fake-link:improve">go</button></section>`;
    const current = await audit("aa", [fakeLink]);

    engine = current;

    element("#go").focus();
    await userEvent.keyboard("{Enter}");

    await expect.poll(() => mismatches(current, "aa"), POLL).toStrictEqual([]);
  });

  it("leaves buttons alone that send a request before they navigate", async () => {
    document.body.innerHTML = `
      <section>
        <button id="saves" type="button" onclick="fetch('/fake-link-save', { method: 'POST', body: 'x' }).finally(() => ${push("/fake-link/o")})">save and open</button>
        <button id="fires" type="button" onclick="fetch('/fake-link-track', { method: 'POST', body: 'x' }); ${push("/fake-link/p")}">track and open</button>
        <button id="opens" type="button" onclick="${push("/fake-link/q")}" data-expect="fake-link:improve">open</button>
      </section>
    `;

    const current = await audit("aa", [fakeLink]);

    engine = current;

    for (const selector of ["#saves", "#fires", "#opens"]) {
      await userEvent.click(element(selector));
      await expect.poll(() => location.href, POLL).not.toBe(START);
      await nextFrame();
      history.replaceState(null, "", START);
    }

    await expect.poll(() => mismatches(current, "aa"), POLL).toStrictEqual([]);
    await wait(SETTLE_MS);
    await current.flushNow();

    expect(mismatches(current, "aa")).toStrictEqual([]);
  });
});
