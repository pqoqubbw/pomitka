import { afterEach, describe, expect, it } from "vitest";

import { nonTextContrast } from "../src/rules/non-text-contrast";
import type { Engine } from "../src/watch/engine";
import { mintlify, playOn } from "./edges/non-text";
import { audit, mismatches } from "./helpers";

const NO_VIEW_TIMELINE = !CSS.supports("animation-timeline: view()");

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

describe("an icon on its own plate over a photo", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    scrollTo(0, 0);
    document.body.replaceChildren();
  });

  it.skipIf(NO_VIEW_TIMELINE)(
    "stays in review while the scroll moves the plate, also past the end of the movement",
    async () => {
      document.body.innerHTML = `<style>
        .shot { position: relative; width: 200px; height: 80px; background: #fff }
        .play { position: absolute; left: 20px; top: 16px; width: 24px; padding: 12px; background: #fff; color: #ddd; animation: rise linear both; animation-timeline: view(); animation-range: entry 0% entry 100% }
        @keyframes rise { from { transform: translateY(100px) } }
      </style><div style="height: 2000px"></div>${playOn("t", 'class="play" data-expect="non-text-contrast:review"')}<div style="height: 2000px"></div>`;

      scrollTo(0, 1800);
      engine = await audit("aa", [nonTextContrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );
});
