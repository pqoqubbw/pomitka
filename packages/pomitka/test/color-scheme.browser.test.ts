import { afterEach, describe, expect, it } from "vitest";

import { colorScheme } from "../src/rules/color-scheme";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const html = document.documentElement;

const restore = (el: Element, value: string | null): void => {
  if (value === null) {
    el.removeAttribute("style");
  } else {
    el.setAttribute("style", value);
  }
};

describe("color-scheme", () => {
  let engine: Engine | null = null;
  const originalStyle = html.getAttribute("style");
  const bodyStyle = document.body.getAttribute("style");

  const flags = async (): Promise<string[]> => {
    engine?.stop();
    engine = await audit("aa", [colorScheme]);

    return [...engine.issues.values()]
      .filter((issue) => issue.el === html)
      .map((issue) => `${issue.rule}:${issue.tier}`);
  };

  afterEach(() => {
    engine?.stop();
    engine = null;
    restore(html, originalStyle);
    restore(document.body, bodyStyle);

    for (const meta of document.querySelectorAll('meta[name="color-scheme"]')) {
      meta.remove();
    }

    document.body.replaceChildren();
  });

  it("flags a dark page without color-scheme", async () => {
    html.style.backgroundColor = "#09090b";
    await expect(flags()).resolves.toStrictEqual(["color-scheme:improve"]);
  });

  it("reads the body background when the root is transparent", async () => {
    document.body.style.backgroundColor = "rgb(15 23 42)";
    await expect(flags()).resolves.toStrictEqual(["color-scheme:improve"]);
  });

  it("stays quiet on light, transparent and unclear pages", async () => {
    await expect(flags()).resolves.toStrictEqual([]);

    html.style.backgroundColor = "#ffffff";
    await expect(flags()).resolves.toStrictEqual([]);

    html.style.backgroundColor = "#6b7280";
    await expect(flags()).resolves.toStrictEqual([]);

    html.style.backgroundColor = "rgb(0 0 0 / 0.2)";
    await expect(flags()).resolves.toStrictEqual([]);

    html.style.backgroundColor = "#000";
    html.style.backgroundImage = "linear-gradient(#000, #fff)";
    await expect(flags()).resolves.toStrictEqual([]);
  });

  it("stays quiet once color-scheme is set anywhere it counts", async () => {
    html.style.backgroundColor = "#0a0a0a";
    html.style.colorScheme = "dark";
    await expect(flags()).resolves.toStrictEqual([]);

    html.style.colorScheme = "light dark";
    await expect(flags()).resolves.toStrictEqual([]);

    html.style.colorScheme = "";
    document.body.style.backgroundColor = "#0a0a0a";
    document.body.style.colorScheme = "dark";
    html.style.backgroundColor = "";
    await expect(flags()).resolves.toStrictEqual([]);

    document.body.style.colorScheme = "";

    const meta = document.createElement("meta");

    meta.name = "color-scheme";
    meta.content = "dark light";
    document.head.append(meta);
    await expect(flags()).resolves.toStrictEqual([]);
  });

  it("stays quiet when the root styles its own scrollbars", async () => {
    html.style.backgroundColor = "#09090b";
    html.style.setProperty("scrollbar-color", "#52525b #18181b");

    const expected = CSS.supports("scrollbar-color", "red blue")
      ? []
      : ["color-scheme:improve"];

    await expect(flags()).resolves.toStrictEqual(expected);

    html.style.setProperty("scrollbar-color", "auto");
    await expect(flags()).resolves.toStrictEqual(["color-scheme:improve"]);
  });

  it("follows a theme switch on the root", async () => {
    engine = await audit("aa", [colorScheme]);

    expect(engine.issues.size).toBe(0);

    html.style.backgroundColor = "#09090b";

    await expect.poll(() => engine?.issues.size).toBe(1);

    html.style.colorScheme = "dark";

    await expect.poll(() => engine?.issues.size).toBe(0);
  });
});
