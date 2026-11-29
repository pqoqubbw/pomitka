import { afterEach, describe, expect, it } from "vitest";

import { spellcheckCodes } from "../src/rules/spellcheck-codes";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const FIXTURE = `
  <section id="fail">
    <label>Code <input data-expect="spellcheck-codes:improve" autocomplete="one-time-code" class="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm"></label>
    <label>Code <input data-expect="spellcheck-codes:improve" autocomplete="one-time-code" inputmode="text" pattern="[A-Z0-9]{6}"></label>
    <label>User <input data-expect="spellcheck-codes:improve" type="text" autocomplete="username" class="MuiInputBase-input MuiOutlinedInput-input"></label>
    <label>User <input data-expect="spellcheck-codes:improve" type="search" autocomplete="section-a username"></label>
    <label>Email <input data-expect="spellcheck-codes:improve" autocomplete="email" inputmode="email"></label>
    <label>Code <input data-expect="spellcheck-codes:improve" autocomplete="one-time-code" spellcheck="true"></label>
    <label>Code <input data-expect="spellcheck-codes:improve" autocomplete="one-time-code" spellcheck=""></label>
    <label>Code <input data-expect="spellcheck-codes:improve" autocomplete="one-time-code" spellcheck="maybe"></label>
    <label>Email <textarea data-expect="spellcheck-codes:improve" autocomplete="email"></textarea></label>
    <form spellcheck="false"><div spellcheck="true"><input data-expect="spellcheck-codes:improve" autocomplete="username"></div></form>
  </section>
  <section id="pass">
    <label>Code <input autocomplete="one-time-code" spellcheck="false" class="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm"></label>
    <label>Code <input autocomplete="one-time-code" spellcheck="FALSE"></label>
    <label>Code <input autocomplete="one-time-code" inputmode="numeric" class="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm"></label>
    <label>Code <input autocomplete="one-time-code" inputmode=" NUMERIC "></label>
    <label>Code <input autocomplete="one-time-code" pattern="[0-9]*"></label>
    <label>Code <input autocomplete="one-time-code" pattern="\\d{6}"></label>
    <label>Code <input autocomplete="one-time-code" pattern="[0-9]{4,8}"></label>
    <form spellcheck="false"><label>User <input autocomplete="username" class="MuiInputBase-input MuiOutlinedInput-input"></label></form>
    <div spellcheck="false"><div spellcheck="maybe"><input autocomplete="username"></div></div>
    <label>Email <input type="email" autocomplete="email"></label>
    <label>Email <input autocomplete="email"></label>
    <label>Code <input type="number" autocomplete="one-time-code"></label>
    <label>Code <input type="tel" autocomplete="one-time-code"></label>
    <label>Password <input type="password" autocomplete="current-password"></label>
    <label>Name <input autocomplete="name"></label>
    <label>Off <input autocomplete="off"></label>
    <label>Typo <input autocomplete="usrname"></label>
    <label>Read only <input autocomplete="username" readonly value="ann"></label>
    <label>Disabled <input autocomplete="username" disabled></label>
    <input type="hidden" autocomplete="username">
    <select autocomplete="username"><option>x</option></select>
    <div contenteditable="true" autocomplete="username">editable</div>
  </section>
`;

const RULES = [spellcheckCodes];

describe("spellcheck-codes", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags spellchecked code, email and username fields", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("clears when spellcheck is turned off", async () => {
    document.body.innerHTML = `<section><input id="f" autocomplete="one-time-code"></section>`;
    engine = await audit("aa", RULES);

    expect(engine.issues.size).toBe(1);

    document.querySelector("#f")?.setAttribute("spellcheck", "false");

    await expect.poll(() => engine?.issues.size).toBe(0);
  });
});
