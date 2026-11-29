import { DOC } from "../core/doc";
import { describe } from "../core/dom";
import { attrOf, closestOf, hasAttrOf } from "../core/el";
import { lazy } from "../core/lazy";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

type Script = { name: string; pattern: () => RegExp };

const RULE_ID = "lang-script";

const SCRIPTS: readonly Script[] = [
  "Latin",
  "Cyrillic",
  "Greek",
  "Arabic",
  "Hebrew",
  "Han",
  "Hiragana",
  "Katakana",
  "Hangul",
  "Devanagari",
  "Thai",
].map((name) => ({
  name,
  pattern: lazy(() => new RegExp(`\\p{Script=${name}}`, "gu")),
}));

const TABLE =
  "Latin:af ca cs cy da de en es et eu fi fil fr ga gl hr hu id is it lt lv ms nb nl nn no pl pt ro sk sl sq sv sw tl tr vi latn;Cyrillic:be bg kk ky mk mn ru tg uk cyrl;Cyrillic Latin:az sr uz;Greek:el grek;Arabic:ar fa ur arab;Hebrew:he iw yi hebr;Han:zh hans hant;Han Hiragana Katakana:ja jpan;Hangul Han:ko kore;Devanagari:hi mr ne deva;Thai:th thai";

const EXPECTED = new Map<string, readonly string[]>(
  TABLE.split(";").flatMap((row) => {
    const [scripts = "", codes = ""] = row.split(":");
    const names = scripts.split(" ");

    return codes
      .split(" ")
      .map((subtag): [string, string[]] => [subtag, names]);
  })
);

const SKIP = new Set([
  "script",
  "style",
  "noscript",
  "template",
  "svg",
  "math",
  "code",
  "pre",
  "kbd",
  "samp",
  "textarea",
]);

const LETTER = /\p{L}/gu;

const TRANSLATED = /\btranslated-(?:ltr|rtl)\b/u;

const MIN_LETTERS = 20;

const FOREIGN_SHARE = 0.8;

const SAMPLE_CHARS = 6000;

const expectedOf = (lang: string): readonly string[] | null => {
  const [primary = "", ...rest] = lang.trim().toLowerCase().split(/[-_]/u);

  for (const part of rest) {
    if (part.length === 4) {
      return EXPECTED.get(part) ?? null;
    }
  }

  return EXPECTED.get(primary) ?? null;
};

const sampleOf = (el: Element, ctx: RuleContext): string => {
  let text = "";
  const walker = DOC.createTreeWalker(
    ctx.doc,
    el,
    NodeFilter.SHOW_ELEMENT + NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node) =>
        node instanceof Element &&
        (SKIP.has(node.localName) ||
          (node !== el && hasAttrOf(node, "lang")) ||
          attrOf(node, "aria-hidden") === "true" ||
          hasAttrOf(node, "hidden") ||
          ctx.isOwn(node))
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
    }
  );

  for (
    let node = walker.nextNode();
    node && text.length < SAMPLE_CHARS;
    node = walker.nextNode()
  ) {
    if (node.nodeType === Node.TEXT_NODE) {
      text += `${node.nodeValue ?? ""} `;
    }
  }

  return text;
};

const count = (text: string, pattern: RegExp): number =>
  text.match(pattern)?.length ?? 0;

const judge = (
  el: Element,
  node: Element,
  lang: string,
  ctx: RuleContext
): Finding | null => {
  const expected = expectedOf(lang);

  if (expected === null) {
    return null;
  }

  const text = sampleOf(el, ctx);
  const letters = count(text, LETTER);

  if (letters < MIN_LETTERS) {
    return null;
  }

  let own = 0;
  let top: Script | null = null;
  let topCount = 0;

  for (const script of SCRIPTS) {
    const found = count(text, script.pattern());

    if (expected.includes(script.name)) {
      own += found;
    } else if (found > topCount) {
      top = script;
      topCount = found;
    }
  }

  const share = Math.round(((letters - own) / letters) * 100);

  if (top === null || share < FOREIGN_SHARE * 100) {
    return null;
  }

  return {
    data: {
      expected: expected.join(" or "),
      lang,
      letters,
      script: top.name,
      share,
      where: describe(node),
    },
    node,
    reason: `${share}% of ${letters} sampled letters are ${top.name}, but lang="${lang}" expects ${expected.join(" or ")}`,
    rule: RULE_ID,
    tier: "review",
  };
};

const translated = (ctx: RuleContext): boolean =>
  TRANSLATED.test(attrOf(DOC.documentElement(ctx.doc), "class") ?? "");

const check = (root: Element, ctx: RuleContext): Finding[] => {
  if (translated(ctx)) {
    return [];
  }

  const findings: Finding[] = [];
  const holder = closestOf(root, "[lang]");
  const rootLang = holder === null ? "" : (attrOf(holder, "lang") ?? "");

  if (rootLang.trim() !== "") {
    const found = judge(root, root, rootLang, ctx);

    if (found) {
      findings.push(found);
    }
  }

  for (const el of root.querySelectorAll("[lang]")) {
    const lang = attrOf(el, "lang") ?? "";

    if (lang.trim() !== "" && !ctx.isOwn(el)) {
      const found = judge(el, el, lang, ctx);

      if (found) {
        findings.push({ ...found, level: "aa", wcag: "3.1.2" });
      }
    }
  }

  return findings;
};

const headline = (issue: Issue): string =>
  `${String(issue.data?.script)} text in lang="${String(issue.data?.lang)}"`;

const value = (issue: Issue): string =>
  `${String(issue.data?.share)}% ${String(issue.data?.script)}`;

const fix = (issue: Issue): Fix => ({
  code: 'lang="…"',
  text: `set lang to the language the text is written in, or mark the ${String(issue.data?.script)} passages with their own lang`,
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["lang", String(issue.data?.lang)],
    ["expected script", String(issue.data?.expected)],
    [
      "found",
      `${String(issue.data?.share)}% ${String(issue.data?.script)} of ${String(issue.data?.letters)} letters`,
    ],
    ["where", String(issue.data?.where)],
  ],
});

const VOWEL = /^[aeiou]/iu;

const languageName = (lang: string): string | null => {
  try {
    return (
      new Intl.DisplayNames(["en"], { fallback: "none", type: "language" }).of(
        lang.split("-")[0] ?? lang
      ) ?? null
    );
  } catch {
    return null;
  }
};

const card = (issue: Issue): CardCopy => {
  const name = languageName(String(issue.data?.lang));

  return {
    line:
      name === null
        ? `Read aloud with the ${String(issue.data?.lang)} voice`
        : `Read aloud with ${VOWEL.test(name) ? "an" : "a"} ${name} voice`,
    sheet: [code("+", 'lang="…"'), note("or set it on that passage only")],
  };
};

const langScript: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Language?",
    family: "page",
    help: "screen readers pick a voice from lang, so text in another script is mispronounced or spelled out.",
    id: RULE_ID,
    label: "language of text",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "text script doesn't match lang",
    wcag: "3.1.1",
  },
  scope: "page",
  value,
};

export { langScript };
