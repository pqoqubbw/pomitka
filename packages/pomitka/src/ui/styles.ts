import { MONO_STACK, SANS_STACK } from "./fonts";
import { paletteCss } from "./palette";

const RULES = `
.ui{
  --surface:#fff;
  --text:var(--n12);
  --text-2:var(--n11);
  --hover:var(--n3);
  --well:var(--n2);
  --badge:var(--n3);
  --line:rgb(0 0 0/8%);
  --ink:var(--n12);
  --on-ink:#fff;
  --bad:var(--c11);
  --good:var(--pass-11);
  --unsure-bg:var(--orange-3);
  --unsure:var(--orange-11);
  --hint:var(--n9);
  --track:var(--n12);
  --track-off:var(--n6);
  --elevation:0 0 0 1px rgb(0 0 0/8%),0 1px 2px rgb(0 0 0/5%),0 4px 8px rgb(0 0 0/5%),0 12px 24px rgb(0 0 0/8%);
  --chip:var(--certain-solid);
  --chip-hover:var(--c10);
  --chip-review:var(--n11);
  --chip-review-hover:var(--n12);
  position:fixed;
  inset:0;
  pointer-events:none;
  color:var(--text);
  font:500 13px/18px ${SANS_STACK};
  letter-spacing:-0.003em;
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
  --line:rgb(255 255 255/10%);
  --hint:var(--n9);
  --track-off:var(--n7);
  --on-ink:var(--n1);
  --elevation:inset 0 0 0 1px rgb(255 255 255/10%),0 0 0 1px rgb(0 0 0/50%),0 4px 8px rgb(0 0 0/24%),0 12px 24px rgb(0 0 0/50%);
  --chip-hover:var(--certain-hover);
  --chip-review:var(--n8);
  --chip-review-hover:var(--n9);
}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
button{font:inherit;letter-spacing:inherit;color:inherit;background:none;border:0;text-align:inherit;cursor:default;-webkit-tap-highlight-color:transparent}
a{color:inherit}
button:focus{outline:none}
button:focus-visible,a:focus-visible{outline:2px solid var(--text);outline-offset:-2px}
.sprite{position:absolute;width:0;height:0;overflow:hidden}
.icon{flex:none;display:block;color:var(--text-2);stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
.mark{flex:none;display:block;color:var(--text-2);stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
.panel{position:fixed;pointer-events:auto;background:var(--surface);border-radius:8px;box-shadow:var(--elevation);overflow:clip}
.ui.docked{position:absolute;inset:auto;left:0;top:0;width:max-content;height:auto;z-index:1}
.docked .card{position:relative}
.docked[data-above="true"] .card{translate:0 -100%;transform-origin:bottom left}
.card{max-height:var(--card-max,calc(100vh - 16px))}
.card-body{position:relative;overflow-anchor:none;flex:1 1 auto;min-height:0;margin:0 -12px;padding:0 12px;display:flex;flex-direction:column;gap:12px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
.card-body::-webkit-scrollbar{display:none}
.pager{height:22px;padding:0 2px;display:flex;align-items:center;gap:2px;border-radius:4px;background:var(--badge);font-size:12px;line-height:16px;letter-spacing:0;font-feature-settings:"tnum";white-space:nowrap}
.pager .step{width:18px;height:18px;display:flex;align-items:center;justify-content:center;border-radius:3px}
.pager .step:hover:not(:disabled){background:rgb(0 0 0/6%)}
.ui[data-theme="dark"] .pager .step:hover:not(:disabled){background:rgb(255 255 255/8%)}
.pager .step:disabled .mark{color:var(--n8)}
.mono{font-family:${MONO_STACK};font-weight:400;font-size:12px;line-height:16px;letter-spacing:0;font-feature-settings:"zero"}
.s12{font-size:12px;line-height:16px;letter-spacing:0}
.dim{color:var(--text-2)}
.grow{flex:1 1 0%;min-width:0}
.cut{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[hidden]{display:none!important}

.bar{position:fixed;right:16px;bottom:16px;display:flex;align-items:center;padding:4px;background:var(--surface);border-radius:8px;box-shadow:var(--elevation);pointer-events:auto;transform-origin:bottom right}
.chip-slot{display:flex;justify-content:flex-end;flex:none}
.chip-slot[data-moving]{overflow:hidden}
.chip-slot>.count{margin-right:4px;flex:none;transform-origin:right center}
.digits{position:relative;display:block;height:18px}
.digit{position:absolute;inset:0;text-align:center;white-space:pre;will-change:transform}
.meter{position:absolute;left:0;top:0;visibility:hidden;white-space:pre;pointer-events:none}
.count{position:relative;height:28px;min-width:28px;padding:0 9px;overflow:hidden;display:flex;align-items:center;justify-content:center;border-radius:4px;background:var(--chip);color:#fff;font-weight:600;font-feature-settings:"tnum"}
.count:hover,.count[aria-expanded="true"]{background:var(--chip-hover)}
.count[data-tier="review"]{background:var(--chip-review)}
.count[data-tier="review"]:hover,.count[data-tier="review"][aria-expanded="true"]{background:var(--chip-review-hover)}
.count[data-tier="off"]{background:var(--badge);color:var(--text-2)}
.count:focus-visible,.gear:focus-visible{outline:none;box-shadow:0 0 0 1px var(--surface),0 0 0 3px var(--text)}
.gear{width:28px;height:28px;display:flex;align-items:center;justify-content:center;border-radius:4px}
.gear:hover,.gear[aria-expanded="true"]{background:var(--hover)}

.list,.settings{right:16px;bottom:60px;max-height:calc(100vh - 84px)}
.list{width:340px;display:flex;flex-direction:column}
.tabs{height:42px;flex:none;display:flex;align-items:center;gap:2px;padding:8px 6px 6px}
.tab{height:28px;padding:0 10px;display:flex;align-items:center;gap:6px;border-radius:4px;color:var(--text-2)}
.tab:hover{color:var(--text)}
.tab[aria-selected="true"]{background:var(--badge);color:var(--text)}
.tab span:last-child{font-size:12px;line-height:16px;letter-spacing:0;font-feature-settings:"tnum"}
.rows{display:flex;flex-direction:column;padding:0 6px 6px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
.rows::-webkit-scrollbar{display:none}
.problem{height:32px;flex:none;display:flex;align-items:center;gap:8px;padding:0 10px;border-radius:4px;width:100%}
.problem:hover,.place:hover{background:var(--hover)}
.problem .tail{font-size:12px;line-height:16px;letter-spacing:0;color:var(--text-2);font-feature-settings:"tnum"}
.problem .icon.chev{display:none}
.problem:hover .tail,.problem[aria-expanded="true"] .tail{display:none}
.problem:hover .icon.chev,.problem[aria-expanded="true"] .icon.chev{display:block}
.problem[aria-expanded="false"] .icon.chev{transform:rotate(-90deg)}
.place{height:28px;flex:none;display:flex;align-items:center;gap:8px;padding:0 10px 0 32px;border-radius:4px;width:100%}
.place>span:first-child{flex:1 1 auto;min-width:48px}
.place .value{flex:0 1 auto;max-width:62%;color:var(--bad)}
.place[data-tier="review"] .value{color:var(--text-2)}
.gap4{height:4px;flex:none}
.foot{display:flex;justify-content:flex-end;padding:0 6px 6px;flex:none}
.foot[data-line="true"]{box-shadow:inset 0 1px 0 var(--line);padding-top:6px}
.busy{height:32px;flex:none;display:flex;align-items:center;gap:8px;padding:0 10px;color:var(--text-2)}
.busy .ring{stroke:var(--n5)}
.busy .arc{stroke:var(--n11)}
.empty{display:flex;flex-direction:column;align-items:center;gap:14px;padding:20px 16px 24px}
.empty .dots{display:flex;gap:6px}
.empty .dots i{width:8px;height:8px;border-radius:50%;background:var(--good)}
.empty .words{display:flex;flex-direction:column;align-items:center;gap:2px}

.copy{height:28px;padding:0 10px 0 8px;display:flex;align-items:center;gap:5px;border-radius:6px;background:var(--ink);color:var(--on-ink)}
.copy .icon{color:var(--on-ink)}
.copy:focus-visible{outline:none;box-shadow:0 0 0 1px var(--surface),0 0 0 3px var(--text)}

.card{width:320px;padding:12px;display:flex;flex-direction:column;gap:12px}
.card-head{height:22px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px}
.badges{display:flex;align-items:center;gap:8px;min-width:0}
.badge{height:22px;padding:0 8px 0 6px;display:flex;align-items:center;gap:5px;border-radius:4px;background:var(--badge);font-size:12px;line-height:16px;letter-spacing:0;flex:none}
.badge[data-kind="unsure"]{background:var(--unsure-bg);color:var(--unsure)}
.badge[data-kind="unsure"] .icon{color:var(--unsure)}
.link{font-size:12px;line-height:16px;letter-spacing:0;color:var(--text-2);text-decoration:underline 1px var(--n7);text-underline-offset:3px;flex:none;white-space:nowrap}
.link:hover{color:var(--text);text-decoration-color:currentColor}
.finding{display:flex;flex-direction:column;gap:12px}
.finding+.finding{padding-top:8px}
.say{display:flex;flex-direction:column;gap:2px}
.title{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.title b{flex:1;font-size:14px;line-height:20px;font-weight:600;letter-spacing:-0.006em;text-wrap:pretty}
.say p{color:var(--text-2);text-wrap:pretty}
.diff{display:flex;flex-direction:column;padding:3px 0;border-radius:4px;background:var(--well)}
.diff div{min-height:26px;display:flex;align-items:flex-start;gap:8px;padding:0 8px}
.diff div>span{padding:5px 0}
.diff .swatch{margin-top:8px}
.diff .sign{width:8px;flex:none}
.diff .minus{color:var(--bad)}
.diff .plus{color:var(--good)}
.diff .code{flex:1 1 0%;min-width:0;white-space:pre-wrap;word-break:break-all}
.swatch{width:10px;height:10px;flex:none;border-radius:3px;box-shadow:inset 0 0 0 1px rgb(0 0 0/10%)}
.facts{display:grid;grid-template-columns:auto 1fr;column-gap:12px;row-gap:4px;padding:8px;border-radius:4px;background:var(--well)}
.facts dt{color:var(--text-2)}
.facts dd{overflow-wrap:anywhere}
.answer{--tap:rgb(0 0 0/3%);--tap-hover:rgb(0 0 0/6%);min-height:32px;display:flex;align-items:center;gap:6px;padding:4px 4px 4px 9px;border-radius:6px;background:var(--well)}
.answer:not([data-answer]){--tap:color-mix(in srgb,var(--unsure) 6%,transparent);--tap-hover:color-mix(in srgb,var(--unsure) 10%,transparent);background:var(--unsure-bg);color:var(--unsure)}
.answer:not([data-answer]) .icon{color:var(--unsure)}
.answer>span{flex:1;min-width:0}
.answer[data-answer]>span{color:var(--text-2)}
.answer button{height:24px;padding:0 8px;flex:none;display:flex;align-items:center;border-radius:4px;white-space:nowrap;background:var(--tap)}
.answer button:hover{background:var(--tap-hover)}
.ui[data-theme="dark"] .answer{--tap:rgb(255 255 255/5%);--tap-hover:rgb(255 255 255/9%)}
.ui[data-theme="dark"] .answer:not([data-answer]){--tap:color-mix(in srgb,var(--unsure) 8%,transparent);--tap-hover:color-mix(in srgb,var(--unsure) 14%,transparent)}
.card.swap-copy{position:absolute;left:0;top:0;margin:0;max-height:none;pointer-events:none}
.docked .card.swap-copy{position:absolute;translate:none}
.swap-veil{position:absolute;left:0;right:0;bottom:0;background:var(--surface);pointer-events:none}
.card-foot{display:flex;align-items:center;justify-content:space-between;gap:8px}
.where{display:flex;align-items:center;gap:4px;min-width:0;flex-wrap:wrap}
.where code{padding:1px 4px;border-radius:4px;background:var(--badge);color:var(--text);white-space:nowrap}
.where span{font-size:12px;line-height:16px;letter-spacing:0;color:var(--text-2)}

.settings{width:240px;padding:4px;display:flex;flex-direction:column}
.head{height:34px;flex:none;display:flex;align-items:center;padding:0 5px 0 8px}
.head .brand{display:flex;align-items:baseline;gap:6px}
.head .brand b{font-weight:600}
.square{width:22px;height:22px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:4px}
.square:hover{background:var(--hover)}
.head .square{margin-left:auto}
.back-head{height:34px;flex:none;display:flex;align-items:center;gap:4px;padding:0 8px 0 4px;width:100%;border-radius:4px}
.back-head:hover .square{background:var(--hover)}
.back-head:focus-visible{outline:none}
.back-head:focus-visible .square{box-shadow:inset 0 0 0 2px var(--text)}
.back-head b{font-weight:600}
.row{height:32px;flex:none;display:flex;align-items:center;gap:8px;padding:0 9px 0 8px;border-radius:4px;width:100%}
button.row:hover{background:var(--hover)}
.row .trail{display:flex;align-items:center;gap:6px;flex:none;color:var(--text-2);font-size:12px;line-height:16px;font-feature-settings:"tnum"}
.row .trail.wide{gap:8px}
.row[data-off="true"]{color:var(--text-2)}
.row[data-off="true"] .icon{color:var(--n8)}
.row .hint{display:none;color:var(--hint);font-size:12px;line-height:16px;letter-spacing:0}
.row[data-off="false"]:hover .hint{display:block}
.row[data-off="false"]:hover .state{display:none}
.switch{width:24px;height:14px;flex:none;display:flex;align-items:center;justify-content:flex-end;padding:2px;border-radius:4px;background:var(--track)}
.switch i{width:10px;height:10px;border-radius:2.5px;background:var(--surface)}
.switch[data-on="false"]{justify-content:flex-start;background:var(--track-off)}
.menu{position:fixed;width:148px;padding:4px;display:flex;flex-direction:column;gap:2px;pointer-events:auto;background:var(--surface);border-radius:8px;box-shadow:var(--elevation)}
.menu button.row:hover{background:var(--hover)}
.menu .row:focus-visible{outline:none}
.menu:not(:hover) .row:focus{background:var(--hover)}
.row[aria-expanded="true"]{background:var(--hover)}
.menu .row .tick{width:14px;flex:none;display:flex}
.menu .row .tick .icon{color:var(--text)}
.menu .row small{font-size:12px;line-height:16px;color:var(--text-2)}
.page-ring{position:fixed;inset:2px;border-radius:4px;box-shadow:0 0 0 1px var(--page-ring);pointer-events:none}
.page-chips{position:fixed;left:8px;top:8px;display:flex;gap:2px;pointer-events:auto}
.page-chip{height:18px;padding:0 7px 0 5px;display:flex;align-items:center;gap:4px;border-radius:4px;background:var(--chip);color:#fff;font-size:11px;line-height:18px;letter-spacing:0.005em;box-shadow:0 0 0 0.5px rgb(0 0 0/10%),0 1px 2px rgb(0 0 0/16%)}
.page-chip .icon{color:#fff}
.page-chip[data-tier="review"]{background:var(--chip-review)}
.list,.settings{transform-origin:bottom right}
.menu{transform-origin:top right}
.card{transform-origin:top left}
.docked[data-above="true"] .card{transform-origin:bottom left}
.page{display:flex;flex-direction:column}
.leaving,.instant{transition:none!important}
.exits{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}
@media (prefers-reduced-motion:no-preference){
  .ui:not(.still) :is(.switch,.switch i){transition:background-color 150ms ease}
  .bar{transition:scale 150ms cubic-bezier(0.23,0.88,0.26,0.92)}
  .digits{transition:width 250ms cubic-bezier(0.23,0.88,0.26,0.92)}
  .bar[data-bump]{scale:1.02}
  .ui:not(.still) .count{transition:background-color 150ms ease}
  .panel,.menu{transition:opacity 180ms cubic-bezier(0.32,0.72,0,1),transform 180ms cubic-bezier(0.32,0.72,0,1)}
  @starting-style{
    .panel,.menu{opacity:0;transform:scale(0.97)}
  }
}
@media (forced-colors:active){
  .count,.page-chip{forced-color-adjust:none;background:CanvasText;color:Canvas}
  .page-ring{box-shadow:0 0 0 1px CanvasText}
}
`;

const cssText = (): string => `${paletteCss()}${RULES}`;

export { cssText };
