import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { viewport } from "../src/rules/viewport";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const setViewport = (content: string | null): void => {
  const meta = document.createElement("meta");

  meta.name = "viewport";

  if (content !== null) {
    meta.content = content;
  }

  document.head.append(meta);
};

describe("viewport rule", () => {
  let engine: Engine | null = null;
  let saved: Element[] = [];

  const flags = async (): Promise<string[]> => {
    engine?.stop();
    engine = await audit("aa", [viewport]);

    return [...engine.issues.values()]
      .filter((issue) => issue.el === document.documentElement)
      .map((issue) => `${issue.rule}:${issue.tier}`);
  };

  beforeEach(() => {
    saved = [...document.querySelectorAll('meta[name="viewport" i]')];

    for (const meta of saved) {
      meta.remove();
    }
  });

  afterEach(() => {
    engine?.stop();
    engine = null;

    for (const meta of document.querySelectorAll('meta[name="viewport" i]')) {
      meta.remove();
    }

    document.head.append(...saved);
  });

  it("flags a page with no viewport meta", async () => {
    await expect(flags()).resolves.toStrictEqual(["viewport:improve"]);
  });

  it("flags a viewport without width=device-width", async () => {
    setViewport("width=1024");
    await expect(flags()).resolves.toStrictEqual(["viewport:improve"]);
  });

  it("flags an empty viewport meta", async () => {
    setViewport(null);
    await expect(flags()).resolves.toStrictEqual(["viewport:improve"]);
  });

  it("accepts the usual viewport and its variants", async () => {
    for (const content of [
      "width=device-width, initial-scale=1",
      "width=device-width",
      "WIDTH = Device-Width; initial-scale=1",
      "width=device-width, initial-scale=1, viewport-fit=cover",
      "initial-scale=1",
    ]) {
      for (const meta of document.querySelectorAll('meta[name="viewport"]')) {
        meta.remove();
      }

      setViewport(content);
      await expect(flags()).resolves.toStrictEqual([]);
    }
  });

  it("reads only the last viewport meta, which browsers use", async () => {
    setViewport("width=device-width, initial-scale=1");
    setViewport("width=1200");
    await expect(flags()).resolves.toStrictEqual(["viewport:improve"]);

    setViewport("width=device-width, initial-scale=1");
    await expect(flags()).resolves.toStrictEqual([]);
  });
});
