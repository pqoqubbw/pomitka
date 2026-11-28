import { describe } from "../core/dom";
import { attrOf, hasAttrOf } from "../core/el";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

type AudioProbe = HTMLVideoElement & {
  audioTracks?: { length: number };
  mozHasAudio?: boolean;
};

const RULE_ID = "video-captions";

const CAPTION_KINDS = new Set(["captions", "subtitles"]);

const HAVE_METADATA = 1;

const isVideo = (el: Element): el is AudioProbe =>
  el.localName === "video" && "textTracks" in el;

const hasCaptions = (el: AudioProbe): boolean => {
  for (const track of el.querySelectorAll("track")) {
    if (CAPTION_KINDS.has(track.kind)) {
      return true;
    }
  }

  return [...el.textTracks].some((track) => CAPTION_KINDS.has(track.kind));
};

const knownSilent = (el: AudioProbe): boolean => {
  if (el.readyState < HAVE_METADATA) {
    return false;
  }

  if (el.mozHasAudio === false) {
    return true;
  }

  return el.audioTracks !== undefined && el.audioTracks.length === 0;
};

const check = (el: Element): Finding | null => {
  if (!isVideo(el) || hasCaptions(el)) {
    return null;
  }

  const controls = hasAttrOf(el, "controls");

  if (el.muted ? !controls : !controls && !hasAttrOf(el, "autoplay")) {
    return null;
  }

  if (el.duration === 0 || knownSilent(el)) {
    return null;
  }

  return {
    data: {
      src: el.currentSrc === "" ? (attrOf(el, "src") ?? "") : el.currentSrc,
      where: describe(el),
    },
    reason: "no captions track, but captions may be burned into the picture",
    rule: RULE_ID,
    tier: "review",
  };
};

const headline = (): string => "captions may be missing";

const card = (): CardCopy => ({
  line: "No text track, may be burned in",
  sheet: [
    { kind: "code", sign: "+", text: '<track kind="captions"' },
    { kind: "code", sign: "+", text: '  src="captions.vtt"' },
    { kind: "code", sign: "+", text: '  srclang="en" label="English">' },
    { kind: "note", text: "skip if no one speaks" },
  ],
});

const value = (): string => "no captions";

const fix = (): Fix => ({
  code: '<track kind="captions" src="captions.vtt" srclang="en" label="English">',
  text: "add a captions track, unless the captions are part of the video picture or the video has no speech or sound",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["video", String(issue.data?.where)],
    ["source", issue.data?.src === "" ? "none yet" : String(issue.data?.src)],
    ["missing", '<track kind="captions">'],
  ],
});

const videoCaptions: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Captions?",
    family: "media",
    gate: { tags: ["video"] },
    help: "people who cannot hear the sound need captions for speech and important sounds in a video.",
    id: RULE_ID,
    inputs: "dom",
    label: "captions",
    level: "a",
    local: true,
    source: "WCAG 2.2",
    tier: "review",
    title: "video has no captions",
    wcag: "1.2.2",
  },
  scope: "element",
  value,
};

export { knownSilent, videoCaptions };
