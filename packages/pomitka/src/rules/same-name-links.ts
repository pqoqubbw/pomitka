import { accessibleName } from "../core/accname";
import { roleOf } from "../core/aria";
import { describe, isAriaHidden, isRendered } from "../core/dom";
import { attrOf, closestOf } from "../core/el";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";
import { GENERIC, hasContext, normalize } from "./link-purpose";

type Entry = { link: HTMLAnchorElement; target: string };

const RULE_ID = "same-name-links";

const LANDMARKS =
  'main, nav, header, footer, aside, form, dialog, section[aria-label], section[aria-labelledby], [role~="main" i], [role~="navigation" i], [role~="banner" i], [role~="contentinfo" i], [role~="complementary" i], [role~="region" i], [role~="search" i], [role~="form" i], [role~="dialog" i]';

const PAGE_NUMBER = /^\d{1,4}$/u;

const WHITESPACE = /\s+/gu;

const ROOT = Symbol("root");

const targetOf = (link: HTMLAnchorElement): string | null => {
  let url: URL;

  try {
    url = new URL(link.href);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return null;
  }

  return `${url.host.toLowerCase()}${url.pathname.replace(/\/+$/u, "")}`;
};

const quickKey = (link: Element): string =>
  attrOf(link, "aria-label") ??
  attrOf(link, "aria-labelledby") ??
  (link.textContent ?? "").replaceAll(WHITESPACE, " ").trim();

const counts = (link: Element, ctx: RuleContext): boolean =>
  roleOf(link) === "link" &&
  !ctx.isOwn(link) &&
  !isAriaHidden(link) &&
  isRendered(link);

const sameHref = (links: readonly HTMLAnchorElement[]): boolean => {
  const first = links[0] === undefined ? null : attrOf(links[0], "href");

  return links.every((link) => attrOf(link, "href") === first);
};

const candidates = (root: Element): Entry[][] => {
  const byKey = new Map<string, HTMLAnchorElement[]>();

  for (const link of root.querySelectorAll("a[href]")) {
    if (link instanceof HTMLAnchorElement) {
      const key = quickKey(link);

      if (key !== "") {
        const list = byKey.get(key);

        if (list) {
          list.push(link);
        } else {
          byKey.set(key, [link]);
        }
      }
    }
  }

  const groups: Entry[][] = [];

  for (const links of byKey.values()) {
    if (links.length > 1 && !sameHref(links)) {
      const entries: Entry[] = [];

      for (const link of links) {
        const target = targetOf(link);

        if (target !== null) {
          entries.push({ link, target });
        }
      }

      if (new Set(entries.map((entry) => entry.target)).size > 1) {
        groups.push(entries);
      }
    }
  }

  return groups;
};

const findingsFor = (list: readonly Entry[], ctx: RuleContext): Finding[] => {
  const groups = new Map<Element | typeof ROOT, Map<string, Entry[]>>();

  for (const entry of list) {
    if (counts(entry.link, ctx)) {
      const { name, unsure } = accessibleName(entry.link);
      const phrase = normalize(name);

      if (
        !unsure &&
        phrase !== "" &&
        !PAGE_NUMBER.test(phrase) &&
        !GENERIC.has(phrase) &&
        !hasContext(entry.link, phrase, ctx)
      ) {
        const landmark = closestOf(entry.link, LANDMARKS) ?? ROOT;
        const byName = groups.get(landmark) ?? new Map<string, Entry[]>();
        const same = byName.get(phrase) ?? [];

        same.push(entry);
        byName.set(phrase, same);
        groups.set(landmark, byName);
      }
    }
  }

  const findings: Finding[] = [];

  for (const byName of groups.values()) {
    for (const same of byName.values()) {
      const [first] = same;
      const second = same.find((entry) => entry.target !== first?.target);

      if (first && second) {
        findings.push({
          data: {
            first: first.target,
            name: accessibleName(second.link).name.trim(),
            second: second.target,
            targets: new Set(same.map((entry) => entry.target)).size,
            where: describe(second.link),
          },
          node: second.link,
          reason:
            "another link here has the same text and a different target, and nothing tells them apart",
          rule: RULE_ID,
          tier: "review",
        });
      }
    }
  }

  return findings;
};

const check = (root: Element, ctx: RuleContext): Finding[] =>
  candidates(root).flatMap((list) => findingsFor(list, ctx));

const headline = (issue: Issue): string =>
  `same link text, ${String(issue.data?.targets)} different destinations`;

const card = (): CardCopy => ({
  line: "Nothing near them tells them apart",
  sheet: [
    { kind: "code", sign: "+", text: 'aria-describedby="…"' },
    { kind: "note", text: "or give each its own text" },
  ],
});

const value = (issue: Issue): string => `"${String(issue.data?.name)}"`;

const fix = (): Fix => ({
  code: 'aria-describedby="card-title"',
  text: "make the link texts differ, or point aria-describedby at the text that tells them apart",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["link text", String(issue.data?.name)],
    ["first target", String(issue.data?.first)],
    ["this target", String(issue.data?.second)],
    ["where", String(issue.data?.where)],
  ],
});

const sameNameLinks: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Same name?",
    family: "names",
    help: "in a list of links, two with the same text that go to different places sound identical, so people cannot tell which one they need.",
    id: RULE_ID,
    label: "same-name links",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "links with the same text go to different places",
    wcag: "2.4.4",
  },
  scope: "page",
  value,
};

export { sameNameLinks };
