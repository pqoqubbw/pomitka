import {
  BADGE,
  BADGE_EDGE,
  BASE,
  EASE,
  FAST,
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

const REST =
  "0 16px 8px -4px var(--color-shadow-soft),0 8px 4px -2px var(--color-shadow-soft),0 4px 2px -1px var(--color-shadow),0 1px 2px -0.5px var(--color-shadow-near)";
const REST_DARK =
  "0 16px 8px -4px var(--color-shadow-soft),0 8px 4px -2px var(--color-shadow-soft),0 4px 2px -1px var(--color-shadow)";
const LIFTED =
  "0 24px 24px -12px var(--color-shadow-drag),0 12px 12px -6px var(--color-shadow-lift),0 4px 4px -2px var(--color-shadow-mid)";

const PLACES = CORNERS.map((corner) => {
  const { x, y } = sideOf(corner);

  return `.ui[data-corner="${corner}"] .b-badge{${x}:${BADGE_EDGE}px;${y}:${BADGE_EDGE}px}.b-slot[data-corner="${corner}"]{${x}:${SLOT_EDGE}px;${y}:${SLOT_EDGE}px}`;
}).join("");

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
.b-mark{display:block;flex:none}
.ui .b-badge{background:var(--color-bg)}
.b-mark{fill:var(--color-brand)}
.b-anchor{position:absolute;left:${PILL_AT.x}px;top:${PILL_AT.y}px;width:0;height:${PILL}px;display:flex;justify-content:center}
.b-pill{position:relative;flex:none;display:flex;align-items:center;justify-content:center;height:${PILL}px;min-width:${PILL}px;padding:0 5px;border-radius:${PILL / 2}px;overflow:clip;background:var(--b-fill);color:var(--b-ink);box-shadow:inset 0 0 0 1px var(--color-counter-outline);font-family:var(--font-mono);font-size:var(--text-11);line-height:${PILL_LEADING}px;font-weight:var(--font-weight-medium);letter-spacing:var(--tracking-0);font-feature-settings:"tnum";white-space:pre}
.ui[data-corner$="left"] .b-pill{translate:max(0px,calc(50% - ${BADGE_EDGE + PILL_AT.x}px))}
${TINTS}
.b-digit{display:block}
.b-digit[data-leaving]{position:absolute}
.b-slots{opacity:0;visibility:hidden;transition:opacity ${FAST}ms ${EASE},visibility 0s linear ${FAST}ms}
.b-root[data-lifted] .b-slots{opacity:1;visibility:visible;transition:opacity ${FAST}ms ${EASE}}
.b-slot{position:absolute;width:${SLOT}px;height:${SLOT}px;border-radius:${SLOT_RADIUS}px;background:var(--color-mock-fill)}
.b-dash{position:absolute;left:0;top:0;display:block}
.b-dash>rect{fill:none;stroke:var(--color-border);stroke-width:${SLOT_LINE}px;stroke-linecap:round}
.b-slot[data-lit]{background:var(--color-mock-fill-strong);box-shadow:inset 0 0 0 ${SLOT_LINE}px var(--color-border-strong)}
.b-slot[data-lit]>.b-dash{display:none}
${PLACES}
@media (prefers-reduced-motion:no-preference){.b-badge::before,.b-badge::after{transition:opacity ${BASE}ms ${EASE}}.b-pill{transition:background-color ${BASE}ms ${EASE}}}
@media (prefers-reduced-motion:reduce){.b-badge::before,.b-badge::after{transition:opacity ${FAST}ms ${EASE}}.b-pill{transition:background-color ${FAST}ms ${EASE}}}
@media (forced-colors:active){
  .ui .b-badge:not(:focus-visible){outline:1px solid CanvasText}
  .ui .b-badge{background:Canvas}
  .b-mark{fill:CanvasText}
  .b-pill{forced-color-adjust:none;background:CanvasText;color:Canvas}
  .b-dash>rect{stroke:CanvasText}
  .b-slot[data-lit]{outline:${SLOT_LINE}px solid Highlight;outline-offset:-${SLOT_LINE}px}
}
`;

export { SLOT_LINE, SLOT_RADIUS, badgeCss };
