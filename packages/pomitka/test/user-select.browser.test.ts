import { afterEach, describe, expect, it } from "vitest";

import { userSelect } from "../src/rules/user-select";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const NONE = "user-select: none; -webkit-user-select: none";

const LONG = "This paragraph holds an order number people copy";

const FIXTURE = `
  <section id="fail">
    <p data-expect="user-select:improve" style="${NONE}">${LONG}</p>
    <div data-expect="user-select:improve" class="select-none" style="${NONE}">
      <div><p>${LONG}</p></div>
      <span>short</span>
    </div>
    <div data-expect="user-select:improve" style="${NONE}">
      <p aria-hidden="true">${LONG}</p>
      <p>${LONG} too</p>
    </div>
    <article data-expect="user-select:improve" style="${NONE}">
      <button>a button inside</button>
      <p style="${NONE}">${LONG}</p>
    </article>
  </section>
  <section id="pass">
    <p>${LONG}</p>
    <p style="${NONE}">Short label text</p>
    <button style="${NONE}">${LONG}</button>
    <a href="/x" style="${NONE}">${LONG}</a>
    <label style="${NONE}">${LONG} <input></label>
    <summary style="${NONE}">${LONG}</summary>
    <div role="tab" style="${NONE}">${LONG}</div>
    <div role="menuitem" class="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm" style="${NONE}">${LONG}</div>
    <div role="option" style="${NONE}">${LONG}</div>
    <div role="button" class="MuiButtonBase-root MuiChip-root" style="${NONE}"><span class="MuiChip-label">${LONG}</span></div>
    <div draggable="true" style="${NONE}">${LONG}</div>
    <div draggable="true"><div style="${NONE}">${LONG}</div></div>
    <div style="${NONE}"><button>${LONG}</button></div>
    <div style="${NONE}"><span style="display: none">${LONG}</span></div>
    <div style="${NONE}"><p style="user-select: text; -webkit-user-select: text">${LONG}</p></div>
    <div style="${NONE}; display: none">${LONG}</div>
    <div aria-hidden="true" class="stage hide-mobile"><div style="${NONE}">${LONG}</div></div>
    <div style="${NONE}" aria-hidden="true">${LONG}</div>
    <div style="${NONE}"><p aria-hidden="true">${LONG}</p></div>
    <div inert><div style="${NONE}">${LONG}</div></div>
    <kbd class="pointer-events-none select-none" style="${NONE}">⌘K</kbd>
  </section>
`;

const RULES = [userSelect];

describe("user-select", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags the element that turns off selection over long text", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("quotes the text it found", async () => {
    document.body.innerHTML = `<section><p style="${NONE}">${LONG}</p></section>`;
    engine = await audit("aa", RULES);

    expect(
      [...engine.issues.values()].map((issue) => issue.data)
    ).toStrictEqual([{ text: "This paragraph holds an order number pe…" }]);
  });

  it("rechecks an element that moved, since it reads its descendants' text", async () => {
    document.body.innerHTML = `<section><div id="a" style="${NONE}"><p>${LONG}</p></div><p id="b">tail</p></section>`;

    const moved = document.querySelector("#a");
    let calls = 0;
    const counted: Rule = {
      ...userSelect,
      check: (el, ctx) => {
        if (el === moved) {
          calls += 1;
        }

        return userSelect.check?.(el, ctx) ?? null;
      },
    };

    engine = await audit("aa", [counted]);

    const before = calls;

    if (moved) {
      document.querySelector("section")?.append(moved);
    }

    await expect.poll(() => calls).toBeGreaterThan(before);
    expect(engine.issues.size).toBe(1);
  });
});
