import { DOC } from "../core/doc";
import { describe, isRendered } from "../core/dom";
import {
  attrOf,
  hasAttrOf,
  parentOf,
  isElementNode,
  isTextNode,
} from "../core/el";
import { langValidity } from "../core/lang";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "lang-valid";

const NON_SPACE = /\S/u;

const TEXT_ATTRIBUTES = ["alt", "aria-label", "title"] as const;

const LANGUAGES =
  "ar ara arabic,bg bul bulgarian,bn ben bengali,ca cat catalan,cs ces cze czech," +
  "cy cym wel welsh,da dan danish,de deu ger german,el ell gre greek,en eng english," +
  "es spa spanish,et est estonian,eu eus baq basque,fa fas per persian,fi fin finnish," +
  "fr fra fre french,ga gle irish,he heb hebrew,hi hin hindi,hr hrv croatian," +
  "hu hun hungarian,hy hye arm armenian,id ind indonesian,is isl ice icelandic," +
  "it ita italian,ja jpn japanese,ka kat geo georgian,kk kaz kazakh,ko kor korean," +
  "lt lit lithuanian,lv lav latvian,mk mkd mac macedonian,ms msa may malay," +
  "nl nld dut dutch,no nor norwegian,pl pol polish,pt por portuguese,ro ron rum romanian," +
  "ru rus russian,sk slk slo slovak,sl slv slovenian,sq sqi alb albanian,sr srp serbian," +
  "sv swe swedish,sw swa swahili,ta tam tamil,th tha thai,tr tur turkish," +
  "uk ukr ukrainian,ur urd urdu,vi vie vietnamese,zh zho chi chinese";

const CODES: ReadonlyMap<string, readonly [string, "code" | "name"]> = new Map(
  LANGUAGES.split(",").flatMap((entry) => {
    const [code = "", ...rest] = entry.split(" ");
    const name = rest.at(-1) ?? "";

    return rest.map((word): [string, readonly [string, "code" | "name"]] => [
      word,
      [code, word === name ? "name" : "code"],
    ]);
  })
);

const PRIMARY = /^(?<primary>[a-z]+)(?<rest>(?:-[a-z0-9]+)*)$/iu;

const hasAttributeText = (el: Element): boolean =>
  TEXT_ATTRIBUTES.some((name) => NON_SPACE.test(attrOf(el, name) ?? ""));

const hasOwnText = (root: Element): boolean => {
  const walker = DOC.createTreeWalker(
    document,
    root,
    NodeFilter.SHOW_ELEMENT + NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node) =>
        node !== root && isElementNode(node) && hasAttrOf(node, "lang")
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
    }
  );

  for (let node: Node | null = root; node; node = walker.nextNode()) {
    if (isTextNode(node)) {
      const parent = parentOf(node);

      if (
        parent &&
        NON_SPACE.test(node.nodeValue ?? "") &&
        isRendered(parent)
      ) {
        return true;
      }
    } else if (
      isElementNode(node) &&
      hasAttributeText(node) &&
      isRendered(node)
    ) {
      return true;
    }
  }

  return false;
};

const check = (el: Element): Finding | null => {
  if (el.localName === "html") {
    return null;
  }

  const raw = attrOf(el, "lang") ?? "";
  const lang = raw.trim();

  if (raw === "") {
    return null;
  }

  const validity = lang === "" ? "invalid" : langValidity(lang);

  if (validity === "valid" || !hasOwnText(el)) {
    return null;
  }

  return {
    data: { value: raw },
    rule: RULE_ID,
    tier: validity === "invalid" ? "certain" : "review",
  };
};

const headline = (issue: Issue): string =>
  `${issue.tier === "certain" ? "invalid" : "unknown"} lang value "${issue.data?.value}"`;

const suggestionOf = (
  value: string
): readonly [string, "code" | "name"] | null => {
  const groups = PRIMARY.exec(value.trim())?.groups;
  const known = CODES.get(groups?.primary?.toLowerCase() ?? "");

  return known === undefined
    ? null
    : [`${known[0]}${groups?.rest ?? ""}`, known[1]];
};

const card = (issue: Issue): CardCopy => {
  const found = `lang="${issue.data?.value}"`;

  if (issue.tier !== "certain") {
    return {
      line: "Missing from our registry copy",
      sheet: [
        { kind: "code", sign: "", text: found },
        { kind: "note", text: "fine if newly registered" },
      ],
    };
  }

  const suggestion = suggestionOf(String(issue.data?.value));

  if (suggestion === null) {
    return {
      line: "Not a valid language code",
      sheet: [
        { kind: "code", sign: "-", text: found },
        { kind: "note", text: "use a code like en or fr" },
      ],
    };
  }

  return {
    line:
      suggestion[1] === "name"
        ? "Swapped the name for its code"
        : "Swapped for the two-letter code",
    sheet: [
      { kind: "code", sign: "-", text: found },
      { kind: "code", sign: "+", text: `lang="${suggestion[0]}"` },
    ],
  };
};

const value = (): string => "invalid lang";

const fix = (): Fix => ({
  code: 'lang="fr"',
  text: "use a valid language code for this part",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", `lang="${issue.data?.value}"`],
    ["where", describe(issue.el)],
  ],
});

const langValid: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Language?",
    family: "page",
    gate: { attrs: ["lang"] },
    help: "a part in another language needs a valid code so it is read with the right voice.",
    id: RULE_ID,
    label: "language code",
    level: "aa",
    local: true,
    shadow: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "language code is invalid",
    wcag: "3.1.2",
  },
  scope: "element",
  value,
};

export { langValid };
