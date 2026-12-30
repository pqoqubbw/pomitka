import { DOC } from "./doc";
import { loadFrom } from "./el";
import { holdRechecks } from "./later";
import { frameIn } from "./picture";
import type { Box, Picture, Source } from "./picture";

type Twin = {
  video: HTMLVideoElement;
  src: string;
  time: number;
  state: "loading" | "ready" | "failed";
};

type Place = { box: Box; reach: Box; style: CSSStyleDeclaration };

const MAX_REST = 10;

const TWIN_MS = 8000;

const NEAR = 0.001;

const HAVE_FRAME = 2;

const BACK = 0.5;

const EVENTS = [
  "loadeddata",
  "play",
  "pause",
  "ended",
  "seeked",
  "emptied",
] as const;

const SEEK_MS = 2000;

const SECOND = 1000;

const BRIGHT = new Set(["pq", "hlg"]);

const LIGHTS = new WeakMap<HTMLVideoElement, { src: string; hdr: boolean }>();

const TWINS = new WeakMap<HTMLVideoElement, Twin>();

const HOLDS = new WeakMap<HTMLVideoElement, () => void>();

const WAKES = new WeakMap<HTMLVideoElement, Map<Element, () => void>>();

const freed = (video: HTMLVideoElement): void => {
  HOLDS.get(video)?.();
  HOLDS.delete(video);
};

const hold = (video: HTMLVideoElement, ms: number): void => {
  if (!HOLDS.has(video)) {
    const release = holdRechecks();

    HOLDS.set(video, release);

    window.setTimeout(() => {
      if (HOLDS.get(video) === release) {
        freed(video);
      }
    }, ms);
  }
};

const woken = (video: HTMLVideoElement): void => {
  const wakes = WAKES.get(video);

  WAKES.delete(video);
  freed(video);

  for (const wake of wakes?.values() ?? []) {
    wake();
  }
};

const wakeOn = (
  video: HTMLVideoElement,
  text: Element,
  wake: () => void
): void => {
  const known = WAKES.get(video);

  if (known !== undefined) {
    known.set(text, wake);

    return;
  }

  const heard = (): void => {
    for (const name of EVENTS) {
      video.removeEventListener(name, heard);
    }

    woken(video);
  };

  WAKES.set(video, new Map([[text, wake]]));

  for (const name of EVENTS) {
    video.addEventListener(name, heard);
  }
};

const sourceOf = (video: HTMLVideoElement): Source => ({
  image: video,
  tall: video.videoHeight,
  wide: video.videoWidth,
});

const twinOf = (video: HTMLVideoElement): Twin => {
  const known = TWINS.get(video);
  const src = video.currentSrc;
  const time = video.currentTime;

  if (
    known !== undefined &&
    known.src === src &&
    Math.abs(known.time - time) < NEAR
  ) {
    return known;
  }

  known?.video.removeAttribute("src");
  known?.video.load();

  const copy = DOC.createTag(document, "video");
  const twin: Twin = { src, state: "loading", time, video: copy };
  const release = holdRechecks();

  const settle = (state: Twin["state"]): void => {
    if (twin.state === "loading") {
      twin.state = state;
      release();

      if (TWINS.get(video) === twin) {
        woken(video);
      }
    }
  };

  copy.addEventListener("loadeddata", () => {
    if (Math.abs(copy.currentTime - time) < NEAR) {
      settle("ready");
    } else {
      copy.currentTime = time;
    }
  });

  copy.addEventListener("seeked", () => {
    settle(copy.readyState >= HAVE_FRAME ? "ready" : "failed");
  });

  copy.addEventListener("error", () => {
    settle("failed");
  });

  window.setTimeout(() => {
    settle("failed");
  }, TWIN_MS);

  copy.muted = true;
  copy.preload = "auto";
  copy.crossOrigin = "anonymous";
  loadFrom(copy, src);
  TWINS.set(video, twin);

  return twin;
};

const replays = (video: HTMLVideoElement): boolean => {
  const { currentTime, duration, played } = video;
  const furthest = played.length === 0 ? 0 : played.end(played.length - 1);

  return furthest - currentTime > Math.min(BACK, duration / 2);
};

const resumes = (video: HTMLVideoElement): boolean =>
  video.paused && !video.ended && (video.autoplay || video.loop);

const resting = (video: HTMLVideoElement): boolean | "soon" => {
  if (video.seeking) {
    hold(video, SEEK_MS);

    return "soon";
  }

  if (resumes(video)) {
    return false;
  }

  if (video.paused || video.ended) {
    return true;
  }

  const left = video.duration - video.currentTime;

  if (
    video.loop ||
    replays(video) ||
    !Number.isFinite(left) ||
    left > MAX_REST
  ) {
    return false;
  }

  hold(video, (left + 1) * SECOND);

  return "soon";
};

const hdr = (video: HTMLVideoElement): boolean => {
  const known = LIGHTS.get(video);

  if (known?.src === video.currentSrc) {
    return known.hdr;
  }

  let bright = false;

  try {
    const frame = new VideoFrame(video);

    bright = BRIGHT.has(frame.colorSpace.transfer ?? "");
    frame.close();
  } catch {
    bright = false;
  }

  LIGHTS.set(video, { hdr: bright, src: video.currentSrc });

  return bright;
};

const reelIn = (
  video: HTMLVideoElement,
  place: Place,
  text: Element,
  wake: () => void
): Picture | "sampling" | null => {
  wakeOn(video, text, wake);

  if (
    video.readyState < HAVE_FRAME ||
    video.videoWidth === 0 ||
    video.videoHeight === 0 ||
    video.currentSrc === ""
  ) {
    return null;
  }

  const rest = resting(video);

  if (rest !== true) {
    return rest === "soon" ? "sampling" : null;
  }

  if (hdr(video)) {
    return null;
  }

  const stamp = `${video.currentSrc}|${video.currentTime}`;
  const own = frameIn(video, sourceOf(video), place, stamp);

  if (own !== "tainted") {
    return own;
  }

  const twin = twinOf(video);

  if (twin.state !== "ready") {
    return twin.state === "loading" ? "sampling" : null;
  }

  if (hdr(twin.video)) {
    return null;
  }

  const copied = frameIn(
    twin.video,
    sourceOf(twin.video),
    place,
    `${stamp}|twin`
  );

  return copied === "tainted" ? null : copied;
};

export { reelIn };
