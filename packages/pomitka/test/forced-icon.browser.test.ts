import { afterEach, describe, expect, it } from "vitest";

import { forcedIcon } from "../src/rules/forced-icon";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const BOX = 'width="16" height="16" viewBox="0 0 16 16"';

const PATH = "M2 2h12v12H2z";

const icon = (paint: string, extra = ""): string =>
  `<svg data-expect="forced-icon:improve" ${BOX} ${extra}><path d="${PATH}" ${paint}/></svg>`;

const quiet = (paint: string, extra = ""): string =>
  `<svg ${BOX} ${extra}><path d="${PATH}" ${paint}/></svg>`;

const FIXTURE = `
  <style>
    @media (forced-colors: active) {
      .hc-icon { fill: CanvasText; }
      .hc-path { fill: ButtonText; }
    }
  </style>
  <section id="fail">
    <button>${icon('fill="#111827"')} save</button>
    <a href="/x">${icon('fill="#000"')}</a>
    <button>${icon('stroke="rgb(17, 24, 39)" fill="none"')}</button>
    <button aria-label="close">${icon('fill="black"', 'aria-hidden="true"')}</button>
    <div role="button" tabindex="0">${icon('fill="#6B7280"')}</div>
    <button><svg data-expect="forced-icon:improve" ${BOX} fill="#333"><path d="${PATH}"/><circle cx="8" cy="8" r="2"/></svg></button>
    <button>${icon('fill="#fff"', 'class="fill-current"')}</button>
    <button>${icon('fill="oklch(0.3 0.02 260)"')}</button>
  </section>
  <section id="pass">
    <button>${quiet('fill="currentColor"')}</button>
    <button>${quiet("", 'fill="none" stroke="currentColor" stroke-width="2"')} lucide</button>
    <button class="MuiIconButton-root"><svg class="MuiSvgIcon-root" focusable="false" aria-hidden="true" ${BOX}><path d="${PATH}"/></svg></button>
    <button>${quiet("", 'fill="currentColor"')}</button>
    <p>${quiet('fill="#111827"')} not in a control</p>
    <button>${quiet('fill="#111827" style="fill: currentColor"')}</button>
    <button><svg ${BOX}><path d="${PATH}" fill="#4285F4"/><path d="${PATH}" fill="#34A853"/><path d="${PATH}" fill="#EA4335"/></svg> Sign in with Google</button>
    <button><svg ${BOX}><path d="${PATH}" fill="#111"/><path d="${PATH}" fill="currentColor"/></svg></button>
    <button><svg ${BOX}><defs><linearGradient id="g"><stop offset="0" stop-color="#f00"/></linearGradient></defs><path d="${PATH}" fill="url(#g)"/></svg></button>
    <button><svg ${BOX}><image href="data:," width="16" height="16"/><path d="${PATH}" fill="#000"/></svg></button>
    <button><svg ${BOX}><use href="#sprite-icon"/></svg></button>
    <button>${quiet('fill="none"')}</button>
    <button>${quiet('fill="transparent"')}</button>
    <button>${quiet('fill="CanvasText"')}</button>
    <button>${quiet('fill="#000"', 'style="forced-color-adjust: none"')}</button>
    <button style="forced-color-adjust: none">${quiet('fill="#000"')}</button>
    <button class="hc">${quiet('fill="#000"', 'class="hc-icon"')}</button>
    <button>${quiet('fill="#000" class="hc-path"')}</button>
    <a href="/big"><svg width="200" height="120" viewBox="0 0 200 120"><rect width="200" height="120" fill="#123456"/></svg></a>
    <button>${quiet('fill="#000"', 'style="display: none"')}</button>
    <button><img alt="" width="16" height="16" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E"></button>
  </section>
`;

const RULES = [forcedIcon];

const SUPPORTED = CSS.supports("forced-color-adjust", "none");

const expectedNone = (): void => {
  for (const el of document.querySelectorAll("[data-expect]")) {
    if (el instanceof HTMLElement || el instanceof SVGElement) {
      delete el.dataset.expect;
    }
  }
};

describe("forced-icon", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags one-colour icons fixed in the svg inside controls", async () => {
    document.body.innerHTML = FIXTURE;

    if (!SUPPORTED) {
      expectedNone();
    }

    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("runs at aaa too", async () => {
    document.body.innerHTML = FIXTURE;

    if (!SUPPORTED) {
      expectedNone();
    }

    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });

  it.runIf(SUPPORTED)("reports the fixed colour", async () => {
    document.body.innerHTML = `<section><button>${icon('fill="#111827"')}</button></section>`;
    engine = await audit("aa", RULES);

    expect(
      [...engine.issues.values()].map((issue) => issue.data)
    ).toStrictEqual([{ color: "#111827", paint: "fill" }]);
  });
});
