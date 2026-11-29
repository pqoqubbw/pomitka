import { EDGE } from "../dock";
import { MONO_TEXT } from "../kit/css";
import { EASE, FAST } from "../metrics";

const CARD_WIDTH = 320;
const ICON_RADIUS = 6.5;
const BUTTON_RADIUS = 7.5;
const TAG_RADIUS = 5;
const SWATCH_RADIUS = 3.5;

const cardCss = (): string => `
.c-card{width:min(${CARD_WIDTH}px,calc(100vw - ${EDGE * 2}px));max-height:var(--card-max,none);overflow-y:var(--card-scroll,visible);overscroll-behavior:contain;display:flex;flex-direction:column;padding:16px;background:var(--color-panel)}
.c-head{display:flex;align-items:center;gap:8px;height:20px;flex:none}
.c-head>.k-tile{transition:background-color ${FAST}ms ${EASE},box-shadow ${FAST}ms ${EASE},color ${FAST}ms ${EASE}}
.c-where{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:6px}
.c-host{flex:none;white-space:pre;font-size:var(--text-13);line-height:var(--leading-line-16);color:var(--color-fg-muted)}
.c-tag{flex:none;display:flex;align-items:center;height:20px;padding:0 5px;border-radius:${TAG_RADIUS}px;background:var(--color-control-hover);${MONO_TEXT};line-height:var(--leading-line-16);white-space:pre;color:var(--color-fg-muted)}
.c-tag>[data-role="name"]{color:var(--color-fg)}
.c-tag>[data-role="value"]{color:var(--color-fg-body)}
.c-card .c-spec{width:24px;height:24px;flex:none;display:flex;align-items:center;justify-content:center;margin:-2px -5px -2px 0;border-radius:${ICON_RADIUS}px;color:var(--color-fg-subtle)}
.c-spec>.glyph{display:block;flex:none}
.c-title{margin-top:12px;font-size:var(--text-15);line-height:var(--leading-15);letter-spacing:var(--tracking-15);font-weight:var(--font-weight-medium);color:var(--color-fg);text-wrap:balance}
.c-desc{margin-top:12px;display:flex;flex-direction:column;border-radius:12px;background:var(--color-bg-subtle)}
.c-line{padding:8px 12px;font-size:var(--text-13);line-height:var(--leading-13);letter-spacing:var(--tracking-13);color:var(--color-fg-body);text-wrap:pretty}
.c-sheet{display:flex;flex-direction:column;margin:0 4px 4px;padding:4px 6px;border-radius:8px;background:var(--color-bg);${MONO_TEXT};line-height:var(--leading-line-20);white-space:pre-wrap;overflow-wrap:anywhere;color:var(--color-fg)}
.c-row{display:flex;align-items:start;gap:6px;padding:2px 0}
.c-sign{width:8px;flex:none}
.c-sign[data-sign="-"],.c-ratio[data-sign="-"]{color:var(--color-fix-text)}
.c-sign[data-sign="+"],.c-ratio[data-sign="+"]{color:var(--color-pass-text)}
.c-swatch-slot{flex:none;padding-top:4px}
.c-swatch{display:block;width:12px;height:12px;border-radius:${SWATCH_RADIUS}px;border:1px solid var(--color-shade-12)}
.ui[data-theme="dark"] .c-swatch{border-color:var(--color-border-strong)}
.c-code{flex:1 1 0;min-width:0}
.c-ratio{flex:none;padding-left:2px}
.c-note{padding:2px 0 2px 14px;color:var(--color-fg-muted)}
.c-foot{margin-top:14px;display:flex;align-items:center;justify-content:flex-end;gap:6px}
.c-card .c-btn{height:28px;flex:none;display:flex;align-items:center;padding:0 12px;border-radius:${BUTTON_RADIUS}px;background:var(--color-control);box-shadow:inset 0 0 0 var(--hairline) var(--color-border);font-size:var(--text-13);line-height:var(--leading-line-16);letter-spacing:var(--tracking-13);color:var(--color-fg-body);white-space:pre}
.c-card .c-prompt{gap:6px;padding:0 12px 0 10px;background:var(--color-fg);box-shadow:inset 0 0 0 var(--hairline) var(--color-dark-border-strong),0 1px 2px -0.5px var(--color-shade-12),0 0 0 var(--hairline) var(--color-ring);color:var(--color-fg-inverse);--k-check:var(--color-dark-fg-body)}
.c-prompt>.k-copy{width:14px;height:14px;color:var(--color-dark-fg-body)}
@media (hover:hover){
  .c-card .c-spec:hover{background:var(--color-control-hover);color:var(--color-fg)}
  .c-card .c-btn:not(.c-prompt):hover{background:var(--color-control-hover);color:var(--color-fg)}
  .c-card .c-prompt:hover{background:var(--color-fg-body)}
}
@media (forced-colors:active){
  .c-tag,.c-desc,.c-sheet,.c-btn{outline:1px solid CanvasText;outline-offset:-1px}
  .c-swatch{forced-color-adjust:none}
}
`;

export { CARD_WIDTH, cardCss };
