import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { wait } from "../src/live/keyboard";
import { autoplayAudio } from "../src/rules/autoplay-audio";
import type { Rule, Target } from "../src/types";
import { createEngine } from "../src/watch/engine";
import type { Engine } from "../src/watch/engine";
import { isOwn, settled } from "./helpers";

const POLL = { interval: 100, timeout: 6000 };

const AUDIO_WAIT_MS = 15_000;

const AUDIBLE_MS = 3000;

const TICK_MS = 500;

const GESTURE_MS = 1000;

const MARGIN_MS = 50;

const SAMPLE_RATE = 8000;

const TONE_SECONDS = 12;

const TONE_HZ = 440;

const TONE_LEVEL = 0;

const PCM_MAX = 32_767;

const WAV_HEADER = 44;

const tone = (): string => {
  const samples = SAMPLE_RATE * TONE_SECONDS;
  const buffer = new ArrayBuffer(WAV_HEADER + samples * 2);
  const view = new DataView(buffer);

  const text = (offset: number, value: string): void => {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(offset + index, value.codePointAt(index) ?? 0);
    }
  };

  text(0, "RIFF");
  view.setUint32(4, 36 + samples * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples * 2, true);

  for (let index = 0; index < samples; index += 1) {
    const value = Math.sin((2 * Math.PI * TONE_HZ * index) / SAMPLE_RATE);

    view.setInt16(WAV_HEADER + index * 2, value * TONE_LEVEL * PCM_MAX, true);
  }

  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
};

const addAudio = (id: string, attrs = ""): HTMLAudioElement => {
  const section = document.querySelector("section") ?? document.body;

  section.insertAdjacentHTML(
    "beforeend",
    `<audio id="${id}" ${attrs}></audio>`
  );

  const audio = document.querySelector<HTMLAudioElement>(`#${id}`);

  if (!audio) {
    throw new Error(`missing ${id}`);
  }

  audio.src = tone();

  return audio;
};

const tryPlay = async (audio: HTMLMediaElement): Promise<boolean> => {
  try {
    await audio.play();

    return true;
  } catch {
    return false;
  }
};

const keys = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.rule}:${issue.tier}`)
    .toSorted();

const ADDED = new WeakMap<Engine, string[]>();

const audit = async (
  target: Target,
  rules: readonly Rule[]
): Promise<Engine> => {
  const engine = createEngine({
    ignore: [],
    isOwn,
    root: document.body,
    rules,
    target,
  });
  const added: string[] = [];
  const seen = new Set<number>();

  ADDED.set(engine, added);

  engine.subscribe(() => {
    const change = engine.last();

    if (change && !seen.has(change.id)) {
      seen.add(change.id);

      added.push(
        ...change.added.map((issue) => `${issue.el.id}:${issue.rule}`)
      );
    }
  });

  const done = settled(engine);

  engine.start();
  await done;

  return engine;
};

const everAdded = (engine: Engine): string[] => ADDED.get(engine) ?? [];

const activate = async (): Promise<void> => {
  const spot = document.createElement("p");

  spot.textContent = "earlier click";
  document.body.prepend(spot);
  await userEvent.click(spot);
  spot.remove();
  await wait(GESTURE_MS + MARGIN_MS);
};

describe("review rules, batch D", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;

    for (const media of document.querySelectorAll("audio, video")) {
      if (media instanceof HTMLMediaElement) {
        media.pause();
      }
    }

    document.body.replaceChildren();
  });

  it(
    "flags audio that starts by itself and plays past 3 s",
    async () => {
      document.body.innerHTML = "<section></section>";

      const loud = addAudio("loud");
      const quiet = addAudio("quiet", "muted");

      quiet.muted = true;
      await activate();

      const live = await audit("aa", [autoplayAudio]);

      engine = live;

      const played = await Promise.all([loud, quiet].map(tryPlay));

      expect(played).toStrictEqual([true, true]);
      await wait(1000);
      expect(keys(live)).toStrictEqual([]);

      await expect
        .poll(() => keys(live), { interval: 250, timeout: AUDIO_WAIT_MS })
        .toStrictEqual(["loud:autoplay-audio:review"]);

      loud.pause();
      await expect.poll(() => keys(live), POLL).toStrictEqual([]);
    },
    AUDIO_WAIT_MS + 10_000
  );

  it(
    "accepts audio started by a click",
    async () => {
      document.body.innerHTML =
        '<section><button id="start">Play</button></section>';

      const clicked = addAudio("clicked");
      const button = document.querySelector<HTMLElement>("#start");

      button?.addEventListener("click", () => {
        void clicked.play();
      });

      const live = await audit("aa", [autoplayAudio]);

      engine = live;

      if (button) {
        await userEvent.click(button);
      }

      await wait(AUDIBLE_MS + TICK_MS + MARGIN_MS);
      await live.flushNow();
      expect(clicked.currentTime).toBeGreaterThan(3);
      expect(everAdded(live)).toStrictEqual([]);
    },
    AUDIO_WAIT_MS
  );

  it(
    "accepts autoplaying audio with a pause button on the page",
    async () => {
      document.body.innerHTML =
        '<section><button id="stop" aria-label="Pause music">||</button></section>';

      const behind = addAudio("behind");

      await activate();

      const live = await audit("aa", [autoplayAudio]);

      engine = live;
      await expect(tryPlay(behind)).resolves.toBeTruthy();
      await wait(AUDIBLE_MS + TICK_MS + MARGIN_MS);
      await live.flushNow();
      expect(behind.currentTime).toBeGreaterThan(3);
      expect(everAdded(live)).toStrictEqual([]);
    },
    AUDIO_WAIT_MS
  );

  it(
    "accepts autoplaying audio with native controls",
    async () => {
      document.body.innerHTML = "<section></section>";

      const shown = addAudio("shown", "controls");

      await activate();

      const live = await audit("aa", [autoplayAudio]);

      engine = live;
      await expect(tryPlay(shown)).resolves.toBeTruthy();
      await wait(AUDIBLE_MS + TICK_MS + MARGIN_MS);
      await live.flushNow();
      expect(shown.currentTime).toBeGreaterThan(3);
      expect(everAdded(live)).toStrictEqual([]);
    },
    AUDIO_WAIT_MS
  );
});
