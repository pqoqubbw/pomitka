import { describe, isAriaHidden } from "../core/dom";
import { attrOf, closestOf } from "../core/el";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

type Kind = "look" | "place" | "sound";

const RULE_ID = "sensory-instructions";

const BLOCKS = [
  "p",
  "li",
  "label",
  "legend",
  "figcaption",
  "dd",
  "dt",
  "td",
  "th",
  "caption",
  "summary",
  "blockquote",
  "div",
];

const BLOCK_SELECTOR = BLOCKS.join(", ");

const SKIP =
  'code, pre, kbd, samp, script, style, textarea, [contenteditable=""], [contenteditable="true" i], [translate="no" i]';

const MIN_TEXT = 12;

const MAX_TEXT = 600;

const SPACE = /\s+/gu;

const SENTENCES = /[.!?;:]\s|\n/u;

const ENGLISH = /^en(?:-|$)/iu;

const ADJ =
  "red|green|blue|yellow|orange|purple|pink|grey|gray|black|white|round|square|circular|triangular|oval|big|large|small|little|tiny";

const NOUN =
  "buttons?|icons?|links?|box|boxes|circles?|squares?|arrows?|keys?|tabs?|dots?|shapes?|symbols?|panel|bar|menu|sidebar|column|controls?";

const SIDE = "(?:(?:top|bottom|upper|lower)[\\s-])?(?:left|right)";

const PATTERNS: readonly (readonly [Kind, RegExp])[] = [
  [
    "look",
    new RegExp(
      String.raw`\b(?:click|tap|press|hit|push|select|choose|pick)\s+(?:on\s+)?the\s+(?:${ADJ})(?:[\s,-]+(?:${ADJ}))?\s+(?:${NOUN})\b`,
      "iu"
    ),
  ],
  [
    "place",
    new RegExp(
      String.raw`\b(?:click|tap|press|hit|push|select|choose|pick|use|open|find|see|look at|drag)\b[^.;!?]{0,40}?\bthe\s+(?:(?:${ADJ})\s+)?(?:${NOUN})\s+(?:on|to|at|in)\s+(?:the\s+)?${SIDE}(?:[\s-]hand(?:\s+side)?|\s+side|\s+corner)?\b`,
      "iu"
    ),
  ],
  [
    "sound",
    /\bwhen\s+you\s+hear\s+(?:the|a|an)\s+(?:\w+\s+)?(?:beep|tone|chime|sound|signal|ding|bell|alarm|buzz)\b/iu,
  ],
];

const LOOK_SPLIT = /^(?<head>.*?)\s+the\s+(?<rest>.*?(?<noun>\S+))$/iu;

const PLACE_SPLIT = new RegExp(
  String.raw`^(?<head>.*?\bthe\s+)(?<rest>(?:(?:${ADJ})\s+)?(?<noun>${NOUN})\s+(?:on|to|at|in)\b.*)$`,
  "iu"
);

const SOUND_SPLIT = /^(?<head>when)\s+you\s+hear\s+(?<rest>.+)$/iu;

const NAMED =
  /^\s*(?:,\s*)?(?:labell?ed|named|called|marked|titled|that says|saying|with the (?:text|label|word)|["“'(])/iu;

const isEnglish = (el: Element): boolean => {
  const owner = closestOf(el, "[lang]");

  return owner !== null && ENGLISH.test((attrOf(owner, "lang") ?? "").trim());
};

const matchIn = (text: string): [Kind, string] | null => {
  for (const sentence of text.split(SENTENCES)) {
    for (const [kind, pattern] of PATTERNS) {
      const match = pattern.exec(sentence);

      if (match && !NAMED.test(sentence.slice(match.index + match[0].length))) {
        return [kind, match[0]];
      }
    }
  }

  return null;
};

const check = (el: Element): Finding | null => {
  if (
    !BLOCKS.includes(el.localName) ||
    el.querySelector(BLOCK_SELECTOR) !== null ||
    closestOf(el, SKIP) !== null ||
    !isEnglish(el) ||
    isAriaHidden(el)
  ) {
    return null;
  }

  const text = (el.textContent ?? "").replaceAll(SPACE, " ").trim();

  if (text.length < MIN_TEXT || text.length > MAX_TEXT) {
    return null;
  }

  const found = matchIn(text);

  if (found === null) {
    return null;
  }

  const [kind, phrase] = found;

  return {
    data: { kind, phrase, where: describe(el) },
    reason: "the instruction names a thing only by its look, place or sound",
    rule: RULE_ID,
    tier: "review",
  };
};

const RELIES: Record<string, string | undefined> = {
  look: "color or shape",
  place: "position",
  sound: "sound",
};

const rewrite = (kind: string, phrase: string): [string, string] | null => {
  if (kind === "sound") {
    const groups = SOUND_SPLIT.exec(phrase)?.groups;

    return groups === undefined
      ? null
      : [`${groups.head} … shows and ${groups.rest} plays`, ""];
  }

  const groups = (kind === "place" ? PLACE_SPLIT : LOOK_SPLIT).exec(
    phrase
  )?.groups;

  if (groups === undefined) {
    return null;
  }

  return [
    kind === "place"
      ? `${groups.head}"…" ${groups.rest}`
      : `${groups.head} "…", the ${groups.rest}`,
    (groups.noun ?? "").toLowerCase(),
  ];
};

const card = (issue: Issue): CardCopy => {
  const kind = String(issue.data?.kind);
  const phrase = String(issue.data?.phrase);
  const fixed = rewrite(kind, phrase);

  if (fixed === null) {
    return {
      line: "Name the thing in words too",
      sheet: [{ kind: "code", sign: "", text: phrase }],
    };
  }

  const [text, noun] = fixed;

  return {
    line:
      kind === "sound"
        ? "Added a cue people can see"
        : `Named the ${noun} in words too`,
    sheet: [
      { kind: "code", sign: "-", text: phrase },
      { kind: "code", sign: "+", text },
    ],
  };
};

const headline = (issue: Issue): string =>
  `instruction relies on ${RELIES[String(issue.data?.kind)] ?? "color or shape"}`;

const value = (issue: Issue): string => `“${String(issue.data?.phrase)}”`;

const fix = (): Fix => ({
  code: 'Select "Save draft", the green button below the form',
  text: "name the thing in words as well, by its visible label, and keep color, shape, position or sound as extra hints",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["instruction", String(issue.data?.phrase)],
    ["where", String(issue.data?.where)],
  ],
});

const sensoryInstructions: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Instruction?",
    family: "structure",
    gate: { tags: BLOCKS, text: true },
    help: 'instructions that say "the green button" or "the icon on the right" leave out people who cannot see color, shape or layout. name the control as well.',
    id: RULE_ID,
    inputs: "dom",
    label: "sensory instruction",
    level: "a",
    local: true,
    source: "WCAG 2.2",
    tier: "review",
    title: "instruction relies on shape, color, position or sound",
    wcag: "1.3.3",
  },
  scope: "element",
  value,
};

export { sensoryInstructions };
