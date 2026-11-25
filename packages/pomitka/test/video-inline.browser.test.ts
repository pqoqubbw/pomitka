import { afterEach, describe, expect, it } from "vitest";

import { videoInline } from "../src/rules/video-inline";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const BOX = 'width="160" height="90"';

const FIXTURE = `
  <section id="fail">
    <video data-expect="video-inline:improve" autoplay muted loop ${BOX}></video>
    <video data-expect="video-inline:improve" autoplay ${BOX}></video>
    <video data-expect="video-inline:improve" autoplay="false" muted ${BOX}></video>
    <video data-expect="video-inline:improve" autoplay muted controls ${BOX}></video>
    <video data-expect="video-inline:improve" class="aspect-video w-full object-cover" autoplay muted loop ${BOX}></video>
    <video data-expect="video-inline:improve" class="MuiCardMedia-root MuiCardMedia-media" autoplay muted ${BOX}></video>
  </section>
  <section id="pass">
    <video muted loop ${BOX}></video>
    <video controls ${BOX}></video>
    <video autoplay muted loop playsinline ${BOX}></video>
    <video autoplay muted playsinline="false" ${BOX}></video>
    <video autoplay muted webkit-playsinline ${BOX}></video>
    <video class="aspect-video w-full rounded-lg object-cover" autoplay muted loop playsinline ${BOX}></video>
    <div data-radix-aspect-ratio-wrapper="" style="position: relative; width: 100%; padding-bottom: 56.25%">
      <video style="position: absolute; inset: 0" class="h-full w-full object-cover" autoplay muted loop playsinline></video>
    </div>
    <video class="MuiCardMedia-root MuiCardMedia-media" autoplay muted playsinline ${BOX}></video>
    <video autoplay muted hidden ${BOX}></video>
    <div style="display: none"><video autoplay muted ${BOX}></video></div>
    <audio autoplay muted></audio>
    <div autoplay>not a video</div>
  </section>
`;

const RULES = [videoInline];

describe("video-inline", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags autoplaying videos without playsinline and nothing else", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("runs at aaa too", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });

  it("follows autoplay and playsinline set from script", async () => {
    document.body.innerHTML = `<section><video id="v" muted ${BOX}></video></section>`;
    engine = await audit("aa", RULES);

    const video = document.querySelector<HTMLVideoElement>("#v");

    if (!video) {
      throw new Error("missing fixture");
    }

    video.autoplay = true;

    await expect
      .poll(() => [...(engine?.issues.values() ?? [])].map((i) => i.tier))
      .toStrictEqual(["improve"]);

    video.setAttribute("playsinline", "");

    await expect
      .poll(() => [...(engine?.issues.values() ?? [])].length)
      .toBe(0);
  });
});
