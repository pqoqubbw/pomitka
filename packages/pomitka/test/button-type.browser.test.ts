import { afterEach, describe, expect, it } from "vitest";

import { buttonType } from "../src/rules/button-type";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const FLAG = 'data-expect="button-type:improve"';

const FIXTURE = `
  <section>
    <form id="far">
      <button ${FLAG} aria-haspopup="menu">Options</button>
      <button ${FLAG} aria-expanded="false">Details</button>
      <button ${FLAG} aria-pressed="false">Bold</button>
      <button ${FLAG} role="switch" aria-checked="false">Alerts</button>
      <button ${FLAG} role="combobox" aria-expanded="false" aria-controls="l">Country</button>
      <button ${FLAG} popovertarget="tip">Help</button>
      <button ${FLAG} type="buton" aria-pressed="false">Typo</button>
      <button type="button" aria-expanded="false">Typed</button>
      <button type="submit" aria-pressed="false" disabled hidden>Typed submit</button>
    </form>
    <button form="far" ${FLAG}>Linked by id</button>
    <form><button>Save</button></form>
    <form><button>Save</button><button name="draft" value="1">Save draft</button></form>
    <form><button aria-haspopup="false">Save</button></form>
    <form><input type="password" aria-label="Password"><button ${FLAG}>Show</button><button type="submit">Sign in</button></form>
    <form><button ${FLAG}>Clear</button><input type="submit" value="Search"></form>
    <form><button name="action" value="delete">Delete</button><button type="submit">Save</button></form>
    <form><button formaction="/preview">Preview</button><button type="submit">Save</button></form>
    <form><button command="show-modal" commandfor="d">Terms</button><button type="submit">Save</button></form>
    <form><button type="reset">Reset</button><button type="submit">Save</button></form>
    <button aria-expanded="false">No form</button>
    <div id="tip" popover>Help</div>
  </section>
`;

describe("button-type", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags buttons that would submit a form by accident and nothing else", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", [buttonType]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("follows a type added later", async () => {
    document.body.innerHTML =
      '<form><button id="b" aria-expanded="false">More</button></form>';

    engine = await audit("aa", [buttonType]);

    expect(engine.issues.size).toBe(1);

    document.querySelector("#b")?.setAttribute("type", "button");

    await expect.poll(() => engine?.issues.size).toBe(0);
  });
});
