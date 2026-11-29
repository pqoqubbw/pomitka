import { GROUP, GROUPS } from "../groups";
import { BASE, EASE, ENTER_SCALE, FAST, ROW, ROW_RADIUS } from "../metrics";
import { TILE } from "./tile";
import { TIP } from "./tooltip";

const SURFACE_LIGHT =
  "inset 0 0 0 var(--hairline) var(--color-highlight),0 16px 8px -4px var(--color-shadow-soft),0 8px 4px -2px var(--color-shadow-soft),0 4px 2px -1px var(--color-shadow),0 1px 2px -0.5px var(--color-shade-12),0 0 0 var(--hairline) var(--color-ring)";
const SURFACE_DARK =
  "inset 0 0 0 var(--hairline) var(--color-highlight),0 16px 8px -4px var(--color-shadow-soft),0 8px 4px -2px var(--color-shadow-soft),0 4px 2px -1px var(--color-shadow),0 0 0 var(--hairline) var(--color-ring)";
const SURFACE_RADIUS = 12;
const TIP_RADIUS = 6.5;

const TILES = GROUPS.map(
  (group) =>
    `.k-tile[data-group="${group}"]{--k-tile:var(${GROUP[group].tile});--k-tile-ink:var(${GROUP[group].ink})}`
).join("");

const kitCss = (): string => `
.k-surface{border-radius:${SURFACE_RADIUS}px;box-shadow:${SURFACE_LIGHT};pointer-events:auto}
.ui[data-theme="dark"] .k-surface{box-shadow:${SURFACE_DARK}}
.k-panel{display:flex;flex-direction:column;padding:4px;background:var(--color-panel)}
.k-panel[data-sizing]{overflow:clip}
.k-sep{display:block;flex:none;height:var(--hairline);margin:4px -4px;background:var(--color-border)}
.k-row{height:${ROW}px;flex:none;width:100%;display:flex;align-items:center;gap:10px;padding:0 6px 0 10px;border-radius:${ROW_RADIUS}px;color:var(--color-fg);user-select:none}
@media (hover:hover){.k-row:hover{background:var(--color-hover)}}
.k-label{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--text-13);line-height:var(--leading-line-20);letter-spacing:var(--tracking-13);font-weight:var(--font-weight-medium);color:var(--color-fg)}
.k-trail{flex:none;display:flex;align-items:center;gap:6px;margin-right:2px}
.k-count{font-family:var(--font-mono);font-size:var(--text-12);line-height:var(--leading-line-20);font-weight:var(--font-weight-book);letter-spacing:var(--tracking-0);word-spacing:-0.3em;font-variant-numeric:tabular-nums;white-space:pre;color:var(--color-fg-subtle)}
.k-chev{display:block;flex:none;color:var(--color-fg-subtle)}
.k-tile{width:${TILE.size}px;height:${TILE.size}px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:${TILE.radius}px;background:var(--k-tile);color:var(--k-tile-ink);box-shadow:inset 0 0 0 1px var(--color-shade-16)}
.k-tile>.glyph{display:block}
.k-tile[data-hollow]{background:none;color:var(--color-fg-muted)}
.ui[data-theme="dark"] .k-tile[data-hollow]{box-shadow:inset 0 0 0 1px var(--color-border-strong)}
${TILES}
.k-copy{display:grid;place-items:center;flex:none}
.k-copy>.glyph{grid-area:1/1;display:block}
.k-copy-to{color:var(--k-check,var(--color-fg));opacity:0;scale:${ENTER_SCALE}}
.k-copy[data-copied]>.k-copy-from{opacity:0;scale:${ENTER_SCALE}}
.k-copy[data-copied]>.k-copy-to{opacity:1;scale:1}
.k-copy-row{height:${ROW}px;flex:none;width:100%;display:flex;align-items:center;gap:10px;padding:0 10px;border-radius:${ROW_RADIUS}px;color:var(--color-fg-muted);user-select:none}
@media (hover:hover){.k-copy-row:hover{background:var(--color-hover)}}
.k-copy-slot{width:16px;height:16px;flex:none;display:flex;align-items:center;justify-content:center}
.k-tipped{position:relative}
.k-tip{position:absolute;right:0;bottom:calc(100% + ${TIP.gap}px);z-index:1;display:flex;align-items:center;gap:6px;height:${TIP.height}px;padding:0 8px;border-radius:${TIP_RADIUS}px;background:var(--color-fg);color:var(--color-fg-inverse);box-shadow:0 4px 12px -4px var(--color-shade-24);font-family:var(--font-sans);font-size:var(--text-12);line-height:var(--leading-line-16);font-weight:var(--font-weight-medium);letter-spacing:var(--tracking-0);white-space:pre;pointer-events:none;opacity:0;visibility:hidden}
.k-tip[data-new-tab]{gap:2px;padding:0 6px 0 8px}
.k-tipped[data-below]>.k-tip{top:calc(100% + ${TIP.gap}px);bottom:auto}
.k-tip-code{font-family:var(--font-mono);font-weight:var(--font-weight-book)}
.k-tip-arrow{display:block;flex:none;color:var(--color-dark-fg-body)}
.k-tip::before{content:"";position:absolute;left:0;right:0;top:100%;height:${TIP.gap}px}
.k-tipped[data-below]>.k-tip::before{top:auto;bottom:100%}
@media (hover:hover){.k-tipped:hover>.k-tip{opacity:1;visibility:visible;pointer-events:auto;transition:opacity ${FAST}ms ${EASE}}}
.k-tipped:focus-visible>.k-tip{opacity:1;visibility:visible}
@media (prefers-reduced-motion:no-preference){.k-copy>.glyph{transition:opacity ${BASE}ms ${EASE},scale ${BASE}ms ${EASE}}}
@media (prefers-reduced-motion:reduce){.k-copy>.glyph{transition:opacity ${FAST}ms ${EASE}}}
@media (forced-colors:active){
  .k-surface{outline:1px solid CanvasText}
  .k-tile{outline:1px solid CanvasText;outline-offset:-1px}
  .k-tip{outline:1px solid CanvasText}
  .k-sep{background:CanvasText}
}
`;

export { kitCss };
