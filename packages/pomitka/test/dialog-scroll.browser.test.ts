import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { dialogScroll } from "../src/rules/dialog-scroll";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const FILL = "position:fixed;inset:0";

const TALL = '<main style="height:4000px">Page</main>';

const PANEL = `<div role="dialog" aria-modal="true" aria-label="Edit" style="position:fixed;left:20px;top:20px;width:200px;height:120px;background:#fff">Edit</div>`;

const BACKDROP = `<div style="${FILL};background:rgba(0,0,0,.5)"></div>`;

const html = document.documentElement;

describe("dialog-scroll", () => {
  let engine: Engine | null = null;

  const flags = async (): Promise<string[]> => {
    engine?.stop();
    engine = await audit("aa", [dialogScroll]);

    return [...engine.issues.values()].map(
      (issue) => `${issue.el.localName}:${issue.tier}`
    );
  };

  beforeEach(() => {
    html.style.overflow = "";
    document.body.style.overflow = "";
  });

  afterEach(() => {
    engine?.stop();
    engine = null;
    html.removeAttribute("style");
    document.body.removeAttribute("style");
    document.body.replaceChildren();
  });

  it("flags a native modal dialog over a page that scrolls", async () => {
    document.body.innerHTML = `${TALL}<dialog aria-label="Edit">Edit</dialog>`;
    await expect(flags()).resolves.toStrictEqual([]);

    document.querySelector("dialog")?.showModal();
    await expect(flags()).resolves.toStrictEqual(["dialog:improve"]);
  });

  it("flags a dialog with its own backdrop", async () => {
    document.body.innerHTML = `${TALL}${BACKDROP}${PANEL}`;
    await expect(flags()).resolves.toStrictEqual(["div:improve"]);

    document.body.innerHTML = `${TALL}<div style="${FILL};background:rgba(0,0,0,.5)"><div role="dialog" aria-modal="true" aria-label="Edit" style="width:200px;height:120px">Edit</div></div>`;
    await expect(flags()).resolves.toStrictEqual(["div:improve"]);
  });

  it.each([
    ["html", "hidden"],
    ["html", "clip"],
    ["body", "hidden"],
  ] as const)("stays quiet when %s is %s", async (tag, overflow) => {
    document.body.innerHTML = `${TALL}${BACKDROP}${PANEL}`;
    (tag === "html" ? html : document.body).style.overflow = overflow;
    await expect(flags()).resolves.toStrictEqual([]);
  });

  it("stays quiet on a short page, a fixed body and a contained overlay", async () => {
    document.body.innerHTML = `<main>Page</main>${BACKDROP}${PANEL}`;
    await expect(flags()).resolves.toStrictEqual([]);

    document.body.innerHTML = `${TALL}${BACKDROP}${PANEL}`;
    document.body.style.cssText = "position:fixed;top:0;width:100%";
    await expect(flags()).resolves.toStrictEqual([]);

    document.body.style.cssText = "";
    document.body.innerHTML = `${TALL}<div style="${FILL};overflow:auto;overscroll-behavior:contain"><div role="dialog" aria-modal="true" aria-label="Edit" style="height:3000px">Edit</div></div>`;
    await expect(flags()).resolves.toStrictEqual([]);
  });

  it("stays quiet on panels that leave the page usable", async () => {
    document.body.innerHTML = `${TALL}${PANEL}`;
    await expect(flags()).resolves.toStrictEqual([]);

    document.body.innerHTML = `${TALL}<div style="${FILL};pointer-events:none">${PANEL}</div>`;
    await expect(flags()).resolves.toStrictEqual([]);

    document.body.innerHTML = `${TALL}<div role="dialog" aria-label="Chat" style="${FILL}">Chat</div>`;
    await expect(flags()).resolves.toStrictEqual([]);

    document.body.innerHTML = `<main style="height:4000px"><div role="dialog" aria-modal="true" aria-label="Edit" style="position:absolute;top:0;height:2000px">Edit</div></main>${BACKDROP}`;
    await expect(flags()).resolves.toStrictEqual([]);
  });

  it("follows the scroll lock and the dialog", async () => {
    document.body.innerHTML = TALL;
    engine = await audit("aa", [dialogScroll]);

    document.body.insertAdjacentHTML("beforeend", `${BACKDROP}${PANEL}`);
    await expect.poll(() => engine?.issues.size, { timeout: 4000 }).toBe(1);

    document.body.style.overflow = "hidden";
    await expect.poll(() => engine?.issues.size, { timeout: 4000 }).toBe(0);
  });

  it("waits for an opening fade", async () => {
    document.body.innerHTML = TALL;
    engine = await audit("aa", [dialogScroll]);

    document.body.insertAdjacentHTML("beforeend", `${BACKDROP}${PANEL}`);

    document.body.lastElementChild?.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      900
    );

    await expect.poll(() => engine?.issues.size, { timeout: 5000 }).toBe(1);
  });
});
