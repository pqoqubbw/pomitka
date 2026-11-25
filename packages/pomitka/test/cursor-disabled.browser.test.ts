import { afterEach, describe, expect, it } from "vitest";

import { cursorDisabled } from "../src/rules/cursor-disabled";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const FIXTURE = `
  <section id="fail">
    <button data-expect="cursor-disabled:improve" disabled style="cursor: pointer">save</button>
    <input data-expect="cursor-disabled:improve" disabled style="cursor: pointer">
    <input data-expect="cursor-disabled:improve" type="checkbox" disabled style="cursor: pointer">
    <select data-expect="cursor-disabled:improve" disabled style="cursor: pointer"><option>a</option></select>
    <textarea data-expect="cursor-disabled:improve" disabled style="cursor: pointer"></textarea>
    <fieldset disabled>
      <button data-expect="cursor-disabled:improve" style="cursor: pointer">in fieldset</button>
    </fieldset>
    <button data-expect="cursor-disabled:improve" aria-disabled="true" style="cursor: pointer">aria</button>
    <a data-expect="cursor-disabled:improve" href="/x" aria-disabled="true" style="cursor: pointer">link</a>
    <div data-expect="cursor-disabled:improve" role="button" tabindex="0" aria-disabled="TRUE" style="cursor: pointer">role button</div>
    <button data-expect="cursor-disabled:improve" class="MuiButtonBase-root MuiButton-root Mui-disabled" disabled style="cursor: pointer">mui</button>
  </section>
  <section id="pass">
    <button style="cursor: pointer">enabled</button>
    <button disabled>default cursor</button>
    <button disabled style="cursor: not-allowed">not allowed</button>
    <button disabled style="cursor: default">default</button>
    <button class="inline-flex items-center justify-center rounded-md text-sm font-medium disabled:pointer-events-none disabled:opacity-50" disabled style="cursor: pointer; pointer-events: none">shadcn</button>
    <button aria-disabled="false" style="cursor: pointer">aria false</button>
    <div aria-disabled="true" style="cursor: pointer">plain div</div>
    <div role="tab" aria-disabled="true" style="cursor: pointer">tab</div>
    <a aria-disabled="true" style="cursor: pointer">no href</a>
    <fieldset disabled>
      <legend><button style="cursor: pointer">in legend</button></legend>
    </fieldset>
    <div aria-disabled="true"><button style="cursor: pointer">inside aria-disabled</button></div>
    <button disabled style="cursor: pointer; display: none">hidden</button>
    <input type="hidden" disabled style="cursor: pointer">
  </section>
`;

const RULES = [cursorDisabled];

describe("cursor-disabled", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags disabled controls with a pointer and nothing else", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("runs at aaa too", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });

  it("follows disabled set from script", async () => {
    document.body.innerHTML =
      '<section><button id="b" style="cursor: pointer">save</button></section>';

    engine = await audit("aa", RULES);

    const button = document.querySelector<HTMLButtonElement>("#b");

    if (!button) {
      throw new Error("missing fixture");
    }

    button.disabled = true;

    await expect
      .poll(() => [...(engine?.issues.values() ?? [])].map((i) => i.rule))
      .toStrictEqual(["cursor-disabled"]);

    button.disabled = false;

    await expect.poll(() => engine?.issues.size).toBe(0);
  });
});
