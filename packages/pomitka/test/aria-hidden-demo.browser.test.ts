import { afterEach, describe, expect, it } from "vitest";

import { hiddenFocus } from "../src/rules/hidden-focus";
import { placeholderContrast } from "../src/rules/placeholder";
import { transitionAll } from "../src/rules/transition-all";
import { userSelect } from "../src/rules/user-select";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const NONE = "user-select: none; -webkit-user-select: none";

const SR_ONLY =
  "position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border-width: 0";

const SR_ONLY_V4 =
  "position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border-width: 0";

const MUI_HIDDEN =
  "border: 0; clip: rect(0 0 0 0); height: 1px; margin: -1px; overflow: hidden; padding: 0; position: absolute; white-space: nowrap; width: 1px";

const RADIX_HIDDEN =
  "position: absolute; border: 0; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; word-wrap: normal";

const ANNOUNCE =
  "This element contains an interactive demo for sighted users showing two app views: the desktop view and the command line view.";

const LONG = "This paragraph holds an order number people copy";

const STYLE = `
  <style>
    .demo-ph::placeholder { color: #3a3a3a; }
    .faint::placeholder { color: #aaa; }
    .demo-fade { transition: all 0.15s cubic-bezier(0.4, 0, 0.2, 1); }
    .visually-hidden { width: 1px !important; height: 1px !important; padding: 0 !important; margin: -1px !important; overflow: hidden !important; clip: rect(0, 0, 0, 0) !important; white-space: nowrap !important; border: 0 !important; }
    .visually-hidden:not(caption) { position: absolute !important; }
  </style>
`;

const DEMO = `
  <div class="no-drag-img relative w-full overflow-hidden select-none" style="${NONE}; position: relative; height: 420px; background: #14120b; color: #e4e4e4">
    <div class="absolute top-0 right-0 bottom-0 left-0 z-10 h-full w-full" style="position: absolute; inset: 0">
      <div class="sr-only" aria-live="polite" style="${SR_ONLY}">${ANNOUNCE}</div>
      <div aria-hidden="true" id="demo-window-ide" class="group absolute flex flex-col select-none" style="${NONE}; position: absolute; left: 10px; top: 10px; width: 520px; height: 380px; background: #14120b">
        <p>I'll create a minimal, serif-based landing page that matches your brand voice.</p>
        <div class="selection-box absolute demo-fade" data-expect="transition-all:improve" style="top: 88px; left: 20px; width: 200px; height: 40px"></div>
        <button type="button" aria-label="Open settings" data-expect="hidden-focus:certain">⚙</button>
        <textarea name="message" class="demo-ph" placeholder="Plan, search, build anything..." rows="1" style="background: #14120b; color: #e4e4e4; width: 300px; height: 40px" data-expect="hidden-focus:certain"></textarea>
        <button type="button" data-expect="hidden-focus:certain">Agent</button>
        <button aria-label="Send message" type="submit" disabled class="demo-fade" data-expect="transition-all:improve">↑</button>
      </div>
      <div aria-hidden="true" id="demo-window-cli" class="group absolute" style="${NONE}; position: absolute; left: 540px; top: 10px; width: 400px; height: 200px; background: #14120b">
        <button type="button" style="opacity: 0" data-expect="hidden-focus:certain">Get CLI</button>
        <input placeholder="Add a follow-up" class="demo-ph" type="text" style="background: #14120b; color: #e4e4e4; width: 300px; height: 32px" data-expect="hidden-focus:certain">
        <button type="button" tabindex="-1">Pause</button>
      </div>
    </div>
  </div>
`;

const FIELDS = `
  ${STYLE}
  <section id="fields">
    <input placeholder="Add a follow-up" class="faint" type="text" data-expect="placeholder-contrast:certain" style="background: #fff; width: 200px; height: 32px">
    <div aria-hidden="true"><input placeholder="Search docs" class="faint" type="text" tabindex="-1" style="background: #fff; width: 200px; height: 32px"></div>
  </section>
`;

const TRAPS = `
  ${STYLE}
  <section id="traps">
    <div id="announce" data-expect="user-select:improve" style="${NONE}">
      <span style="${SR_ONLY}">${ANNOUNCE}</span>
      <p>${LONG}</p>
    </div>
    <div style="${NONE}"><span style="${SR_ONLY_V4}">${ANNOUNCE}</span></div>
    <div style="${NONE}"><span style="${SR_ONLY}"><b>${ANNOUNCE}</b></span></div>
    <div style="${NONE}"><span class="visually-hidden">${ANNOUNCE}</span></div>
    <div style="${NONE}"><span style="${MUI_HIDDEN}">${ANNOUNCE}</span></div>
    <div style="${NONE}"><span style="${RADIX_HIDDEN}">${ANNOUNCE}</span></div>
    <div data-expect="user-select:improve" style="${NONE}; opacity: 0">${LONG}</div>
    <div data-expect="user-select:improve" style="${NONE}"><p style="opacity: 0">${LONG}</p></div>
    <div data-expect="user-select:improve" style="${NONE}; position: relative; height: 0"><p>${LONG}</p></div>
    <div data-expect="user-select:improve" class="select-none relative" style="${NONE}; position: relative">
      <div class="absolute top-4 left-4" style="position: absolute; top: 16px; left: 16px">
        <p class="absolute w-64" style="position: absolute; width: 256px">${LONG}</p>
      </div>
    </div>
    <div data-expect="user-select:improve" style="${NONE}; position: relative; height: 80px">
      <div style="position: absolute; top: 0; left: 0; width: 200px; height: 0"><p>${LONG}</p></div>
    </div>
  </section>
`;

const RULES = [hiddenFocus, placeholderContrast, transitionAll, userSelect];

describe("aria-hidden product demo", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("reports the focusable controls and the advice in the demo", async () => {
    document.body.innerHTML = `${STYLE}<section id="demo">${DEMO}</section>`;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("skips placeholders hidden from assistive tech", async () => {
    document.body.innerHTML = FIELDS;
    engine = await audit("aa", [placeholderContrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("skips screen reader text but not text that overflows a small box", async () => {
    document.body.innerHTML = TRAPS;
    engine = await audit("aa", [userSelect]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    const announce = document.querySelector("#announce");
    const issue = [...engine.issues.values()].find(
      (each) => each.el === announce
    );

    expect(String(issue?.data?.text)).toMatch(/^This paragraph holds/u);
  });
});
