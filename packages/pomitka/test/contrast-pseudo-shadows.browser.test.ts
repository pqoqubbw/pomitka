import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import { audit } from "./helpers";
import { settle } from "./settle";

type Row = {
  color?: string;
  css: string;
  html?: string;
  name: string;
  tier: "pass" | "review";
};

const PHASES = [1, 50, 90];

const LONG =
  "The quick brown fox jumps over the lazy dog and runs away from the cat";

const DOT = "width: 10px; height: 10px; border-radius: 50%;";

const GREEN = `${DOT} background: #22c55e;`;

const HOST = `<span id="ID">Recording</span>`;

const PARAGRAPH = `<p id="ID" style="width: 200px">${LONG}</p>`;

const BESIDE = `<span style="display: inline-flex; gap: 8px; align-items: center"><i class="ID"></i><b id="ID" style="font-weight: 400">Recording</b></span>`;

const FLOW = `#ID { display: inline-flex; gap: 8px; align-items: center; } #ID::before { content: "";`;

const PLACED = `#ID { position: relative; padding-left: 18px; } #ID::before { content: ""; position: absolute; left: 0; top: 5px;`;

const INLINE = `#ID::before { content: ""; display: inline-block; margin-right: 8px;`;

const frames = (from: string, to: string): string =>
  `@keyframes ID { 0% { box-shadow: ${from}; } 70%, 100% { box-shadow: ${to}; } }`;

const RING = frames(
  "0 0 0 0 rgba(0, 0, 0, 0.7)",
  "0 0 0 14px rgba(0, 0, 0, 0)"
);

const BLUE = frames(
  "0 0 0 0 oklch(45% 0.3 264 / 0.8)",
  "0 0 0 14px oklch(45% 0.3 264 / 0)"
);

const LIME = frames(
  "0 0 0 0 oklch(72.3% 0.219 149.579 / 0.7)",
  "0 0 0 14px oklch(72.3% 0.219 149.579 / 0)"
);

const SCALED = `@keyframes ID { 0%, 100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(0, 0, 0, 0.7); } 70% { transform: scale(1); box-shadow: 0 0 0 14px rgba(0, 0, 0, 0); } }`;

const INSET = `@keyframes ID { 0%, 100% { box-shadow: inset 0 0 0 0 #888; } 50% { box-shadow: inset 0 0 0 40px #888; } }`;

const BEAT = "0%, 30% { opacity: 0; } 65% { opacity: 1; } 100% { opacity: 0; }";

const CALL = `<div style="height: 60px"></div><div class="ID" style="position: relative; width: 60px; height: 60px; margin: 0 auto; border-radius: 50%; background: #ddd"></div><p id="ID" style="margin: 12px 0 60px; text-align: center">Calling Anna</p>`;

const RIPPLE = `.ID::after { content: ""; position: absolute; inset: 0; border-radius: 50%; box-shadow: 0 0 0 2px #7c3aed; ANIM }`;

const PULSES: readonly Row[] = [
  {
    css: `@keyframes ID { to { transform: rotate(360deg); } } .ID { position: relative; width: 20px; height: 20px; } .ID::after { content: ""; position: absolute; inset: 0; border-radius: 50%; box-shadow: 0 -12px 0 -2px #000; ANIM }`,
    html: BESIDE,
    name: "spin",
    tier: "review",
  },
  {
    css: `@keyframes ID { 0% { rotate: 0deg; } 100% { rotate: 360deg; } } .ID { position: relative; width: 20px; height: 20px; } .ID::after { content: ""; position: absolute; inset: 0; border-radius: 50%; box-shadow: 0 -12px 0 -2px #000; ANIM }`,
    html: BESIDE,
    name: "spin-property",
    tier: "review",
  },
  {
    css: `@keyframes ID { to { transform: scale(1.5); } } .ID { position: relative; width: 60px; height: 60px; } .ID::after { content: ""; position: absolute; inset: 0; box-shadow: 0 0 0 2px #000; ANIM animation-timing-function: cubic-bezier(0.34, 1.9, 0.64, 1); }`,
    html: `<div class="ID"></div><div id="ID" style="margin-top: 18px">Loading</div>`,
    name: "springs-past-its-end",
    tier: "review",
  },
  {
    css: `@keyframes ID { 0% { transform: scale(1); opacity: 1; } 100% { transform: scale(5); opacity: 0; } } ${RIPPLE}`,
    html: CALL,
    name: "ripple-over",
    tier: "review",
  },
  {
    css: `@keyframes ID { to { transform: scale(1.3); opacity: 0; } } ${RIPPLE}`,
    html: CALL,
    name: "ripple-short",
    tier: "pass",
  },
  {
    css: `@keyframes ID { 0%, 49% { visibility: visible; } 50%, 100% { visibility: hidden; } } .ID { position: relative; ${DOT} } .ID::after { content: ""; position: absolute; inset: 0; box-shadow: 0 0 0 14px #000; ANIM }`,
    html: BESIDE,
    name: "blink",
    tier: "review",
  },
  {
    css: `@keyframes ID { ${BEAT} } .ID { padding: 12px 24px; background: #7c3aed; color: #fff; position: relative; width: 120px; } .ID::after { content: ""; position: absolute; inset: 0; box-shadow: 0 0 24px 4px #7c3aed; ANIM }`,
    html: `<div class="ID">Start</div><div id="ID" style="margin-top: 8px">No card required</div>`,
    name: "beat",
    tier: "review",
  },
  {
    css: `@keyframes ID { ${BEAT} } ${FLOW} ${DOT} box-shadow: 0 0 0 12px #000; ANIM }`,
    name: "beat-own",
    tier: "review",
  },
  {
    css: `@keyframes ID { 0% { inset: 0; opacity: 0.8; } 100% { inset: -16px; opacity: 0; } } .ID { padding: 12px 24px; background: #7c3aed; color: #fff; position: relative; width: 120px; } .ID::after { content: ""; position: absolute; inset: 0; box-shadow: 0 0 0 3px #7c3aed; ANIM }`,
    html: `<div class="ID">Start</div><div id="ID" style="margin-top: 8px">No card required</div>`,
    name: "growing-inset",
    tier: "review",
  },
  {
    css: `@keyframes ID { 0% { scale: 1; box-shadow: 0 0 0 1px #000; } 100% { scale: 4; box-shadow: 0 0 0 2px #000; } } .ID { width: 10px; height: 10px; position: relative; } .ID::after { content: ""; position: absolute; inset: 0; border-radius: 50%; ANIM }`,
    html: BESIDE,
    name: "growing-scale",
    tier: "review",
  },
  {
    css: `@keyframes ID { 0% { transform: translateY(0); } 100% { transform: translateY(60px); } } .ID { position: relative; padding: 20px; } .ID::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 2px; box-shadow: 0 0 12px 4px #000; ANIM }`,
    html: `<div class="ID"><span id="ID">Scanning the document</span></div>`,
    name: "scan",
    tier: "review",
  },
  {
    css: `${frames("0 0 0 0 rgba(34, 197, 94, 0.7)", "0 0 0 6px rgba(34, 197, 94, 0)")} .ID { display: flex; gap: 8px; align-items: center; } .ID::before { content: ""; ${GREEN} ANIM }`,
    html: `<div class="ID">Server one</div><div class="ID"><span id="ID">Server two</span></div><div class="ID">Server three</div>`,
    name: "status-list",
    tier: "pass",
  },
  {
    css: `${RING} .ID { display: flex; gap: 6px; align-items: center; overflow: hidden; } .ID::before { content: ""; ${GREEN} ANIM }`,
    html: `<div class="ID">Server one</div><div id="ID">Server list</div>`,
    name: "cut-by-host",
    tier: "pass",
  },
  {
    css: `${RING} .ID { ${DOT} ANIM }`,
    html: BESIDE,
    name: "bare-dot",
    tier: "review",
  },
  {
    css: `${RING} .ID { ${GREEN} position: relative; } .ID::after { content: ""; position: absolute; inset: 0; border-radius: 50%; ANIM }`,
    html: BESIDE,
    name: "dot-after",
    tier: "review",
  },
  {
    css: `${RING} ${PLACED} ${DOT} ANIM }`,
    name: "placed-bare",
    tier: "review",
  },
  {
    css: `${SCALED} ${PLACED} ${GREEN} ANIM }`,
    name: "placed-scaled",
    tier: "review",
  },
  { css: `${RING} ${FLOW} ${DOT} ANIM }`, name: "flow-bare", tier: "review" },
  {
    css: `${RING} .ID::before { content: ""; display: inline-block; margin: 0 16px 0 4px; ${GREEN} ANIM }`,
    html: `<span id="ID">Status</span><span class="ID">Live</span>`,
    name: "text-before-dot",
    tier: "review",
  },
  {
    css: `${RING} .ID::before { content: ""; display: inline-block; margin-right: 16px; ${GREEN} ANIM }`,
    html: `<div id="ID">Status of the service</div><div class="ID">Live</div>`,
    name: "line-above-dot",
    tier: "review",
  },
  {
    css: `${RING} .ID { position: relative; border: 0; padding: 10px 20px; background: #06c; color: #fff; } .ID::before { content: ""; position: absolute; inset: 0; ANIM }`,
    html: `<button class="ID">Buy</button><div id="ID" style="margin-top: 4px">No card needed</div>`,
    name: "caption",
    tier: "review",
  },
  {
    css: `${BLUE} .ID { ${GREEN} ANIM }`,
    html: BESIDE,
    name: "wide-blue",
    tier: "review",
  },
  {
    css: `${BLUE} ${FLOW} ${GREEN} ANIM }`,
    name: "wide-blue-flow",
    tier: "review",
  },
  {
    color: "#111",
    css: `${LIME} .ID { ${GREEN} ANIM }`,
    html: BESIDE,
    name: "wide-green",
    tier: "pass",
  },
  {
    color: "#111",
    css: `${LIME} ${FLOW} ${GREEN} ANIM }`,
    name: "wide-green-flow",
    tier: "pass",
  },
  {
    css: `${frames("0 0 0 0 rgba(0, 0, 0, 0.7)", "0 0 0 calc(10px + 4px) rgba(0, 0, 0, 0)")} .ID { ${GREEN} ANIM }`,
    html: BESIDE,
    name: "sum",
    tier: "review",
  },
  {
    css: `${INSET} #ID { display: inline-block; padding: 10px; ANIM }`,
    name: "inset",
    tier: "review",
  },
  {
    css: `${INSET} #ID { display: inline-block; padding: 10px; position: relative; } #ID::before { content: ""; position: absolute; inset: 0; ANIM }`,
    name: "inset-before",
    tier: "review",
  },
  {
    css: `${RING} #ID { display: flex; flex-direction: column; gap: 24px; } #ID::before { content: ""; ${GREEN} ANIM }`,
    html: `<div id="ID">Recording</div>`,
    name: "column",
    tier: "pass",
  },
  {
    color: "#1f2937",
    css: `${frames("0 0 0 0 rgba(34, 197, 94, 0.4)", "0 0 0 14px rgba(34, 197, 94, 0)")} ${PLACED} ${GREEN} ANIM }`,
    name: "pale-ring",
    tier: "pass",
  },
];

const header = (level: number): string =>
  `.ID { position: relative; z-index: 1; padding: 30px 20px; -webkit-box-reflect: below 200px; } .ID::before, .ID::after { content: ""; position: absolute; inset: 0; } .ID::before { background: #fff; z-index: -1; } .ID::after { top: auto; height: 20px; box-shadow: 0 0 40px 20px #888; z-index: ${level}; }`;

const HEADER = `<div class="ID"><span id="ID">New looks</span></div>`;

const OVER_FILL: readonly Row[] = CSS.supports("-webkit-box-reflect", "below")
  ? [
      {
        css: header(-1),
        html: HEADER,
        name: "header-shadow-over-fill",
        tier: "review",
      },
    ]
  : [];

const STILL: readonly Row[] = [
  {
    css: header(-2),
    html: HEADER,
    name: "stand-prive-header-shadow-under-fill",
    tier: "pass",
  },
  ...OVER_FILL,
  {
    css: `@keyframes shrink { 50% { transform: scaleX(0); } } .ID { position: relative; z-index: 0; padding: 12px 24px; color: #fff; } .ID::before, .ID::after { content: ""; position: absolute; inset: 0; z-index: -1; } .ID::before { background: linear-gradient(#fff, #eee); } .ID::after { background: #123; animation: shrink 60s infinite; }`,
    html: `<span class="ID" id="ID">Get started now</span>`,
    name: "fill-that-shrinks-over-a-light-one",
    tier: "review",
  },
  {
    css: `.ID { position: relative; ${GREEN} } .ID::after { content: ""; position: absolute; inset: 0; border-radius: 50%; box-shadow: 0 0 0 14px #888; }`,
    html: BESIDE,
    name: "halo-after",
    tier: "review",
  },
  {
    css: `.ID::before { content: ""; display: inline-block; margin: 0 16px 0 4px; ${GREEN} box-shadow: 0 0 0 14px #888; }`,
    html: `<span id="ID">Status</span><span class="ID">Live</span>`,
    name: "halo-left",
    tier: "review",
  },
  {
    css: `${INLINE} ${GREEN} box-shadow: 0 0 0 14px #888; }`,
    html: PARAGRAPH,
    name: "halo-lines",
    tier: "review",
  },
  {
    css: `${INLINE} ${GREEN} box-shadow: 0 0 6px #22c55e; }`,
    html: PARAGRAPH,
    name: "glow-lines",
    tier: "pass",
  },
  {
    css: `#ID::after { content: ""; display: inline-block; margin-left: 6px; ${GREEN} box-shadow: 0 0 0 2px #16a34a; }`,
    html: PARAGRAPH,
    name: "ring-last",
    tier: "pass",
  },
  {
    css: `${INLINE} width: 16px; height: 16px; vertical-align: middle; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3); }`,
    html: `<label id="ID">${LONG}</label>`,
    name: "checkbox",
    tier: "pass",
  },
  {
    css: `#ID { height: 48px; padding: 0 14px; border: 0; background: #f3f4f6; color: #333; } ${INLINE} ${GREEN} box-shadow: 0 0 0 3px #16a34a; }`,
    html: `<button id="ID">Go live</button>`,
    name: "tall-button",
    tier: "pass",
  },
  {
    css: `#ID { display: grid; grid-template-columns: auto 1fr; gap: 10px; align-items: center; } #ID::before { content: ""; ${GREEN} box-shadow: 0 0 0 3px #16a34a; }`,
    html: `<div id="ID"><span>Online</span></div>`,
    name: "grid-row",
    tier: "pass",
  },
  {
    css: `#ID { display: grid; gap: 12px; justify-items: center; } #ID::before { content: ""; width: 40px; height: 40px; background: #eee; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4); }`,
    html: `<div id="ID">Profile</div>`,
    name: "grid-column",
    tier: "pass",
  },
  {
    css: `#ID { display: flex; flex-direction: column; gap: 12px; align-items: center; } #ID::before { content: ""; width: 40px; height: 40px; background: #eee; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4); }`,
    html: `<div id="ID">Profile</div>`,
    name: "avatar",
    tier: "pass",
  },
  {
    css: `#ID { display: inline-flex; flex-direction: row-reverse; gap: 10px; align-items: center; } #ID::before { content: ""; ${GREEN} box-shadow: 0 0 0 3px #16a34a; }`,
    name: "reversed",
    tier: "pass",
  },
  {
    css: `.ID { display: flex; gap: 8px; align-items: center; } .ID::before { content: ""; ${GREEN} box-shadow: 0 0 0 12px rgba(34, 197, 94, 0.1); }`,
    html: `<div class="ID"><span id="ID">Server is online</span></div><div class="ID">Server is online</div>`,
    name: "rows",
    tier: "pass",
  },
];

const engines: Awaited<ReturnType<typeof audit>>[] = [];

const draw = (
  { color = "#666", css, html = HOST, name }: Row,
  delay: number
): string =>
  `<style>${css.replaceAll("ANIM", `animation: ID 1000s linear -${delay}s infinite;`).replaceAll("ID", name)}</style><div style="width: 400px; padding: 30px; background: #fff; color: ${color}; font: 14px/20px Arial">${html.replaceAll("ID", name)}</div>`;

const verdictsOf = async (
  rows: readonly Row[],
  phase = 0
): Promise<string[]> => {
  document.body.innerHTML = rows.map((row) => draw(row, phase * 10)).join("");

  const engine = await audit("aa", [contrast]);

  engines.push(engine);
  await settle(engine);

  const tiers = new Map(
    [...engine.issues.values()].map(({ el, tier }) => [
      el.closest("[id]")?.id,
      tier,
    ])
  );

  return rows.map(({ name }) => `${name}:${tiers.get(name) ?? "pass"}`);
};

const wanted = (rows: readonly Row[]): string[] =>
  rows.map(({ name, tier }) => `${name}:${tier}`);

describe("contrast: shadows of pseudo-elements", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
  });

  it("weighs a pulsing shadow the same way at every moment of the pulse", async () => {
    const found: string[][] = [];

    for (const phase of PHASES) {
      found.push(await verdictsOf(PULSES, phase));
    }

    expect(found).toStrictEqual(PHASES.map(() => wanted(PULSES)));
  });

  it("weighs a still shadow by the place of its pseudo-element", async () => {
    await expect(verdictsOf(STILL)).resolves.toStrictEqual(wanted(STILL));
  });

  it.each([".on", ".on::before", ".on #box", ".on #box::before"])(
    "checks the text beside a shadow that comes and goes (%s)",
    async (selector) => {
      document.body.innerHTML = `<style>${selector} { box-shadow: 0 0 0 20px #777; } #box::before { content: ""; position: absolute; inset: 0; }</style><div style="padding: 30px; background: #fff; color: #666; font: 14px/20px Arial"><div id="card"><div id="box" style="position: relative; width: 120px; height: 40px"></div></div><p style="margin: 6px 0 0">No card required</p></div>`;

      const box = document.querySelector(
        selector.includes("#box") ? "#card" : "#box"
      );

      box?.classList.add("on");

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);
      expect(engine.issues.size).toBe(1);

      box?.classList.remove("on");
      await expect.poll(() => engine.issues.size, { timeout: 5000 }).toBe(0);

      box?.classList.add("on");
      await expect.poll(() => engine.issues.size, { timeout: 5000 }).toBe(1);
    }
  );
});
