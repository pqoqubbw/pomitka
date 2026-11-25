import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { server } from "vitest/browser";

import { imgNoSize } from "../src/rules/img-no-size";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const SOURCE: { url: string } = { url: "" };

const pixel = async (): Promise<string> => {
  const canvas = document.createElement("canvas");

  canvas.width = 4;
  canvas.height = 3;

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve);
  });

  return blob === null ? "" : URL.createObjectURL(blob);
};

const fixture = (): string => {
  const PIXEL = `${SOURCE.url}#`;

  return `
  <section id="fail">
    <img data-expect="img-no-size:improve" src="${PIXEL}&1" alt="">
    <img data-expect="img-no-size:improve" src="${PIXEL}&2" alt="" style="width: 100%; height: auto">
    <img data-expect="img-no-size:improve" srcset="${PIXEL}&3 1x" alt="" class="w-full h-auto rounded-lg">
    <img data-expect="img-no-size:improve" src="${PIXEL}&4" alt="" loading="lazy" style="max-width: 100%">
    <picture><source srcset="${PIXEL}&5"><img data-expect="img-no-size:improve" src="${PIXEL}&6" alt=""></picture>
    <p>text <img data-expect="img-no-size:improve" src="${PIXEL}&7" alt="" style="width: 40px"> inline</p>
  </section>
  <section id="pass">
    <img src="${PIXEL}&a" alt="" width="640" height="360">
    <img src="${PIXEL}&b" alt="" width="640">
    <img src="${PIXEL}&c" alt="" height="360">
    <img src="${PIXEL}&d" alt="" style="aspect-ratio: 16 / 9; width: 100%">
    <img src="${PIXEL}&e" alt="" style="width: 40px; height: 40px">
    <img src="${PIXEL}&f" alt="" style="height: 2.5rem">
    <img src="${PIXEL}&g" alt="" style="height: 100%">
    <span style="display: inline-block; position: relative; width: 40px; height: 40px"><img src="${PIXEL}&h" alt="" style="position: absolute; inset: 0"></span>
    <span style="display: flex; width: 40px; height: 40px"><img src="${PIXEL}&i" alt=""></span>
    <div style="display: grid"><img src="${PIXEL}&j" alt=""></div>
    <span style="display: flex; height: 2.5rem; width: 2.5rem; overflow: hidden; border-radius: 9999px" class="relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full"><img class="aspect-square h-full w-full" style="aspect-ratio: 1 / 1; height: 100%; width: 100%" src="${PIXEL}&k" alt=""></span>
    <div class="MuiAvatar-root"><img class="MuiAvatar-img" style="width: 100%; height: 100%; object-fit: cover" src="${PIXEL}&l" alt=""></div>
    <img src="${PIXEL}&m" alt="" style="contain: size; contain-intrinsic-size: 40px 40px">
    <picture><source srcset="${PIXEL}&n" width="640" height="360"><img src="${PIXEL}&o" alt=""></picture>
    <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'/%3E" alt="">
    <img alt="no source">
    <img src="" alt="">
    <img src="${PIXEL}&p" alt="" hidden>
  </section>
`;
};

const RULES = [imgNoSize];

const TYPED_OM = server.browser !== "firefox";

describe("img-no-size", () => {
  let engine: Engine | null = null;

  beforeAll(async () => {
    SOURCE.url = await pixel();
  });

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags images with no size and no css that holds their height", async () => {
    document.body.innerHTML = fixture();

    if (!TYPED_OM) {
      for (const el of document.querySelectorAll<HTMLElement>(
        "[data-expect]"
      )) {
        delete el.dataset.expect;
      }
    }

    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("skips broken images, whose size browsers no longer report", async () => {
    document.body.innerHTML = `<section><img id="i" src="/missing.png" alt="" style="height: 40px"></section>`;

    const img = document.querySelector<HTMLImageElement>("#i");

    await expect.poll(() => img?.complete).toBe(true);
    engine = await audit("aa", RULES);

    expect(engine.issues.size).toBe(0);
  });

  it.runIf(TYPED_OM)("clears when width and height are added", async () => {
    document.body.innerHTML = `<section><img id="i" src="${SOURCE.url}#z" alt=""></section>`;
    engine = await audit("aa", RULES);

    expect(engine.issues.size).toBe(1);

    const img = document.querySelector("#i");

    img?.setAttribute("width", "16");
    img?.setAttribute("height", "16");

    await expect.poll(() => engine?.issues.size).toBe(0);
  });
});
