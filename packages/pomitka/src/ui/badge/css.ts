import { OUTLINE } from "../kit/css";
import {
  BADGE,
  BADGE_EDGE,
  BASE,
  EASE,
  FAST,
  PRESS_SCALE,
  QUICK,
  SLOT,
  SLOT_EDGE,
} from "../metrics";
import { CORNERS, sideOf } from "../shell/corner";
import { TIER, TIERS } from "../tiers";

const BADGE_RADIUS = 8.75;
const SLOT_RADIUS = 12.75;
const SLOT_LINE = 1.5;
const PILL = 18;
const PILL_LEADING = 12;
const PILL_AT = { x: 1.59, y: -7.41 } as const;
const PILL_PAD = 5;
const LONGEST = 6;
const COUNT_REACH = { x: 3, y: 4 } as const;

const REST =
  "0 16px 8px -4px var(--color-shadow-soft),0 8px 4px -2px var(--color-shadow-soft),0 4px 2px -1px var(--color-shadow),0 1px 2px -0.5px var(--color-shade-12)";
const REST_DARK =
  "0 16px 8px -4px var(--color-shadow-soft),0 8px 4px -2px var(--color-shadow-soft),0 4px 2px -1px var(--color-shadow)";
const LIFTED =
  "0 24px 24px -12px var(--color-shade-16),0 12px 12px -6px var(--color-shade-10),0 4px 4px -2px var(--color-shade-8)";

const PLACES = CORNERS.map((corner) => {
  const { x, y } = sideOf(corner);

  return `.ui[data-corner="${corner}"] .b-badge{${x}:${BADGE_EDGE}px;${y}:${BADGE_EDGE}px}.b-slot[data-corner="${corner}"]{${x}:${SLOT_EDGE}px;${y}:${SLOT_EDGE}px}`;
}).join("");

const SIZES = Array.from(
  { length: LONGEST },
  (_, index) => `.b-pill[data-size="${index + 1}"]{--b-size:${index + 1}}`
).join("");

const TINTS = TIERS.map(
  (tier) =>
    `.b-pill[data-tier="${tier}"]{--b-fill:var(${TIER[tier].color});--b-ink:var(${TIER[tier].ink})}`
).join("");

const badgeCss = (): string => `
.b-badge{position:absolute;width:${BADGE}px;height:${BADGE}px;display:flex;align-items:center;justify-content:center;border-radius:${BADGE_RADIUS}px;isolation:isolate;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.b-badge::before,.b-badge::after{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none}
.b-badge::before{box-shadow:${REST}}
.ui[data-theme="dark"] .b-badge::before{box-shadow:${REST_DARK}}
.b-badge::after{box-shadow:${LIFTED};opacity:0}
.b-root[data-lifted] .b-badge{cursor:grabbing}
.b-root[data-lifted] .b-badge::before{opacity:0}
.b-root[data-lifted] .b-badge::after{opacity:1}
.b-logo{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0;border-radius:inherit;cursor:pointer}
.b-logo::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:${OUTLINE};pointer-events:none}
.b-mark{display:block;flex:none;transition:fill ${FAST}ms ${EASE}}
.ui .b-badge{background:var(--color-bg);transition:scale ${QUICK}ms ${EASE}}
.b-mark{fill:var(--color-brand)}
.b-badge:has(>.b-logo[data-pressed]){scale:${PRESS_SCALE}}
.b-count{position:relative;z-index:1;display:flex;padding:0;border-radius:${PILL / 2}px;cursor:pointer}
.b-count::before{content:"";position:absolute;inset:-${COUNT_REACH.y}px -${COUNT_REACH.x}px;border-radius:${PILL / 2 + COUNT_REACH.y}px}
.b-count>.b-pill{transition:scale ${QUICK}ms ${EASE}}
.b-count[data-pressed]>.b-pill{scale:${PRESS_SCALE}}
.b-anchor{position:absolute;left:${PILL_AT.x}px;top:${PILL_AT.y}px;width:0;height:${PILL}px;display:flex;justify-content:center}
.b-pill{position:relative;flex:none;display:flex;align-items:center;justify-content:center;height:${PILL}px;min-width:${PILL}px;padding:0 ${PILL_PAD}px;border-radius:${PILL / 2}px;overflow:clip;background:var(--b-fill);color:var(--b-ink);box-shadow:${OUTLINE};font-family:var(--font-mono);font-size:var(--text-11);line-height:${PILL_LEADING}px;font-weight:var(--font-weight-medium);letter-spacing:var(--tracking-0);font-feature-settings:"tnum";white-space:pre}
.ui[data-corner$="left"] .b-pill{translate:max(0px,calc(50% - ${BADGE_EDGE + PILL_AT.x}px))}
${SIZES}
@supports (width:round(up,1px,1px)){.b-anchor{left:round(${PILL_AT.x}px,var(--dp));top:round(${PILL_AT.y}px,var(--dp));height:round(up,${PILL}px,var(--dp))}.b-pill{box-sizing:border-box;height:round(up,${PILL}px,var(--dp));width:round(up,max(${PILL}px,calc(var(--b-size,1) * 1ch + ${PILL_PAD * 2}px)),calc(var(--dp) * 2))}.ui[data-corner$="left"] .b-pill{translate:round(max(0px,calc(50% - ${BADGE_EDGE + PILL_AT.x}px)),var(--dp))}}
${TINTS}
.b-digit{display:block}
.b-digit[data-leaving]{position:absolute}
.b-slots{opacity:0;visibility:hidden;transition:opacity ${FAST}ms ${EASE},visibility 0s linear ${FAST}ms}
.b-root[data-lifted] .b-slots{opacity:1;visibility:visible;transition:opacity ${FAST}ms ${EASE}}
.b-slot{position:absolute;width:${SLOT}px;height:${SLOT}px;border-radius:${SLOT_RADIUS}px;background:var(--color-shade-2)}
.b-dash{position:absolute;left:0;top:0;display:block}
.b-dash>rect{fill:none;stroke:var(--color-border);stroke-width:${SLOT_LINE}px;stroke-linecap:round}
.b-slot[data-lit]{background:var(--color-shade-4);box-shadow:inset 0 0 0 ${SLOT_LINE}px var(--color-border-strong)}
.b-slot[data-lit]>.b-dash{display:none}
${PLACES}
@media (hover:hover){.b-logo:hover>.b-mark{fill:var(--color-fg-body)}.b-count:hover>.b-pill{background-image:linear-gradient(var(--color-shade-12),var(--color-shade-12))}}
@media (prefers-reduced-motion:reduce){.b-badge:has(>.b-logo[data-pressed]),.b-count[data-pressed]>.b-pill{scale:1}}
@media (prefers-reduced-motion:no-preference){.b-badge::before,.b-badge::after{transition:opacity ${BASE}ms ${EASE}}.b-pill{transition:background-color ${BASE}ms ${EASE}}}
@media (prefers-reduced-motion:reduce){.b-badge::before,.b-badge::after{transition:opacity ${FAST}ms ${EASE}}.b-pill{transition:background-color ${FAST}ms ${EASE}}}
@media (forced-colors:active){
  .ui .b-badge{outline:1px solid CanvasText}
  .ui .b-badge{background:Canvas}
  .b-mark{fill:CanvasText}
  .b-pill{forced-color-adjust:none;background:CanvasText;color:Canvas}
  .b-dash>rect{stroke:CanvasText}
  .b-slot[data-lit]{outline:${SLOT_LINE}px solid Highlight;outline-offset:-${SLOT_LINE}px}
}
`;

export { SLOT_LINE, SLOT_RADIUS, badgeCss };
