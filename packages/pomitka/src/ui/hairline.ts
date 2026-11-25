import { h } from "./dom";

type Hairline = {
  destroy: () => void;
  pixel: () => number;
  snap: (value: number) => number;
};

const UNITS = 64;
const EPSILON = 1e-6;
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
  const zoom = innerWidth > 0 ? outerWidth / innerWidth : 1;
  const ratio = [devicePixelRatio, devicePixelRatio * zoom].find(
    (candidate) => candidate > low && candidate <= high
  );

  if (ratio !== undefined) {
    return 1 / ratio;
  }

  return snapped >= 1 && devicePixelRatio > 1 ? 1 / devicePixelRatio : snapped;
};

const declarations = (pixel: number): string =>
  `.ui{--dp:${pixel}px;--hairline:${pixel}px}`;

const createHairline = (shadow: ShadowRoot, onChange: () => void): Hairline => {
  const probe = h("div", { "aria-hidden": "true" });
  let sheet: CSSStyleSheet | null = null;
  let style: HTMLStyleElement | null = null;
  let query: MediaQueryList | null = null;
  let current = 0;
  let frame = 0;
  let live = true;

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

  const run = (): void => {
    frame = 0;

    if (live && measure()) {
      onChange();
    }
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

  measure();
  onResolution();
  sizes.observe(shadow.host);

  const pixel = (): number => (current > 0 ? current : fallback());

  const snap = (value: number): number => {
    const unit = pixel();

    return Math.round(value / unit) * unit;
  };

  const destroy = (): void => {
    live = false;
    cancelAnimationFrame(frame);
    frame = 0;
    sizes.disconnect();
    query?.removeEventListener("change", onResolution);
    query = null;
    probe.remove();
    style?.remove();

    if (sheet) {
      const own = sheet;

      shadow.adoptedStyleSheets = shadow.adoptedStyleSheets.filter(
        (item) => item !== own
      );
    }
  };

  return { destroy, pixel, snap };
};

export { createHairline, declarations };
