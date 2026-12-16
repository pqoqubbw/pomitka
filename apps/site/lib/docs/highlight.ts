import type { Element, ElementContent } from "hast";
import { createHighlighterCore } from "shiki/core";
import type { HighlighterCore, ThemeRegistrationRaw } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

type Tone =
  | "attr"
  | "comment"
  | "component"
  | "fg"
  | "keyword"
  | "muted"
  | "punct"
  | "string"
  | "tag";

const TONE: Readonly<Record<Tone, string>> = {
  attr: "var(--color-code-attr)",
  comment: "var(--color-fg-subtle)",
  component: "var(--color-code-component)",
  fg: "var(--color-fg)",
  keyword: "var(--color-code-keyword)",
  muted: "var(--color-fg-muted)",
  punct: "var(--color-code-punct)",
  string: "var(--color-code-string)",
  tag: "var(--color-code-tag)",
};

const THEME: ThemeRegistrationRaw = {
  colors: { "editor.background": "transparent", "editor.foreground": TONE.fg },
  name: "pomitka",
  settings: [
    { settings: { background: "transparent", foreground: TONE.fg } },
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: TONE.comment },
    },
    {
      scope: [
        "punctuation",
        "meta.brace",
        "keyword.operator",
        "storage.type.function.arrow",
        "punctuation.definition.tag",
        "meta.tag.attributes punctuation",
      ],
      settings: { foreground: TONE.punct },
    },
    {
      scope: [
        "keyword",
        "storage",
        "keyword.control",
        "keyword.operator.new",
        "keyword.operator.expression",
        "keyword.operator.ternary",
        "constant.language",
        "variable.language.this",
      ],
      settings: { foreground: TONE.keyword },
    },
    {
      scope: ["string", "punctuation.definition.string", "string.template"],
      settings: { foreground: TONE.string },
    },
    {
      scope: [
        "entity.name.function",
        "support.function",
        "support.class.component",
        "entity.name.type.class",
        "entity.name.tag.custom",
        "meta.tag entity.name.tag.tsx support.class.component",
      ],
      settings: { foreground: TONE.component },
    },
    { scope: ["entity.name.tag"], settings: { foreground: TONE.tag } },
    {
      scope: [
        "entity.other.attribute-name",
        "support.type.property-name.json",
        "support.type.property-name",
        "support.type.property-name.css",
      ],
      settings: { foreground: TONE.attr },
    },
    {
      scope: ["constant.numeric", "support.constant", "constant.other"],
      settings: { foreground: TONE.fg },
    },
  ],
  type: "light",
};

const ALIASES: Readonly<Record<string, string>> = {
  bash: "sh",
  console: "text",
  javascript: "js",
  plaintext: "text",
  shell: "sh",
  txt: "text",
  typescript: "ts",
  zsh: "sh",
};

const GRAMMARS = [
  "css",
  "html",
  "js",
  "json",
  "jsx",
  "ts",
  "tsx",
  "yaml",
] as const;

const LANGS: ReadonlySet<string> = new Set([...GRAMMARS, "sh", "text"]);

const URL_LINE = /^\s*https?:\/\/\S+\s*$/u;

const FINDING = /^(?<head>[✓✗!] \S.*? {2}.+? {2}\S+ {2})(?<tail>\S.*)$/u;

const SEPARATORS: ReadonlySet<string> = new Set(["|", "&&", "||", ";"]);

let highlighter: Promise<HighlighterCore> | null = null;

const load = async (): Promise<HighlighterCore> => {
  highlighter ??= createHighlighterCore({
    engine: createJavaScriptRegexEngine(),
    langs: [
      import("shiki/langs/css.mjs"),
      import("shiki/langs/html.mjs"),
      import("shiki/langs/javascript.mjs"),
      import("shiki/langs/json.mjs"),
      import("shiki/langs/jsx.mjs"),
      import("shiki/langs/typescript.mjs"),
      import("shiki/langs/tsx.mjs"),
      import("shiki/langs/yaml.mjs"),
    ],
    themes: [THEME],
  });

  return await highlighter;
};

const langOf = (lang: string | null | undefined): string | null => {
  if (lang === null || lang === undefined || lang === "") {
    return null;
  }

  const name = ALIASES[lang] ?? lang;

  return LANGS.has(name) ? name : null;
};

const span = (tone: Tone, value: string): ElementContent =>
  tone === "fg"
    ? { type: "text", value }
    : {
        children: [{ type: "text", value }],
        properties: { style: `color:${TONE[tone]}` },
        tagName: "span",
        type: "element",
      };

const line = (children: ElementContent[]): Element => ({
  children,
  properties: { className: ["line"] },
  tagName: "span",
  type: "element",
});

const shellLine = (text: string): ElementContent[] => {
  if (text.trimStart().startsWith("#")) {
    return [span("comment", text)];
  }

  const parts: ElementContent[] = [];
  let command = true;

  for (const piece of text.split(/(?<space>\s+)/u)) {
    if (piece === "" || /^\s+$/u.test(piece)) {
      parts.push(span("fg", piece));
    } else if (SEPARATORS.has(piece)) {
      parts.push(span("fg", piece));
      command = true;
    } else if (/^[[<]/u.test(piece)) {
      parts.push(span("muted", piece));
    } else if (command) {
      parts.push(span("keyword", piece));
      command = false;
    } else {
      parts.push(span("fg", piece));
    }
  }

  return parts;
};

const outputLine = (text: string): ElementContent[] => {
  if (URL_LINE.test(text) || text.startsWith("wcag ")) {
    return [span("muted", text)];
  }

  if (text.startsWith("next:")) {
    return [span("muted", "next:"), span("fg", text.slice(5))];
  }

  if (
    /^\s{2,}\S/u.test(text) &&
    !/^\s+(?:fix|why|in dark|fix in dark):/u.test(text)
  ) {
    return [span("muted", text)];
  }

  const finding = FINDING.exec(text)?.groups;

  if (finding?.head !== undefined && finding.tail !== undefined) {
    return [span("fg", finding.head), span("muted", finding.tail)];
  }

  return [span("fg", text)];
};

const plainLines = (code: string, lang: "sh" | "text"): Element[] =>
  code
    .split("\n")
    .map((text) => line(lang === "sh" ? shellLine(text) : outputLine(text)));

const highlight = async (code: string, lang: string): Promise<Element[]> => {
  if (lang === "sh" || lang === "text") {
    return plainLines(code, lang);
  }

  const shiki = await load();
  const root = shiki.codeToHast(code, { lang, theme: "pomitka" });
  const pre = root.children.find(
    (child): child is Element => child.type === "element"
  );
  const inner = pre?.children.find(
    (child): child is Element => child.type === "element"
  );

  return (inner?.children ?? []).filter(
    (child): child is Element => child.type === "element"
  );
};

export { highlight, langOf, load };
