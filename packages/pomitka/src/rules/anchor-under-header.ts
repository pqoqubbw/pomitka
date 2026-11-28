import { parseColor } from "../core/color";
import { DOC } from "../core/doc";
import { describe, firstOwnHit, styleOf } from "../core/dom";
import { attrOf, closestOf, parentOf } from "../core/el";
import { leadingNumber } from "../core/number";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Cover = { el: Element; bottom: number; content: number };

type Port = { top: number; scrolled: number };

type Jump = { target: Element; frames: number; still: number; top: number };

const RULE_ID = "anchor-under-header";

const TOLERANCE = 4;
const STILL_FRAMES = 3;
const MAX_FRAMES = 180;
const SAMPLES = [0.25, 0.5, 0.75];

const PINNED = new Set(["fixed", "sticky"]);

const SCROLLS = new Set(["auto", "scroll", "overlay"]);

const EXEMPT =
  'dialog, [popover], [role~="dialog"], [role~="alertdialog"], [role~="alert"], [role~="status"], [role~="log"], [role~="tooltip"], [role~="menu"], [role~="listbox"]';

const VISIBLE = {
  checkOpacity: true,
  checkVisibilityCSS: true,
  opacityProperty: true,
  visibilityProperty: true,
} as CheckVisibilityOptions;

const fragmentOf = (link: Element, win: Window): string | null => {
  const href = attrOf(link, "href");

  if (href === null || !href.includes("#")) {
    return null;
  }

  try {
    const url = new URL(href, win.location.href);
    const here = new URL(win.location.href);

    if (
      url.origin !== here.origin ||
      url.pathname !== here.pathname ||
      url.search !== here.search ||
      url.hash.length < 2
    ) {
      return null;
    }

    return decodeURIComponent(url.hash.slice(1));
  } catch {
    return null;
  }
};

const targetOf = (doc: Document, id: string): Element | null =>
  DOC.getElementById(doc, id) ??
  [...DOC.querySelectorAll(doc, "a[name]")].find(
    (anchor) => attrOf(anchor, "name") === id
  ) ??
  null;

const paints = (el: Element): boolean => {
  const style = styleOf(el);
  const bg = parseColor(style.backgroundColor);

  return style.backgroundImage !== "none" || (bg !== null && bg.rgba.a > 0);
};

const portOf = (target: Element, doc: Document): Port => {
  for (let node = parentOf(target); node; node = parentOf(node)) {
    const style = styleOf(node);

    if (
      node.localName !== "body" &&
      node.localName !== "html" &&
      SCROLLS.has(style.overflowY) &&
      node.scrollHeight > node.clientHeight
    ) {
      return {
        scrolled: node.scrollTop,
        top: node.getBoundingClientRect().top + node.clientTop,
      };
    }
  }

  return { scrolled: DOC.scrollingElement(doc)?.scrollTop ?? 0, top: 0 };
};

const pinnedCover = (hit: Element, target: Element): Element | null => {
  let opaque = false;

  for (let node: Element | null = hit; node; node = parentOf(node)) {
    if (node.contains(target) || !node.checkVisibility(VISIBLE)) {
      return null;
    }

    opaque ||= paints(node);

    if (PINNED.has(styleOf(node).position)) {
      return opaque && closestOf(node, EXEMPT) === null ? node : null;
    }
  }

  return null;
};

const pixels = (value: string): number => {
  const parsed = leadingNumber(value);

  return Number.isFinite(parsed) ? parsed : 0;
};

const coverOf = (target: Element, ctx: LiveContext): Cover | null => {
  const style = styleOf(target);

  if (PINNED.has(style.position)) {
    return null;
  }

  const rect = target.getBoundingClientRect();
  const html = DOC.documentElement(ctx.doc);
  const { top, scrolled } = portOf(target, ctx.doc);
  const content =
    rect.top + pixels(style.borderTopWidth) + pixels(style.paddingTop);
  const y = content + 1;

  if (
    scrolled <= 0 ||
    y < 0 ||
    y >= html.clientHeight ||
    rect.top < top - TOLERANCE
  ) {
    return null;
  }

  const left = Math.max(rect.left, 0);
  const right = Math.min(rect.right, html.clientWidth);
  const span = Math.max(right - left, 0);
  let found: Cover | null = null;

  for (const share of SAMPLES) {
    const x = left + span * share;
    const hit = firstOwnHit(ctx.doc, x, y, ctx.isOwn);
    const cover =
      hit && hit !== target && !target.contains(hit)
        ? pinnedCover(hit, target)
        : null;

    if (cover === null) {
      return null;
    }

    const box = cover.getBoundingClientRect();

    if (box.top > top + TOLERANCE || box.bottom - content <= TOLERANCE) {
      return null;
    }

    found = { bottom: box.bottom, content, el: cover };
  }

  return found;
};

const watch = (ctx: LiveContext): (() => void) => {
  const { win } = ctx;
  let jump: Jump | null = null;
  let frame = 0;
  let stopped = false;
  const timers = new Set<number>();

  const measure = (target: Element): void => {
    if (stopped || !target.isConnected) {
      return;
    }

    const cover = coverOf(target, ctx);

    if (cover === null) {
      ctx.report(target, RULE_ID, null);

      return;
    }

    const margin = pixels(styleOf(target).scrollMarginTop);

    ctx.report(target, RULE_ID, {
      data: {
        cover: describe(cover.el),
        margin: Math.ceil(cover.bottom - cover.content + margin),
        overlap: Math.ceil(cover.bottom - cover.content),
        target: describe(target),
      },
      rule: RULE_ID,
      tier: "improve",
    });
  };

  const tick = ctx.guard((): void => {
    frame = 0;

    const current = jump;

    if (stopped || current === null || !current.target.isConnected) {
      jump = null;

      return;
    }

    const { top } = current.target.getBoundingClientRect();

    current.frames += 1;
    current.still = Math.abs(top - current.top) < 0.5 ? current.still + 1 : 0;
    current.top = top;

    if (current.still >= STILL_FRAMES || current.frames >= MAX_FRAMES) {
      jump = null;
      measure(current.target);

      return;
    }

    frame = win.requestAnimationFrame(tick);
  });

  const follow = ctx.guard((event: MouseEvent, id: string): void => {
    if (stopped || event.defaultPrevented) {
      return;
    }

    const target = targetOf(ctx.doc, id);

    if (target === null || ctx.isOwn(target)) {
      return;
    }

    win.cancelAnimationFrame(frame);

    jump = {
      frames: 0,
      still: 0,
      target,
      top: target.getBoundingClientRect().top,
    };

    frame = win.requestAnimationFrame(tick);
  });

  const onClick = ctx.guard((event: MouseEvent): void => {
    const [first] = event.composedPath();

    if (
      !event.isTrusted ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      !(first instanceof Element) ||
      ctx.isOwn(first)
    ) {
      return;
    }

    const link = closestOf(first, "a[href], area[href]");
    const id = link ? fragmentOf(link, win) : null;
    const target = (attrOf(link ?? first, "target") ?? "").toLowerCase();

    if (id === null || (target !== "" && target !== "_self")) {
      return;
    }

    const timer = win.setTimeout(() => {
      timers.delete(timer);
      follow(event, id);
    }, 0);

    timers.add(timer);
  });

  win.addEventListener("click", onClick, true);

  return () => {
    stopped = true;
    win.removeEventListener("click", onClick, true);
    win.cancelAnimationFrame(frame);

    for (const timer of timers) {
      win.clearTimeout(timer);
    }

    timers.clear();
    jump = null;
  };
};

const headline = (): string => "sticky header covers the jump target";

const value = (issue: Issue): string => `${issue.data?.overlap} px hidden`;

const card = (issue: Issue): CardCopy => ({
  line: "Offset by the header's height",
  sheet: [
    {
      kind: "code",
      sign: "+",
      text: `scroll-margin-top: ${issue.data?.margin}px;`,
    },
  ],
});

const fix = (issue: Issue): Fix => ({
  code: `scroll-margin-top: ${issue.data?.margin}px;`,
  text: `give the target a scroll-margin-top as tall as the header, or set scroll-padding-top on the scroller`,
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["target", String(issue.data?.target)],
    ["covered by", String(issue.data?.cover)],
    ["hidden", `${issue.data?.overlap}px`],
  ],
});

const anchorUnderHeader: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    family: "improve-links",
    help: "after the jump, the sticky header covers the top of the section.",
    id: RULE_ID,
    input: true,
    label: "anchor under header",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "anchor lands under the header",
    wcag: "",
  },
  scope: "live",
  value,
  watch,
};

export { anchorUnderHeader };
