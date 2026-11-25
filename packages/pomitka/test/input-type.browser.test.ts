import { afterEach, describe, expect, it } from "vitest";

import { inputType } from "../src/rules/input-type";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const FIXTURE = `
  <section id="fail">
    <label>Email <input data-expect="input-type:improve" autocomplete="email"></label>
    <label>Email <input data-expect="input-type:improve" type="text" autocomplete="home email" class="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm"></label>
    <label>Email <input data-expect="input-type:improve" type="TEXT" autocomplete="section-login shipping work email"></label>
    <label>Phone <input data-expect="input-type:improve" type="text" autocomplete="tel" class="MuiInputBase-input MuiOutlinedInput-input"></label>
    <label>Phone <input data-expect="input-type:improve" autocomplete="billing mobile tel-national"></label>
    <label>Local <input data-expect="input-type:improve" type="bogus" autocomplete="tel-local"></label>
    <label>Site <input data-expect="input-type:improve" autocomplete="url" inputmode="text"></label>
  </section>
  <section id="pass">
    <label>Email <input type="email" autocomplete="email" class="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm"></label>
    <label>Phone <input type="tel" autocomplete="tel" class="MuiInputBase-input MuiOutlinedInput-input"></label>
    <label>Site <input type="url" autocomplete="url"></label>
    <label>Email <input autocomplete="email" inputmode="email"></label>
    <label>Phone <input autocomplete="tel" inputmode="tel"></label>
    <label>Phone <input autocomplete="tel" inputmode="numeric"></label>
    <label>User <input autocomplete="username"></label>
    <label>Name <input autocomplete="name"></label>
    <label>Code <input autocomplete="one-time-code"></label>
    <label>Off <input autocomplete="off"></label>
    <label>Typo <input autocomplete="emial"></label>
    <label>Bad order <input autocomplete="email shipping"></label>
    <label>Two fields <input autocomplete="email tel"></label>
    <label>Search <input type="search" autocomplete="email"></label>
    <label>Read only <input autocomplete="email" readonly value="a@b.c"></label>
    <label>Disabled <input autocomplete="email" disabled></label>
    <label>Photo <input autocomplete="photo"></label>
    <label>Notes <textarea autocomplete="email"></textarea></label>
    <select autocomplete="tel"><option>x</option></select>
    <input type="hidden" autocomplete="email">
    <div autocomplete="email">not a field</div>
  </section>
`;

const RULES = [inputType];

describe("input-type", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags text fields whose autocomplete asks for email, phone or url", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("names the type that fits the token", async () => {
    document.body.innerHTML = `<section><input autocomplete="work tel-extension"></section>`;
    engine = await audit("aa", RULES);

    const [issue] = [...engine.issues.values()];

    expect(issue ? inputType.fix?.(issue).code : "").toBe('type="tel"');

    expect(issue ? inputType.value?.(issue) : "").toBe("wrong keyboard");

    expect(issue ? inputType.evidence?.(issue) : null).toStrictEqual({
      kind: "pairs",
      pairs: [
        ["asks for", "a phone number"],
        ["found", 'autocomplete="tel-extension" with type="text"'],
      ],
    });
  });

  it("clears when the type is fixed from script", async () => {
    document.body.innerHTML = `<section><input id="f" autocomplete="email"></section>`;
    engine = await audit("aa", RULES);

    expect(engine.issues.size).toBe(1);

    document.querySelector("#f")?.setAttribute("type", "email");

    await expect.poll(() => engine?.issues.size).toBe(0);
  });
});
