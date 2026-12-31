import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { iframeTabindex } from "../src/rules/iframe-tabindex";
import { imageAlt } from "../src/rules/image-alt";
import { labelInName } from "../src/rules/label-in-name";
import { linkInText } from "../src/rules/link-in-text";
import { name } from "../src/rules/name";
import { orientationLock } from "../src/rules/orientation-lock";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { ICON_FONT } from "./icon-font";

const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const POLL = { interval: 50, timeout: 5000 };

const FALLBACK_LAID_OUT_PX = 20;

const LANDSCAPE = { height: 500, width: 900 };

const PORTRAIT = { height: 896, width: 414 };

const IMAGE = `src="${PNG}" width="40" height="40"`;

const AREAS = `
  <section>
    <img ${IMAGE} usemap="#m1" alt="Map" data-expect="name:certain" />
    <map name="m1"><area href="/a" coords="0,0,10,10" /></map>

    <img ${IMAGE} usemap="#m2" alt="Map" />
    <map name="m2"><area href="/a" title="A" coords="0,0,10,10" /><area href="/b" aria-label="B" coords="10,0,20,10" /></map>

    <map name="unused"><area href="/x" coords="0,0,10,10" /></map>

    <img ${IMAGE} usemap="#m3" alt="Map" />
    <map name="m3"><area href="/a" alt="" coords="0,0,10,10" /><area href="/a" alt="A" coords="10,0,20,10" /></map>

    <img ${IMAGE} usemap="#m4" alt="Map" data-expect="name:certain" />
    <map name="m4"><area href="/b" alt="" coords="0,0,10,10" /><area href="/c" alt="C" coords="10,0,20,10" /></map>

    <img ${IMAGE} usemap="#m5" alt="Map" />
    <map name="m5"><area href="/a" alt="A" coords="0,0,10,10" /></map>
    <map name="m5"><area href="/b" coords="0,0,10,10" /></map>

    <img ${IMAGE} usemap="#m6" alt="Map" style="display: none" />
    <map name="m6"><area href="/a" coords="0,0,10,10" /></map>

    <img ${IMAGE} usemap="#m7" alt="Map" aria-hidden="true" />
    <map name="m7"><area href="/a" coords="0,0,10,10" /></map>

    <img ${IMAGE} usemap="#m8" alt="Map" />
    <map name="m8"><area coords="0,0,10,10" /><area href="/a" aria-hidden="true" coords="0,0,10,10" /></map>

    <img ${IMAGE} usemap="#m9" alt="Map" data-expect="name:certain name:certain" />
    <map name="m9"><area href="/a" coords="0,0,10,10" /><area href="/b" coords="10,0,20,10" /></map>

    <img ${IMAGE} usemap="#m10" alt="" data-expect="name:certain" />
    <map name="m10"><area href="/ios" alt="" coords="0,0,10,10" /></map>

    <img ${IMAGE} usemap="#m11" alt="" />
    <map name="m11"><area href="/ios" alt="App Store" coords="0,0,10,10" /></map>
  </section>
`;

const GRAPHICS = `
  <section>
    <svg role="graphics-document" width="10" height="10" data-expect="image-alt:certain"></svg>
    <svg role="graphics-symbol" width="10" height="10" data-expect="image-alt:certain"></svg>
    <svg role="graphics-document document" width="10" height="10" data-expect="image-alt:certain"></svg>
    <svg role="img" width="10" height="10" data-expect="image-alt:certain"></svg>
    <svg role="graphics-document" width="10" height="10"><title>Sales chart</title></svg>
    <svg role="graphics-document" width="10" height="10" aria-label="Sales"></svg>
    <svg width="10" height="10"><path d="M0 0h10v10z"></path></svg>
    <svg role="graphics-foo" width="10" height="10"></svg>
    <button><svg role="img" width="10" height="10"></svg>Save</button>
    <svg role="graphics-document" aria-hidden="true" width="10" height="10"></svg>
    <div role="graphics-document"></div>
  </section>
`;

const OBJECTS = `
  <section>
    <object type="image/png" data="${PNG}" width="20" height="20" data-expect="image-alt:certain"></object>
    <object type="image/png" data="${PNG}" width="20" height="20" title="Logo"></object>
    <object type="image/png" data="${PNG}" width="20" height="20" data-expect="image-alt:review"><span>Logo</span></object>
    <object id="broken" type="image/png" data="/missing-pomitka-image.png" width="20" height="20">Fallback text</object>
    <object id="spaced" type="image/png" data="/missing-pomitka-logo.png" width="20" height="20" data-expect="image-alt:certain">&nbsp;</object>
    <object data="${PNG}#logo.png" width="20" height="20" data-expect="image-alt:review"></object>
    <object type="application/pdf" data="${PNG}" width="20" height="20"></object>
    <object type="image/png" data="${PNG}" width="20" height="20" role="img" data-expect="image-alt:certain"></object>
  </section>
`;

const DIALOGS = `
  <section>
    <div role="dialog" data-expect="name:review">content</div>
    <div role="alertdialog" data-expect="name:review">content</div>
    <dialog open data-expect="name:review">plain dialog</dialog>
    <div role="dialog" aria-label="Settings">content</div>
    <div role="dialog" aria-labelledby="dialog-title"><h2 id="dialog-title">Share</h2></div>
    <div role="tooltip" data-expect="name:review"></div>
    <div role="tooltip">Copy link</div>
    <div role="tooltip" style="opacity: 0"></div>
    <dialog></dialog>
  </section>
`;

const LABELS = `
  <style>
    .pseudo::before { content: "Begin "; }
    .funnel::before { content: url("${PNG}"); display: inline-block; width: 17px; height: 20px; }
    .wordmark::before { content: url("${PNG}"); display: inline-block; width: 120px; height: 20px; }
    .icon-glyph { font-family: "Material Symbols Outlined", monospace; }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
    .badge { background: #eee; padding: 0 4px; border-radius: 4px; }
  </style>
  <section>
    <button aria-label="Close dialog" data-expect="label-in-name:certain">Cancel</button>
    <a href="#home" aria-label="Accueil" data-expect="label-in-name:certain">Home</a>
    <button aria-label="Envoyer" data-expect="label-in-name:certain">Submit</button>
    <a href="#f" aria-label="Follow" style="display:inline-block;overflow:hidden;width:60px;height:20px;white-space:nowrap">Follow Following</a>
    <button aria-label="Save" style="overflow:hidden;height:20px;line-height:20px">Save<br>Saving</button>
    <button aria-labelledby="profile-label" data-expect="label-in-name:certain">Edit</button>
    <span id="profile-label">Profile settings</span>
    <div role="tab" tabindex="0" aria-label="Settings" data-expect="label-in-name:certain">Profile</div>
    <div role="switch" aria-checked="false" tabindex="0" aria-label="Dark mode">Night theme</div>
    <a href="#more" aria-label="Open the report" data-expect="label-in-name:certain">Read <span>more</span></a>

    <button id="self" aria-labelledby="self file">Delete</button>
    <span id="file">file.txt</span>
    <button aria-label="Close"><span class="icon-glyph">close</span></button>
    <button aria-label="Dismiss"><span class="icon-glyph">close</span></button>
    <button aria-label="Inbox">Inbox <span>3</span></button>
    <button aria-label="Docs">Docs <span class="badge">New</span></button>
    <a href="#post" aria-label="Read: Title"><h3>Title</h3><p>Excerpt words here</p></a>
    <button aria-label="Next page">Next<span class="sr-only"> page</span></button>
    <button aria-label="Next">Next<span class="sr-only"> page</span></button>
    <button aria-label="Don't save">Don’t save</button>
    <button aria-label="Sign in">Sign<br />in</button>
    <button aria-label="Download">Down&shy;load</button>
    <button aria-label="Download">Down&#8203;load</button>
    <button aria-label="保存する">保存</button>
    <button aria-label="Save draft now">Draft save</button>
    <button aria-label="Send the message">Send message</button>
    <button aria-label="Close">x</button>
    <button aria-label="Close">×</button>
    <button aria-label="Frequently asked questions">FAQ</button>
    <button aria-label="Go" class="pseudo">Start</button>
    <button aria-label="Open panel" class="funnel" data-expect="label-in-name:certain">Filter by</button>
    <button aria-label="Open panel" class="funnel" data-expect="label-in-name:review"><span style="font-size: 11px; color: #555">Filter by</span></button>
    <button aria-label="Open panel" class="wordmark">Filter by</button>
    <button aria-label="Run">Go <code>now</code></button>
    <button aria-label="Save">Save <span aria-hidden="true">now</span></button>
    <button aria-label="Search"><span aria-hidden="true">Find</span></button>
    <button aria-label="Find" style="font-family: 'Material Icons', monospace">search</button>
    <button aria-label="Close dialog" style="font-family: ui-sans-serif, system-ui, 'Segoe UI Symbol'" data-expect="label-in-name:certain"><span>Cancel</span></button>
    <button aria-label="Submit the order">Submit</button>
    <button aria-label="Cafe menu">Café menu</button>
    <button aria-label="Close">CLOSE</button>
    <button>Cancel</button>
    <div role="gridcell" aria-label="Row one">Other</div>
    <button aria-label="Save"><span style="font-size: 0">Hidden</span>Save</button>
    <button aria-label="Save"><span style="color: transparent">Hidden</span>Save</button>
    <a href="#logo" aria-label="Home" style="display: inline-block; width: 80px; overflow: hidden; text-indent: -9999px">Logo text</a>
    <button aria-label="Archive" style="opacity: 0">Delete</button>
    <button aria-label="Save" aria-hidden="true" tabindex="-1">Store</button>
    <button aria-label="Learn more (opens a new tab)">Learn more (new tab)</button>
  </section>
`;

const LINKS = `
  <style>
    .links p, .links div { color: #333; font: 16px/1.5 Arial, sans-serif; }
    .links a { color: #555; text-decoration: none; }
    .night { position: relative; }
    .night::before { content: ""; position: absolute; inset: 0; background: #102030; }
    .stack { display: grid; }
    .stack::before { content: ""; background: #102030; }
    .stack::before, .stack > * { grid-area: 1 / 1; }
    .slides { position: relative; overflow: hidden; }
    .under { position: absolute; inset: 0; background: #102030; }
    .barred { position: relative; padding-left: 20px; }
    .barred::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: #36c; }
    .links .after { position: relative; }
    .links .after::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 1px; background: currentColor; }
  </style>
  <section class="links">
    <p>Read <a href="#1" data-expect="link-in-text:certain">the docs</a> today.</p>
    <p>Read <a href="#2"><span style="text-decoration: underline">the docs</span></a> today.</p>
    <p>Read <a href="#3" style="background-image: linear-gradient(currentColor, currentColor); background-size: 100% 1px; background-repeat: no-repeat; background-position: 0 100%">the docs</a> today.</p>
    <p>Read <a href="#4" class="after">the docs</a> today.</p>
    <p>Read <a href="#5" style="font-weight: 600">the docs</a> today.</p>
    <p>Read <a href="#6" style="color: #333">the docs</a> today.</p>
    <p style="color: #000">Read <a href="#7" style="color: #0066cc">the docs</a> today.</p>
    <p style="color: #111">Read <a href="#8" style="color: #0057b8" data-expect="link-in-text:certain">the docs</a> today.</p>
    <p style="text-decoration: underline">all <a href="#9">link</a> words</p>
    <p>Read <u><a href="#10">the docs</a></u> today.</p>
    <nav><a href="#11">One</a> / <a href="#12">Two</a> words</nav>
    <div style="display: flex">Label text <a href="#13">link</a></div>
    <div aria-label="Breadcrumb">Home path <a href="#14">docs</a></div>
    <p><a href="#15">Whole line link</a></p>
    <p style="width: 300px">Some words here<br /><a href="#16">alone on its line</a></p>
    <p>Email: <a href="#17">me at example</a></p>
    <p>Read <a href="#18" style="border-bottom: 1px solid">the docs</a> today.</p>
    <p>Read <a href="#19" style="box-shadow: 0 1px 0 currentColor">the docs</a> today.</p>
    <p>Read <a href="#20" style="outline: 1px dotted">the docs</a> today.</p>
    <p>Read <a href="#21" style="background-color: #ffd">the docs</a> today.</p>
    <p>Read <a href="#22" style="font-family: Georgia, serif">the docs</a> today.</p>
    <p>Read <a href="#23" style="font-style: italic">the docs</a> today.</p>
    <p>Read <a href="#24" style="display: inline-block" data-expect="link-in-text:certain">the docs</a> today.</p>
    <p>Read <a href="#25"><img src="${PNG}" width="8" height="8" alt="" /> the docs</a> today.</p>
    <p>See <a href="#26" data-expect="link-in-text:certain"><span>this page</span></a> now.</p>
    <p>Read <a href="#27" style="background: linear-gradient(#555, #999); background-clip: text; color: transparent">the docs</a> today.</p>
    <p>Read <a href="#28" style="text-transform: uppercase">the docs</a> today.</p>
    <p>Read <a href="#29" style="color: #999">the docs</a> today.</p>
    <p>Check out <a href="#47">our full range of services →</a></p>
    <p>Read <a href="#51" data-expect="link-in-text:certain">the docs<span style="display: none"> →</span></a> today.</p>
    <p>Read <a href="#52" data-expect="link-in-text:certain">the docs<span style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)"> »</span></a> today.</p>
    <p style="color: rgb(0 0 0 / 0.6)">Read <a href="#53" style="color: #c9252e">the docs</a> today.</p>
    <div style="background: #fff"><div style="background: rgb(245 247 249 / 0.6)"><p style="color: rgb(36 36 36 / 0.7)">Read <a href="#54" style="color: #9333ea" data-expect="link-in-text:certain">the docs</a> today.</p></div></div>
    <div style="background: linear-gradient(#fff, #eee)"><p style="color: rgb(0 0 0 / 0.6)">Read <a href="#55" style="color: #c9252e">the docs</a> today.</p></div>
    <section style="position: relative; background: #fff"><div style="position: absolute; inset: 0; background: #102030"></div><p style="position: relative; color: #aebccc">Read <a href="#57" style="color: #fff; border-bottom: 1px solid #fff">the docs</a> today.</p></section>
    <section class="night" style="background: #fff"><p style="position: relative; color: #aebccc">Read <a href="#58" style="color: #fff; border-bottom: 1px solid #fff">the docs</a> today.</p></section>
    <section style="background: #fff"><p style="color: #aebccc">Read <a href="#59" style="color: #fff; border-bottom: 1px solid #fff" data-expect="link-in-text:certain">the docs</a> today.</p></section>
    <div style="filter: invert(1)"><p>Read <a href="#60">the docs</a> today.</p></div>
    <section class="stack" style="background: #fff"><p style="position: relative; color: #aebccc">Read <a href="#61" style="color: #fff; border-bottom: 1px solid #fff">the docs</a> today.</p></section>
    <section style="background: #fff; box-shadow: inset 0 0 0 900px #102030"><p style="color: #aebccc">Read <a href="#62" style="color: #fff; border-bottom: 1px solid #fff">the docs</a> today.</p></section>
    <section class="barred" style="background: #fff"><p style="color: rgb(36 36 36 / 0.7)">Read <a href="#63" style="color: #9333ea">the docs</a> today.</p></section>
    <section class="slides" style="background: #fff"><div class="under"></div><div style="margin-left: 100%; width: 100%"><p style="position: relative; color: #aebccc">Read <a href="#64" style="color: #fff; border-bottom: 1px solid #fff">the docs</a> today.</p></div></section>
    <section class="slides" style="background: #fff"><div class="under"></div><div style="transform: translateY(120px)"><p style="position: relative; color: #aebccc">Read <a href="#69" style="color: #fff; border-bottom: 1px solid #fff">the docs</a> today.</p></div></section>
    <section class="slides" style="background: #fff"><div class="under"></div><div style="translate: 0 120px"><p style="position: relative; color: #aebccc">Read <a href="#70" style="color: #fff; border-bottom: 1px solid #fff">the docs</a> today.</p></div></section>
    <section class="slides" style="background: #fff"><div class="under"></div><div style="transform: translateY(0)"><p style="position: relative; color: #aebccc">Read <a href="#71" style="color: #fff; border-bottom: 1px solid #fff">the docs</a> today.</p></div></section>
    <section style="background: #fff; overflow: hidden"><p style="color: #aebccc">Read <a href="#72" style="color: #fff; border-bottom: 1px solid #fff" data-expect="link-in-text:certain">the docs</a> today.</p></section>
    <section style="background: #fff; height: 60px; overflow: hidden"><div style="height: 60px; overflow-y: auto"><div style="height: 90px"></div><p style="color: #aebccc">Read <a href="#73" style="color: #fff; border-bottom: 1px solid #fff" data-expect="link-in-text:certain">the docs</a> today.</p></div></section>
    <div style="background: #fff; filter: drop-shadow(0 2px 6px rgb(0 0 0 / 0.2)) drop-shadow(0 1px 1px #000)"><p>Read <a href="#65" data-expect="link-in-text:certain">the docs</a> today.</p></div>
    <div style="filter: drop-shadow(0 2px 6px rgb(0 0 0 / 0.2))"><p>Read <a href="#66">the docs</a> today.</p></div>
    <div style="filter: brightness(1)"><p>Read <a href="#67" data-expect="link-in-text:certain">the docs</a> today.</p></div>
    <section style="background: #fff; box-shadow: inset 0 0 0 1px #102030, 0 10px 15px -3px #102030"><p style="color: rgb(36 36 36 / 0.7)">Read <a href="#68" style="color: #9333ea" data-expect="link-in-text:certain">the docs</a> today.</p></section>
    <p>Read <a href="#56">the docs <span style="display: contents">→</span></a> today.</p>
    <p>Pick <a href="#48" data-expect="link-in-text:certain">from → to</a> today.</p>
    <p>Lisez <a href="#49" data-expect="link-in-text:certain">« Le Monde »</a> ce matin.</p>
    <ol>
      <li style="display: inline"><a href="#80">Shops</a>&gt;</li><li style="display: inline"><a href="#81">Brands</a>&gt;</li><li style="display: inline">Neopasa</li>
    </ol>
    <p>You are here: <a href="#82">Home</a> / <a href="#83">Shoes</a> <span>/</span> Boots</p>
    <p><a href="#86" data-expect="link-in-text:certain">Reuters</a>/Ipsos poll shows voters are split.</p>
    <p><a href="#87" data-expect="link-in-text:review">Settings</a> &gt; Privacy lets you change this at any time</p>
    <p>We tested two systems: <a href="#88" data-expect="link-in-text:certain">iOS</a>/Android users were asked.</p>
    <p>Every he/<a href="#89" data-expect="link-in-text:certain">she</a>/they form is fine here.</p>
    <p>Read »<a href="#90" data-expect="link-in-text:certain">Dagens Nyheter</a>» today please.</p>
    <p><a href="#91">Home</a> › <a href="#92">Shoes</a> › Trail runner with a wide toe box for winter roads</p>
    <p><a href="#99" data-expect="link-in-text:review">トヨタ</a> / ホンダは来年から新しい電気自動車を世界中で販売すると発表した</p>
    <p><a href="#101">ホーム</a> / 商品一覧</p>
    <p><a href="#105" data-expect="link-in-text:review">ホーム</a> / 初心者でも失敗しないランニングシューズの選び方</p>
    <p><a href="#102" data-expect="link-in-text:review">ホーム</a> &gt; 初心者でも失敗しないランニングシューズの選び方</p>
    <p><a href="#103" data-expect="link-in-text:review">Home</a> › How to choose the right running shoes</p>
    <p><a href="#104" data-expect="link-in-text:certain">Settings</a> &gt; Privacy lets you change this at any time.</p>
    <p>Photo: <a href="#93" data-expect="link-in-text:certain">AFP</a>/Getty Images</p>
    <p>You are here: <a href="#94">Home</a> &gt; <a href="#95">Shoes</a> &gt; <a href="#96">Boots</a></p>
    <p><a href="#97">Home</a> / Winter boots</p>
    <p><span>Read the full story in the paper:</span> <a href="#98" data-expect="link-in-text:certain">AFP</a></p>
    <p>Open <a href="#84" data-expect="link-in-text:certain">Settings</a> &gt; Privacy first.</p>
    <p>Lisez « <a href="#85" data-expect="link-in-text:certain">Le Monde</a> » ce matin.</p>
    <p>Pass <a href="#50" data-expect="link-in-text:certain">Array&lt;string&gt;</a> here.</p>
    <p>Read <a href="#30"><span style="text-decoration: underline; text-decoration-color: #555">the</span> docs</a> today.</p>
    <p>Read <a href="#31" style="color: rgb(85 85 85 / 0.5)">the docs</a> today.</p>
    <p>Read <a href="#32" style="opacity: 0.8">the docs</a> today.</p>
    <p>Read <a style="color: #999">no href</a> today.</p>
    <p>Read <a href="#33" style="text-decoration: underline transparent" data-expect="link-in-text:certain">the docs</a> today.</p>
    <p>Read <span><a href="#34" data-expect="link-in-text:certain">the docs</a></span> today.</p>
    <p><span>Read the</span> <a href="#35" data-expect="link-in-text:certain">docs</a> <span>today.</span></p>
    <p style="background: #fff">Read <a href="#36" style="background: #fff; border-bottom: 1px solid #fff" data-expect="link-in-text:certain">the docs</a> today.</p>
    <p><a href="#37">One</a> <a href="#38">two</a></p>
    <p>Read <span style="display: contents"><a href="#39" data-expect="link-in-text:certain">the docs</a></span> today.</p>
    <p><span style="display: inline-flex; padding: 0 6px; background: #eee">Beta</span> <a href="#40">release notes</a></p>
    <p>Read <a href="#41" style="border-left: 3px solid; padding-left: 4px">the docs</a> today.</p>
    <p>Read <a href="#42" style="border-right: 3px solid; padding-right: 4px">the docs</a> today.</p>
    <div style="background: #fff"><p style="color: rgb(33 37 41 / 0.75)">Designed by <a href="#43" style="color: #0d6efd" data-expect="link-in-text:certain">the team</a> with help.</p></div>
    <div style="background: #fff"><p style="color: #999">Designed by <a href="#46" style="color: transparent">the team</a> with help.</p></div>
    <div style="background: #fff"><p style="color: rgb(0 0 0 / 0.9)">Designed by <a href="#44" style="color: rgb(0 90 255 / 0.6)">the team</a> with help.</p></div>
    <div style="background: #fff; position: relative"><img src="${PNG}" alt="" style="position: absolute; inset: 0; width: 100%; height: 100%"><p style="position: relative; color: rgb(33 37 41 / 0.75)">Designed by <a href="#45" style="color: #0d6efd">the team</a> with help.</p></div>
  </section>
`;

const FRAMES = `
  <section>
    <iframe class="wait" title="a" tabindex="-1" srcdoc="<button>Go</button>" data-expect="iframe-tabindex:certain" data-expect-aaa="iframe-tabindex:certain"></iframe>
    <iframe class="wait" title="b" tabindex="-1" srcdoc="<body contenteditable>x</body>" data-expect="iframe-tabindex:certain" data-expect-aaa="iframe-tabindex:certain"></iframe>
    <iframe class="wait" title="c" tabindex="-1" srcdoc="<button tabindex=-1>Go</button>"></iframe>
    <iframe class="wait" title="d" tabindex="-1" srcdoc="<button hidden>Go</button><button disabled>No</button><div inert><a href=#>x</a></div><a>no href</a>"></iframe>
    <iframe class="wait" title="e" tabindex="-1" srcdoc="<div style='display:none'><button>Go</button></div><p>text</p>"></iframe>
    <iframe class="wait" title="f" tabindex="-1" style="display: none" srcdoc="<button>Go</button>"></iframe>
    <div inert><iframe class="wait" title="g" tabindex="-1" srcdoc="<button>Go</button>"></iframe></div>
    <iframe title="h" tabindex="-1" sandbox srcdoc="<button>Go</button>" data-expect="iframe-tabindex:review" data-expect-aaa="iframe-tabindex:review"></iframe>
    <iframe class="wait" title="i" tabindex="-1" sandbox="allow-same-origin" srcdoc="<button>Go</button>" data-expect="iframe-tabindex:certain" data-expect-aaa="iframe-tabindex:certain"></iframe>
    <iframe class="wait" title="j" srcdoc="<button>Go</button>"></iframe>
    <iframe class="wait" title="k" tabindex="0" srcdoc="<button>Go</button>"></iframe>
    <iframe class="wait" title="l" tabindex="-1" aria-hidden="true" srcdoc="<button>Go</button>"></iframe>
    <iframe class="wait" title="m" tabindex="-1" width="0" height="0" style="border: 0" srcdoc="<button>Go</button>"></iframe>
    <iframe class="wait" title="p" tabindex="-1" width="1" height="1" srcdoc="<a href='/'>Home</a>"></iframe>
    <iframe class="wait" title="n" tabindex="abc" srcdoc="<button>Go</button>"></iframe>
    <iframe class="wait" title="o" tabindex="-0" srcdoc="<button>Go</button>"></iframe>
  </section>
`;

const MODAL_FRAME = `
  <section>
    <iframe class="wait" title="behind" tabindex="-1" srcdoc="<button>Go</button>"></iframe>
    <dialog id="modal"><button>Inside</button></dialog>
  </section>
`;

const ORIENTATION = `
  <style>
    .full { width: 100vw; height: 100vh; }
    .small { width: 24px; height: 24px; }
    .same { transform: rotate(90deg); }
    .multi { transform: scale(1.1) rotate(0deg); }
    .flip { transform: none; }
    @media (orientation: landscape) {
      .lock { transform: rotate(90deg); }
      .centered { transform: translate(-50%, -50%) rotate(90deg); }
      .icon { transform: rotate(90deg); }
      .turn { transform: rotate(360deg); }
      .same { transform: rotate(90deg); }
      .multi { transform: rotate(90deg); }
      .flip { transform: rotate(-90deg); }
    }
    @media (orientation: portrait) {
      .portrait { rotate: 90deg; }
    }
    @layer base {
      @media (orientation: landscape) { .layered { transform: rotate(90deg); } }
    }
    @supports (display: block) {
      @media screen and (orientation: landscape) { .supported { rotate: 270deg; } }
    }
    .nest { @media (orientation: landscape) { transform: rotate(90deg); } }
    .nest-rule { & .inner { @media (orientation: landscape) { rotate: 90deg; } } }
    @media (min-width: 1px) {
      @media (orientation: landscape) { .deep { transform: rotate(-90deg); } }
    }
    @media (orientation: landscape) {
      .full::before { transform: rotate(90deg); }
    }
  </style>
  <section>
    <div class="full lock" data-expect="orientation-lock:certain"></div>
    <div class="full centered" data-expect="orientation-lock:certain"></div>
    <div class="small icon" data-expect="orientation-lock:review"></div>
    <div class="full turn"></div>
    <div class="full portrait" data-expect="orientation-lock:review"></div>
    <div class="full same"></div>
    <div class="full multi" data-expect="orientation-lock:review"></div>
    <div class="full flip" data-expect="orientation-lock:certain"></div>
    <div class="full layered" data-expect="orientation-lock:certain"></div>
    <div class="full supported" data-expect="orientation-lock:certain"></div>
    <div class="full deep" data-expect="orientation-lock:certain"></div>
    <div class="full nest" data-expect="orientation-lock:certain"></div>
    <div class="nest-rule"><div class="full inner" data-expect="orientation-lock:certain"></div></div>
    <div class="full lock" style="transform: none"></div>
    <div class="full"></div>
  </section>
`;

const landscape = (): boolean => matchMedia("(orientation: landscape)").matches;

const framesReady = (): boolean =>
  [...document.querySelectorAll<HTMLIFrameElement>("iframe.wait")].every(
    (frame) =>
      frame.contentDocument?.readyState === "complete" &&
      frame.contentDocument.URL !== "about:blank"
  );

const shownText = (selector: string): number => {
  const range = document.createRange();

  range.selectNodeContents(document.querySelector(selector) ?? document.body);

  return range.getClientRects().length;
};

const issuesOn = (engine: Engine, el: Element): string[] =>
  [...engine.issues.values()]
    .filter((issue) => issue.el === el)
    .map((issue) => `${issue.rule}:${issue.tier}:${issue.wcag ?? ""}`);

describe("names, labels, links, frames and orientation", () => {
  let engine: Engine | null = null;

  afterEach(async () => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    document.documentElement.removeAttribute("style");
    await page.viewport(PORTRAIT.width, PORTRAIT.height);
  });

  it("checks that the name contains the visible label", async () => {
    document.body.innerHTML = LABELS;
    engine = await audit("aa", [labelInName]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about words beside a picture only once the picture has a size", async () => {
    document.body.innerHTML =
      '<a class="photo" href="/a" aria-label="Nike Air Max" style="display:inline-block"><img alt=""><span style="display:block">Sold out</span></a><a class="icon" href="/b" aria-label="Compte" style="display:inline-flex"><img alt=""><span>Connexion</span></a>';

    engine = await audit("aa", [labelInName]);

    const live = engine;
    const tiers = (): string[] =>
      [...live.issues.values()].map(
        (issue) => `${issue.el.className}:${issue.tier}`
      );

    expect(tiers()).toStrictEqual([]);

    for (const [selector, side] of [
      [".photo img", 200],
      [".icon img", 24],
    ] as const) {
      const canvas = document.createElement("canvas");

      canvas.width = side;
      canvas.height = side;

      const img = document.querySelector<HTMLImageElement>(selector);

      if (img !== null) {
        img.src = canvas.toDataURL();
      }
    }

    await expect.poll(tiers, POLL).toStrictEqual(["icon:review"]);
  });

  it("drops the question about a word once its icon font has loaded", async () => {
    document.body.innerHTML = `<style>.mark{font-family:"acme-ui",serif}</style><button aria-label="Close" style="display:inline-flex;font-family:Arial"><i class="mark">cancel</i></button>`;
    engine = await audit("aa", [labelInName]);

    const live = engine;
    const tiers = (): string[] =>
      [...live.issues.values()].map((issue) => issue.tier);

    expect(tiers()).toStrictEqual(["review"]);

    const face = new FontFace("acme-ui", `url("${ICON_FONT}")`);

    await face.load();
    document.fonts.add(face);

    try {
      await expect.poll(tiers, POLL).toStrictEqual([]);
    } finally {
      document.fonts.delete(face);
    }
  });

  it("checks image map areas through their image", async () => {
    document.body.innerHTML = AREAS;
    engine = await audit("aa", [name, imageAlt]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);

    const nine = document.querySelector('img[usemap="#m9"]');

    expect(
      [...engine.issues.values()]
        .filter((issue) => issue.el === nine)
        .map((issue) => issue.data?.href)
    ).toStrictEqual(["/a", "/b"]);
  });

  it("gives every unnamed area of an image map menu its own finding", async () => {
    const areas = Array.from(
      { length: 17 },
      (_, index) =>
        `<area shape="rect" coords="0,${index * 20},69,${index * 20 + 20}" href="page-${index}.html">`
    ).join("");

    document.body.innerHTML = `<img ${IMAGE} width="69" height="357" usemap="#nav" ismap><map name="nav">${areas}<area shape="rect" coords="0,340,69,357" href="last.html" alt="Last"></map>`;
    engine = await audit("aa", [name]);

    const img = document.querySelector('img[usemap="#nav"]');
    const found = [...engine.issues.values()].filter(
      (issue) => issue.el === img && issue.rule === "name"
    );

    expect(found.map((issue) => issue.tier)).toStrictEqual(
      Array.from({ length: 17 }, () => "certain")
    );

    expect(new Set(found.map((issue) => issue.data?.href)).size).toBe(17);
  });

  it("checks svg graphics roles", async () => {
    document.body.innerHTML = GRAPHICS;
    engine = await audit("aa", [name, imageAlt]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("checks media objects once the fallback settles", async () => {
    document.body.innerHTML = OBJECTS;

    await expect
      .poll(
        () => document.querySelector("#broken")?.getBoundingClientRect().width,
        POLL
      )
      .toBeGreaterThan(FALLBACK_LAID_OUT_PX);

    await expect.poll(() => shownText("#spaced"), POLL).toBe(1);

    engine = await audit("aa", [name, imageAlt]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reviews dialogs and tooltips without a name", async () => {
    document.body.innerHTML = DIALOGS;
    engine = await audit("aa", [name, imageAlt]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("checks links told apart by color alone", async () => {
    document.body.innerHTML = LINKS;
    engine = await audit("aa", [linkInText]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("kiskegyed.hu checks a link in a sentence that wraps onto a line of its own", async () => {
    document.body.innerHTML = `
      <style>section { background: #fff; color: #2b2627; width: 10px } a { color: #d22a52; text-decoration: none }</style>
      <section>
        <p>Freeze <a href="#1" data-expect="link-in-text:certain">leftovers</a>.</p>
        <p><a href="#2" data-expect="link-in-text:certain">Leftovers</a> keep.</p>
        <p style="white-space: pre-line">Leftovers\n<a href="#3">Recipes</a>\nFreezing</p>
        <p>Leftovers<br><a href="#4">Recipes</a><br>Freezing</p>
        <p>2026 <a href="#5">Recipes</a> 12</p>
        <p style="width: 200px">Freeze your leftovers <a href="#6" style="display: inline-block; width: 100%">Recipes</a></p>
        <p style="width: 200px">Freeze your leftovers <a href="#7"><span style="display: block">Recipes</span></a></p>
      </section>
    `;

    engine = await audit("aa", [linkInText]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("hellhades.com checks links in text while the class of the body mentions a breadcrumb", async () => {
    document.body.className = "avada-has-breadcrumb-mobile-hidden";
    document.body.innerHTML = `<main style="background: #070707; color: #fff"><style>main a { color: #f8a219; text-decoration: none }</style><ul><li><a href="#raid" data-expect="link-in-text:certain">Champion guides</a> for Raid.</li></ul><div class="fusion-breadcrumbs"><a href="#home">Home</a> then Raid</div></main>`;

    try {
      engine = await audit("aa", [linkInText]);
      expect(mismatches(engine, "aa")).toStrictEqual([]);
    } finally {
      document.body.removeAttribute("class");
    }
  });

  it.each([
    [
      "the page's main part (doctoralia.cl)",
      "main",
      "container no-breadcrumbs",
    ],
    ["a wrapper of the page's main part", "div", "page page-breadcrumb"],
    ["a section told to show one", "section", "faq with-breadcrumbs"],
  ])(
    "checks links in text while the class of %s mentions a breadcrumb",
    async (_, tag, classes) => {
      const inner = tag === "div" ? "main" : "div";

      document.body.innerHTML = `<style>.links a { color: #014237; text-decoration: none }</style><${tag} class="${classes}" style="background: #fff; color: #191818"><${inner} class="links"><p>Read the <a href="#terms" data-expect="link-in-text:certain">terms of use</a> before you write to us.</p><div class="breadcrumbs"><a href="#home">Home</a> then the terms</div></${inner}></${tag}>`;

      engine = await audit("aa", [linkInText]);
      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("keeps quiet in a trail whose only class tells when to hide it", async () => {
    document.body.innerHTML =
      '<style>a { color: #014237; text-decoration: none }</style><div class="hide-breadcrumb-mobile" style="background: #fff; color: #191818">You are here: <a href="#home">Home</a> <a href="#tools">Tools</a> Current page</div>';

    engine = await audit("aa", [linkInText]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "a dark layer lies under",
      "background: #102030",
      "color: #aebccc",
      "color: #fff; border-bottom: 1px solid #fff",
    ],
    [
      "a filter recolors",
      "background: #000; filter: invert(1)",
      "color: #999",
      "color: #fff",
    ],
    [
      "a line runs under",
      "text-decoration: underline",
      "color: #333",
      "color: #555",
    ],
  ])("skips a link in a slot that %s", async (_, shell, text, link) => {
    document.body.innerHTML = `<div class="host"><p style="${text}">Read <a href="#1" style="text-decoration: none; ${link}">the docs</a> today.</p></div>`;

    document
      .querySelector(".host")
      ?.attachShadow({ mode: "open" })
      .append(
        document
          .createRange()
          .createContextualFragment(`<div style="${shell}"><slot></slot></div>`)
      );

    document.body.style.background = "#fff";
    engine = await audit("aa", [linkInText]);
    document.body.style.background = "";
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about an icon whose label sits on a slot (webawesome.com)", async () => {
    document.body.innerHTML = '<div class="host"></div>';

    const root = document
      .querySelector(".host")
      ?.attachShadow({ mode: "open" });

    root?.append(
      document
        .createRange()
        .createContextualFragment(
          '<slot id="labeled" role="img" aria-label="User"><b aria-hidden="true">u</b></slot><slot id="bare" name="other" role="img"><b aria-hidden="true">u</b></slot>'
        )
    );

    engine = await audit("aa", [imageAlt]);

    expect(
      [...engine.issues.values()].map(({ el, tier }) => `${el.id}:${tier}`)
    ).toStrictEqual(["labeled:review", "bare:certain"]);
  });

  it("waits for a closed panel to open before it judges the links inside (xano.com)", async () => {
    document.body.innerHTML = `
      <style>
        #answer { height: 0; overflow: hidden; transition: height 60ms; }
        #question.open + #answer { height: 80px; }
      </style>
      <button id="question" type="button">Who is it for?</button>
      <div id="answer"><p style="margin: 0; color: #333">For teams that <a href="#1" style="color: #556; text-decoration: none">modernize the systems</a> they already run.</p></div>`;

    engine = await audit("aa", [linkInText]);

    const found = (): string[] =>
      [...(engine?.issues.values() ?? [])].map(({ tier }) => tier);
    const closed = found();
    const question = document.querySelector("#question");

    question?.classList.add("open");
    await expect.poll(found, POLL).toStrictEqual(["certain"]);
    question?.classList.remove("open");
    await expect.poll(found, POLL).toStrictEqual([]);
    expect(closed).toStrictEqual([]);
  });

  it("checks frames taken out of the tab order", async () => {
    document.body.innerHTML = FRAMES;
    await expect.poll(framesReady, POLL).toBe(true);
    engine = await audit("aa", [iframeTabindex]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);

    const first = document.querySelector('iframe[title="a"]');

    expect(issuesOn(engine, first ?? document.body)).toStrictEqual([
      "iframe-tabindex:certain:2.1.1",
    ]);
  });

  it("tags frames with 2.1.1 and adds 2.1.3 at aaa", async () => {
    document.body.innerHTML = FRAMES;
    await expect.poll(framesReady, POLL).toBe(true);
    engine = await audit("aaa", [iframeTabindex]);
    expect(mismatches(engine, "aaa")).toStrictEqual([]);

    const first = document.querySelector('iframe[title="a"]');

    expect(issuesOn(engine, first ?? document.body)).toStrictEqual([
      "iframe-tabindex:certain:2.1.1",
      "iframe-tabindex:certain:2.1.3",
    ]);
  });

  it("rechecks a frame when it loads", async () => {
    document.body.innerHTML = `<section><iframe title="late" tabindex="-1" data-expect="iframe-tabindex:certain"></iframe></section>`;
    engine = await audit("aa", [iframeTabindex]);

    const frame = document.querySelector("iframe");

    frame?.setAttribute("srcdoc", "<a href=#>Go</a>");

    await expect
      .poll(() => (engine ? mismatches(engine, "aa") : ["no engine"]), POLL)
      .toStrictEqual([]);
  });

  it("waits for a preview frame whose images are still loading, then flags it", async () => {
    const key = `frame-${crypto.randomUUID()}`;

    document.body.innerHTML = `<section><iframe title="Email preview" tabindex="-1" srcdoc="<a href='/view'>View in browser</a><img src='/__pomitka/hold/${key}' alt='Banner'>"></iframe></section>`;

    const frame = document.querySelector("iframe");

    await expect
      .poll(() => frame?.contentDocument?.querySelector("img") !== null, POLL)
      .toBe(true);

    expect(frame?.contentDocument?.readyState).toBe("interactive");

    engine = await audit("aa", [iframeTabindex]);

    expect(issuesOn(engine, frame ?? document.body)).toStrictEqual([]);

    await fetch(`/__pomitka/release/${key}`);

    await expect
      .poll(
        () => (engine ? issuesOn(engine, frame ?? document.body) : []),
        POLL
      )
      .toStrictEqual(["iframe-tabindex:certain:2.1.1"]);
  });

  it("skips frames behind an open modal", async () => {
    document.body.innerHTML = MODAL_FRAME;
    await expect.poll(framesReady, POLL).toBe(true);
    document.querySelector<HTMLDialogElement>("#modal")?.showModal();
    engine = await audit("aa", [iframeTabindex]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("checks rotation inside orientation media queries", async () => {
    await page.viewport(LANDSCAPE.width, LANDSCAPE.height);
    await expect.poll(landscape, POLL).toBe(true);
    document.body.innerHTML = ORIENTATION;
    engine = await audit("aa", [orientationLock]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("checks the root element and orientation lock calls", async () => {
    await page.viewport(LANDSCAPE.width, LANDSCAPE.height);
    await expect.poll(landscape, POLL).toBe(true);

    document.body.innerHTML = `
      <style>@media (orientation: landscape) { html { transform: rotate(-90deg); } }</style>
      <script>if (false) { screen.orientation.lock("portrait"); }</script>
    `;

    engine = await audit("aa", [orientationLock]);

    expect(issuesOn(engine, document.documentElement)).toStrictEqual([
      "orientation-lock:certain:",
    ]);

    expect(issuesOn(engine, document.body)).toStrictEqual([
      "orientation-lock:review:",
    ]);
  });

  it("reviews a rotation that belongs to the other orientation", async () => {
    document.body.innerHTML = `
      <style>@media (orientation: landscape) { .wide { rotate: 90deg; } } .wide { width: 100vw; height: 100vh; }</style>
      <section><div class="wide" data-expect="orientation-lock:review"></div></section>
    `;

    engine = await audit("aa", [orientationLock]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("rechecks a field when its label comes, points elsewhere and goes", async () => {
    document.body.innerHTML =
      '<p><input type="checkbox" id="gold"></p><p><input type="checkbox" id="silver"></p><div id="rows"><p>Rows</p></div>';

    engine = await audit("aa", [name]);

    const unnamed = (): string[] =>
      [...(engine?.issues.values() ?? [])].map(({ el }) => el.id).toSorted();
    const row = document.createElement("div");

    row.innerHTML = '<label for="gold">Metal</label>';
    document.querySelector("#rows")?.append(row);
    await expect.poll(unnamed, POLL).toStrictEqual(["silver"]);
    row.querySelector("label")?.setAttribute("for", "silver");
    await expect.poll(unnamed, POLL).toStrictEqual(["gold"]);
    row.remove();
    await expect.poll(unnamed, POLL).toStrictEqual(["gold", "silver"]);
  });

  it("rechecks a field when its label goes together with its row", async () => {
    document.body.innerHTML =
      '<p><input type="checkbox" id="gold"></p><div id="row"><label for="gold">Metal</label></div>';

    engine = await audit("aa", [name]);

    const field = document.querySelector("#gold") ?? document.body;
    const before = issuesOn(engine, field);
    const row = document.querySelector("#row");

    row?.replaceChildren();
    row?.remove();

    await expect
      .poll(() => (engine ? issuesOn(engine, field) : []), POLL)
      .toStrictEqual(["name:certain:"]);

    expect(before).toStrictEqual([]);
  });
});
