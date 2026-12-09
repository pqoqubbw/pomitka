import { times } from "../../core/native";
import {
  BADGE,
  BADGE_EDGE,
  BASE,
  EASE,
  FAST,
  PRESS_SCALE,
  QUICK,
} from "../metrics";
import { CORNERS, sideOf } from "../shell/corner";
import { IGNORED, TIER, TIERS } from "../tiers";

const BADGE_RADIUS = 8.75;
const PILL = 18;
const PILL_LEADING = 12;
const PILL_AT = { x: 1.59, y: -7.41 } as const;
const PILL_PAD = 5;
const LONGEST = 4;
const COUNT_REACH = { x: 3, y: 4 } as const;

const REST =
  "0 1px 1px var(--color-shade-8),0 2px 4px -1px var(--color-shade-8),0 6px 12px -6px var(--color-shade-12)";
const RIM = 1;
const LIFTED =
  "0 24px 24px -12px var(--color-shade-16),0 12px 12px -6px var(--color-shade-10),0 4px 4px -2px var(--color-shade-8)";

const PLACES = CORNERS.map((corner) => {
  const { x, y } = sideOf(corner);

  return `.ui[data-corner="${corner}"] .b-badge{${x}:${BADGE_EDGE}px;${y}:${BADGE_EDGE}px}`;
}).join("");

const SIZES = times(
  LONGEST,
  (index) => `.b-pill[data-size="${index + 1}"]{--b-size:${index + 1}}`
).join("");

const TINTS = `${TIERS.map(
  (tier) =>
    `.b-pill[data-tier="${tier}"]{--b-fill:var(${TIER[tier].color});--b-ink:var(${TIER[tier].ink})}`
).join(
  ""
)}.b-pill[data-tier="ignored"]{--b-fill:var(${IGNORED.ring});--b-ink:var(--color-bg)}`;

const badgeCss = (): string => `
.b-badge{position:absolute;width:${BADGE}px;height:${BADGE}px;display:flex;align-items:center;justify-content:center;border-radius:${BADGE_RADIUS}px;isolation:isolate;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;transition:scale ${QUICK}ms ${EASE}}
.b-badge::before,.b-badge::after{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none}
.b-badge::before{box-shadow:${REST}}
.b-badge::after{box-shadow:${LIFTED};opacity:0}
.b-badge::before,.b-badge::after{transition:opacity ${BASE}ms ${EASE}}
.b-root[data-lifted],.b-root[data-lifted] .b-badge,.b-root[data-lifted] :is(.b-logo,.b-count){cursor:grabbing}
.b-root[data-lifted] .b-badge::before{opacity:0}
.b-root[data-lifted] .b-badge::after{opacity:1}
.ui .b-logo{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0;border-radius:inherit;background:linear-gradient(var(--color-tile-top),var(--color-tile-bottom))}
.ui .b-logo:focus-visible,.ui .b-count:focus-visible{outline:none;box-shadow:0 0 0 2px var(--color-fg-inverse),0 0 0 4px var(--color-fg)}
.b-logo::after{content:"";position:absolute;inset:0;padding:${RIM}px;border-radius:inherit;background:linear-gradient(var(--color-tile-rim-top),var(--color-tile-rim-middle) 30%,var(--color-tile-rim-bottom));mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);pointer-events:none}
.b-mark{display:block;flex:none}
.b-face-top{stop-color:var(--color-tile-mark-top)}
.b-face-bottom{stop-color:var(--color-tile-mark-bottom)}
:is(.b-face-top,.b-face-bottom){transition:stop-color ${FAST}ms ${EASE}}
.b-root:not([data-lifted]) .b-badge:has(>.b-logo[data-pressed]){scale:${PRESS_SCALE}}
.b-count{position:relative;z-index:1;display:flex;padding:0;border-radius:${PILL / 2}px}
.b-count::before{content:"";position:absolute;inset:-${COUNT_REACH.y}px -${COUNT_REACH.x}px;border-radius:${PILL / 2 + COUNT_REACH.y}px}
.b-count>.b-pill{transition:scale ${QUICK}ms ${EASE},background-color ${BASE}ms ${EASE}}
.b-root:not([data-lifted]) .b-count[data-pressed]>.b-pill{scale:${PRESS_SCALE}}
.b-anchor{position:absolute;left:${PILL_AT.x}px;top:${PILL_AT.y}px;width:0;height:${PILL}px;display:flex;justify-content:center}
.b-pill{position:relative;flex:none;display:flex;align-items:center;justify-content:center;height:${PILL}px;min-width:${PILL}px;padding:0 ${PILL_PAD}px;border-radius:${PILL / 2}px;overflow:clip;background:var(--b-fill);color:var(--b-ink);box-shadow:inset 0 0 0 1px var(--color-shade-16);font-family:var(--font-mono);font-size:var(--text-11);line-height:${PILL_LEADING}px;font-weight:var(--font-weight-medium);letter-spacing:var(--tracking-0);font-feature-settings:"tnum";white-space:pre}
.ui[data-corner$="left"] .b-pill{translate:max(0px,calc(50% - ${BADGE_EDGE + PILL_AT.x}px))}
${SIZES}
@supports (width:round(up,1px,1px)){.b-anchor{left:round(${PILL_AT.x}px,var(--dp));top:round(${PILL_AT.y}px,var(--dp));height:round(up,${PILL}px,var(--dp))}.b-pill{box-sizing:border-box;height:round(up,${PILL}px,var(--dp));width:round(up,max(${PILL}px,calc(var(--b-size,1) * 1ch + ${PILL_PAD * 2}px)),calc(var(--dp) * 2))}.ui[data-corner$="left"] .b-pill{translate:round(max(0px,calc(50% - ${BADGE_EDGE + PILL_AT.x}px)),var(--dp))}}
${TINTS}
.b-digit{display:block}
.b-digit[data-leaving]{position:absolute}
${PLACES}
@media (hover:hover){.b-root:not([data-lifted]) .b-logo:hover :is(.b-face-top,.b-face-bottom){stop-color:var(--color-tile-mark-hover)}.b-root:not([data-lifted]) .b-count:hover>.b-pill{background-image:linear-gradient(var(--color-shade-12),var(--color-shade-12))}}
@media (prefers-reduced-motion:reduce){.b-root .b-badge:has(>.b-logo[data-pressed]),.b-root .b-count[data-pressed]>.b-pill{scale:1}.b-count>.b-pill{transition:background-color ${FAST}ms ${EASE}}.b-badge::before,.b-badge::after{transition:opacity ${FAST}ms ${EASE}}}
@media (forced-colors:active){
  .ui .b-badge{outline:1px solid CanvasText;background:Canvas}
  .ui .b-logo{background:Canvas}
  .b-logo::after{display:none}
  .b-face{fill:CanvasText}
  .b-pill{forced-color-adjust:none;background:CanvasText;color:Canvas}
}
`;

export { badgeCss };
