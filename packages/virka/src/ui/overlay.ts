import type { Issue, Tier } from "../types";

type Shown = {
  el: Element;
  issues: Issue[];
  tier: Tier | "ghost";
  active: boolean;
  text: string;
  fresh: boolean;
};

type Overlay = {
  setShown: (groups: Shown[]) => void;
  setHover: (els: Element[]) => void;
  pick: (x: number, y: number) => Element | null;
  layerKind: (el: Element) => Kind;
  request: () => void;
  destroy: () => void;
};

type Box = { x: number; y: number; w: number; h: number };

type Item = { group: Shown; box: Box; radius: number };

type Kind =
  | "page"
  | "raised"
  | "fixed"
  | "scroller"
  | "sticky"
  | "loose"
  | "top";

type Surface = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  toViewportX: number;
  toViewportY: number;
  pinTop: number | null;
};

type Layer = {
  kind: Kind;
  key: Element | string;
  host: Host | null;
  source: Element | null;
  sticky: Element | null;
  parent: Layer | null;
  clip: HTMLDivElement;
  content: HTMLDivElement;
  surface: Surface;
  animations: Animation[];
  max: { x: number; y: number };
  bandTop: number;
  bandHeight: number;
  bandLeft: number;
  dirty: boolean;
  items: Item[];
  signature: string;
};

type Host = {
  key: string;
  el: HTMLElement;
  inner: HTMLDivElement;
  users: number;
};

type Region = { left: number; top: number; right: number; bottom: number };

type Candidate = { name: string; box: Box };

const PALETTE = {
  certain: {
    fill: "rgba(229, 72, 77, 0.04)",
    label: "#c62a2f",
    stroke: "#e5484d",
    text: "#ffffff",
  },
  ghost: {
    fill: "rgba(141, 141, 141, 0.05)",
    label: "#646464",
    stroke: "#8d8d8d",
    text: "#ffffff",
  },
  review: {
    fill: "rgba(0, 0, 0, 0.02)",
    label: "#f76b15",
    stroke: "#9a9a9a",
    text: "#1f0d00",
  },
};

const ACCENT = {
  halo: "rgba(255, 255, 255, 0.92)",
  label: "#151515",
  stroke: "#151515",
  text: "#ffffff",
};

const SOLID = new Set([
  "img",
  "svg",
  "input",
  "button",
  "select",
  "textarea",
  "video",
  "canvas",
  "iframe",
  "picture",
]);

const CONTROLS =
  "button, a[href], input, select, textarea, [role=button], [role=link], [role=checkbox], [role=menuitem]";

const FONT =
  '500 11px "Paper Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const LABEL_H = 18;
const PAD = 6;
const CELL = 64;
const GAP = 3;
const BAND = 2;
const MAX_PIXELS = 12_000_000;
const SCROLL_IDLE = 140;
const STICKY_PAD = 40;
const DENSE = 1000;

const HAS_TIMELINE =
  typeof (globalThis as { ScrollTimeline?: unknown }).ScrollTimeline ===
  "function";

const makeSurface = (canvas: HTMLCanvasElement): Surface => ({
  canvas,
  ctx: canvas.getContext("2d") as CanvasRenderingContext2D,
  dpr: 0,
  height: 0,
  pinTop: null,
  toViewportX: 0,
  toViewportY: 0,
  width: 0,
});

const ratioFor = (w: number, h: number) =>
  Math.min(
    devicePixelRatio || 1,
    2,
    Math.sqrt(MAX_PIXELS / Math.max(1, w * h))
  );

const sizeSurface = (s: Surface, w: number, h: number) => {
  const ratio = ratioFor(w, h);

  if (w !== s.width || h !== s.height || ratio !== s.dpr) {
    s.width = w;
    s.height = h;
    s.dpr = ratio;
    s.canvas.width = Math.max(1, Math.round(w * ratio));
    s.canvas.height = Math.max(1, Math.round(h * ratio));
    s.canvas.style.width = `${w}px`;
    s.canvas.style.height = `${h}px`;
  }

  s.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  s.ctx.clearRect(0, 0, w, h);
  s.ctx.font = FONT;
  s.ctx.textBaseline = "middle";
};

const releaseSurface = (s: Surface) => {
  s.canvas.width = 1;
  s.canvas.height = 1;
  s.width = 0;
  s.height = 0;
};

const overlaps = (a: DOMRect | Region, b: Region) =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

const unionOf = (boxes: Box[], dx: number, dy: number): Region => {
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;

  for (const b of boxes) {
    left = Math.min(left, b.x + dx);
    top = Math.min(top, b.y + dy);
    right = Math.max(right, b.x + b.w + dx);
    bottom = Math.max(bottom, b.y + b.h + dy);
  }

  return { bottom, left, right, top };
};

const pushTextRects = (node: Node, region: Region, out: DOMRect[]) => {
  if (!(node as Text).data.trim()) {
    return;
  }

  const range = document.createRange();

  range.selectNodeContents(node);

  for (const r of range.getClientRects()) {
    if (overlaps(r, region)) out.push(r);
  }
};

const collectObstacles = (
  el: Element,
  region: Region,
  out: DOMRect[],
  budget = 80
) => {
  const rect = el.getBoundingClientRect();

  if (rect.width === 0 && rect.height === 0) {
    return;
  }

  if (!overlaps(rect, region)) {
    return;
  }

  if (SOLID.has(el.localName) || el.matches(CONTROLS)) {
    out.push(rect);

    return;
  }

  const walker = document.createTreeWalker(
    el,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT
  );

  for (
    let node = walker.nextNode();
    node && budget > 0;
    node = walker.nextNode(), budget--
  ) {
    if (node.nodeType === Node.TEXT_NODE) {
      pushTextRects(node, region, out);
    } else if (
      SOLID.has((node as Element).localName) ||
      (node as Element).matches(CONTROLS)
    ) {
      const r = (node as Element).getBoundingClientRect();

      if (overlaps(r, region)) {
        out.push(r);
      }
    }
  }
};

const obstaclesNear = (owner: Element, region: Region) => {
  const out: DOMRect[] = [];

  for (const child of owner.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) pushTextRects(child, region, out);
  }

  let node: Element | null = owner;

  for (let level = 0; level < 4 && node && node !== document.body; level++) {
    for (const forward of [false, true]) {
      let sibling = forward
        ? node.nextElementSibling
        : node.previousElementSibling;

      for (let count = 0; sibling && count < 40; count++) {
        const r = sibling.getBoundingClientRect();

        if (r.width || r.height) {
          if (!forward && r.bottom < region.top - 48) {
            break;
          }

          if (forward && r.top > region.bottom + 48) {
            break;
          }

          collectObstacles(sibling, region, out);
        }

        sibling = forward
          ? sibling.nextElementSibling
          : sibling.previousElementSibling;
      }

      let text = forward ? node.nextSibling : node.previousSibling;

      for (let count = 0; text && count < 80; count++) {
        if (text.nodeType === Node.TEXT_NODE) {
          pushTextRects(text, region, out);
        }

        text = forward ? text.nextSibling : text.previousSibling;
      }
    }

    node = node.parentElement;
  }

  return out;
};

const div = (css: string) => {
  const el = document.createElement("div");

  el.style.cssText = css;

  return el;
};

const scrollable = (el: Element, style: CSSStyleDeclaration) => {
  const y =
    (style.overflowY === "auto" || style.overflowY === "scroll") &&
    el.scrollHeight > el.clientHeight;
  const x =
    (style.overflowX === "auto" || style.overflowX === "scroll") &&
    el.scrollWidth > el.clientWidth;

  return x || y;
};

const clips = (style: CSSStyleDeclaration) =>
  style.overflowX !== "visible" || style.overflowY !== "visible";

const zOf = (style: CSSStyleDeclaration) => {
  if (style.position === "static") {
    return null;
  }

  const z = Number.parseInt(style.zIndex, 10);

  return Number.isNaN(z) ? null : z;
};

const radiusOf = (el: Element, w: number, h: number) => {
  const raw = getComputedStyle(el).borderTopLeftRadius.split(" ")[0] ?? "";
  const value = Number.parseFloat(raw);

  if (!Number.isFinite(value)) {
    return 0;
  }

  return raw.endsWith("%") ? (value / 100) * Math.min(w, h) : value;
};

const labelBoxes = (
  box: Box,
  w: number,
  outset: number,
  radius = 0
): Candidate[] => {
  const indent = Math.min(radius * 0.5, 10);
  const above = box.y - outset - LABEL_H - GAP;
  const below = box.y + box.h + outset + GAP;
  const list: Candidate[] = [];

  if (box.h >= 30 && box.w >= w + 12) {
    list.push({
      name: "inside",
      box: { x: box.x + 4, y: box.y + 4, w, h: LABEL_H },
    });
  }

  list.push({
    box: { h: LABEL_H, w, x: box.x - outset + indent, y: above },
    name: "above",
  });

  if (box.h <= 34) {
    list.push({
      name: "beside",
      box: {
        x: box.x + box.w + outset + GAP,
        y: box.y + box.h / 2 - LABEL_H / 2,
        w,
        h: LABEL_H,
      },
    });
  }

  list.push(
    {
      box: { h: LABEL_H, w, x: box.x - outset + indent, y: below },
      name: "below",
    },
    {
      name: "above-end",
      box: { x: box.x + box.w + outset - w - indent, y: above, w, h: LABEL_H },
    }
  );

  list.push({
    box: { h: LABEL_H, w, x: box.x + box.w + outset - w - indent, y: below },
    name: "below-end",
  });

  return list;
};

const createOverlay = (shadow: ShadowRoot): Overlay => {
  const scroller = document.scrollingElement ?? document.documentElement;
  const panelHost = shadow.host as HTMLElement;
  const topRoot = div("position:fixed;inset:0;pointer-events:none;");

  shadow.prepend(topRoot);
  const hosts = new Map<string, Host>();
  const widths = new Map<string, number>();
  const layers = new Map<Element | string, Layer>();
  const naturalTops = new WeakMap<Element, number>();
  let frames = new WeakMap<Element, Layer>();
  let placements = new WeakMap<
    Element,
    { name: string; text: string; w: number; h: number }
  >();
  let shown: Shown[] = [];
  let hovered: Element[] = [];
  let visible = new Set<Element>();
  let frame = 0;
  let animationUntil = 0;
  let scrollTimer = 0;
  let structural = false;
  let dprQuery: MediaQueryList | null = null;

  const hostFor = (fixed: boolean, z: number) => {
    const key = `${fixed ? "f" : "a"}:${z}`;
    let host = hosts.get(key);

    if (!host) {
      const el = document.createElement(fixed ? "virka-fixed" : "virka-page");

      el.style.cssText = fixed
        ? `position:fixed;inset:0;width:100vw;height:100vh;margin:0;padding:0;border:0;pointer-events:none;z-index:${z};contain:strict;`
        : `position:absolute;left:0;top:0;width:0;height:0;margin:0;padding:0;border:0;overflow:visible;pointer-events:none;z-index:${z};`;

      const inner = div("position:absolute;left:0;top:0;");

      el.attachShadow({ mode: "open" }).append(inner);
      document.documentElement.append(el);
      host = { el, inner, key, users: 0 };
      hosts.set(key, host);
    }

    if (!host.el.isConnected) {
      document.documentElement.append(host.el);
    }

    return host;
  };

  const releaseHost = (host: Host | null) => {
    if (!host) {
      return;
    }

    host.users--;

    if (host.users <= 0) {
      host.el.remove();
      hosts.delete(host.key);
    }
  };

  const io = new IntersectionObserver(
    (entries) => {
      let changed = false;

      for (const entry of entries) {
        const was = visible.has(entry.target);

        if (entry.isIntersecting) {
          visible.add(entry.target);
        } else {
          visible.delete(entry.target);
        }

        if (was !== entry.isIntersecting) {
          changed = true;
        }
      }

      if (!changed) {
        return;
      }

      for (const entry of entries) {
        const layer = frames.get(entry.target);

        if (layer && (layer.kind === "page" || layer.kind === "raised")) {
          layer.dirty = true;
        }
      }

      request();
    },
    { rootMargin: "100% 0px 100% 0px" }
  );

  const measure = (ctx: CanvasRenderingContext2D, text: string) => {
    let w = widths.get(text);

    if (w === undefined) {
      w = ctx.measureText(text).width;
      widths.set(text, w);
    }

    return w;
  };

  const scrollWith = (source: Element, layer: Layer) => {
    if (!HAS_TIMELINE) {
      return;
    }

    const Timeline = (
      globalThis as unknown as {
        ScrollTimeline: new (o: {
          source: Element;
          axis: string;
        }) => AnimationTimeline;
      }
    ).ScrollTimeline;
    const inner = div("position:absolute;left:0;top:0;");

    layer.content.append(inner);

    layer.animations = [
      layer.content.animate(
        [{ transform: "translateY(0px)" }, { transform: "translateY(0px)" }],
        {
          easing: "linear",
          fill: "both",
          timeline: new Timeline({ source, axis: "y" }),
        }
      ),
      inner.animate(
        [{ transform: "translateX(0px)" }, { transform: "translateX(0px)" }],
        {
          easing: "linear",
          fill: "both",
          timeline: new Timeline({ source, axis: "x" }),
        }
      ),
    ];

    layer.content = inner;
  };

  const makeLayer = (
    kind: Kind,
    key: Element | string,
    parent: Layer | null,
    source: Element | null,
    sticky: Element | null,
    z: number
  ) => {
    let host: Host | null = null;
    let container: HTMLDivElement;

    if (parent) {
      container = parent.content;
    } else if (kind === "top") {
      container = topRoot;
    } else {
      host = hostFor(kind === "fixed" || kind === "loose", z);
      host.users++;
      container = host.inner;
    }

    const clip = div(
      kind === "scroller"
        ? "position:absolute;overflow:hidden;"
        : kind === "sticky"
          ? "position:absolute;display:flow-root;"
          : kind === "fixed" || kind === "loose" || kind === "top"
            ? "position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;"
            : "position:absolute;left:0;top:0;"
    );
    const content = div(
      kind === "sticky" ? "position:sticky;" : "position:absolute;left:0;top:0;"
    );

    clip.append(content);
    container.append(clip);
    const canvas = document.createElement("canvas");

    canvas.style.cssText = "position:absolute;left:0;top:0;";
    const layer: Layer = {
      animations: [],
      bandHeight: 0,
      bandLeft: 0,
      bandTop: -1,
      clip,
      content,
      dirty: true,
      host,
      items: [],
      key,
      kind,
      max: { x: -1, y: -1 },
      parent,
      signature: "",
      source,
      sticky,
      surface: makeSurface(canvas),
    };

    if (kind === "scroller" && source) {
      scrollWith(source, layer);
    }

    layer.content.append(canvas);
    layers.set(key, layer);

    return layer;
  };

  const dropLayer = (layer: Layer) => {
    for (const animation of layer.animations) {
      animation.cancel();
    }

    releaseSurface(layer.surface);
    layer.clip.remove();
    layers.delete(layer.key);
    releaseHost(layer.host);
  };

  const get = (
    kind: Kind,
    key: Element | string,
    parent: Layer | null,
    source: Element | null,
    sticky: Element | null,
    z: number
  ) => layers.get(key) ?? makeLayer(kind, key, parent, source, sticky, z);

  const inTopLayer = (el: Element) => {
    const dialog = el.closest("dialog");

    if (dialog?.matches(":modal")) {
      return true;
    }

    const popover = el.closest("[popover]");

    return popover?.matches(":popover-open") ?? false;
  };

  const layerFor = (el: Element): Layer => {
    const cached = frames.get(el);

    if (cached && layers.has(cached.key)) {
      return cached;
    }

    if (inTopLayer(el)) {
      const layer = get("top", "top", null, null, null, 0);

      frames.set(el, layer);

      return layer;
    }

    const chain: Element[] = [];
    let fixed = false;
    let loose = false;
    let sticky: Element | null = null;
    let z = 0;

    for (
      let node: Element | null = el;
      node && node !== document.documentElement;
      node = node.parentElement
    ) {
      const style = getComputedStyle(node);
      const nodeZ = zOf(style);

      if (nodeZ !== null) {
        z = nodeZ;
      }

      if (node === document.body) {
        if (scrollable(node, style)) {
          chain.unshift(node);
        }

        break;
      }

      if (style.position === "fixed") {
        fixed = true;

        if (sticky) {
          loose = true;
        }

        if (style.transform !== "none" || style.filter !== "none") {
          loose = true;
        }

        let up = node.parentElement;

        while (up && up !== document.documentElement) {
          const upStyle = getComputedStyle(up);
          const upZ = zOf(upStyle);

          if (upZ !== null) {
            z = upZ;
          }

          if (
            upStyle.transform !== "none" ||
            upStyle.filter !== "none" ||
            upStyle.contain.includes("paint")
          ) {
            loose = true;
          }

          up = up.parentElement;
        }

        break;
      }

      if (style.position === "sticky") {
        if (sticky || chain.length) {
          loose = true;
        }

        sticky ??= node;
        const parent = node.parentElement;
        const parentDisplay = parent
          ? getComputedStyle(parent).display
          : "block";

        if (parentDisplay.includes("grid") || parentDisplay === "contents") {
          loose = true;
        }

        if (style.top === "auto" || style.bottom !== "auto") {
          loose = true;
        }
      } else if (sticky && clips(style)) {
        loose = true;
      }

      if (node !== el && scrollable(node, style)) {
        if (sticky) {
          loose = true;
        }

        chain.unshift(node);
      }
    }

    let layer: Layer;

    if (loose) {
      layer = get("loose", "loose", null, null, null, 2147483646);
    } else if (sticky) {
      layer = get("sticky", sticky, null, null, sticky, Math.max(z, 1));
    } else {
      layer = fixed
        ? get("fixed", `fixed:${z}`, null, null, null, z)
        : z > 0
          ? get("raised", `raised:${z}`, null, scroller, null, z)
          : get("page", "page", null, scroller, null, 0);

      for (const source of chain) {
        layer = get("scroller", source, layer, source, null, 0);
      }
    }

    frames.set(el, layer);

    return layer;
  };

  const documentHeight = () => {
    const { body } = document;
    const margin = Number.parseFloat(getComputedStyle(body).marginBottom) || 0;

    return Math.max(
      innerHeight,
      body.scrollHeight,
      Math.ceil(body.getBoundingClientRect().bottom + scrollY + margin)
    );
  };

  const origin = (layer: Layer): { x: number; y: number } => {
    if (layer.kind === "page" || layer.kind === "raised") {
      const r = (layer.host as Host).inner.getBoundingClientRect();

      return { x: r.left, y: r.top };
    }

    if (layer.kind === "sticky" && layer.sticky) {
      const r = layer.sticky.getBoundingClientRect();

      return { x: r.left, y: r.top };
    }

    if (layer.kind === "scroller" && layer.source) {
      const s = layer.source;
      const r = s.getBoundingClientRect();

      return {
        x: r.left + s.clientLeft - s.scrollLeft,
        y: r.top + s.clientTop - s.scrollTop,
      };
    }

    return { x: 0, y: 0 };
  };

  const naturalTop = (el: Element, rect: DOMRect, inset: number) => {
    const docTop = rect.top + scrollY;

    if (rect.top > inset + 0.5) {
      naturalTops.set(el, docTop);

      return docTop;
    }

    const known = naturalTops.get(el);

    if (known !== undefined) {
      return known;
    }

    const parent = el.parentElement as Element;
    const p = getComputedStyle(parent);
    const margin = Number.parseFloat(getComputedStyle(el).marginTop) || 0;
    const contentTop =
      parent.getBoundingClientRect().top +
      scrollY +
      parent.clientTop +
      (Number.parseFloat(p.paddingTop) || 0);
    const row =
      p.display.includes("flex") && !p.flexDirection.startsWith("column");
    const prev = el.previousElementSibling;

    if (row || !prev) {
      return contentTop + margin;
    }

    const prevMargin =
      Number.parseFloat(getComputedStyle(prev).marginBottom) || 0;
    const gap = p.display.includes("flex")
      ? prevMargin + margin + (Number.parseFloat(p.rowGap) || 0)
      : Math.max(margin, prevMargin);

    return prev.getBoundingClientRect().bottom + scrollY + gap;
  };

  const placeSticky = (layer: Layer, extent: Region) => {
    const el = layer.sticky as Element;
    const parent = el.parentElement as Element;
    const style = getComputedStyle(el);
    const p = getComputedStyle(parent);
    const pr = parent.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const inset = Number.parseFloat(style.top) || 0;
    const padTop = Number.parseFloat(p.paddingTop) || 0;
    const padLeft = Number.parseFloat(p.paddingLeft) || 0;
    const left = pr.left + scrollX + parent.clientLeft + padLeft;
    const top = pr.top + scrollY + parent.clientTop + padTop;
    const width =
      parent.clientWidth - padLeft - (Number.parseFloat(p.paddingRight) || 0);
    const height =
      parent.clientHeight - padTop - (Number.parseFloat(p.paddingBottom) || 0);

    layer.clip.style.cssText = `position:absolute;display:flow-root;left:${left}px;top:${top}px;width:${width}px;height:${height}px;`;
    const natural = naturalTop(el, r, inset);

    layer.content.style.cssText = `position:sticky;top:${inset}px;margin-top:${natural - top}px;margin-left:${r.left + scrollX - left}px;width:${r.width}px;height:${r.height}px;`;
    const viewportWidth = document.documentElement.clientWidth;
    const minX = Math.max(
      -r.left,
      Math.min(0, extent.left - r.left) - STICKY_PAD
    );
    const maxX = Math.min(
      viewportWidth - r.left,
      Math.max(r.width, extent.right - r.left) + STICKY_PAD
    );
    const minY = Math.min(0, extent.top - r.top) - STICKY_PAD;
    const maxY = Math.max(r.height, extent.bottom - r.top) + STICKY_PAD;

    layer.bandLeft = minX;
    layer.bandTop = minY;
    layer.bandHeight = maxY - minY;
    layer.surface.pinTop = inset + minY;

    return { width: Math.max(1, maxX - minX) };
  };

  const placeScroller = (layer: Layer) => {
    const s = layer.source as Element;

    if (layer.parent) {
      const r = s.getBoundingClientRect();
      const o = origin(layer.parent);
      const left = r.left + s.clientLeft - o.x;
      const top = r.top + s.clientTop - o.y;

      layer.clip.style.cssText = `position:absolute;left:${left}px;top:${top}px;width:${s.clientWidth}px;height:${s.clientHeight}px;overflow:hidden;`;
    }

    syncKeyframes(layer);

    if (!HAS_TIMELINE) {
      layer.content.style.transform = `translate(${-s.scrollLeft}px, ${-s.scrollTop}px)`;
    }
  };

  const syncKeyframes = (layer: Layer) => {
    const s = layer.source as Element;
    const maxY = Math.max(0, s.scrollHeight - s.clientHeight);
    const maxX = Math.max(0, s.scrollWidth - s.clientWidth);

    if (maxY === layer.max.y && maxX === layer.max.x) {
      return;
    }

    layer.max = { x: maxX, y: maxY };
    const [y, x] = layer.animations;

    (y?.effect as KeyframeEffect | undefined)?.setKeyframes([
      { transform: "translateY(0px)" },
      { transform: `translateY(${-maxY}px)` },
    ]);

    (x?.effect as KeyframeEffect | undefined)?.setKeyframes([
      { transform: "translateX(0px)" },
      { transform: `translateX(${-maxX}px)` },
    ]);
  };

  const bandFor = (layer: Layer) => {
    if (layer.kind === "page" || layer.kind === "raised") {
      const total = documentHeight();
      const height = Math.min(total, innerHeight * BAND);
      const top = Math.round(
        Math.min(
          Math.max(0, total - height),
          Math.max(0, scrollY - (height - innerHeight) / 2)
        )
      );

      return { height, top };
    }

    if (layer.kind === "scroller" && layer.source) {
      const s = layer.source;
      const view = s.clientHeight;
      const height = Math.min(s.scrollHeight, view * 4);
      const top = Math.round(
        Math.min(
          Math.max(0, s.scrollHeight - height),
          Math.max(0, s.scrollTop - (height - view) / 2)
        )
      );

      return { height, top };
    }

    return { height: innerHeight, top: 0 };
  };

  const covers = (layer: Layer) => {
    if (layer.bandTop < 0) {
      return false;
    }

    const page = layer.kind === "page" || layer.kind === "raised";
    const s = layer.source as Element;
    const view = page ? innerHeight : s.clientHeight;
    const total = page ? documentHeight() : s.scrollHeight;
    const top = page ? scrollY : s.scrollTop;
    const slack = view * 0.15;
    const atTop = layer.bandTop === 0;
    const atBottom = layer.bandTop + layer.bandHeight >= total - 1;

    return (
      (atTop || top >= layer.bandTop + slack) &&
      (atBottom || top + view <= layer.bandTop + layer.bandHeight - slack)
    );
  };

  const paint = (
    s: Surface,
    items: Item[],
    dense: boolean,
    hover: Set<Element>
  ) => {
    const { ctx, width, height } = s;
    const snap = (v: number) => Math.round(v * s.dpr) / s.dpr;

    const path = (box: Box, radius: number, offset: number, line: number) => {
      const l = snap(box.x);
      const t = snap(box.y);
      const w = snap(box.x + box.w) - l;
      const h = snap(box.y + box.h) - t;
      const d = offset + line / 2;
      const r =
        radius > 0 ? Math.min(radius + d, (w + d * 2) / 2, (h + d * 2) / 2) : 0;

      ctx.roundRect(l - d, t - d, w + d * 2, h + d * 2, r);
    };

    for (const tier of ["ghost", "review", "certain"] as const) {
      const c = PALETTE[tier];

      ctx.beginPath();

      for (const { group, box, radius } of items) {
        if (group.tier === tier) path(box, radius, 0, 0);
      }

      ctx.fillStyle = c.fill;
      ctx.fill();
      ctx.beginPath();

      for (const { group, box, radius } of items) {
        if (group.tier === tier) path(box, radius, 0, 1);
      }

      ctx.lineWidth = 1;
      ctx.strokeStyle = c.stroke;
      ctx.setLineDash(tier === "certain" ? [] : [3, 3]);
      ctx.stroke();
    }

    ctx.setLineDash([]);

    ctx.beginPath();

    for (const { group, box, radius } of items) {
      if (group.fresh && !group.active) path(box, radius, 2, 3);
    }

    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(229, 72, 77, 0.22)";
    ctx.stroke();

    ctx.beginPath();

    for (const { group, box, radius } of items) {
      if (!group.active) {
        continue;
      }

      path(box, radius, 2, 2);
    }

    ctx.lineWidth = 4;
    ctx.strokeStyle = ACCENT.halo;
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ACCENT.stroke;
    ctx.stroke();

    ctx.beginPath();

    for (const { group, box, radius } of items) {
      if (!hover.has(group.el) || group.active) {
        continue;
      }

      path(box, radius, 2, 1);
    }

    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = ACCENT.stroke;
    ctx.stroke();
    ctx.setLineDash([]);

    const order = [...items].sort((a, b) => {
      if (a.group.active !== b.group.active) {
        return a.group.active ? -1 : 1;
      }

      const ha = hover.has(a.group.el);

      if (ha !== hover.has(b.group.el)) {
        return ha ? -1 : 1;
      }

      const rank = (t: Shown["tier"]) =>
        t === "certain" ? 0 : t === "review" ? 1 : 2;

      return (
        rank(a.group.tier) - rank(b.group.tier) ||
        a.box.y - b.box.y ||
        a.box.x - b.box.x
      );
    });

    const grid = new Map<number, Box[]>();
    const cellKey = (cx: number, cy: number) => (cy + 512) * 8192 + cx + 512;

    const cellsOf = (b: Box) => {
      const keys: number[] = [];

      for (
        let cx = Math.floor(b.x / CELL);
        cx <= Math.floor((b.x + b.w) / CELL);
        cx++
      ) {
        for (
          let cy = Math.floor(b.y / CELL);
          cy <= Math.floor((b.y + b.h) / CELL);
          cy++
        ) {
          keys.push(cellKey(cx, cy));
        }
      }

      return keys;
    };

    const free = (b: Box) => {
      for (const key of cellsOf(b)) {
        for (const o of grid.get(key) ?? []) {
          if (
            b.x < o.x + o.w &&
            b.x + b.w > o.x &&
            b.y < o.y + o.h &&
            b.y + b.h > o.y
          ) {
            return false;
          }
        }
      }

      return true;
    };

    const claim = (b: Box) => {
      for (const key of cellsOf(b)) {
        const bucket = grid.get(key);

        if (bucket) {
          bucket.push(b);
        } else {
          grid.set(key, [b]);
        }
      }
    };

    const fits = (b: Box) =>
      b.x >= 0 &&
      b.y >= 0 &&
      b.x + b.w <= width &&
      b.y + b.h <= height &&
      (s.pinTop === null ||
        (b.y + s.pinTop >= 0 && b.y + b.h + s.pinTop <= innerHeight));
    const clearOfBoxes = (candidate: Box, self: Item) =>
      !items.some(
        (other) =>
          other !== self &&
          candidate.x < other.box.x + other.box.w &&
          candidate.x + candidate.w > other.box.x &&
          candidate.y < other.box.y + other.box.h &&
          candidate.y + candidate.h > other.box.y
      );

    const empty = (b: Box, obstacles: DOMRect[]) => {
      const vx = b.x + s.toViewportX;
      const vy = b.y + s.toViewportY;

      for (const r of obstacles) {
        if (
          vx < r.right &&
          vx + b.w > r.left &&
          vy < r.bottom &&
          vy + b.h > r.top
        )
          return false;
      }

      return true;
    };

    const drawLabel = (b: Box, text: string, bg: string, fg: string) => {
      claim(b);
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 4);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.fillText(text, b.x + PAD, b.y + LABEL_H / 2 + 0.5);
    };

    const drawDot = (item: Item) => {
      const c = PALETTE[item.group.tier];
      const x = Math.round(item.box.x) + 0.5;
      const y = Math.round(item.box.y) + 0.5;

      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = c.stroke;
      ctx.fill();
    };

    const hidden = new Map<number, { count: number; item: Item }>();

    for (const item of order) {
      const { group, box } = item;
      const focus = group.active || hover.has(group.el);

      if (group.tier === "review" && !focus) {
        continue;
      }

      if (dense && !focus) {
        drawDot(item);
        continue;
      }

      const { text } = group;
      const w = Math.ceil(measure(ctx, text)) + PAD * 2;
      const outset = group.active ? 5 : 1;
      const candidates = labelBoxes(box, w, outset, item.radius);
      const usable = candidates.filter(
        (c) => fits(c.box) && (focus || free(c.box))
      );
      const cached = placements.get(group.el);
      let placed: Candidate | undefined;

      if (
        cached &&
        cached.text === text &&
        Math.abs(cached.w - box.w) < 1 &&
        Math.abs(cached.h - box.h) < 1
      ) {
        placed = usable.find((c) => c.name === cached.name);
      }

      if (!placed) {
        const obstacles = usable.length
          ? obstaclesNear(
              group.el,
              unionOf(
                usable.map((c) => c.box),
                s.toViewportX,
                s.toViewportY
              )
            )
          : [];

        placed =
          usable.find(
            (c) => clearOfBoxes(c.box, item) && empty(c.box, obstacles)
          ) ?? usable.find((c) => empty(c.box, obstacles));

        if (!placed && focus) {
          placed = usable[0];
        }

        if (placed) {
          placements.set(group.el, {
            name: placed.name,
            text,
            w: box.w,
            h: box.h,
          });
        }
      }

      if (!placed) {
        const key = cellKey(Math.floor(box.x / CELL), Math.floor(box.y / CELL));
        const entry = hidden.get(key);

        if (entry) {
          entry.count++;
        } else {
          hidden.set(key, { count: 1, item });
        }

        drawDot(item);
        continue;
      }

      const tone = group.active ? ACCENT : PALETTE[group.tier];

      drawLabel(placed.box, text, tone.label, tone.text);
    }

    for (const { count, item } of hidden.values()) {
      if (count < 2) {
        continue;
      }

      const text = `+${count}`;
      const w = Math.ceil(measure(ctx, text)) + PAD * 2;
      const spot = labelBoxes(item.box, w, 0)
        .map((c) => c.box)
        .find((b) => fits(b) && free(b));

      if (!spot) {
        continue;
      }

      const c = PALETTE[item.group.tier];

      drawLabel(spot, text, c.label, c.text);
    }
  };

  const draw = () => {
    frame = 0;

    for (const host of hosts.values()) {
      if (!host.el.isConnected) document.documentElement.append(host.el);
    }

    if (!panelHost.isConnected) {
      return;
    }

    const animating = performance.now() < animationUntil;

    if (structural) {
      frames = new WeakMap();
      placements = new WeakMap();
      structural = false;

      for (const layer of layers.values()) {
        layer.dirty = true;
      }
    }

    if (animating) {
      for (const layer of layers.values()) layer.dirty = true;
    }

    const used = new Set<Layer>();
    const placed: { group: Shown; layer: Layer }[] = [];

    for (const group of shown) {
      if (!group.el.isConnected) {
        continue;
      }

      const layer = layerFor(group.el);

      for (let up: Layer | null = layer; up; up = up.parent) {
        used.add(up);
      }

      if (!layer.dirty) {
        continue;
      }

      if (
        (layer.kind === "page" || layer.kind === "raised") &&
        !group.active &&
        !visible.has(group.el)
      ) {
        continue;
      }

      placed.push({ group, layer });
    }

    for (const layer of [...layers.values()]) {
      if (used.has(layer)) {
        continue;
      }

      const source = layer.source ?? layer.sticky;

      if (
        layer.kind === "page" &&
        layer.items.length === 0 &&
        !source?.isConnected
      ) {
        continue;
      }

      dropLayer(layer);
    }

    const rects = new Map<Element, DOMRect>();

    for (const { group } of placed) {
      rects.set(group.el, group.el.getBoundingClientRect());
    }

    const extents = new Map<Layer, Region>();

    for (const { group, layer } of placed) {
      if (layer.kind !== "sticky") {
        continue;
      }

      const r = rects.get(group.el) as DOMRect;
      const e = extents.get(layer);

      extents.set(
        layer,
        e
          ? {
              bottom: Math.max(e.bottom, r.bottom),
              left: Math.min(e.left, r.left),
              right: Math.max(e.right, r.right),
              top: Math.min(e.top, r.top),
            }
          : { bottom: r.bottom, left: r.left, right: r.right, top: r.top }
      );
    }

    const width = document.documentElement.clientWidth;
    const sizes = new Map<Layer, number>();

    for (const layer of layers.values()) {
      if (!layer.dirty) {
        continue;
      }

      if (layer.kind === "sticky") {
        if (!layer.sticky?.isConnected || !layer.sticky.parentElement) {
          continue;
        }

        const r = layer.sticky.getBoundingClientRect();
        const extent = extents.get(layer) ?? {
          bottom: r.bottom,
          left: r.left,
          right: r.right,
          top: r.top,
        };

        sizes.set(layer, placeSticky(layer, extent).width);
        continue;
      }

      if (layer.kind === "scroller") {
        placeScroller(layer);
      }

      const band = bandFor(layer);

      layer.bandTop = band.top;
      layer.bandHeight = band.height;
      layer.bandLeft = 0;

      sizes.set(
        layer,
        layer.kind === "scroller" && layer.source
          ? layer.source.clientWidth
          : width
      );
    }

    const byLayer = new Map<Layer, Item[]>();

    for (const layer of layers.values()) {
      if (!layer.dirty || !sizes.has(layer)) {
        continue;
      }

      const o = origin(layer);

      layer.surface.toViewportX = o.x + layer.bandLeft;
      layer.surface.toViewportY = o.y + layer.bandTop;
      byLayer.set(layer, []);
    }

    for (const { group, layer } of placed) {
      const list = byLayer.get(layer);

      if (!list) {
        continue;
      }

      const r = rects.get(group.el) as DOMRect;

      if (r.width === 0 && r.height === 0) {
        continue;
      }

      const x = r.left - layer.surface.toViewportX;
      const y = r.top - layer.surface.toViewportY;

      if (y + r.height < -LABEL_H || y > layer.bandHeight + LABEL_H) {
        continue;
      }

      list.push({
        box: { h: r.height, w: r.width, x, y },
        group,
        radius: radiusOf(group.el, r.width, r.height),
      });
    }

    const hoverSet = new Set(hovered);
    let visibleCount = 0;

    for (const [layer, list] of byLayer) {
      for (const item of list) {
        const vy = item.box.y + layer.surface.toViewportY;

        if (vy + item.box.h > 0 && vy < innerHeight) {
          visibleCount++;
        }
      }
    }

    const dense = visibleCount > DENSE;

    for (const [layer, items] of byLayer) {
      const signature = `${dense}|${layer.bandTop}|${layer.bandLeft}|${items.map((i) => `${i.box.x | 0},${i.box.y | 0},${i.box.w | 0},${i.box.h | 0},${i.group.tier},${i.group.active},${hoverSet.has(i.group.el)},${i.group.text}`).join(";")}`;

      layer.dirty = false;
      layer.items = items;

      if (signature === layer.signature && animating) {
        continue;
      }

      layer.signature = signature;
      const w = sizes.get(layer) as number;

      if (layer.kind === "sticky") {
        layer.surface.canvas.style.left = `${layer.bandLeft}px`;
        layer.surface.canvas.style.top = `${layer.bandTop}px`;
      } else {
        layer.surface.canvas.style.left = "0px";
        layer.surface.canvas.style.top = `${layer.bandTop}px`;
      }

      sizeSurface(layer.surface, w, layer.bandHeight);
      paint(layer.surface, items, dense, hoverSet);

      if (layer.kind === "loose" && !scrollTimer) {
        layer.clip.style.visibility = "";
      }

      if (layer.kind === "scroller" && !HAS_TIMELINE && !scrollTimer) {
        layer.clip.style.visibility = "";
      }
    }

    if (animating) {
      frame = requestAnimationFrame(draw);
    }
  };

  const request = () => {
    if (!frame) {
      frame = requestAnimationFrame(draw);
    }
  };

  const redrawAll = () => {
    for (const layer of layers.values()) {
      layer.dirty = true;
    }

    request();
  };

  const follow = () => {
    animationUntil = performance.now() + 600;
    redrawAll();
  };

  const setShown = (groups: Shown[]) => {
    const next = new Set(groups.map((g) => g.el));

    for (const group of shown) {
      if (!next.has(group.el)) io.unobserve(group.el);
    }

    const before = new Set(shown.map((g) => g.el));

    for (const el of next) {
      if (!before.has(el)) io.observe(el);
    }

    visible = new Set([...visible].filter((el) => next.has(el)));
    shown = groups;
    redrawAll();
  };

  const setHover = (els: Element[]) => {
    hovered = els;
    redrawAll();
  };

  const moved = (layer: Layer) => {
    for (const { group, box } of layer.items) {
      const r = group.el.getBoundingClientRect();

      if (
        Math.abs(r.top - layer.surface.toViewportY - box.y) > 0.5 ||
        Math.abs(r.left - layer.surface.toViewportX - box.x) > 0.5
      ) {
        return true;
      }
    }

    return false;
  };

  const settleScroll = () => {
    scrollTimer = 0;

    for (const layer of layers.values()) {
      if (layer.kind === "loose" && layer.clip.style.visibility === "hidden") {
        layer.dirty = true;
      }

      if (layer.kind === "sticky" && moved(layer)) {
        layer.dirty = true;
      }

      if (!HAS_TIMELINE && layer.kind === "scroller") {
        layer.dirty = true;
      }
    }

    request();
  };

  const onScroll = (event: Event) => {
    const target =
      event.target === document ? scroller : (event.target as Element);

    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(settleScroll, SCROLL_IDLE);
    const loose = layers.get("loose");

    if (loose && loose.clip.style.visibility !== "hidden" && moved(loose)) {
      loose.clip.style.visibility = "hidden";
    }

    if (target === scroller) {
      for (const layer of layers.values()) {
        if (
          (layer.kind === "page" || layer.kind === "raised") &&
          !covers(layer)
        ) {
          layer.dirty = true;
          request();
        }
      }

      return;
    }

    const layer = layers.get(target);

    if (!layer) {
      if (shown.some((g) => target.contains(g.el))) {
        structural = true;
        request();
      }

      return;
    }

    syncKeyframes(layer);

    if (!HAS_TIMELINE) {
      layer.clip.style.visibility = "hidden";

      return;
    }

    if (!covers(layer)) {
      layer.dirty = true;
      request();
    }
  };

  const onResize = () => {
    structural = true;
    request();
  };

  const watchDpr = () => {
    dprQuery?.removeEventListener("change", onDpr);
    dprQuery = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    dprQuery.addEventListener("change", onDpr);
  };

  const onDpr = () => {
    watchDpr();
    onResize();
  };

  const mutation = new MutationObserver((records) => {
    for (const record of records) {
      const { target } = record;

      if (target === panelHost || panelHost.contains(target)) {
        continue;
      }

      if (target instanceof Element && target.localName.startsWith("virka")) {
        continue;
      }

      if (
        record.type === "childList" ||
        record.attributeName === "class" ||
        record.attributeName === "style"
      ) {
        structural = true;
      }
    }

    follow();
  });

  mutation.observe(document.documentElement, {
    attributeFilter: ["class", "style", "hidden", "open", "popover"],
    attributes: true,
    childList: true,
    subtree: true,
  });

  let observedBody = document.body;
  const bodySize = new ResizeObserver(() => {
    structural = true;
    request();
  });

  bodySize.observe(observedBody);

  const rebindBody = () => {
    if (document.body === observedBody) {
      return;
    }

    bodySize.disconnect();
    observedBody = document.body;
    bodySize.observe(observedBody);
  };

  document.addEventListener("scroll", onScroll, {
    capture: true,
    passive: true,
  });

  window.addEventListener("resize", onResize);
  document.addEventListener("transitionrun", follow, true);
  document.addEventListener("animationstart", follow, true);
  document.addEventListener("transitionend", follow, true);
  document.addEventListener("toggle", follow, true);
  watchDpr();
  const bodyTimer = window.setInterval(rebindBody, 2000);

  const destroy = () => {
    io.disconnect();
    mutation.disconnect();
    bodySize.disconnect();
    cancelAnimationFrame(frame);
    window.clearTimeout(scrollTimer);
    window.clearInterval(bodyTimer);
    document.removeEventListener("scroll", onScroll, true);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("transitionrun", follow, true);
    document.removeEventListener("animationstart", follow, true);
    document.removeEventListener("transitionend", follow, true);
    document.removeEventListener("toggle", follow, true);
    dprQuery?.removeEventListener("change", onDpr);

    for (const layer of [...layers.values()]) {
      dropLayer(layer);
    }

    for (const host of hosts.values()) {
      host.el.remove();
    }

    topRoot.remove();
  };

  const pick = (x: number, y: number): Element | null => {
    let best: Element | null = null;
    let area = Number.POSITIVE_INFINITY;

    for (const layer of layers.values()) {
      for (const { group, box } of layer.items) {
        const left = box.x + layer.surface.toViewportX;
        const top = box.y + layer.surface.toViewportY;

        if (
          x < left - 3 ||
          x > left + box.w + 3 ||
          y < top - 3 ||
          y > top + box.h + 3
        ) {
          continue;
        }

        const a = box.w * box.h;

        if (a < area) {
          area = a;
          best = group.el;
        }
      }
    }

    return best;
  };

  const layerKind = (el: Element) => layerFor(el).kind;

  return { destroy, layerKind, pick, request: redrawAll, setHover, setShown };
};

export type { Overlay, Shown };
export { createOverlay };
