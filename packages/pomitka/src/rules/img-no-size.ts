import { styleOf } from "../core/dom";
import { attrOf, hasAttrOf, parentOf } from "../core/el";
import { OUT_OF_FLOW } from "../core/keywords";
import { hasPrefix } from "../core/native";
import { code, note } from "../core/sheet";
import type { CardCopy, Evidence, Finding, Fix, Rule } from "../types";

type StyleMapped = Element & {
  computedStyleMap?: () => { get: (property: string) => unknown };
};

type Image = HTMLImageElement & StyleMapped;

const RULE_ID = "img-no-size";

const INTRINSIC_KEYWORDS: ReadonlySet<string> = new Set([
  "auto",
  "fit-content",
  "max-content",
  "min-content",
]);

const LAID_OUT_BY_PARENT: ReadonlySet<string> = new Set([
  "contents",
  "flex",
  "grid",
  "inline-flex",
  "inline-grid",
]);

const SIZED_CONTAINMENT = /\b(?:size|strict)\b/u;

const filled = (el: Element, name: string): boolean =>
  (attrOf(el, name) ?? "").trim() !== "";

const loads = (el: Element): boolean => {
  const src = (attrOf(el, "src") ?? "").trim();

  if (hasPrefix(src.toLowerCase(), "data:")) {
    return false;
  }

  return src !== "" || filled(el, "srcset");
};

const sizedByPicture = (el: Element): boolean => {
  const picture = parentOf(el);

  if (picture?.localName !== "picture") {
    return false;
  }

  for (const source of picture.children) {
    if (
      source.localName === "source" &&
      (hasAttrOf(source, "width") || hasAttrOf(source, "height"))
    ) {
      return true;
    }
  }

  return false;
};

const isImage = (el: Element): el is Image =>
  el.localName === "img" && "naturalWidth" in el;

const broken = (el: Image): boolean => el.complete && el.naturalWidth === 0;

const intrinsicHeight = (el: StyleMapped): boolean | null => {
  if (typeof el.computedStyleMap !== "function") {
    return null;
  }

  const height = el.computedStyleMap().get("height");

  return INTRINSIC_KEYWORDS.has(String(height));
};

const check = (el: Element): Finding | null => {
  if (
    !isImage(el) ||
    hasAttrOf(el, "width") ||
    hasAttrOf(el, "height") ||
    !loads(el) ||
    broken(el) ||
    sizedByPicture(el)
  ) {
    return null;
  }

  const style = styleOf(el);

  if (
    style.aspectRatio !== "auto" ||
    OUT_OF_FLOW.has(style.position) ||
    SIZED_CONTAINMENT.test(style.contain)
  ) {
    return null;
  }

  const parent = parentOf(el);

  if (
    parent === null ||
    LAID_OUT_BY_PARENT.has(getComputedStyle(parent).display)
  ) {
    return null;
  }

  return intrinsicHeight(el) === true
    ? { rule: RULE_ID, tier: "improve" }
    : null;
};

const value = (): string => "no size";

const headline = (): string => "no width and height, layout shifts";

const card = (): CardCopy => ({
  line: "Reserved its space before load",
  sheet: [code("+", 'width="…" height="…"'), note("or aspect-ratio in CSS")],
});

const fix = (): Fix => ({
  code: 'width="640" height="360"',
  text: "set width and height to the image's real size, or give it an aspect-ratio in CSS, so the page keeps room for it",
});

const evidence = (): Evidence => ({
  kind: "pairs",
  pairs: [
    ["missing", "width and height attributes"],
    ["css", "no aspect-ratio and no fixed height"],
  ],
});

const imgNoSize: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "improve-layout",
    gate: { tags: ["img"] },
    help: "without width and height the page jumps when the image loads.",
    id: RULE_ID,
    label: "image size",
    level: "aa",
    local: true,
    source: "platform guideline",
    tier: "improve",
    title: "image has no size",
    wcag: "",
  },
  scope: "element",
  value,
};

export { imgNoSize };
