import { roleOf } from "../core/aria";
import { isAriaHidden, isRendered, isUnexposed } from "../core/dom";
import { attrOf, closestOf, parentOf } from "../core/el";
import { hasPrefix } from "../core/native";
import { atRest, rescanAtRest } from "../core/rest";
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

const RULE_ID = "bypass";

const MAIN = 'main, [role~="main" i]';

const HEADINGS = 'h1, h2, h3, h4, h5, h6, [role~="heading" i]';

const BLOCKS =
  'nav, ul, ol, menu, header, footer, aside, [role~="navigation" i], [role~="menu" i], [role~="menubar" i], [role~="list" i], [role~="banner" i], [role~="contentinfo" i]';

const LINKS = 10;

const SKIP_WINDOW = 5;

const BLOCK_LINKS = 3;

const MIN_BLOCKS = 2;

const counts = (el: Element, ctx: RuleContext): boolean =>
  !ctx.isOwn(el) && !isUnexposed(el) && isRendered(el);

const hasMain = (root: Element): boolean => {
  if (closestOf(root, MAIN) !== null) {
    return true;
  }

  for (const el of root.querySelectorAll(MAIN)) {
    if (roleOf(el) === "main" && !isAriaHidden(el)) {
      return true;
    }
  }

  return false;
};

const isSkip = (link: Element, ctx: RuleContext): boolean => {
  const href = attrOf(link, "href")?.trim() ?? "";

  return (
    href.length > 1 &&
    hasPrefix(href, "#") &&
    ctx.byId(link, decodeURIComponent(href.slice(1))) !== null
  );
};

const blockOf = (link: Element): Element | null =>
  closestOf(link, BLOCKS) ?? parentOf(link);

const enoughBlocks = (links: readonly Element[]): boolean => {
  const sizes = new Map<Element | null, number>();

  for (const link of links) {
    const block = blockOf(link);

    sizes.set(block, (sizes.get(block) ?? 0) + 1);
  }

  return (
    [...sizes.values()].filter((size) => size >= BLOCK_LINKS).length >=
    MIN_BLOCKS
  );
};

const headingAfter = (
  root: Element,
  link: Element,
  ctx: RuleContext
): boolean => {
  for (const el of root.querySelectorAll(HEADINGS)) {
    if (
      Math.floor(
        link.compareDocumentPosition(el) / Node.DOCUMENT_POSITION_FOLLOWING
      ) %
        2 ===
        1 &&
      roleOf(el) === "heading" &&
      !ctx.isOwn(el) &&
      !isAriaHidden(el) &&
      isRendered(el)
    ) {
      return true;
    }
  }

  return false;
};

const safeSkip = (link: Element, ctx: RuleContext): boolean => {
  try {
    return isSkip(link, ctx);
  } catch {
    return false;
  }
};

const ASKED = new WeakMap<Element, WeakSet<Element>>();

const leadingLinks = (root: Element, ctx: RuleContext): Element[] => {
  const asked = atRest() ? undefined : ASKED.get(root);

  if (hasMain(root)) {
    return [];
  }

  const leading: Element[] = [];

  for (const link of root.querySelectorAll("a[href]")) {
    if (asked?.has(link) === true || counts(link, ctx)) {
      if (leading.length < SKIP_WINDOW && safeSkip(link, ctx)) {
        return [];
      }

      leading.push(link);

      if (leading.length >= LINKS) {
        break;
      }
    }
  }

  const tenth = leading.at(-1);

  return tenth === undefined ||
    leading.length < LINKS ||
    !enoughBlocks(leading) ||
    headingAfter(root, tenth, ctx)
    ? []
    : leading;
};

const check = (root: Element, ctx: RuleContext): Finding[] => {
  const leading = leadingLinks(root, ctx);

  if (leading.length === 0) {
    ASKED.delete(root);

    return [];
  }

  if (!atRest()) {
    rescanAtRest(ctx);
  }

  ASKED.set(root, new WeakSet(leading));

  return [
    {
      data: { links: leading.length },
      node: root,
      reason:
        "the page has no main landmark, skip link or heading after its first link blocks",
      rule: RULE_ID,
      tier: "review",
    },
  ];
};

const headline = (issue: Issue): string =>
  `no way to skip the ${Number(issue.data?.links ?? LINKS)} links at the top`;

const card = (): CardCopy => ({
  line: "No landmark, skip link or heading",
  sheet: [
    code("+", '<a href="#main">…</a>'),
    code("+", '<main id="main">…</main>'),
    note("make the skip link come first"),
  ],
});

const value = (): string => "no main";

const fix = (): Fix => ({
  code: '<main id="main">…</main>',
  text: "wrap the page content in a main element, and add a skip link to it as the first link on the page",
});

const evidence = (): Evidence => ({
  kind: "pairs",
  pairs: [
    ["links before content", `${LINKS} or more, in several blocks`],
    ["main landmark", "none"],
    ["skip link", "none"],
    ["heading after the links", "none"],
  ],
});

const bypass: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Skip link?",
    family: "structure",
    help: "keyboard and screen reader users need a way past navigation that repeats on every page: a main landmark, a skip link or headings.",
    id: RULE_ID,
    label: "bypass blocks",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "no way to bypass repeated blocks",
    wcag: "2.4.1",
  },
  scope: "page",
  value,
};

export { bypass };
