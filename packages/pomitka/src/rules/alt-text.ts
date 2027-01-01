import { declaredRole } from "../core/aria";
import { describe, isUnexposed } from "../core/dom";
import { attrOf } from "../core/el";
import { PRESENTATIONAL } from "../core/keywords";
import { hasPrefix } from "../core/native";
import { code, note } from "../core/sheet";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "alt-text";

const IMAGE_FILE = /\.(?:apng|avif|bmp|gif|ico|jpe?g|png|svg|tiff?|webp)$/iu;

const CAMERA_NAME =
  /^(?:img|dsc|dscn|dcim|pxl|mvimg|screenshot)[\s_-]?\d{3}[\d\s_.:-]*(?:\sat\s[\d\s.:]+(?:[ap]m)?)?(?:\.(?:jpe?g|png|heic|gif|webp))?$/iu;

const fileOf = (src: string): string => {
  const path = src.split(/[?#]/u)[0] ?? "";
  const name = path.slice(path.lastIndexOf("/") + 1).toLowerCase();

  try {
    return decodeURIComponent(name).toLowerCase();
  } catch {
    return name;
  }
};

const HASH_NAME =
  /^(?:[\da-f]{16,}|[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})(?:\.(?:avif|gif|jpe?g|png|svg|webp))?$/iu;

const fileNameKind = (alt: string, src: string): "camera" | "file" | null => {
  const text = alt.trim().toLowerCase();

  if (text === "") {
    return null;
  }

  if (
    CAMERA_NAME.test(text) ||
    (HASH_NAME.test(text) && text === fileOf(src))
  ) {
    return "camera";
  }

  return IMAGE_FILE.test(text) ? "file" : null;
};

const LAZY_SOURCES = [
  "data-src",
  "data-srcset",
  "data-lazy-src",
  "data-lazy-srcset",
  "data-original",
];

const isPlaceholder = (el: Element): boolean =>
  hasPrefix((attrOf(el, "src") ?? "").trim().toLowerCase(), "data:") &&
  LAZY_SOURCES.some((name) => (attrOf(el, name)?.trim() ?? "") !== "");

const named = (el: Element): boolean =>
  (attrOf(el, "aria-label")?.trim() ?? "") !== "" ||
  (attrOf(el, "aria-labelledby")?.trim() ?? "") !== "";

const check = (el: Element): Finding | null => {
  if (el.localName !== "img" || isUnexposed(el)) {
    return null;
  }

  const alt = attrOf(el, "alt");

  if (alt === null) {
    return null;
  }

  const role = declaredRole(el);

  if (alt.trim() === "") {
    if (role === null && named(el)) {
      return {
        data: { problem: "decorative-named" },
        reason:
          "the empty alt marks it decorative, but the aria name exposes it, check which one is meant",
        rule: RULE_ID,
        tier: "review",
      };
    }

    if (
      role === null &&
      (attrOf(el, "title")?.trim() ?? "") !== "" &&
      !isPlaceholder(el)
    ) {
      return {
        data: { problem: "decorative-title" },
        reason: "the title still gives the image a name, so it is not hidden",
        rule: RULE_ID,
        tier: "review",
      };
    }

    return null;
  }

  if (role !== null && PRESENTATIONAL.has(role)) {
    return {
      data: { problem: "alt-hidden" },
      reason: "the role hides the image, check that it is only decoration",
      rule: RULE_ID,
      tier: "review",
    };
  }

  if (named(el)) {
    return null;
  }

  const kind = fileNameKind(alt, attrOf(el, "src") ?? "");

  if (kind === null) {
    return null;
  }

  return kind === "camera"
    ? { data: { alt, problem: "file-name" }, rule: RULE_ID, tier: "certain" }
    : {
        data: { alt, problem: "file-name" },
        reason: "the file name might describe the image",
        rule: RULE_ID,
        tier: "review",
      };
};

const HEADLINES: Record<string, string> = {
  "alt-hidden": "role hides the alt text",
  "decorative-named": "marked decorative but also has a label",
  "decorative-title": "marked decorative but also has a title",
  "file-name": "alt text is a file name",
};

const headline = (issue: Issue): string =>
  HEADLINES[String(issue.data?.problem)] ?? "image alt text is wrong";

const VALUES: Record<string, string> = {
  "alt-hidden": "hidden by role",
  "decorative-named": 'label on alt=""',
  "decorative-title": 'title on alt=""',
  "file-name": "file name",
};

const value = (issue: Issue): string =>
  VALUES[String(issue.data?.problem)] ?? "alt";

const fix = (issue: Issue): Fix => {
  const problem = String(issue.data?.problem);

  if (problem === "file-name") {
    return { code: 'alt="…"', text: "describe what the image shows" };
  }

  if (problem === "alt-hidden") {
    return {
      text: "drop the role, or empty the alt if the image is decorative",
    };
  }

  return {
    text: 'keep alt="" and drop the label, or describe the image in alt',
  };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["image", describe(issue.el)],
    ["alt", `"${attrOf(issue.el, "alt") ?? ""}"`],
  ],
});

const labelOf = (el: Element): string => {
  const label = attrOf(el, "aria-label")?.trim() ?? "";

  return label === ""
    ? `aria-labelledby="${attrOf(el, "aria-labelledby")?.trim() ?? ""}"`
    : `aria-label="${label}"`;
};

const card = (issue: Issue): CardCopy => {
  const problem = String(issue.data?.problem);

  if (problem === "alt-hidden") {
    return {
      line: "The role keeps it from being read",
      sheet: [
        code("", `role="${attrOf(issue.el, "role")?.trim() ?? ""}"`),
        note(`or alt="" if it's decoration`),
      ],
    };
  }

  if (problem === "decorative-named") {
    return {
      line: "One hides it, the other names it",
      sheet: [
        code("", labelOf(issue.el)),
        note("or describe the image in alt"),
      ],
    };
  }

  if (problem === "decorative-title") {
    return {
      line: "It still gives the image a name",
      sheet: [
        note("drop title if it's decoration"),
        note("or describe it in alt instead"),
      ],
    };
  }

  return {
    line:
      issue.tier === "certain"
        ? "Replaced with what it shows"
        : "The file name might describe it",
    sheet: [code("+", 'alt="…"'), note('or alt="" if decorative')],
  };
};

const altText: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Alt text?",
    family: "names",
    gate: { tags: ["img"] },
    help: "a file name or a contradicting role tells screen reader users nothing about the image.",
    id: RULE_ID,
    label: "alt text",
    level: "a",
    local: true,
    shadow: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "alt text is a file name or contradicts its role",
    wcag: "1.1.1",
  },
  scope: "element",
  value,
};

export { altText };
