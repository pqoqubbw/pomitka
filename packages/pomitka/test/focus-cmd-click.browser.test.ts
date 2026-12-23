import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { cmdClick, WINDOW_MS } from "../src/rules/cmd-click";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, parkPointer } from "./helpers";

const START = location.href;

const HOME = location.pathname;

const go = (path: string): string =>
  `event.preventDefault(); history.pushState(null, '', '${path}')`;

const FLAG = 'data-expect="cmd-click:improve"';

const FIXTURE = `
  <section>
    <a id="now" ${FLAG} href="/cmd/a" onclick="${go("/cmd/a")}">now</a>
    <a id="later" ${FLAG} href="/cmd/b?x=1" onclick="event.preventDefault(); setTimeout(() => history.pushState(null, '', '/cmd/b?x=1'), 200)"><span id="inner">later</span></a>
    <a id="query" href="?tab=2" onclick="${go("?tab=2")}">tab</a>
    <a id="other" href="/cmd/c" onclick="${go("/cmd/elsewhere")}">other</a>
    <a id="quiet" href="/cmd/d" onclick="event.preventDefault()">quiet</a>
    <a id="blank" target="_blank" href="/cmd/e" onclick="${go("/cmd/e")}">blank</a>
    <a id="plain" href="/cmd/f" onclick="${go("/cmd/f")}">plain click</a>
  </section>
`;

const cmdPress = async (selector: string): Promise<void> => {
  await userEvent.click(document.querySelector(selector) ?? document.body, {
    modifiers: ["ControlOrMeta"],
  });
};

const press = async (selector: string, path = HOME): Promise<void> => {
  await cmdPress(selector);
  await expect.poll(() => location.pathname).toBe(path);
  history.replaceState(null, "", START);
};

describe("cmd-click", () => {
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

  it("flags links whose handler ignores the modifier and nothing else", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", [cmdClick]);

    await press("#now", "/cmd/a");
    await press("#inner", "/cmd/b");
    await press("#query");
    await press("#other", "/cmd/elsewhere");
    await press("#quiet");
    await press("#blank", "/cmd/e");
    await userEvent.click(document.querySelector("#plain") ?? document.body);
    history.replaceState(null, "", START);

    const current = engine;

    await expect.poll(() => mismatches(current, "aa")).toStrictEqual([]);
  });

  it("finds the link again when the page comes back", async () => {
    document.body.innerHTML = `<a id="gone" href="/cmd/g" onclick="${go("/cmd/g")}; this.remove()">gone</a>`;
    engine = await audit("aa", [cmdClick]);

    await cmdPress("#gone");
    await expect.poll(() => location.pathname).toBe("/cmd/g");

    expect(engine.issues.size).toBe(0);

    document.body.innerHTML =
      '<a id="back" href="/cmd/g">gone</a><a href="/cmd/g">another link to it</a><p><a href="/cmd/g">gone</a></p>';

    history.back();

    await expect
      .poll(() => [...(engine?.issues.values() ?? [])].map(({ el }) => el.id), {
        timeout: 4000,
      })
      .toStrictEqual(["back"]);

    expect(location.pathname).toBe(HOME);
  });

  it("clears once the click is left alone", async () => {
    document.body.innerHTML = '<a id="link" href="/cmd/h">link</a>';
    engine = await audit("aa", [cmdClick]);

    let routes = true;

    document.querySelector("#link")?.addEventListener("click", (event) => {
      event.preventDefault();

      if (routes) {
        history.pushState(null, "", "/cmd/h");
      }
    });

    await press("#link", "/cmd/h");
    await expect.poll(() => engine?.issues.size).toBe(1);

    routes = false;
    await press("#link");

    await expect
      .poll(() => engine?.issues.size, { timeout: WINDOW_MS + 2000 })
      .toBe(0);
  });
});
