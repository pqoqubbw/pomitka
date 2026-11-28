import { describe, isAriaHidden } from "../core/dom";
import { attrOf, closestOf, hasAttrOf, parentOf } from "../core/el";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Level,
  Rule,
  RuleContext,
} from "../types";
import { knownSilent } from "./video-captions";

type Kind = "audio" | "video-only" | "video" | "described";

type Media = HTMLMediaElement & {
  audioTracks?: { length: number };
  mozHasAudio?: boolean;
};

const RULE_ID = "media-alternative";

const AREAS =
  'figure, article, section, aside, main, dialog, li, [role~="region" i], [role~="article" i], [role~="main" i], [role~="dialog" i], [role~="listitem" i]';

const MAX_LEVELS = 3;

const MAX_TEXT = 20_000;

const SPACE = /\s+/u;

const TRANSCRIPT =
  /transcri|trascri|transkri|text version|text alternative|расшифров|транскрип/iu;

const DESCRIBED =
  /audio[- ]?descri|described (?:version|video)|audiodeskri|audiodescri|audiodéscri|аудіоопис|аудиоописан|тифлокоммент/iu;

const KINDS: Record<Kind, { wcag: string; level: Level; reason: string }> = {
  audio: {
    level: "a",
    reason:
      "audio with no transcript nearby. people who cannot hear it need the same content as text",
    wcag: "1.2.1",
  },
  described: {
    level: "aa",
    reason:
      "there is a transcript, but no audio description. check whether the picture shows anything the sound track does not say",
    wcag: "1.2.5",
  },
  video: {
    level: "a",
    reason:
      "no audio description or transcript nearby, and the picture may show what the sound doesn't say",
    wcag: "1.2.3",
  },
  "video-only": {
    level: "a",
    reason:
      "the video has no sound and no text or audio alternative nearby. people who cannot see it need one",
    wcag: "1.2.1",
  },
};

const MISSING: Record<Kind, string> = {
  audio: "transcript",
  described: "audio description",
  video: "audio description or transcript",
  "video-only": "transcript",
};

const isMedia = (el: Element): el is Media =>
  (el.localName === "video" || el.localName === "audio") &&
  el instanceof HTMLMediaElement;

const hasSource = (el: Media): boolean =>
  (attrOf(el, "src") ?? "").trim() !== "" ||
  el.querySelector("source[src]") !== null ||
  el.currentSrc !== "" ||
  el.srcObject !== null;

const isDecorative = (el: Media): boolean => {
  const muted = el.muted || hasAttrOf(el, "muted");
  const controls = hasAttrOf(el, "controls");
  const autoplay = hasAttrOf(el, "autoplay");

  return (
    (muted && !controls) ||
    (muted && autoplay && hasAttrOf(el, "loop")) ||
    (!controls && !autoplay)
  );
};

const hasTrack = (el: Media, kind: string): boolean =>
  [...el.querySelectorAll("track")].some((track) => track.kind === kind) ||
  [...el.textTracks].some((track) => track.kind === kind);

const areaOf = (el: Element): Element | null => {
  const area = closestOf(el, AREAS);

  if (area !== null) {
    return area;
  }

  let found: Element | null = null;
  let parent = parentOf(el);

  for (
    let level = 0;
    level < MAX_LEVELS &&
    parent !== null &&
    parent.localName !== "body" &&
    parent.localName !== "html";
    level += 1
  ) {
    found = parent;
    parent = parentOf(parent);
  }

  return found;
};

const nearbyText = (el: Media, ctx: RuleContext): string => {
  const parts: string[] = [
    attrOf(el, "aria-label") ?? "",
    attrOf(el, "title") ?? "",
  ];

  for (const id of (attrOf(el, "aria-describedby") ?? "").split(SPACE)) {
    const target = id === "" ? null : ctx.byId(el, id);

    parts.push(target?.textContent ?? "");
  }

  const area = areaOf(el);

  if (area !== null) {
    parts.push((area.textContent ?? "").slice(0, MAX_TEXT));

    for (const link of area.querySelectorAll("a[href]")) {
      parts.push(attrOf(link, "href") ?? "");
    }
  }

  return parts.join(" ");
};

const kindOf = (el: Media, ctx: RuleContext): Kind | null => {
  const text = nearbyText(el, ctx);
  const transcript = TRANSCRIPT.test(text);

  if (el.localName === "audio") {
    return transcript ? null : "audio";
  }

  const described = hasTrack(el, "descriptions") || DESCRIBED.test(text);

  if (el instanceof HTMLVideoElement && knownSilent(el)) {
    return transcript || described ? null : "video-only";
  }

  if (described) {
    return null;
  }

  return transcript ? "described" : "video";
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (
    !isMedia(el) ||
    !hasSource(el) ||
    isDecorative(el) ||
    el.duration === 0 ||
    isAriaHidden(el)
  ) {
    return null;
  }

  const kind = kindOf(el, ctx);

  if (kind === null) {
    return null;
  }

  const { level, reason, wcag } = KINDS[kind];

  return {
    data: { kind, tag: el.localName, where: describe(el) },
    level,
    reason,
    rule: RULE_ID,
    tier: "review",
    wcag,
  };
};

const isKind = (value: string): value is Kind => Object.hasOwn(KINDS, value);

const kindIn = (issue: Issue): Kind => {
  const kind = String(issue.data?.kind);

  return isKind(kind) ? kind : "video";
};

const headline = (issue: Issue): string => {
  const kind = kindIn(issue);

  if (kind === "audio") {
    return "transcript may be missing";
  }

  if (kind === "video-only") {
    return "text alternative may be missing";
  }

  return "audio description may be missing";
};

const value = (issue: Issue): string => {
  const kind = kindIn(issue);

  return kind === "audio" || kind === "video-only"
    ? "no transcript"
    : "no audio description";
};

const fix = (issue: Issue): Fix => {
  const kind = kindIn(issue);

  if (kind === "audio" || kind === "video-only") {
    return {
      code: '<a href="/episode-12/transcript">read the transcript</a>',
      text: "put a transcript or a link to one next to the player",
    };
  }

  return {
    code: '<track kind="descriptions" src="descriptions.vtt" srclang="en">',
    text:
      kind === "described"
        ? "add audio description, or a described version, unless the sound track already explains everything on screen"
        : "add audio description or a full transcript next to the player, unless the sound track already explains everything on screen",
  };
};

const TRANSCRIPT_LINK = {
  kind: "code",
  sign: "+",
  text: '<a href="…">Transcript</a>',
} as const;

const TRACK: CardCopy["sheet"] = [
  { kind: "code", sign: "+", text: '<track kind="descriptions"' },
  { kind: "code", sign: "+", text: '  src="descriptions.vtt"' },
  { kind: "code", sign: "+", text: '  srclang="en">' },
];

const SAYS_ALL = {
  kind: "note",
  text: "fine if the sound says it all",
} as const;

const card = (issue: Issue): CardCopy => {
  const kind = kindIn(issue);

  if (kind === "audio") {
    return {
      line: "None found next to the player",
      sheet: [
        TRANSCRIPT_LINK,
        { kind: "note", text: "fine if one is linked elsewhere" },
      ],
    };
  }

  if (kind === "video-only") {
    return {
      line: "Has no sound and no text nearby",
      sheet: [
        TRANSCRIPT_LINK,
        { kind: "note", text: "fine if it's only decoration" },
      ],
    };
  }

  if (kind === "described") {
    return {
      line: "Has a transcript but no description",
      sheet: [...TRACK, SAYS_ALL],
    };
  }

  return {
    line: "No description or transcript near",
    sheet: [
      ...TRACK,
      { kind: "note", text: "or a transcript next to it" },
      SAYS_ALL,
    ],
  };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["media", String(issue.data?.where)],
    ["missing", MISSING[kindIn(issue)]],
  ],
});

const mediaAlternative: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Transcript?",
    family: "media",
    gate: { tags: ["video", "audio"] },
    help: "people who cannot hear need a transcript of audio, and people who cannot see need the picture of a video described in sound or text.",
    id: RULE_ID,
    inputs: "dom",
    label: "media alternative",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "media has no transcript or audio description",
    wcag: "1.2.1",
  },
  scope: "element",
  value,
};

export { mediaAlternative };
