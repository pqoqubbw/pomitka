import { hasAttrOf } from "../core/el";
import { code } from "../core/sheet";
import type { CardCopy, Finding, Fix, Rule } from "../types";

const RULE_ID = "video-inline";

const INLINE_ATTRIBUTES = ["playsinline", "webkit-playsinline"];

const check = (el: Element): Finding | null => {
  if (
    el.localName !== "video" ||
    !hasAttrOf(el, "autoplay") ||
    INLINE_ATTRIBUTES.some((name) => hasAttrOf(el, name))
  ) {
    return null;
  }

  return { rule: RULE_ID, tier: "improve" };
};

const value = (): string => "no playsinline";

const fix = (): Fix => ({
  code: "playsinline",
  text: "add playsinline so the video plays in place on iPhone",
});

const headline = (): string => "plays full screen on iPhone";

const card = (): CardCopy => ({
  line: "Kept in place on the page",
  sheet: [code("+", "playsinline")],
});

const videoInline: Rule = {
  card,
  check,
  fix,
  headline,
  meta: {
    family: "improve-media",
    gate: { tags: ["video"] },
    help: "it autoplays without playsinline, so Safari on iPhone plays it full screen over the page.",
    id: RULE_ID,
    inputs: "dom",
    label: "inline video",
    level: "aa",
    local: true,
    source: "platform guideline",
    tier: "improve",
    title: "video opens full screen on iPhone",
    wcag: "",
  },
  scope: "element",
  value,
};

export { videoInline };
