import { isAriaHidden, isInert, isInvisible } from "../core/dom";

type Probe = { id: string; rule: string; selector: string; markup: string };

type Hiding = { id: string; how: string };

const MIN_SIZE = 1;

const TAG = /^<(?<tag>[a-z][\w-]*)/iu;
const TABINDEX_OFF = /\stabindex="-1"/iu;
const ROLE_NONE = /\srole="(?:none|presentation)"/iu;
const TRUNCATED = "…";

const EXEMPT = new Set(["hidden-focus"]);

const tagOf = (markup: string): string | null =>
  TAG.exec(markup)?.groups?.tag?.toLowerCase() ?? null;

const find = (selector: string): Element | null => {
  try {
    return document.querySelector(selector);
  } catch {
    return null;
  }
};

const isOffscreen = (rect: DOMRect): boolean =>
  rect.right + scrollX <= 0 || rect.bottom + scrollY <= 0;

const addedOf = (el: Element, markup: string): string | null => {
  if (markup.endsWith(TRUNCATED)) {
    return null;
  }

  if (el.getAttribute("tabindex") === "-1" && !TABINDEX_OFF.test(markup)) {
    return 'tabindex="-1"';
  }

  const role = el.getAttribute("role")?.trim().toLowerCase();

  if ((role === "none" || role === "presentation") && !ROLE_NONE.test(markup)) {
    return `role="${role}"`;
  }

  return null;
};

const howOf = (el: Element, markup: string): string | null => {
  if (isAriaHidden(el)) {
    return 'aria-hidden="true"';
  }

  if (isInert(el)) {
    return "inert";
  }

  if (isInvisible(el)) {
    return "display, visibility or opacity";
  }

  const rect = el.getBoundingClientRect();

  if (rect.width <= MIN_SIZE || rect.height <= MIN_SIZE) {
    return "a size of 1px or less";
  }

  if (isOffscreen(rect)) {
    return "a position off the page";
  }

  return addedOf(el, markup);
};

const hidingOf = (probe: Probe): string | null => {
  if (EXEMPT.has(probe.rule)) {
    return null;
  }

  const el = find(probe.selector);
  const tag = tagOf(probe.markup);

  if (el === null || (tag !== null && el.localName !== tag)) {
    return "removed";
  }

  return howOf(el, probe.markup);
};

const guard = (probes: readonly Probe[]): Hiding[] =>
  probes.flatMap((probe) => {
    const how = hidingOf(probe);

    return how === null ? [] : [{ how, id: probe.id }];
  });

export type { Hiding, Probe };
export { guard };
