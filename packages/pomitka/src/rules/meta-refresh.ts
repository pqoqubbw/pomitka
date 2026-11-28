import { DOC } from "../core/doc";
import { attrOf, closestOf } from "../core/el";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Level,
  Rule,
  RuleContext,
} from "../types";

type Refresh = { content: string; delay: number; url: string };

const RULE_ID = "meta-refresh";

const MAX_AA_DELAY = 72_000;

const PREFIX =
  /^[\t\n\f\r ]*(?<digits>\d*)(?<fraction>[\d.]*)(?<tail>[;,\t\n\f\r ].*)?$/su;

const SEPARATOR = /^[\t\n\f\r ]*[;,]?[\t\n\f\r ]*/u;

const URL_PREFIX = /^url[\t\n\f\r ]*=[\t\n\f\r ]*/iu;

const QUOTES = new Set(["'", '"']);

const CHECKS: readonly { wcag: string; level: Level; aaOnly: boolean }[] = [
  { aaOnly: true, level: "a", wcag: "2.2.1" },
  { aaOnly: false, level: "aaa", wcag: "2.2.4" },
  { aaOnly: false, level: "aaa", wcag: "3.2.5" },
];

const parseUrl = (tail: string, base: string): string | null => {
  let url = tail.replace(SEPARATOR, "");

  if (url === "") {
    return "";
  }

  url = url.replace(URL_PREFIX, "");

  const [quote = ""] = url;

  if (QUOTES.has(quote)) {
    url = url.slice(1);

    if (url.includes(quote)) {
      url = url.slice(0, url.indexOf(quote));
    }
  }

  try {
    return new URL(url.replaceAll(/[\t\n\r]/gu, "").trim(), base).href;
  } catch {
    return null;
  }
};

const parse = (content: string, base: string): Refresh | null => {
  const groups = PREFIX.exec(content)?.groups;
  const digits = groups?.digits ?? "";
  const fraction = groups?.fraction ?? "";

  if (groups === undefined || (digits === "" && !fraction.startsWith("."))) {
    return null;
  }

  const url = parseUrl(groups.tail ?? "", base);

  return url === null
    ? null
    : {
        content: content.trim(),
        delay: digits === "" ? 0 : Math.trunc(Number(digits)),
        url,
      };
};

const firstRefresh = (doc: Document): Refresh | null => {
  for (const meta of DOC.querySelectorAll(
    doc,
    'meta[http-equiv="refresh" i]'
  )) {
    const content = attrOf(meta, "content");

    if (
      closestOf(meta, "noscript") === null &&
      content !== null &&
      content !== ""
    ) {
      const refresh = parse(content, doc.baseURI);

      if (refresh) {
        return refresh;
      }
    }
  }

  return null;
};

const check = (_el: Element, ctx: RuleContext): Finding[] => {
  const refresh = firstRefresh(ctx.doc);

  if (refresh === null || refresh.delay === 0) {
    return [];
  }

  const aaa = ctx.target === "aaa";
  const inAa = refresh.delay <= MAX_AA_DELAY;

  return CHECKS.filter((item) => (item.aaOnly ? inAa : aaa)).map((item) => ({
    data: {
      attribute: item.wcag,
      content: refresh.content,
      delay: refresh.delay,
      kind: refresh.url === "" ? "reload" : "redirect",
    },
    level: item.level,
    rule: RULE_ID,
    tier: "certain",
    wcag: item.wcag,
  }));
};

const isRedirect = (issue: Issue): boolean => issue.data?.kind === "redirect";

const DELAY = /^[\d.]*/u;

const headline = (issue: Issue): string =>
  isRedirect(issue)
    ? `redirects after ${issue.data?.delay} s without asking`
    : `reloads every ${issue.data?.delay} s without asking`;

const card = (issue: Issue): CardCopy => {
  const content = String(issue.data?.content ?? "");

  return isRedirect(issue)
    ? {
        line: "Redirected at once instead",
        sheet: [
          { kind: "code", sign: "-", text: `content="${content}"` },
          {
            kind: "code",
            sign: "+",
            text: `content="${content.replace(DELAY, "0")}"`,
          },
          { kind: "note", text: "or redirect on the server" },
        ],
      }
    : {
        line: "Removed the timer",
        sheet: [
          { kind: "code", sign: "", text: '<meta http-equiv="refresh">' },
          { kind: "note", text: "let people reload themselves" },
        ],
      };
};

const value = (issue: Issue): string => `refresh ${issue.data?.delay} s`;

const fix = (issue: Issue): Fix =>
  isRedirect(issue)
    ? {
        code: '<meta http-equiv="refresh" content="0; url=…">',
        text: "redirect at once on the server or with a delay of 0, or let people follow a link",
      }
    : {
        text: "remove the timed refresh and let people reload or extend their session themselves",
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", `content="${issue.data?.delay}…"`],
    ["does", isRedirect(issue) ? "redirects" : "reloads the page"],
    ["where", 'meta[http-equiv="refresh"]'],
  ],
});

const metaRefresh: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "page",
    help: "a timed refresh or redirect moves people on before they finish reading, and they cannot stop it.",
    id: RULE_ID,
    label: "timed refresh",
    level: "a",
    source: "WCAG 2.2",
    tier: "certain",
    title: "page refreshes or redirects on a timer",
    wcag: "2.2.1",
  },
  scope: "document",
  value,
};

export { metaRefresh };
