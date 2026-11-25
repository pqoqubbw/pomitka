import { afterEach, describe, expect, it } from "vitest";
import { server } from "vitest/browser";

import { forcedFocus } from "../src/rules/forced-focus";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const CSS = `
  .btn { outline: none }
  .btn:focus-visible { box-shadow: 0 0 0 3px blue }
  .field:focus { outline: 0; box-shadow: 0 0 0 2px rgb(0 0 0 / 50%) }
  .outline-none { --tw-outline-style: none; outline-style: none }
  .focus-visible\\:ring-\\[3px\\]:focus-visible {
    --tw-ring-shadow: var(--tw-ring-inset,) 0 0 0 calc(3px + var(--tw-ring-offset-width)) var(--tw-ring-color, currentcolor);
    box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
  }
  .card:focus { outline: none; box-shadow: 0 0 0 2px teal }

  .focus-visible\\:outline-none:focus-visible { outline: 2px solid transparent; outline-offset: 2px }
  .focus-visible\\:ring-2:focus-visible {
    --tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(2px + var(--tw-ring-offset-width)) var(--tw-ring-color);
    box-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000);
  }
  .outline-hidden { --tw-outline-style: none; outline-style: none }
  @media (forced-colors: active) { .outline-hidden { outline: 2px solid; outline-offset: 2px } }
  .v4ring:focus-visible { box-shadow: 0 0 0 3px blue }
  .fc:focus { outline: none; box-shadow: 0 0 0 2px red }
  @media (forced-colors: active) { .fc:focus { outline: 2px solid } }
  .keep:focus-visible { box-shadow: 0 0 0 2px red }
  .bare:focus { outline: none }
  .mouse:focus:not(:focus-visible) { outline: none }
  .mouse:focus-visible { box-shadow: 0 0 0 2px red }
  .fca { forced-color-adjust: none; outline: none }
  .fca:focus { box-shadow: 0 0 0 2px red }
  .MuiButtonBase-root { outline: 0 }
  .MuiButtonBase-root.Mui-focusVisible { box-shadow: 0 0 0 2px red }
  [data-radix-collection-item]:focus { outline: none; background-color: #eee }
  .later { outline: none }
  .later:focus-visible { box-shadow: 0 0 0 2px red; outline: 2px solid blue }
  @media (max-width: 1px) { .narrow:focus { outline: none; box-shadow: 0 0 0 2px red } }
`;

const FIXTURE = `
  <section id="fail">
    <button class="btn" type="button" data-expect="forced-focus:improve">save</button>
    <input class="field" aria-label="name" data-expect="forced-focus:improve">
    <button class="outline-none focus-visible:ring-[3px]" type="button" data-expect="forced-focus:improve">shadcn v4</button>
    <div class="card" tabindex="0" data-expect="forced-focus:improve">card</div>
    <a href="#a" class="btn" data-expect="forced-focus:improve">link</a>
  </section>
  <section id="pass">
    <button class="focus-visible:outline-none focus-visible:ring-2" type="button">shadcn v3</button>
    <button class="outline-hidden v4ring" type="button">outline-hidden</button>
    <button class="fc" type="button">forced override</button>
    <button class="keep" type="button">ua outline stays</button>
    <button class="bare" type="button">no indicator</button>
    <button class="mouse" type="button">mouse only</button>
    <button class="fca" type="button">forced-color-adjust</button>
    <button class="MuiButtonBase-root MuiButton-root" type="button">mui</button>
    <div role="menu"><div role="menuitem" tabindex="-1" data-radix-collection-item="">radix item</div></div>
    <button class="later" type="button">outline kept</button>
    <button class="narrow" type="button">narrow</button>
    <div class="btn">not focusable</div>
    <button class="btn" type="button" disabled>disabled</button>
    <button class="btn" type="button" style="outline: 2px solid transparent">inline outline</button>
    <span tabindex="-1" class="card">programmatic</span>
  </section>
`;

const RULES = [forcedFocus];

const SUPPORTED = server.browser !== "webkit";

describe("forced-focus", () => {
  let engine: Engine | null = null;
  let style: HTMLStyleElement | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    style?.remove();
    style = null;
    document.body.replaceChildren();
  });

  const mount = (): void => {
    style = document.createElement("style");
    style.textContent = CSS;
    document.head.append(style);

    document.body.innerHTML = SUPPORTED
      ? FIXTURE
      : FIXTURE.replaceAll(/ data-expect="[^"]*"/gu, "");
  };

  it("flags focus drawn only with box-shadow", async () => {
    mount();
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("runs at aaa too", async () => {
    mount();
    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });

  it("stays quiet when a stylesheet cannot be read", async () => {
    mount();

    const other = location.hostname === "localhost" ? "127.0.0.1" : "localhost";
    const link = document.createElement("link");
    const loaded = new Promise<void>((resolve) => {
      link.addEventListener("load", () => {
        resolve();
      });

      link.addEventListener("error", () => {
        resolve();
      });
    });

    link.rel = "stylesheet";
    link.href = `${location.protocol}//${other}:${location.port}/packages/pomitka/test/gds/assets/stylesheets/tests.css`;
    document.head.append(link);
    await loaded;

    try {
      engine = await audit("aa", RULES);

      expect(engine.issues.size).toBe(0);
    } finally {
      link.remove();
    }
  });
});
