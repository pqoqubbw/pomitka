import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { videoAutoplayMuted } from "../src/rules/video-autoplay-muted";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const BOX = 'width="160" height="90"';

const FIXTURE = `
  <section id="fail">
    <video data-expect="video-autoplay-muted:improve" autoplay playsinline ${BOX}></video>
    <video data-expect="video-autoplay-muted:improve" autoplay controls ${BOX}></video>
    <video data-expect="video-autoplay-muted:improve" autoplay="false" loop ${BOX}></video>
    <video data-expect="video-autoplay-muted:improve" class="aspect-video w-full object-cover" autoplay loop playsinline ${BOX}></video>
    <video data-expect="video-autoplay-muted:improve" class="MuiCardMedia-root MuiCardMedia-media" autoplay playsinline ${BOX}></video>
  </section>
  <section id="pass">
    <video ${BOX}></video>
    <video controls ${BOX}></video>
    <video autoplay muted loop playsinline ${BOX}></video>
    <video autoplay muted="false" playsinline ${BOX}></video>
    <video class="aspect-video w-full rounded-lg object-cover" autoplay muted loop playsinline ${BOX}></video>
    <div data-radix-aspect-ratio-wrapper="" style="position: relative; width: 100%; padding-bottom: 56.25%">
      <video style="position: absolute; inset: 0" class="h-full w-full object-cover" autoplay muted loop playsinline></video>
    </div>
    <video autoplay hidden ${BOX}></video>
    <div style="display: none"><video autoplay ${BOX}></video></div>
    <audio autoplay></audio>
    <div autoplay>not a video</div>
  </section>
`;

const RULES = [videoAutoplayMuted];

const RATE = 8000;

const WAV_HEADER = 44;

const silentWav = (): string => {
  const view = new DataView(new ArrayBuffer(WAV_HEADER + RATE * 2));

  const text = (at: number, value: string): void => {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(at + index, value.codePointAt(index) ?? 0);
    }
  };

  text(0, "RIFF");
  view.setUint32(4, 36 + RATE * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, RATE * 2, true);

  return URL.createObjectURL(new Blob([view.buffer], { type: "audio/wav" }));
};

describe("video-autoplay-muted", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags autoplaying videos without muted and nothing else", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("runs at aaa too", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });

  it("trusts the muted property that react sets instead of the attribute", async () => {
    const video = document.createElement("video");

    video.autoplay = true;
    video.muted = true;
    video.width = 160;
    video.height = 90;

    const section = document.createElement("section");

    section.append(video);
    document.body.append(section);
    engine = await audit("aa", RULES);

    expect([...engine.issues.values()]).toStrictEqual([]);
  });

  it("follows muted set from script", async () => {
    document.body.innerHTML = `<section><video id="v" autoplay ${BOX}></video></section>`;
    engine = await audit("aa", RULES);

    expect([...engine.issues.values()].map((i) => i.tier)).toStrictEqual([
      "improve",
    ]);

    document.querySelector("#v")?.setAttribute("muted", "");

    await expect
      .poll(() => [...(engine?.issues.values() ?? [])].length)
      .toBe(0);
  });

  it("flags the markup even while the video plays", async () => {
    document.body.innerHTML = `<section><video id="v" autoplay loop ${BOX}></video></section>`;

    const video = document.querySelector<HTMLVideoElement>("#v");

    if (!video) {
      throw new Error("missing fixture");
    }

    video.src = silentWav();
    await userEvent.click(video);

    const played = await video.play().then(() => true, String);

    expect([played, video.paused]).toStrictEqual([true, false]);
    engine = await audit("aa", RULES);

    expect([...engine.issues.values()].map((i) => i.rule)).toStrictEqual([
      "video-autoplay-muted",
    ]);

    URL.revokeObjectURL(video.src);
  });
});
