import { BADGE_EDGE, ROW, ROW_RADIUS } from "../metrics";

const WIDTH = 320;
const TAB = 28;
const FILL = ROW - 2;
const HEAD = 28;

const listCss = (): string => `
.l-list{width:min(${WIDTH}px,calc(100vw - ${BADGE_EDGE * 2}px))}
.l-tabs{height:${ROW}px;flex:none;display:flex;align-items:center;gap:2px;padding:0 2px}
.l-tabs>.l-tab{position:relative;height:${TAB}px;flex:none;display:flex;align-items:center;gap:5px;padding:0 8px;border-radius:${ROW_RADIUS}px;white-space:pre;color:var(--color-fg-muted);user-select:none}
.l-tab>.k-count{color:var(--color-fg-subtle)}
.l-tab[aria-selected="true"]{background:var(--color-selected);color:var(--color-fg)}
.l-tab[aria-selected="true"]>.k-count{color:var(--color-fg-muted)}
@media (hover:hover){.l-tab:hover:not([aria-selected="true"]){background:var(--color-hover);color:var(--color-fg)}.l-tab:hover>.k-count{color:var(--color-fg-muted)}}
.l-body{position:relative;flex:0 1 auto;min-height:0;display:flex;flex-direction:column;margin:-4px;padding:4px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
.l-body::-webkit-scrollbar{display:none}
.l-group{display:flex;flex-direction:column}
.l-slot{height:${ROW}px;flex:none;display:flex;flex-direction:column;padding:1px 0}
.l-row{position:relative;height:${FILL}px;gap:11px;padding:0 8px 0 5px}
.l-row[aria-current="true"]{background:var(--color-selected)}
.l-row[data-ignored]>.k-label{color:var(--color-fg-muted)}
.l-end{flex:none;min-width:24px;height:20px;display:flex;align-items:center;justify-content:flex-end;margin-right:2px}
.l-end>*{display:none}
.l-end>.k-count{display:block}
.l-end>.k-chev{color:var(--color-fg-muted)}
.ui[data-theme="dark"] .l-end>.k-chev{color:var(--color-fg-subtle)}
.l-row[aria-current="true"] .l-end>.k-count{color:var(--color-fg-muted)}
.l-next{align-items:center;gap:6px}
.l-next>.k-count{color:var(--color-fg-muted)}
.l-next>.k-chev{color:var(--color-fg)}
.l-next-label,.l-small{font-size:var(--text-12);line-height:var(--leading-line-16);letter-spacing:var(--tracking-0);white-space:pre}
.l-next-label{color:var(--color-fg)}
.l-small{color:var(--color-fg-muted)}
.l-row:focus-visible .l-end>.k-count{display:none}
.l-row:focus-visible .l-end>.k-chev{display:block}
.l-row[data-next]:focus-visible .l-end>.k-chev{display:none}
.l-row[data-next]:focus-visible .l-end>.l-next{display:flex}
.l-row[data-next][aria-current="true"] .l-end>:is(.k-count,.k-chev){display:none}
.l-row[data-next][aria-current="true"] .l-end>.l-next{display:flex}
@media (hover:hover){
  .l-row:hover>.k-label{color:var(--color-fg)}
  .l-row:hover .l-end>.k-count{display:none}
  .l-row:hover .l-end>.k-chev{display:block}
  .l-row[data-next]:hover .l-end>.k-chev{display:none}
  .l-row[data-next]:hover .l-end>.l-next{display:flex}
  .l-row[aria-current="true"]:hover{background:var(--color-selected)}
  .l-fold:hover{background:var(--color-hover)}
}
.l-fold{height:${FILL}px;flex:none;display:flex;align-items:center;gap:6px;padding:0 8px 0 10px;border-radius:${ROW_RADIUS}px;user-select:none}
.l-fold>.k-chev{margin-left:2px;color:var(--color-fg-subtle)}
.l-head{height:${HEAD}px;flex:none;display:flex;align-items:flex-end;padding:8px 10px 4px}
.l-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:pre}
@media (forced-colors:active){
  .l-tab[aria-selected="true"],.l-row[aria-current="true"]{outline:1px solid Highlight;outline-offset:-1px}
  .l-row .k-tile[data-hollow]{outline-color:GrayText}
}
`;

export { listCss };
