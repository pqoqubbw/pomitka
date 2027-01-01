import type { RuleContext } from "../types";
import { nudged } from "./awaited";
import { attrOf } from "./el";
import { pageOrigin } from "./here";
import { holdRechecks } from "./later";
import { hasPrefix } from "./native";
import { leadingNumber } from "./number";
import { fetchedBytes } from "./pixels";
import { SVG_NS } from "./text";

type Reach = { em: number; stroke: number };

type Sprite = {
  doc: Document | null | undefined;
  done: boolean;
  plain: boolean;
  wakes: Set<() => void>;
};

const DRAWN: ReadonlySet<string> = new Set([
  "circle",
  "desc",
  "ellipse",
  "g",
  "line",
  "path",
  "polygon",
  "polyline",
  "rect",
  "text",
  "title",
  "tspan",
  "use",
]);

const WORDED: ReadonlySet<string> = new Set(["text", "tspan"]);

const RESHAPES =
  /stroke|filter|marker|effect|animation|transition|transform|font|letter|text|url\(|@import|content/iu;

const RESHAPING = [
  "filter",
  "font",
  "marker",
  "marker-end",
  "marker-mid",
  "marker-start",
  "stroke-miterlimit",
  "style",
  "vector-effect",
];

const TRANSFORM = /(?<name>[a-z]+)\s*\((?<args>[^)]*)\)/giu;

const NUMBER = /^\d*\.?\d+(?:px)?$/u;

const MARKS = /\p{M}/u;

const MAX_SPRITES = 50;

const MAX_PARTS = 2000;

const MAX_DEPTH = 6;

const PATIENCE_MS = 3000;

const SPRITES = new Map<string, Sprite>();

const parsed = async (url: string): Promise<Document | null> => {
  const bytes = await fetchedBytes(url, "image/svg+xml,*/*");

  if (bytes === null) {
    return null;
  }

  const doc = new DOMParser().parseFromString(
    new TextDecoder().decode(bytes),
    "image/svg+xml"
  );

  return doc.documentElement.namespaceURI === SVG_NS ? doc : null;
};

const keepsShapes = (doc: Document): boolean =>
  [...doc.querySelectorAll("style")].every(
    (sheet) => !RESHAPES.test(sheet.textContent ?? "")
  );

const load = async (
  sprite: Sprite,
  url: string,
  release: () => void
): Promise<void> => {
  const tell = (doc: Document | null): void => {
    sprite.doc = doc;
    sprite.plain = doc !== null && keepsShapes(doc);

    for (const wake of sprite.wakes) {
      wake();
    }

    window.setTimeout(release, 0);
  };

  const late = window.setTimeout(() => {
    tell(null);
  }, PATIENCE_MS);
  const doc = await parsed(url).catch(() => null);

  window.clearTimeout(late);
  sprite.done = true;
  tell(doc);
  sprite.wakes.clear();
};

const spriteAt = (url: string, wake: () => void): Sprite | null => {
  const known = SPRITES.get(url);

  if (known !== undefined) {
    if (!known.done) {
      known.wakes.add(wake);
    }

    return known;
  }

  if (SPRITES.size >= MAX_SPRITES) {
    return null;
  }

  const sprite: Sprite = {
    doc: undefined,
    done: false,
    plain: false,
    wakes: new Set([wake]),
  };

  SPRITES.set(url, sprite);
  void load(sprite, url, holdRechecks());

  return sprite;
};

type Place = { id: string; url: string };

const placeOf = (use: Element): Place | null => {
  const href = attrOf(use, "href") ?? attrOf(use, "xlink:href") ?? "";
  const [file = "", id = ""] = href.split("#", 2);

  if (file === "" || id === "" || !URL.canParse(file, use.baseURI)) {
    return null;
  }

  const url = new URL(file, use.baseURI);

  return url.origin === pageOrigin() ? { id, url: url.href } : null;
};

const partAt = (doc: Document, id: string): Element | null =>
  doc.querySelector(`#${CSS.escape(id)}`);

const spritePart = (use: Element): Element | null => {
  const place = placeOf(use);
  const doc = place === null ? null : SPRITES.get(place.url)?.doc;

  return place === null || !doc ? null : partAt(doc, place.id);
};

const spritesLoad = (
  uses: readonly Element[],
  el: Element,
  ctx: RuleContext
): boolean => {
  let loading = false;

  for (const use of uses) {
    const place = placeOf(use);

    if (place !== null) {
      const sprite = spriteAt(place.url, () => {
        nudged(el, ctx);
      });

      loading ||= sprite !== null && sprite.doc === undefined;
    }
  }

  return loading;
};

const stretchOf = (el: Element): number | null => {
  const raw = el.getAttribute("transform") ?? "";
  let stretch = 1;

  for (const { groups } of raw.matchAll(TRANSFORM)) {
    const name = groups?.name?.toLowerCase();

    if (name === "scale") {
      const sides = (groups?.args ?? "")
        .trim()
        .split(/[\s,]+/u)
        .map(Number);

      stretch *= Math.max(...sides.map(Math.abs));
    } else if (name !== "translate" && name !== "rotate") {
      return null;
    }
  }

  return Number.isFinite(stretch) &&
    raw.replace(TRANSFORM, "").replace(/[\s,]/gu, "") === ""
    ? stretch
    : null;
};

const sizeIn = (el: Element, name: string, outer: number): number | null => {
  const raw = el.getAttribute(name)?.trim() ?? null;

  if (raw === null || raw === "inherit") {
    return outer;
  }

  return NUMBER.test(raw) ? leadingNumber(raw) : null;
};

type Step = {
  depth: number;
  outer: Reach;
  parts: { count: number };
  scale: number;
};

const reachIn = (
  el: Element,
  { depth, outer, parts, scale: from }: Step
): Reach | null => {
  const stretch = stretchOf(el);
  const stroke = sizeIn(el, "stroke-width", outer.stroke);
  const em = sizeIn(el, "font-size", outer.em);

  parts.count += 1;

  if (
    stretch === null ||
    stroke === null ||
    em === null ||
    depth > MAX_DEPTH ||
    parts.count > MAX_PARTS ||
    el.namespaceURI !== SVG_NS ||
    !DRAWN.has(el.localName) ||
    RESHAPING.some((name) => el.hasAttribute(name))
  ) {
    return null;
  }

  const scale = from * stretch;
  const worded = WORDED.has(el.localName);
  const inner = [...el.children];

  if (worded && MARKS.test(el.textContent ?? "")) {
    return null;
  }

  if (el.localName === "use") {
    const href = el.getAttribute("href") ?? el.getAttribute("xlink:href") ?? "";
    const target = hasPrefix(href, "#")
      ? el.ownerDocument.querySelector(`#${CSS.escape(href.slice(1))}`)
      : null;

    if (target === null) {
      return null;
    }

    inner.push(target);
  }

  const most: Reach = { em: worded ? em * scale : 0, stroke: stroke * scale };

  for (const child of inner) {
    const reach = reachIn(child, {
      depth: depth + 1,
      outer: { em, stroke },
      parts,
      scale,
    });

    if (reach === null) {
      return null;
    }

    most.em = Math.max(most.em, reach.em);
    most.stroke = Math.max(most.stroke, reach.stroke);
  }

  return most;
};

const spriteReach = (
  use: Element,
  style: CSSStyleDeclaration,
  wake: () => void
): Reach | null | undefined => {
  const place = placeOf(use);
  const sprite = place === null ? null : spriteAt(place.url, wake);

  if (place === null || sprite === null) {
    return null;
  }

  const { doc, plain } = sprite;

  if (doc === undefined) {
    return undefined;
  }

  const target = doc !== null && plain ? partAt(doc, place.id) : null;

  return target === null
    ? null
    : reachIn(target, {
        depth: 0,
        outer: {
          em: leadingNumber(style.fontSize),
          stroke: leadingNumber(style.strokeWidth),
        },
        parts: { count: 0 },
        scale: 1,
      });
};

export type { Reach };
export { spritePart, spriteReach, spritesLoad };
