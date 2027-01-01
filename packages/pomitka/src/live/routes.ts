import { DOC } from "../core/doc";
import { isAriaHidden, STYLE_VISIBLE } from "../core/dom";
import { attrOf, checkVisibilityOf, closestOf } from "../core/el";
import { hasPrefix } from "../core/native";
import type { Finding, LiveContext } from "../types";
import { onAction } from "./action";
import type { Action, ActionStart } from "./action";
import { wait } from "./keyboard";

type Link = { el: Element; key: string; name: string; region: string };

type Nav = { el: Element; keys: string[] };

type Page = {
  path: string;
  lang: string;
  navs: Nav[];
  links: Link[];
};

type Taken = { id: number; page: Page };

type Flag = (el: Element, finding: Finding) => void;

const LATE_MS = 1000;
const MAX_LINKS = 400;
const SPACE = /\s+/gu;

const CHROME =
  'header, footer, nav, aside, [role~="banner"], [role~="contentinfo"], [role~="navigation"], [role~="complementary"]';

const NAVS = 'nav, [role~="navigation"]';

const POPUP =
  'dialog, [role~="dialog"], [role~="alertdialog"], [aria-modal="true"], [role~="menu"], [role~="listbox"], [popover]';

const TRIGGER = 'a[href], button, [role~="link"], [role~="button"]';

const REGIONS: readonly [string, string][] = [
  ['header, [role~="banner"]', "top"],
  ['footer, [role~="contentinfo"]', "bottom"],
  ['aside, [role~="complementary"]', "side"],
  [NAVS, "nav"],
];

const BEFORE = new WeakMap<Window, Taken>();
const AFTER = new WeakMap<Window, Taken>();

const keyOf = (link: Element, win: Window): string => {
  const href = attrOf(link, "href")?.trim() ?? "";

  if (href === "" || hasPrefix(href, "#") || /^javascript:/iu.test(href)) {
    return "";
  }

  try {
    const url = new URL(href, win.location.href);

    return url.origin === win.location.origin
      ? `${url.pathname}${url.search}`
      : `${url.origin}${url.pathname}${url.search}`;
  } catch {
    return "";
  }
};

const nameOf = (el: Element): string => {
  const label = attrOf(el, "aria-label")?.trim() ?? "";
  const alt = [...el.querySelectorAll("img[alt]")]
    .map((img) => attrOf(img, "alt") ?? "")
    .join(" ");
  const text = label === "" ? `${el.textContent ?? ""} ${alt}` : label;

  return text.replace(SPACE, " ").trim().toLowerCase();
};

const regionOf = (el: Element): string => {
  for (const [selector, region] of REGIONS) {
    if (closestOf(el, selector)) {
      return region;
    }
  }

  return "";
};

const usable = (el: Element): boolean =>
  closestOf(el, POPUP) === null &&
  !isAriaHidden(el) &&
  checkVisibilityOf(el, STYLE_VISIBLE);

const pageOf = (ctx: LiveContext): Page => {
  const links: Link[] = [];
  const seen = new Set<string>();
  const navs: Nav[] = [];

  for (const holder of DOC.querySelectorAll(ctx.doc, CHROME)) {
    for (const link of holder.querySelectorAll("a[href]")) {
      const key = keyOf(link, ctx.win);

      if (
        key === "" ||
        seen.has(key) ||
        links.length >= MAX_LINKS ||
        ctx.isOwn(link) ||
        !usable(link)
      ) {
        continue;
      }

      seen.add(key);
      links.push({ el: link, key, name: nameOf(link), region: regionOf(link) });
    }
  }

  for (const nav of DOC.querySelectorAll(ctx.doc, NAVS)) {
    if (!usable(nav) || /breadcrumb/iu.test(attrOf(nav, "aria-label") ?? "")) {
      continue;
    }

    const keys = [
      ...new Set(
        [...nav.querySelectorAll("a[href]")]
          .filter(usable)
          .map((link) => keyOf(link, ctx.win))
          .filter((key) => key !== "")
      ),
    ];

    navs.push({ el: nav, keys });
  }

  return {
    lang: attrOf(DOC.documentElement(ctx.doc), "lang") ?? "",
    links,
    navs,
    path: ctx.win.location.pathname,
  };
};

const cached = (
  store: WeakMap<Window, Taken>,
  ctx: LiveContext,
  id: number
): Page => {
  const known = store.get(ctx.win);

  if (known?.id === id) {
    return known.page;
  }

  const page = pageOf(ctx);

  store.set(ctx.win, { id, page });

  return page;
};

const onRoute = (
  ctx: LiveContext,
  rule: string,
  judge: (before: Page, after: Page, flag: Flag) => void
): (() => void) => {
  let before: { id: number; page: Page } | null = null;
  const flagged = new Set<Element>();

  const flag: Flag = (el, finding) => {
    flagged.add(el);
    ctx.report(el, rule, finding);
  };

  const late = ctx.guard(async (was: Page, id: number): Promise<void> => {
    await wait(LATE_MS);

    const now = cached(AFTER, ctx, id);

    if (now.path !== was.path && now.lang === was.lang) {
      for (const el of flagged) {
        ctx.report(el, rule, null);
      }

      flagged.clear();
      judge(was, now, flag);
    }
  });

  return onAction(ctx.win, {
    begin: ctx.guard((start: ActionStart): void => {
      const { target } = start.cause;

      before =
        target && closestOf(target, TRIGGER)
          ? { id: start.started, page: cached(BEFORE, ctx, start.started) }
          : null;
    }),
    end: ctx.guard((action: Action): void => {
      const was = before;

      before = null;

      if (was?.id === action.started && action.routed && !action.noisy) {
        late(was.page, action.started);
      }
    }),
    isOwn: ctx.isOwn,
  });
};

const overlap = (a: readonly string[], b: readonly string[]): string[] => {
  const other = new Set(b);

  return a.filter((key) => other.has(key));
};

export type { Link, Nav, Page };
export { LATE_MS, keyOf, nameOf, onRoute, overlap };
