import { hasAttrOf } from "../core/el";
import { code } from "../core/sheet";
import type { CardCopy, Finding, Fix, Rule } from "../types";

const RULE_ID = "video-autoplay-muted";

const isMedia = (el: Element): el is HTMLMediaElement => "muted" in el;

const check = (el: Element): Finding | null => {
  if (
    el.localName !== "video" ||
    !hasAttrOf(el, "autoplay") ||
    hasAttrOf(el, "muted") ||
    !isMedia(el) ||
    el.muted
  ) {
    return null;
  }

  return { rule: RULE_ID, tier: "improve" };
};

const value = (): string => "not muted";

const headline = (): string => "autoplay with sound never starts";

const card = (): CardCopy => ({
  line: "Silenced so browsers let it start",
  sheet: [code("+", "muted")],
});

const fix = (): Fix => ({
  code: "muted",
  text: "add muted so browsers let the video start on its own",
});

const videoAutoplayMuted: Rule = {
  card,
  check,
  fix,
  headline,
  meta: {
    family: "improve-media",
    gate: { tags: ["video"] },
    help: "the video autoplays with sound, and browsers refuse to start it.",
    id: RULE_ID,
    inputs: "dom",
    label: "autoplay with sound",
    level: "aa",
    local: true,
    source: "platform guideline",
    tier: "improve",
    title: "autoplay never starts",
    wcag: "",
  },
  scope: "element",
  value,
};

export { videoAutoplayMuted };
