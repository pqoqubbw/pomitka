import { describe, isAriaHidden, isRendered } from "../core/dom";
import { attrOf, closestOf, hasAttrOf } from "../core/el";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "alt-quality";

const PLACEHOLDERS: ReadonlySet<string> = new Set([
  "blank",
  "graphic",
  "icon",
  "image",
  "img",
  "logo",
  "photo",
  "photograph",
  "pic",
  "picture",
  "placeholder",
  "spacer",
  "untitled",
  "bild",
  "foto",
  "grafik",
  "platzhalter",
  "unbenannt",
  "icône",
  "sans titre",
  "imagen",
  "fotografía",
  "gráfico",
  "icono",
  "logotipo",
  "sin título",
  "зображення",
  "картинка",
  "малюнок",
  "іконка",
  "логотип",
  "фото",
  "без назви",
  "изображение",
  "рисунок",
  "иконка",
  "без названия",
]);

const GROUP = 'a[href], button, figure, [role~="link" i], [role~="button" i]';

const NOISE = /[\p{P}\p{S}\s]+/gu;

const NUMBERED = /^(?<word>.+?)(?:\s*\d+)?$/u;

const LETTERS = /\p{L}/gu;

const MIN_OTHER_LETTERS = 3;

const normalize = (text: string): string =>
  text.toLowerCase().replaceAll(NOISE, " ").trim();

const isPlaceholder = (alt: string): boolean => {
  const text = normalize(alt);
  const word = NUMBERED.exec(text)?.groups?.word ?? text;

  return PLACEHOLDERS.has(text) || PLACEHOLDERS.has(word);
};

const letters = (text: string): number => text.match(LETTERS)?.length ?? 0;

const shown = (el: Element): boolean => !isAriaHidden(el) && isRendered(el);

const twinOf = (el: Element, group: Element, alt: string): Element | null => {
  let twin: Element | null = null;

  for (const other of group.querySelectorAll("img[alt]")) {
    if (other === el) {
      return twin;
    }

    if (normalize(attrOf(other, "alt") ?? "") === alt && shown(other)) {
      if (twin !== null) {
        return null;
      }

      twin = other;
    }
  }

  return null;
};

const named = (el: Element): boolean =>
  (attrOf(el, "aria-label")?.trim() ?? "") !== "" ||
  hasAttrOf(el, "aria-labelledby");

const check = (el: Element): Finding | null => {
  const raw = attrOf(el, "alt");
  const alt = normalize(raw ?? "");

  if (alt === "" || named(el) || !shown(el)) {
    return null;
  }

  const group = closestOf(el, GROUP);

  if (isPlaceholder(alt)) {
    const other =
      group === null
        ? 0
        : letters(group.textContent ?? "") - letters(el.textContent ?? "");

    return other >= MIN_OTHER_LETTERS
      ? null
      : {
          data: { alt: (raw ?? "").trim(), problem: "placeholder" },
          reason:
            "a word like this names the kind of image, not what it shows or does",
          rule: RULE_ID,
          tier: "review",
        };
  }

  const twin = group === null ? null : twinOf(el, group, alt);

  return twin === null
    ? null
    : {
        data: {
          alt: (raw ?? "").trim(),
          problem: "repeated",
          twin: describe(twin),
        },
        reason:
          "the same text is read twice in one link or figure; the second image is probably decoration",
        rule: RULE_ID,
        tier: "review",
      };
};

const headline = (issue: Issue): string =>
  issue.data?.problem === "repeated"
    ? "same alt text as the image next to it"
    : `placeholder alt text "${String(issue.data?.alt)}"`;

const value = (issue: Issue): string => `"${String(issue.data?.alt)}"`;

const fix = (issue: Issue): Fix =>
  issue.data?.problem === "repeated"
    ? { code: 'alt=""', text: "empty the alt of the second image" }
    : {
        code: 'alt="…"',
        text: 'say what the image shows or where the link goes, or use alt="" for decoration',
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs:
    issue.data?.problem === "repeated"
      ? [
          ["image", describe(issue.el)],
          ["alt", `"${String(issue.data.alt)}"`],
          ["same alt on", String(issue.data.twin)],
        ]
      : [
          ["image", describe(issue.el)],
          ["alt", `"${String(issue.data?.alt)}"`],
        ],
});

const card = (issue: Issue): CardCopy =>
  issue.data?.problem === "repeated"
    ? {
        line: "Read twice in one link or figure",
        sheet: [
          { kind: "code", sign: "+", text: 'alt=""' },
          { kind: "note", text: "fine if the two images differ" },
        ],
      }
    : {
        line: "Names the kind, not the content",
        sheet: [
          { kind: "code", sign: "-", text: `alt="${String(issue.data?.alt)}"` },
          { kind: "code", sign: "+", text: 'alt="…"' },
          { kind: "note", text: 'or alt="" if it\'s decoration' },
        ],
      };

const altQuality: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Alt text?",
    family: "names",
    gate: { tags: ["img"] },
    help: "alt text like image or photo, or the same text twice, tells screen reader users nothing about the image.",
    id: RULE_ID,
    label: "alt quality",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "alt text is a placeholder or repeats a nearby image",
    wcag: "1.1.1",
  },
  scope: "element",
  value,
};

export { altQuality };
