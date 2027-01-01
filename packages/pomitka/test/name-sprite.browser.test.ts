import { afterEach, describe, expect, it } from "vitest";

import { emptyHeading } from "../src/rules/empty-heading";
import { name } from "../src/rules/name";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const SPRITE = `<svg xmlns="http://www.w3.org/2000/svg">${[
  ["plain", ""],
  ["titled", "<title>Save</title>"],
  ["labeled", '<g aria-label="Save"></g>'],
  ["worded", '<text y="20">NEW</text>'],
  ["copied", '<use href="#titled"/>'],
  ["apart", '<use href="other.svg#x"/>'],
]
  .map(
    ([id, parts]) =>
      `<symbol id="${id}" viewBox="0 0 24 24"><path d="M0 0h20v20z"/>${parts}</symbol>`
  )
  .join("")}</svg>`;

const icon = (href: string): string =>
  `<svg width="24" height="24"><use href="${href}"></use></svg>`;

const button = (href: string, verdict: string): string =>
  `<button type="button" data-expect="name:${verdict}">${icon(href)}</button>`;

describe("names from a sprite in its own file", () => {
  const files: string[] = [];
  let engine: Engine | null = null;

  const fileOf = (source: string): string => {
    const url = URL.createObjectURL(
      new Blob([source], { type: "image/svg+xml" })
    );

    files.push(url);

    return url;
  };

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();

    for (const url of files.splice(0)) {
      URL.revokeObjectURL(url);
    }
  });

  it("huskycz.cz: fails a button whose sprite icon says nothing", async () => {
    const file = fileOf(SPRITE);

    document.body.innerHTML = `${button(`${file}#plain`, "certain")}${[
      "titled",
      "labeled",
      "worded",
      "copied",
      "apart",
      "missing",
    ]
      .map((id) => button(`${file}#${id}`, "review"))
      .join("")}`;

    engine = await audit("aa", [name]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps the question when the file can't be read", async () => {
    document.body.innerHTML = `${button("/__pomitka/no-such-sprite.svg#a", "review")}${button(`${fileOf("<svg")}#a`, "review")}${button("https://icons.invalid/s.svg#a", "review")}`;
    engine = await audit("aa", [name]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("gives a control named through its label the same answer in every check", async () => {
    const file = fileOf(SPRITE);
    const field = (id: string, verdict: string): string =>
      `<label for="${id}">${icon(`${file}#${id}`)}</label><input id="${id}" data-expect="name:${verdict}"><span id="${id}-by">${icon(`${file}#${id}`)}</span><button type="button" aria-labelledby="${id}-by" data-expect="name:${verdict}"></button>`;

    document.body.innerHTML = `${field("plain", "certain")}${field("titled", "review")}`;

    for (const _round of ["cold", "loaded"]) {
      engine?.stop();
      // eslint-disable-next-line no-await-in-loop
      engine = await audit("aa", [name]);
      // eslint-disable-next-line no-await-in-loop
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  });

  it("reads the file for a heading too", async () => {
    const file = fileOf(SPRITE);

    document.body.innerHTML = `<h2 data-expect="empty-heading:certain">${icon(`${file}#plain`)}</h2><h2 data-expect="empty-heading:review">${icon(`${file}#titled`)}</h2>`;
    engine = await audit("aa", [emptyHeading]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks when a symbol on the page holds words", async () => {
    document.body.innerHTML = `<svg width="0" height="0"><symbol id="word"><text y="20">NEW</text></symbol><symbol id="copy"><use href="#word"></use></symbol><symbol id="shape"><path d="M0 0h20v20z"></path></symbol></svg>${button("#word", "review")}${button("#copy", "review")}${button("#shape", "certain")}`;
    engine = await audit("aa", [name]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
