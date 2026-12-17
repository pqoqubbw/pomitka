const SIDE_KEY = "pomitka:side";

const EDGE = 8;
const FADE = 28;

const revealScript = (): string =>
  `(()=>{const v=document.querySelector(".side-viewport");if(!v)return;try{const t=sessionStorage.getItem(${JSON.stringify(SIDE_KEY)});if(t!==null)v.scrollTop=Number(t)}catch{}const a=v.querySelector('[aria-current="page"]');if(a){const b=v.getBoundingClientRect(),r=a.getBoundingClientRect(),top=Math.max(b.top+${FADE},0)+${EDGE},end=Math.min(b.bottom,innerHeight)-${EDGE};if(r.top<top||r.bottom>end)v.scrollTop+=r.top-(top+end-r.height)/2}const s=document.createElement("style");s.textContent=".side-viewport{--side-start:"+v.scrollTop+"px}";document.head.append(s)})()`;

export { SIDE_KEY, revealScript };
