import { afterEach, describe, expect, it } from "vitest";

import { nonTextContrast } from "../src/rules/non-text-contrast";
import type { Engine } from "../src/watch/engine";
import { mintlify } from "./edges/non-text";
import { audit, mismatches } from "./helpers";

const OTHER_HOST =
  location.hostname === "localhost" ? "127.0.0.1" : "localhost";

const SHEET = `${location.protocol}//${OTHER_HOST}:${location.port}/packages/pomitka/test/gds/assets/stylesheets/tests.css`;

const mount = (verdict: string): void => {
  document.body.innerHTML = mintlify("#444").replace(
    'id="t"',
    `id="t" data-expect="${verdict}"`
  );
};

const linkSheet = async (): Promise<HTMLLinkElement> => {
  const link = document.createElement("link");
  const loaded = new Promise<void>((resolve) => {
    link.addEventListener("load", () => {
      resolve();
    });

    link.addEventListener("error", () => {
      resolve();
    });
  });

  link.rel = "stylesheet";
  link.href = SHEET;
  document.head.append(link);
  await loaded;

  return link;
};

describe("non-text contrast through sprites", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("reads a dark gray sprite when every sheet can be read", async () => {
    mount("non-text-contrast:certain");
    engine = await audit("aa", [nonTextContrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps a sprite in review when a cross-origin sheet can't be read", async () => {
    mount("non-text-contrast:review");

    const link = await linkSheet();

    try {
      engine = await audit("aa", [nonTextContrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    } finally {
      link.remove();
    }
  });
});
