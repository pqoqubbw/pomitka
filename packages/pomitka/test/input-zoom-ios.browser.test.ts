import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { inputZoomIos } from "../src/rules/input-zoom-ios";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const PHONE = 390;
const PHONE_HEIGHT = 844;
const DESKTOP = 1024;
const DESKTOP_HEIGHT = 768;

const RADIX_HIDDEN_SELECT =
  "position: absolute; border: 0; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; font-size: 14px";

const FIXTURE = `
  <section id="fail">
    <input data-expect="input-zoom-ios:improve" style="font-size: 14px">
    <input data-expect="input-zoom-ios:improve" type="email" style="font-size: 13px">
    <input data-expect="input-zoom-ios:improve" type="SEARCH" style="font-size: 15.5px">
    <input data-expect="input-zoom-ios:improve" type="password" style="font-size: 12px">
    <input data-expect="input-zoom-ios:improve" type="number" style="font-size: 14px">
    <input data-expect="input-zoom-ios:improve" type="tel" style="font-size: 0.875rem">
    <input data-expect="input-zoom-ios:improve" type="url" style="font-size: 14px">
    <input data-expect="input-zoom-ios:improve" type="bogus" style="font-size: 14px">
    <textarea data-expect="input-zoom-ios:improve" style="font-size: 14px"></textarea>
    <select data-expect="input-zoom-ios:improve" class="appearance-none rounded-md border px-3" style="appearance: none; -webkit-appearance: none; font-size: 12px"><option>a</option></select>
    <input data-expect="input-zoom-ios:improve" class="flex h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 shadow-xs outline-none" style="font-size: 14px">
    <div class="MuiInputBase-root" style="font-size: 14px">
      <input data-expect="input-zoom-ios:improve" class="MuiInputBase-input" style="font: inherit">
    </div>
    <input data-expect="input-zoom-ios:improve" style="font-size: 14px; opacity: 0.01">
  </section>
  <section id="pass">
    <input style="font-size: 16px">
    <input style="font-size: 18px">
    <input class="flex h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 shadow-xs outline-none" style="font-size: 1rem">
    <textarea style="font-size: 16px"></textarea>
    <select style="font-size: 16px"><option>a</option></select>
    <input type="checkbox" style="font-size: 12px">
    <input type="radio" style="font-size: 12px">
    <input type="range" style="font-size: 12px">
    <input type="color" style="font-size: 12px">
    <input type="file" style="font-size: 12px">
    <input type="submit" value="go" style="font-size: 12px">
    <input type="button" value="go" style="font-size: 12px">
    <input type="date" style="font-size: 12px">
    <input type="hidden" style="font-size: 12px">
    <input disabled style="font-size: 12px">
    <fieldset disabled><input style="font-size: 12px"></fieldset>
    <input readonly style="font-size: 12px">
    <textarea readonly style="font-size: 12px"></textarea>
    <select aria-hidden="true" tabindex="-1" style="${RADIX_HIDDEN_SELECT}"><option>a</option></select>
    <div aria-hidden="true"><input tabindex="-1" style="font-size: 12px"></div>
    <input name="website" tabindex="-1" autocomplete="off" style="position: absolute; left: -9999px; font-size: 12px">
    <input style="font-size: 12px; width: 0; height: 0; padding: 0; border: 0">
    <input style="font-size: 0">
    <input hidden style="font-size: 12px">
    <div style="display: none"><input style="font-size: 12px"></div>
    <div contenteditable="true" style="font-size: 12px">editable</div>
    <button style="font-size: 12px">button</button>
  </section>
`;

const RULES = [inputZoomIos];

describe("input-zoom-ios", () => {
  let engine: Engine | null = null;

  beforeEach(async () => {
    await page.viewport(PHONE, PHONE_HEIGHT);
  });

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags text fields under 16px at phone width", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("runs at aaa too", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });

  it("stays quiet at desktop width, where phone styles do not apply", async () => {
    await page.viewport(DESKTOP, DESKTOP_HEIGHT);
    document.body.innerHTML = `<section><input style="font-size: 12px"><textarea style="font-size: 12px"></textarea></section>`;
    engine = await audit("aa", RULES);

    expect([...engine.issues.values()]).toStrictEqual([]);
  });

  it("follows a font size changed from script", async () => {
    document.body.innerHTML = `<section><input id="f" style="font-size: 16px"></section>`;
    engine = await audit("aa", RULES);

    const field = document.querySelector<HTMLInputElement>("#f");

    if (!field) {
      throw new Error("missing fixture");
    }

    expect(engine.issues.size).toBe(0);

    field.style.fontSize = "14px";

    await expect
      .poll(() => [...(engine?.issues.values() ?? [])].map((i) => i.rule))
      .toStrictEqual(["input-zoom-ios"]);

    field.disabled = true;

    await expect.poll(() => engine?.issues.size).toBe(0);
  });
});
