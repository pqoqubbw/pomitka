import { DOC } from "../core/doc";
import { removeNode } from "../core/dom";
import { NATIVE_PROMISE } from "../core/native";
import { WIN } from "../core/win";
import { h } from "./dom";

type Written = {
  readonly property: string;
  readonly previous: string;
  readonly value: string;
};

type Shifted = { readonly position: string | null; written: Written[] };

type Hairline = {
  destroy: () => void;
  snap: (value: number) => number;
  track: (root: ShadowRoot) => () => void;
};

const UNITS = 64;
const EPSILON = 1e-6;
const STILL = 1e-4;
const RINGED = ".k-surface, .c-btn, .k-tile";
const WATCHED: MutationObserverInit = {
  attributes: true,
  characterData: true,
  childList: true,
  subtree: true,
};
const PROBE_CSS =
  "position:absolute;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;border:0 solid transparent;border-top-width:0.01px";

const pixels = (value: string): number => {
  const parsed = Number(value.replace("px", ""));

  return Number.isFinite(parsed) ? parsed : 0;
};

const fallback = (): number => 1 / (devicePixelRatio || 1);

const pixelOf = (snapped: number): number => {
  if (snapped <= 0) {
    return fallback();
  }

  const units = Math.max(1, Math.round(snapped * UNITS));
  const low = UNITS / (units + 1) - EPSILON;
  const high = UNITS / units + EPSILON;
  const zoom = WIN.innerWidth > 0 ? outerWidth / WIN.innerWidth : 1;
  const ratio = [devicePixelRatio, devicePixelRatio * zoom].find(
    (candidate) => candidate > low && candidate <= high
  );

  if (ratio !== undefined) {
    return 1 / ratio;
  }

  return snapped >= 1 && devicePixelRatio > 1 ? 1 / devicePixelRatio : snapped;
};

const gridOf = (pixel: number): number =>
  Math.ceil(pixel * UNITS - EPSILON) / UNITS;

const declarations = (pixel: number): string =>
  `.ui{--dp:${pixel}px;--hairline:${gridOf(pixel)}px}`;

const write = (
  node: HTMLElement,
  record: Shifted,
  property: string,
  value: number
): void => {
  const previous = node.style.getPropertyValue(property);

  node.style.setProperty(property, `${value}px`);

  record.written.push({
    previous,
    property,
    value: node.style.getPropertyValue(property),
  });
};

const createHairline = (shadow: ShadowRoot, onChange: () => void): Hairline => {
  const probe = h("div", { "aria-hidden": "true" });
  let sheet: CSSStyleSheet | null = null;
  let style: HTMLStyleElement | null = null;
  let query: MediaQueryList | null = null;
  let current = 0;
  let frame = 0;
  let aligning = 0;
  let live = true;
  const shifted = new Map<HTMLElement, Shifted>();
  const roots = new Set<ShadowRoot>([shadow]);

  probe.style.cssText = PROBE_CSS;
  shadow.append(probe);

  try {
    sheet = new CSSStyleSheet();
    shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, sheet];
  } catch {
    sheet = null;
    style = h("style");
    shadow.append(style);
  }

  const measure = (): boolean => {
    const pixel = pixelOf(pixels(getComputedStyle(probe).borderTopWidth));

    if (pixel === current) {
      return false;
    }

    current = pixel;

    const css = declarations(pixel);

    if (sheet) {
      sheet.replaceSync(css);
    } else if (style) {
      style.textContent = css;
    }

    return true;
  };

  const restore = (): void => {
    for (const [node, record] of shifted) {
      for (const { previous, property, value } of record.written) {
        if (node.style.getPropertyValue(property) === value) {
          node.style.setProperty(property, previous);
        }
      }

      if (record.position !== null && node.style.position === "relative") {
        node.style.position = record.position;
      }
    }

    shifted.clear();
  };

  const later = { align: (): void => undefined };

  const requestAlign = (): void => {
    if (live && aligning === 0) {
      aligning = requestAnimationFrame(() => {
        later.align();
      });
    }
  };

  const align = (): void => {
    aligning = 0;

    if (!live) {
      return;
    }

    const clock = DOC.timeline(document);
    const running = [...roots]
      .flatMap((root) => root.getAnimations())
      .filter(
        (animation) =>
          animation.playState === "running" && animation.timeline === clock
      );

    if (running.length > 0) {
      void NATIVE_PROMISE.all(
        running.map(async (animation) => await animation.finished)
      )
        .catch(() => null)
        .then(requestAlign);

      return;
    }

    restore();

    const unit = current > 0 ? current : fallback();
    const nodes = [...roots].flatMap((root) => [
      ...root.querySelectorAll<HTMLElement>(RINGED),
    ]);
    const reads = nodes.map((node) => {
      const css = getComputedStyle(node);

      return {
        css: {
          left: pixels(css.left),
          marginLeft: pixels(css.marginLeft),
          marginTop: pixels(css.marginTop),
          position: css.position,
          top: pixels(css.top),
        },
        node,
        rect: node.getBoundingClientRect(),
      };
    });
    const shifts = new Map<Element, readonly [number, number]>();

    for (const { css, node, rect } of reads) {
      let owner = node.parentElement;

      while (owner !== null && !shifts.has(owner)) {
        owner = owner.parentElement;
      }

      const [baseX, baseY] = (owner && shifts.get(owner)) ?? [0, 0];

      if (rect.width === 0 && rect.height === 0) {
        shifts.set(node, [baseX, baseY]);
        continue;
      }

      const x = rect.left + baseX;
      const y = rect.top + baseY;
      const dx = Math.round(x / unit) * unit - x;
      const dy = Math.round(y / unit) * unit - y;

      shifts.set(node, [baseX + dx, baseY + dy]);

      if (Math.abs(dx) <= STILL && Math.abs(dy) <= STILL) {
        continue;
      }

      const fixed = css.position === "absolute" || css.position === "fixed";
      const record: Shifted = {
        position: css.position === "static" ? node.style.position : null,
        written: [],
      };

      if (fixed) {
        write(node, record, "margin-left", css.marginLeft + dx);
        write(node, record, "margin-top", css.marginTop + dy);
      } else {
        if (record.position !== null) {
          node.style.position = "relative";
        }

        write(
          node,
          record,
          "left",
          (record.position === null ? css.left : 0) + dx
        );

        write(
          node,
          record,
          "top",
          (record.position === null ? css.top : 0) + dy
        );
      }

      shifted.set(node, record);
    }
  };

  later.align = align;

  const run = (): void => {
    frame = 0;

    if (live && measure()) {
      onChange();
    }

    requestAlign();
  };

  const request = (): void => {
    if (live && frame === 0) {
      frame = requestAnimationFrame(run);
    }
  };

  const onResolution = (): void => {
    query?.removeEventListener("change", onResolution);
    query = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    query.addEventListener("change", onResolution);
    request();
  };

  const sizes = new ResizeObserver(request);
  const changes = new MutationObserver((records) => {
    if (records.some((record) => record.attributeName !== "style")) {
      requestAlign();
    }
  });

  measure();
  onResolution();
  sizes.observe(shadow.host);

  changes.observe(shadow, WATCHED);

  const pixel = (): number => (current > 0 ? current : fallback());

  const snap = (value: number): number => {
    const unit = pixel();

    return Math.round(value / unit) * unit;
  };

  const destroy = (): void => {
    live = false;
    cancelAnimationFrame(frame);
    cancelAnimationFrame(aligning);
    frame = 0;
    aligning = 0;
    sizes.disconnect();
    changes.disconnect();
    restore();
    query?.removeEventListener("change", onResolution);
    query = null;
    removeNode(probe);
    removeNode(style);

    if (sheet) {
      const own = sheet;

      shadow.adoptedStyleSheets = shadow.adoptedStyleSheets.filter(
        (item) => item !== own
      );
    }
  };

  const track = (root: ShadowRoot): (() => void) => {
    roots.add(root);
    changes.observe(root, WATCHED);
    requestAlign();

    return () => {
      roots.delete(root);
    };
  };

  return { destroy, snap, track };
};

export { createHairline, declarations };
