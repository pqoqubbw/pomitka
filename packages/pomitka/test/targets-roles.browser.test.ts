import { afterEach, describe, expect, it } from "vitest";

import { target } from "../src/rules/target";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const ROW = "width: 180px; height: 20px; font: 14px/20px sans-serif";

const NAMES = ["One", "Two"];

const rows = (attributes: string, verdict: string): string =>
  NAMES.map(
    (name) =>
      `<div ${attributes} style="${ROW}" data-expect="target:${verdict}">${name}</div>`
  ).join("");

const SMALL = "width: 16px; height: 16px; padding: 0; border: 0";

const LINKS = NAMES.map(
  (name) =>
    `<div role="menuitem" style="${ROW}; width: 60px" data-expect="target:review"><a href="/${name}" data-expect="target:certain" style="display: block; height: 16px">${name}</a></div>`
).join("");

describe("target size of elements that have only a role", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each([
    [
      "asks about menu items nothing shows to be clickable (fda.gov)",
      `<div role="menu">${rows('role="menuitem"', "review")}</div>`,
    ],
    [
      "fails menu items that take focus",
      `<div role="menu">${rows('role="menuitem" tabindex="-1"', "certain")}</div>`,
    ],
    [
      "fails menu items with a click handler",
      `<div role="menu">${rows('role="menuitem" onclick="void 0"', "certain")}</div>`,
    ],
    [
      "fails menu items with a pointer cursor",
      `<div role="menu" style="cursor: pointer">${rows('role="menuitem"', "certain")}</div>`,
    ],
    [
      "fails menu items a field points at as active",
      `<div role="menu" tabindex="0" aria-activedescendant="x">${rows('role="menuitem"', "certain")}</div>`,
    ],
    [
      "fails options, which a listbox handles",
      `<div role="listbox" tabindex="0">${rows('role="option"', "certain")}</div>`,
    ],
    ...[
      '<input type="checkbox" style="display: none">Agree',
      "Save<button hidden>x</button>",
      "Save<button disabled>x</button>",
      '<span tabindex="-1">Save</span>',
      '<b style="cursor: pointer">Save</b><input type="file" style="display: none">',
    ].map((inside): [string, string] => [
      `asks about a button that holds ${inside}`,
      `<div role="button" style="${ROW}" data-expect="target:review">${inside}</div>`.repeat(
        2
      ),
    ]),
    [
      "asks about a small link whose only neighbor just has a role (fda.gov)",
      `<div style="display: flex"><a href="/one" style="display: block; ${SMALL}" data-expect="target:review"></a><div role="menuitem" style="${SMALL}" data-expect="target:review"></div></div>`,
    ],
    [
      "fails small links beside each other in items that only have a role",
      `<div role="menu">${LINKS}</div>`,
    ],
    [
      "fails a small button beside another one, whatever else is near",
      `<div style="display: flex"><button style="${SMALL}" data-expect="target:certain"></button><button style="${SMALL}" data-expect="target:certain"></button><div role="button" style="${SMALL}" data-expect="target:review"></div></div>`,
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
