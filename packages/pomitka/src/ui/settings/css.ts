import { EDGE } from "../dock";
import { MONO_TEXT } from "../kit/css";
import { TIP } from "../kit/tooltip";
import {
  BADGE_STACK,
  BASE,
  DRAW,
  EASE,
  FAST,
  PRESS_SCALE,
  QUICK,
  ROW,
  ROW_RADIUS,
  SLOW,
} from "../metrics";

const WIDTH = 256;
const CHIP_RADIUS = 6;
const BOX_RADIUS = 4.5;
const TALLEST = ROW * 9 + 17;
const LIGHT = '.ui:not([data-theme="dark"])';

const settingsCss = (): string => `
.s-panel{width:${WIDTH}px}
@media (max-height:${TALLEST + BADGE_STACK + EDGE}px){.s-panel{overflow-y:auto;overscroll-behavior:contain}}
.s-head{height:${ROW}px;flex:none;display:flex;align-items:center;gap:8px;padding:0 2px 0 10px}
.s-name{flex:none;white-space:pre;font-weight:var(--font-weight-semibold)}
.s-ver{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:pre;${MONO_TEXT};color:var(--color-fg-muted)}
.ui .s-theme{width:28px;height:28px;flex:none;margin-left:auto;display:flex;align-items:center;justify-content:center;border-radius:${CHIP_RADIUS}px;color:var(--color-fg-muted);transition:background-color ${FAST}ms ${EASE},color ${FAST}ms ${EASE}}
.s-theme>.glyph,.s-icon,.s-box>.glyph{display:block;flex:none}
.s-arc{transform-box:view-box;transform-origin:50% 50%}
.s-theme[data-theme="light"] .s-arc{transform:rotate(180deg)}
.s-icon{color:var(--color-fg-muted)}
.s-chip{position:relative;flex:none;display:flex;align-items:center;justify-content:flex-end;height:24px;margin-right:-2px;padding:0 19px 0 8px;border-radius:${CHIP_RADIUS}px;overflow:hidden;background:var(--color-control);transition:background-color ${FAST}ms ${EASE},scale ${QUICK}ms ${EASE}}
.s-word{flex:none;white-space:pre;color:var(--color-fg)}
.s-chip[data-locked]>.s-word{color:var(--color-fg-muted)}
.s-ghost{position:absolute;right:19px;top:2px}
.s-arrows{position:absolute;right:4px;top:6px;color:var(--color-fg-muted);transition:color ${FAST}ms ${EASE}}
.s-chip[data-locked]{gap:6px;padding:0 8px;overflow:visible;background:none}
.s-lock{display:block;flex:none;color:var(--color-fg-muted)}
.s-level[data-pressed] .s-chip:not([data-locked]){scale:${PRESS_SCALE}}
.s-box{width:16px;height:16px;flex:none;margin-right:2px;border-radius:${BOX_RADIUS}px;color:var(--color-fg-inverse);background:var(--color-bg-subtle);box-shadow:inset 0 0 0 1px var(--color-fg-subtle);transition:background-color ${BASE}ms ${EASE},box-shadow ${BASE}ms ${EASE},scale ${QUICK}ms ${EASE}}
.s-box path{stroke-dasharray:1 2;stroke-dashoffset:1;transition:stroke-dashoffset ${BASE}ms ${EASE}}
.s-rings[aria-checked="true"]>.s-box{background:var(--color-fg);box-shadow:inset 0 0 0 1px var(--color-fg)}
.s-rings[aria-checked="true"]>.s-box path{stroke-dashoffset:0;transition:stroke-dashoffset ${DRAW}ms ${EASE}}
.s-rings[data-pressed]>.s-box{scale:${PRESS_SCALE}}
.s-group{padding:0 10px 0 6px}
.s-group[aria-checked="false"]>.k-label,.s-off{color:var(--color-fg-muted)}
.s-group[aria-checked="true"]>.s-off{visibility:hidden}
.s-group[aria-checked="true"]:focus-visible>.s-off{visibility:visible}
@media (hover:hover){.s-group[aria-checked="true"]:hover>.s-off{visibility:visible}}
.s-off,.s-cmd-name{flex:none;white-space:pre;${MONO_TEXT}}
.s-cmd>.k-trail{gap:8px;color:var(--color-fg-subtle)}
[data-corner^="top"] :is(.s-theme,.s-chip).k-tipped>.k-tip{top:calc(100% + ${TIP.gap}px);bottom:auto}
.s-level:focus-visible .s-chip.k-tipped>.k-tip{opacity:1;visibility:visible}
@media (hover:hover){.s-level:hover .s-chip.k-tipped>.k-tip{opacity:1;visibility:visible;transition:opacity ${FAST}ms ${EASE}}}
.s-top{height:${ROW}px;flex:none;display:flex}
.ui .s-back{flex:1;height:${ROW}px;display:flex;align-items:center;gap:8px;padding:0 10px;border-radius:${ROW_RADIUS}px;user-select:none}
.s-back>.k-chev{color:var(--color-fg-muted)}
.s-title{white-space:pre;font-weight:var(--font-weight-semibold)}
@media (hover:hover){
  .s-theme:hover,.s-back:hover{background:var(--color-hover)}
  .s-theme:hover,.s-back:hover>.k-chev{color:var(--color-fg)}
  .k-row.s-level:hover{background:none}
  .s-level:hover .s-chip:not([data-locked]){background:var(--color-control-hover)}
  .s-level:hover .s-arrows{color:var(--color-fg)}
  ${LIGHT} .s-nav:hover>.k-trail>*,${LIGHT} .s-cmd:hover>.k-trail{color:var(--color-fg-muted)}
}
@media (prefers-reduced-motion:no-preference){.s-arc,.ui.sh-still .s-theme:not(:focus-visible) .s-arc{transition:transform ${SLOW}ms ${EASE}!important}}
@media (prefers-reduced-motion:reduce){
  .s-level[data-pressed] .s-chip:not([data-locked]),.s-rings[data-pressed]>.s-box{scale:1}
  .s-box path,.s-rings[aria-checked="true"]>.s-box path{stroke-dashoffset:0;opacity:0;transition:opacity ${FAST}ms ${EASE}}
  .s-rings[aria-checked="true"]>.s-box path{opacity:1}
}
@media (forced-colors:active){
  .s-chip:not([data-locked]){outline:1px solid CanvasText;outline-offset:-1px}
  .s-box{forced-color-adjust:none;color:Canvas;background:Canvas;box-shadow:inset 0 0 0 1px CanvasText}
  .s-rings[aria-checked="true"]>.s-box{background:CanvasText}
}
`;

export { settingsCss };
