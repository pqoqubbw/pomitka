import { EDGE } from "./dock";
import { MONO_STACK, SANS_STACK } from "./fonts";
import {
  BAR_STACK,
  BASE,
  BUSY_DELAY,
  EASE,
  FAST,
  HEAD_H,
  LAYOUT,
  PAGE_CHIP_H,
  PRESS_SCALE,
  ROW,
  SHRINK,
  SPIN,
} from "./metrics";
import { paletteCss } from "./palette";
import { tokenCss } from "./tokens";

const RULES = `
.ui{
  --surface:#fff;
  --text:var(--n12);
  --subtext:var(--n11);
  --hover:var(--n3);
  --well:var(--n2);
  --badge:var(--n3);
  --hairline:0.5px;
  --dp:0.015625px;
  --ring:rgb(0 0 0/16%);
  --shadow-border:0 0 0 var(--hairline) rgb(0 0 0/16%);
  --shadow-inset:inset 0 0 0 var(--hairline) rgb(255 255 255/80%);
  --shadow-1:0 1px 2px -0.5px rgb(0 0 0/12%);
  --shadow-2:0 4px 2px -1px rgb(0 0 0/5%);
  --shadow-3:0 8px 4px -2px rgb(0 0 0/2%);
  --shadow-4:0 16px 8px -4px rgb(0 0 0/2%);
  --shadow-base:var(--shadow-2),var(--shadow-1),var(--shadow-border);
  --shadow-toast:var(--shadow-4),var(--shadow-3),var(--shadow-2),var(--shadow-1),var(--shadow-border),var(--shadow-inset);
  --shadow-chip:var(--shadow-1),var(--shadow-border);
  --ink:var(--n12);
  --on-ink:#fff;
  --bad:var(--c11);
  --good:var(--pass-11);
  --unsure-bg:var(--orange-3);
  --unsure:var(--orange-11);
  --improve-bg:var(--teal-3);
  --improve:var(--teal-11);
  --improve-text:var(--teal-12);
  --hint:var(--subtext);
  --track:var(--n12);
  --track-off:var(--n6);
  --chip:var(--certain-solid);
  --chip-hover:var(--c10);
  --chip-review:var(--n11);
  --chip-review-hover:var(--n12);
  --chip-improve:var(--teal-solid);
  --chip-improve-hover:var(--teal-solid-hover);
  --press:rgb(0 0 0/6%);
  --press-solid:rgb(0 0 0/12%);
  position:fixed;
  inset:0;
  pointer-events:none;
  color:var(--text);
  font:500 13px/20px ${SANS_STACK};
  letter-spacing:-0.001em;
  font-synthesis:none;
  -webkit-font-smoothing:antialiased;
  -moz-osx-font-smoothing:grayscale;
  text-rendering:optimizeLegibility;
}
.ui[data-theme="dark"]{
  --surface:var(--n2);
  --hover:var(--n4);
  --well:var(--n3);
  --badge:var(--n4);
  --ring:rgb(255 255 255/16%);
  --shadow-inset:inset 0 0 0 var(--hairline) rgb(255 255 255/16%);
  --shadow-1:0 1px 2px 0.5px rgb(0 0 0/40%);
  --shadow-2:0 4px 2px -1px rgb(0 0 0/24%);
  --shadow-3:0 8px 4px -2px rgb(0 0 0/5%);
  --shadow-4:0 16px 8px -4px rgb(0 0 0/5%);
  --track-off:var(--n7);
  --on-ink:var(--n1);
  --chip-hover:var(--certain-hover);
  --chip-review:var(--n8);
  --chip-review-hover:var(--n9);
  --press:rgb(255 255 255/8%);
}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
button{font:inherit;letter-spacing:inherit;color:inherit;background:none;border:0;text-align:inherit;cursor:default;-webkit-tap-highlight-color:transparent}
a{color:inherit}
button:focus{outline:none}
button:focus-visible,a:focus-visible{outline:2px solid var(--text);outline-offset:-2px}
.sprite{position:absolute;width:0;height:0;overflow:hidden}
.icon,.mark{flex:none;display:block;pointer-events:none;color:var(--subtext);fill:currentColor;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
.panel{position:fixed;pointer-events:auto;background:var(--surface);border-radius:8px;box-shadow:var(--shadow-base);overflow:clip}
.panel::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:var(--shadow-inset);pointer-events:none;z-index:2}
.swap-copy::after{content:none}
.ui.docked{position:absolute;inset:auto;left:0;top:0;width:max-content;height:auto;z-index:1}
.docked .card{position:relative}
.docked[data-above="true"] .card{translate:0 -100%;transform-origin:bottom left}
.card-body{position:relative;overflow-anchor:none;flex:1 1 auto;min-height:0;margin:0 -12px;padding:0 12px;display:flex;flex-direction:column;gap:12px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
.card-body::-webkit-scrollbar{display:none}
.pager{height:22px;padding:0 2px;display:flex;align-items:center;gap:2px;border-radius:4px;background:var(--badge);font-size:12px;line-height:16px;letter-spacing:0;font-variant-numeric:tabular-nums;white-space:nowrap}
.pager .step{width:18px;height:18px;display:flex;align-items:center;justify-content:center;border-radius:3px}
@media (hover:hover){.pager .step:hover:not(:disabled){background:rgb(0 0 0/6%)}}
@media (hover:hover){.ui[data-theme="dark"] .pager .step:hover:not(:disabled){background:rgb(255 255 255/8%)}}
.pager .step:disabled .mark{color:var(--n8)}
.mono{font-family:${MONO_STACK};font-weight:400;font-size:12px;line-height:16px;letter-spacing:0;font-feature-settings:"zero"}
.s12{font-size:12px;line-height:16px;letter-spacing:0}
.dim{color:var(--subtext)}
.grow{flex:1 1 0%;min-width:0}
.cut{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[hidden]{display:none!important}

.bar{position:fixed;right:16px;bottom:16px;display:flex;align-items:center;padding:4px;background:var(--surface);border-radius:8px;box-shadow:var(--shadow-toast);pointer-events:auto;transform-origin:bottom right}
.chip-slot{display:flex;justify-content:flex-end;flex:none}
.chip-slot[data-moving]{overflow:hidden}
.chip-slot>.count{margin-right:4px;flex:none;transform-origin:right center}
.digits{position:relative;display:block;height:18px}
.digit{position:absolute;inset:0;text-align:center;white-space:pre}
.meter{position:absolute;left:0;top:0;visibility:hidden;white-space:pre;pointer-events:none}
.count{position:relative;height:28px;min-width:28px;padding:0 9px;overflow:hidden;display:flex;align-items:center;justify-content:center;border-radius:4px;background:var(--chip);color:#fff;font-weight:600;font-variant-numeric:tabular-nums}
.count[aria-expanded="true"]{background:var(--chip-hover)}
@media (hover:hover){.count:hover{background:var(--chip-hover)}}
.count[data-tier="review"]{background:var(--chip-review)}
.count[data-tier="review"][aria-expanded="true"]{background:var(--chip-review-hover)}
@media (hover:hover){.count[data-tier="review"]:hover{background:var(--chip-review-hover)}}
.count[data-tier="improve"]{background:var(--chip-improve)}
.count[data-tier="improve"][aria-expanded="true"]{background:var(--chip-improve-hover)}
@media (hover:hover){.count[data-tier="improve"]:hover{background:var(--chip-improve-hover)}}
.count[data-tier="off"]{background:var(--badge);color:var(--subtext)}
.count[data-pressed]{background-image:linear-gradient(var(--press-solid),var(--press-solid))}
.count:focus-visible,.gear:focus-visible{outline:none;box-shadow:0 0 0 1px var(--surface),0 0 0 3px var(--text)}
.gear{width:28px;height:28px;display:flex;align-items:center;justify-content:center;border-radius:4px}
.gear[aria-expanded="true"]{background:var(--hover)}
@media (hover:hover){.gear:hover{background:var(--hover)}}
:is(.gear,.pager .step)[data-pressed]{background-image:linear-gradient(var(--press),var(--press))}

.list,.settings{right:16px;bottom:60px;max-height:calc(100vh - ${BAR_STACK + EDGE}px);transform-origin:bottom right}
.list{width:340px;display:flex;flex-direction:column}
.top{height:${HEAD_H}px;flex:none;display:flex;padding:4px}
.top-row{height:${ROW}px;flex:1;min-width:0;display:flex;align-items:center;gap:8px;padding:0 6px;border-radius:4px;width:100%}
@media (hover:hover){.top-row[data-back="true"]:hover{background:var(--hover)}}
:is(.top-row,.back-head)>.mark:first-child{margin:0 5px}
.top-row b{font-weight:600;white-space:nowrap}
.top-row .tail{margin-left:-2px;font-size:12px;line-height:16px;letter-spacing:0;color:var(--subtext);font-variant-numeric:tabular-nums}
.bucket{height:${ROW}px;flex:none;display:flex;align-items:center;gap:8px;padding:0 6px;border-radius:4px;width:100%}
:is(.bucket,.problem,.busy,.row)>.icon:first-child{margin:0 1px}
@media (hover:hover){.bucket:hover{background:var(--hover)}}
.bucket[data-bucket="ignored"]>.grow{color:var(--subtext)}
.bucket .trail{display:flex;align-items:center;gap:6px;flex:none;color:var(--subtext);font-size:12px;line-height:16px;letter-spacing:0;font-variant-numeric:tabular-nums}
.cap{position:relative;z-index:1;flex:none}
.cap::after,.foot::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:0}
.cap::after{box-shadow:0 var(--hairline) 0 var(--ring)}
.foot::after{box-shadow:0 calc(0px - var(--hairline)) 0 var(--ring)}
:is(.cap,.foot)[data-line="true"]::after{opacity:1}
[data-fade] :is(.cap,.foot)::after{transition:opacity ${FAST}ms ${EASE}}
[data-sizing="true"] :is(.cap,.foot)[data-line="true"]::after{opacity:0;transition:none}
.scroll{flex:0 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
.scroll::-webkit-scrollbar{display:none}
.edge{height:1px;pointer-events:none}
.edge.start{margin-bottom:-1px}
.edge.end{margin-top:-1px}
.rows{display:flex;flex-direction:column;padding:0 4px 4px}
.problem{height:${ROW}px;flex:none;display:flex;align-items:center;gap:8px;padding:0 6px;border-radius:4px;width:100%}
@media (hover:hover){.problem:hover,.place:hover{background:var(--hover)}}
.problem .tail{font-size:12px;line-height:16px;letter-spacing:0;color:var(--subtext);font-variant-numeric:tabular-nums}
.problem .icon.chev{display:none}
.problem[aria-expanded="true"] .tail{display:none}
@media (hover:hover){.problem:hover .tail{display:none}}
.problem[aria-expanded="true"] .icon.chev{display:block}
@media (hover:hover){.problem:hover .icon.chev{display:block}}
.problem[aria-expanded="false"] .icon.chev{transform:rotate(-90deg)}
.place{height:28px;flex:none;display:flex;align-items:center;gap:8px;padding:0 6px 0 30px;border-radius:4px;width:100%}
.place>span:first-child{flex:1 1 auto;min-width:48px}
.place .value{flex:0 1 auto;max-width:62%;color:var(--bad)}
.place:is([data-tier="review"],[data-tier="improve"]) .value{color:var(--subtext)}
.gap4{height:4px;flex:none}
.foot{position:relative;z-index:1;display:flex;justify-content:flex-end;padding:4px;flex:none;margin-top:auto}
.busy{height:${ROW}px;flex:none;display:flex;align-items:center;gap:8px;padding:0 6px;color:var(--subtext)}
.busy .ring{stroke:var(--n5)}
.busy .arc{stroke:var(--n11)}
.busy{animation:pomitka-wait ${BUSY_DELAY}ms}
.empty{display:flex;flex-direction:column;align-items:center;gap:14px;padding:24px 16px}
.empty .dots{display:flex;gap:6px}
.empty .dots i{width:8px;height:8px;border-radius:50%;background:var(--good)}
.empty .words{display:flex;flex-direction:column;align-items:center;gap:2px}

.copy{height:28px;padding:0 12px 0 8px;display:flex;align-items:center;gap:6px;border-radius:4px;background:var(--ink);color:var(--on-ink)}
.copy .icon{color:var(--on-ink)}
.copy:focus-visible{outline:none;box-shadow:0 0 0 1px var(--surface),0 0 0 3px var(--text)}
.reserve{display:grid;white-space:nowrap}
.reserve>span{grid-area:1/1}
.reserve>[aria-hidden]{visibility:hidden}
.trail .reserve{justify-items:end}

.card{width:320px;max-height:var(--card-max,calc(100vh - 16px));padding:12px;display:flex;flex-direction:column;gap:12px;transform-origin:top left}
.card-head{height:22px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px}
.badges{flex:1 1 auto;display:flex;align-items:center;gap:8px;min-width:0;overflow:hidden}
.badge{height:22px;padding:0 8px 0 6px;display:flex;align-items:center;gap:5px;border-radius:4px;background:var(--badge);font-size:12px;line-height:16px;letter-spacing:0;flex:none;white-space:nowrap}
.card-head>.badge,.card-head>.pager{flex:none}
.badges .link{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
.badge[data-kind="unsure"]{background:var(--unsure-bg);color:var(--unsure)}
.badge[data-kind="unsure"] .icon{color:var(--unsure)}
.badge[data-kind="improve"]{background:var(--improve-bg);color:var(--improve-text)}
.badge[data-kind="improve"] .icon{color:var(--improve-text)}
.link{font-size:12px;line-height:16px;letter-spacing:0;color:var(--subtext);text-decoration:underline 1px var(--n7);text-underline-offset:3px;flex:none;white-space:nowrap}
@media (hover:hover){.link:hover{color:var(--text);text-decoration-color:currentColor}}
.finding{display:flex;flex-direction:column;gap:12px}
.finding+.finding{padding-top:8px}
.say{display:flex;flex-direction:column;gap:4px}
.title{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.title b{flex:1;font-size:14px;line-height:20px;font-weight:500;letter-spacing:-0.001em;text-wrap:pretty}
.say p{color:var(--subtext);text-wrap:pretty}
.diff{display:flex;flex-direction:column;padding:3px 0;border-radius:4px;background:var(--well)}
.diff div{min-height:26px;display:flex;align-items:flex-start;gap:8px;padding:0 8px}
.diff div>span{padding:5px 0}
.diff .swatch{margin-top:8px}
.diff .sign{width:8px;flex:none}
.diff .minus{color:var(--bad)}
.diff .plus{color:var(--good)}
.diff .code{flex:1 1 0%;min-width:0;white-space:pre-wrap;word-break:break-all}
.swatch{width:10px;height:10px;flex:none;border-radius:3px;box-shadow:inset 0 0 0 var(--hairline) rgb(0 0 0/16%)}
.facts{display:grid;grid-template-columns:auto 1fr;column-gap:12px;row-gap:4px;padding:8px;border-radius:4px;background:var(--well)}
.facts dt{color:var(--subtext)}
.facts dd{overflow-wrap:anywhere}
.answer{--tap:rgb(0 0 0/3%);--tap-hover:rgb(0 0 0/6%);min-height:32px;display:flex;align-items:center;gap:6px;padding:4px 4px 4px 9px;border-radius:6px;background:var(--well)}
.answer:not([data-answer]){--tap:color-mix(in srgb,var(--unsure) 6%,transparent);--tap-hover:color-mix(in srgb,var(--unsure) 10%,transparent);background:var(--unsure-bg);color:var(--unsure)}
.answer:not([data-answer]) .icon{color:var(--unsure)}
.answer>span{flex:1;min-width:0}
.answer[data-answer]>span{color:var(--subtext)}
.answer button{height:24px;padding:0 8px;flex:none;display:flex;align-items:center;border-radius:4px;white-space:nowrap;background:var(--tap)}
@media (hover:hover){.answer button:hover{background:var(--tap-hover)}}
.ui[data-theme="dark"] .answer{--tap:rgb(255 255 255/5%);--tap-hover:rgb(255 255 255/9%)}
.ui[data-theme="dark"] .answer:not([data-answer]){--tap:color-mix(in srgb,var(--unsure) 8%,transparent);--tap-hover:color-mix(in srgb,var(--unsure) 14%,transparent)}
.card.swap-copy{position:absolute;left:0;top:0;margin:0;max-height:none;pointer-events:none}
.docked .card.swap-copy{position:absolute;translate:none}
.swap-veil{position:absolute;left:0;right:0;bottom:0;background:var(--surface);pointer-events:none}
.card-foot{display:flex;align-items:center;justify-content:space-between;gap:8px}
.where{display:flex;align-items:center;gap:4px;min-width:0;flex-wrap:wrap}
.where code{padding:1px 4px;border-radius:4px;background:var(--badge);color:var(--text);white-space:nowrap}
.where span{font-size:12px;line-height:16px;letter-spacing:0;color:var(--subtext)}

.settings{width:240px;padding:4px;display:flex;flex-direction:column}
.head{height:${ROW}px;flex:none;display:flex;align-items:center;padding:0 4px 0 6px}
.head .brand{display:flex;align-items:baseline;gap:6px}
.head .brand b{font-weight:600}
.square{width:24px;height:24px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:4px}
@media (hover:hover){.square:hover{background:var(--hover)}}
.head .square{margin-left:auto}
.back-head{height:${ROW}px;flex:none;display:flex;align-items:center;gap:8px;padding:0 6px;width:100%;border-radius:4px}
@media (hover:hover){.back-head:hover{background:var(--hover)}}
.back-head b{font-weight:600}
.row{height:${ROW}px;flex:none;display:flex;align-items:center;gap:8px;padding:0 6px;border-radius:4px;width:100%}
@media (hover:hover){button.row:not([aria-disabled="true"]):hover{background:var(--hover)}}
.row .trail{display:flex;align-items:center;gap:6px;flex:none;color:var(--subtext);font-size:12px;line-height:16px;font-variant-numeric:tabular-nums}
.row .trail.wide{gap:8px}
.row[data-off="true"]{color:var(--subtext)}
.row[data-off="true"] .icon{color:var(--n8)}
.row .hint{display:none;color:var(--hint);font-size:12px;line-height:16px;letter-spacing:0}
@media (hover:hover){.row[data-off="false"]:hover .hint{display:block}}
.slot{display:grid;justify-items:end;height:16px;line-height:16px;overflow:clip}
.slot::before{content:"AAA";visibility:hidden;grid-area:1/1}
.slot>span{grid-area:1/1;letter-spacing:-0.001em}
.slot[data-rolling]>span{will-change:transform,opacity}
.switch{width:24px;height:14px;flex:none;display:flex;align-items:center;padding:2px;border-radius:4px;background:var(--track)}
.switch i{width:10px;height:10px;border-radius:2.5px;background:var(--surface);translate:10px 0}
.switch[data-on="false"]{background:var(--track-off)}
.switch[data-on="false"] i{translate:none}
.page-ring{position:fixed;inset:2px;border-radius:4px;box-shadow:0 0 0 1px var(--page-ring);pointer-events:none}
.page-chips{position:fixed;left:8px;top:8px;display:flex;gap:2px;pointer-events:auto}
.page-chip{height:${PAGE_CHIP_H}px;padding:0 7px 0 5px;display:flex;align-items:center;gap:4px;border-radius:4px;background:var(--chip);color:#fff;font-size:11px;line-height:18px;letter-spacing:0.005em;box-shadow:var(--shadow-chip)}
.page-chip .icon{color:#fff}
.page-chip[data-tier="review"]{background:var(--chip-review)}
.page-chip[data-tier="improve"]{background:var(--chip-improve)}
.page{display:flex;flex-direction:column}
.exits{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}
@keyframes pomitka-wait{from,to{visibility:hidden}}
@keyframes pomitka-spin{to{rotate:360deg}}
.ui:not(.still) :is(.switch,.switch i){transition:background-color ${FAST}ms ${EASE}}
.ui:not(.still) .count[data-tier-changing]{transition:background-color ${FAST}ms ${EASE}}
@media (prefers-reduced-motion:no-preference){
  .ui:not(.still) :is(.switch,.switch i){transition:background-color ${BASE}ms ${EASE},translate ${BASE}ms ${EASE}}
  .ui:not(.still) .count[data-tier-changing]{transition:background-color ${BASE}ms ${EASE}}
  .digits{transition:width ${SHRINK}ms ${LAYOUT}}
  .copy{transition:scale ${BASE}ms ${EASE}}
  .copy[data-pressed]{scale:${PRESS_SCALE};transition-duration:${FAST}ms}
  .busy .icon{animation:pomitka-spin ${SPIN}ms linear infinite}
}
@media (-webkit-min-device-pixel-ratio:2.9),(min-resolution:2.9dppx){
  .ui{--hairline:0.34375px}
}
@supports (right:round(1px,1px)){
  .bar{right:round(16px,var(--dp));bottom:round(16px,var(--dp))}
  .list,.settings{right:round(16px,var(--dp));bottom:round(60px,var(--dp))}
  .page-chips{left:round(8px,var(--dp));top:round(8px,var(--dp))}
  .page-ring{inset:round(2px,var(--dp))}
}
@media (forced-colors:active){
  .panel,.bar{outline:1px solid CanvasText}
  .count,.page-chip{forced-color-adjust:none;background:CanvasText;color:Canvas}
  .page-ring{box-shadow:0 0 0 1px CanvasText}
}
`;

const cssText = (wide: boolean): string =>
  `${paletteCss()}${tokenCss(".ui", wide)}${RULES}`;

export { cssText };
