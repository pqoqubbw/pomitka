import { describe, isAriaHidden } from "../core/dom";
import { hasAttrOf } from "../core/el";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "autoplay-loop";

const isVideo = (el: Element): el is HTMLVideoElement =>
  el instanceof HTMLVideoElement;

const check = (el: Element): Finding | null => {
  if (
    !isVideo(el) ||
    !hasAttrOf(el, "autoplay") ||
    !hasAttrOf(el, "loop") ||
    hasAttrOf(el, "muted") ||
    hasAttrOf(el, "controls") ||
    el.muted ||
    el.defaultMuted ||
    el.volume === 0 ||
    isAriaHidden(el)
  ) {
    return null;
  }

  return {
    data: { tag: el.localName },
    reason:
      "it autoplays in a loop without muted, and browsers that block it hide the problem in testing",
    rule: RULE_ID,
    tier: "review",
  };
};

const headline = (): string => "autoplays in a loop with sound";

const value = (): string => "autoplay loop";

const fix = (issue: Issue): Fix => ({
  code: `<${String(issue.data?.tag)} autoplay loop muted playsinline>`,
  text: "add muted, or show controls so people can pause it",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["media", describe(issue.el)],
    ["attributes", "autoplay, loop"],
    ["missing", "muted and controls"],
  ],
});

const card = (): CardCopy => ({
  line: "Blocked autoplay hides it in tests",
  sheet: [
    { kind: "code", sign: "+", text: "muted" },
    { kind: "note", text: "or show controls" },
  ],
});

const autoplayLoop: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Autoplay?",
    family: "media",
    gate: { tags: ["video"] },
    help: "sound that starts on its own and keeps playing covers the screen reader unless people can pause or mute it.",
    id: RULE_ID,
    label: "autoplay loop",
    level: "a",
    local: true,
    shadow: true,
    source: "WCAG 2.2",
    tier: "review",
    title: "video autoplays in a loop with sound",
    wcag: "1.4.2",
  },
  scope: "element",
  value,
};

export { autoplayLoop };
