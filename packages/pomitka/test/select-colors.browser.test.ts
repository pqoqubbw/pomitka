import { afterEach, describe, expect, it } from "vitest";

import { selectColors } from "../src/rules/select-colors";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const CSS = `
  .schemed { color-scheme: light dark }
  .fixed { color: #222 }
  .fixed-rgb { color: rgb(240 240 240) }
  .with-bg { color: #222; background-color: #fff }
  .with-shorthand { color: #222; background: none }
  .bg-elsewhere { color: #222 }
  .bg-elsewhere:focus { background-color: #fff }
  .inherit { color: inherit }
  .token { color: var(--foreground) }
  @media (prefers-color-scheme: dark) { .by-media { color: #eee } }
  .by-media { color: #111 }
  .dark .themed { color: #eee }
  .themed { color: #111 }
  .light-only { color-scheme: light only }
  .tw4 { color: inherit; background-color: transparent }
  .text-gray-900 { color: #111827 }
  .MuiInputBase-input { color: currentColor; background: none }
  .MuiNativeSelect-select { appearance: none; border-radius: 0; cursor: pointer }
  .system { color: FieldText }
  .ld { color: light-dark(#111, #eee) }
`;

const OPTIONS = "<option>one</option><option>two</option>";

const FIXTURE = `
  <section id="fail">
    <div class="schemed">
      <select class="fixed" aria-label="a" data-expect="select-colors:improve">${OPTIONS}</select>
      <select class="fixed-rgb" aria-label="b" data-expect="select-colors:improve">${OPTIONS}</select>
      <select style="color: #333" aria-label="c" data-expect="select-colors:improve">${OPTIONS}</select>
    </div>
  </section>
  <section id="pass">
    <div class="schemed">
      <select class="with-bg" aria-label="d">${OPTIONS}</select>
      <select class="with-shorthand" aria-label="e">${OPTIONS}</select>
      <select class="bg-elsewhere" aria-label="f">${OPTIONS}</select>
      <select class="inherit" aria-label="g">${OPTIONS}</select>
      <select class="token" aria-label="h">${OPTIONS}</select>
      <select class="by-media" aria-label="i">${OPTIONS}</select>
      <select class="themed" aria-label="j">${OPTIONS}</select>
      <select class="tw4 text-gray-900" aria-label="k">${OPTIONS}</select>
      <select class="MuiNativeSelect-select MuiInputBase-input" aria-label="l">${OPTIONS}</select>
      <select class="system" aria-label="m">${OPTIONS}</select>
      <select class="ld" aria-label="n">${OPTIONS}</select>
      <select aria-label="o">${OPTIONS}</select>
      <select style="color: #333; background-color: white" aria-label="p">${OPTIONS}</select>
      <input class="fixed" aria-label="q">
      <div class="light-only"><select class="fixed" aria-label="r">${OPTIONS}</select></div>
    </div>
    <select class="fixed" aria-label="s">${OPTIONS}</select>
  </section>
`;

const RULES = [selectColors];

describe("select-colors", () => {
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
    document.body.innerHTML = FIXTURE;
  };

  it("flags selects with a fixed text colour and no background under a switching color-scheme", async () => {
    mount();
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("runs at aaa too", async () => {
    mount();
    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });

  it("clears when a background arrives later", async () => {
    mount();
    engine = await audit("aa", RULES);

    expect(engine.issues.size).toBe(3);

    style?.append(".fixed, .fixed-rgb { background-color: Field }");

    await expect.poll(() => engine?.issues.size).toBe(1);
  });
});
