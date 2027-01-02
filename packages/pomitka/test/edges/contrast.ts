import type { EdgeCase } from "../edges";
import { REPLAYS } from "../helpers";

const LAZY_PAIRS = `<script type="application/json">[{"style":".hero{--wpr-bg-1: url('/photo.jpeg');}"}]</script>`;

const MEDIA_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAUCAIAAACyFKxoAAAAPklEQVR4nO3PsQkAIBDAwK9tXMP9J3QIi0MIZIDLrH2+brigAS1oQAsa0IIGtKABLWhACxrQgga0oAEteOwCOqJFEKLhhrUAAAAASUVORK5CYII=";

const BASE = "font:16px/24px sans-serif;margin:0;padding:4px;";

const p = (style: string, text = "The quick brown fox"): string =>
  `<p id="t" style="${BASE}${style}">${text}</p>`;

const over = (under: string, style: string, text: string): string =>
  `<div style="position:relative;isolation:isolate;width:360px;height:60px">${under}<span id="t" style="position:absolute;left:20px;top:18px;font:16px/24px sans-serif;${style}">${text}</span></div>`;

const turned = (turn: string, fill: string, scrim = ""): string =>
  `<div style="position:relative;height:120px"><div style="position:absolute;left:20px;top:30px;width:300px;height:60px;box-sizing:border-box;padding:4px 8px;background:${fill};${turn}">${scrim}<p id="t" style="margin:0;font:16px/24px sans-serif;white-space:nowrap;color:#111">Label</p></div></div>`;

const glowRow = (ink: number): string =>
  `<div style="position:relative;width:360px;height:80px;overflow:hidden;background:#000"><div style="position:absolute;top:0;bottom:0;left:-872px;width:2000px;background-image:linear-gradient(to right,color(display-p3 0.58 0 0.89),rgb(185,5,12));opacity:0.1"></div><p id="t" style="position:relative;margin:0;padding:24px 0 0 30px;font:16px/24px sans-serif;color:rgb(${ink},${ink},${ink})">Label</p></div>`;

const CARD = `<div style="position:absolute;inset:4px;background:#fff;outline:1px solid #ddd;border-radius:8px"></div>`;

const FIELD =
  "position:absolute;left:0;top:10px;width:300px;height:40px;box-sizing:border-box;border:1px solid #ccc;border-radius:6px;background:#fff";

const NOISE = `url(&quot;data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><filter id="n"><feTurbulence baseFrequency="0.8"/></filter><rect width="8" height="8" filter="url(#n)"/></svg>')}&quot;)`;

const RAISED = [
  "rgb(255 185 135 / 0.12) 0 -1px 3px inset",
  "rgb(255 185 135 / 0.24) 0 -0.5px 0.5px inset",
  "rgb(255 140 60 / 0.4) 0 -0.25px 0.25px inset",
  "rgb(255 185 135 / 0.12) 0 4px 8px inset",
  "rgb(255 185 135 / 0.24) 0 1px 3px inset",
  "rgb(255 185 135 / 0.32) 0 0.5px 0.5px inset",
  "rgb(246 144 50) 0 0.25px 0.25px inset",
].join(",");

const SUNKEN = [40, 44, 48, 52, 56]
  .map((blur) => `rgb(0 0 0 / 0.1) 0 0 ${blur}px inset`)
  .join(",");

const raised = (fill: string, ink: string, shadow: string): string =>
  `<button type="button" style="width:155px;height:40px;padding:0;border:0;border-radius:999px;background:${fill};box-shadow:${shadow};font:14px/20px sans-serif;color:${ink}"><span id="t">Copy the command</span></button>`;

const layeredButton = (top: string, shadow: string): string =>
  `<a href="#start" style="position:relative;display:inline-block;overflow:hidden;box-sizing:border-box;width:95px;height:34px;padding:9px 0;border-radius:6px;background:#8ac539;color:#fff;font:600 12px/15px sans-serif;text-align:center;text-decoration:none;text-shadow:${shadow}"><div style="position:absolute;inset:0;border-radius:2px;background:#2a282f"></div><div style="position:absolute;inset:0;border-radius:2px;background:${top}"></div><div style="position:relative"><span id="t">Get started</span></div></a>`;

const CONTRAST: readonly EdgeCase[] = [
  {
    expect: { "#t": REPLAYS ? "certain" : "review" },
    html: layeredButton("#8ac539", "rgb(0 0 0 / 0.2) 0 0 1px"),
    name: "brandwatch.com button with a hover layer hidden under its fill",
    why: "white on #8ac539 is 2.07:1, and 3.19:1 where the shadow is darkest; the dark layer never shows",
  },
  {
    expect: { "#t": "review" },
    html: layeredButton("rgb(138 197 57 / 0.75)", "rgb(0 0 0 / 0.2) 0 0 1px"),
    name: "button whose dark layer shows through its fill",
    why: "the painted fill is near 3.1:1 and the shadow lifts it to about 4.7:1, so the 3.19:1 measured on #8ac539 proves nothing",
  },
  {
    expect: { "#t": "certain" },
    html: raised("#ff5200", "#fff", RAISED),
    name: "trycloudflare.com button raised by seven thin inset shadows",
    why: "white on #ff5200 is 3.25:1, and only one of the seven shadows reaches the label",
  },
  {
    expect: { "#t": "none" },
    html: raised("#ff5200", "#111", RAISED),
    name: "dark label on a button raised by seven thin inset shadows",
    why: "#111 on #ff5200 is 5.8:1, and the pale shadows only lighten the fill",
  },
  {
    expect: { "#t": REPLAYS ? "certain" : "review" },
    html: raised("#fff", "#666", SUNKEN),
    name: "button with five inset shadows that all reach the label",
    why: "#666 is 5.74:1 on white, and the shadows add up to about #cfcfcf behind the label, 3.7:1",
  },
  {
    expect: { "#t": "certain" },
    html: `<div id="t" style="padding:16px;color:#666;background:#e0e0e0;font:16px/24px Arial;box-shadow:inset 5px 5px 10px #bebebe,inset -5px -5px 10px #fff">Volume</div>`,
    name: "square neumorphic panel whose inset shadows stop short of the text",
    why: "#666 on #e0e0e0 is 4.35:1, and a straight edge moves by the larger offset only",
  },
  {
    expect: { "#t": "review" },
    html: `<div id="t" style="display:flex;align-items:center;justify-content:center;width:100px;height:100px;border-radius:50%;background:#0a66c2;color:#fefefe;font:14px/14px Arial;box-shadow:inset 36px 36px 0 0 rgb(255 255 255/.9),${Array.from({ length: 6 }, () => "inset 0 0 0 1px #fff1").join(",")}">OK</div>`,
    name: "round button whose diagonal inset shadow reaches the label",
    why: "the shadow moves along the diagonal, so on a circle it reaches farther than its x or y offset",
  },
  {
    expect: { "#t": "none" },
    html: p(
      `color:#fff;background:#d63d4d;background-image:none,${NOISE};background-size:auto,0%`
    ),
    name: "white on red with a noise image of zero size",
    why: "a background image of zero size is not painted, so the words sit on a flat 4.53:1",
  },
  {
    expect: { "#t": "none" },
    html: p(
      "color:#000;background-image:linear-gradient(#000,#000),linear-gradient(#ddd,#ddd);background-size:0 100%,auto"
    ),
    name: "black on light gray under a black gradient of zero width",
    why: "the black gradient waits for hover and paints nothing, so the words sit on 15.46:1",
  },
  {
    expect: { "#t": "certain" },
    html: p(
      "color:#999;background-image:linear-gradient(#000,#000),linear-gradient(#ddd,#ddd);background-size:0 100%,auto"
    ),
    name: "gray on light gray under a black gradient of zero width",
    why: "the black gradient waits for hover and paints nothing, so the words sit on 2.1:1",
  },
  {
    expect: { "#t": "review" },
    html: p(
      `color:#fefefe;background:#d63d4d;background-image:none,${NOISE};background-size:auto,100%`
    ),
    name: "white on red under a noise image",
    why: "the noise darkens and lightens the red around 4.53:1",
  },
  {
    expect: { "#t": REPLAYS ? "none" : "review" },
    html: p(
      "width:380px;color:#333;background:linear-gradient(#000,#000) 300px 0 no-repeat #fff",
      "Short words"
    ),
    name: "a one-color gradient that starts past the words",
    why: "the gradient image is placed 300px in and does not repeat, so the words sit on white at 12.6:1",
  },
  {
    expect: { "#t": "none" },
    html: p("color:#000;font-size:14pt;font-weight:700;background:#777"),
    name: "bold 14pt black on #777",
    why: "4.69:1 passes even the normal-text 4.5:1",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff;width:420px;height:120px"><div style="width:200px;overflow:hidden;transform:scale(2);transform-origin:0 0"><p style="margin:0;padding-left:120px;font:16px/20px sans-serif"><span id="t" style="color:#fefefe;text-shadow:0 0 2px #000,0 0 2px #000">Zoom</span></p></div></div>`,
    name: "white label with a dark halo on a card zoomed 2x that clips its content",
    why: "the card scales by 2, so its untransformed client box ends at 200px while the label sits near 240px inside the visible card; the halo is on screen and the text needs review, never a verdict that drops the shadow",
  },
  {
    expect: { "#t": "none" },
    html: p(
      "color:#767676;background:#fff;text-shadow:rgba(0,0,0,.01) 0 0 1.4px"
    ),
    name: "gray text with the font smoothing shadow (vseplus.com)",
    why: "a shadow at 1% strength is an old way to switch on font smoothing, nobody can see it, and #767676 on #fff is 4.54:1",
  },
  {
    expect: { "#t": "certain" },
    html: p("color:#999;background:#fff;text-shadow:rgba(0,0,0,.01) 0 0 1.4px"),
    name: "faint gray text with the font smoothing shadow",
    why: "the shadow changes nothing one can see, so #999 on #fff fails at 2.85:1",
  },
  {
    expect: { "#t": "review" },
    html: p(
      "color:#767676;background:#fff;text-shadow:rgba(0,0,0,.05) 0 0 1.4px"
    ),
    name: "gray text with a shadow at 5% strength",
    why: "4.54:1 leaves no room for a background this shadow darkens",
  },
  {
    expect: { "#t": "certain" },
    html: p("color:#999;background:#fff"),
    name: "faint grey on white",
    why: "#999 on #fff is 2.85:1 < 4.5:1, WCAG 1.4.3",
  },
  {
    expect: { "#t": "none" },
    html: p("color:#767676;background:#fff"),
    name: "#767676 on white just passes",
    why: "4.54:1 >= 4.5:1",
  },
  {
    expect: { "#t": "certain" },
    html: p("color:#777;background:#fff"),
    name: "#777 on white is an exact 4.48",
    why: "opaque 8-bit colors give an exact ratio, and 4.48:1 < 4.5:1",
  },
  {
    expect: { "#t": "none" },
    html: p("color:#000;background:#fff"),
    name: "black on white",
    why: "21:1",
  },
  {
    expect: { "#t": "none" },
    html: p("color:#888;background:#fff;font-size:24px"),
    name: "large text 24px at 3.54:1",
    why: "large text (>=18pt = 24px) needs 3:1, WCAG 1.4.3",
  },
  {
    expect: { "#t": "none" },
    html: p("color:#888;background:#fff;font-size:18.67px;font-weight:700"),
    name: "bold 14pt at 3.54:1",
    why: "bold >= 14pt (18.66px) is large text, needs 3:1",
  },
  {
    expect: { "#t": "certain" },
    html: p("color:#888;background:#fff;font-size:18px;font-weight:700"),
    name: "bold 18px is not large",
    why: "18px bold < 18.66px, needs 4.5:1, 3.54:1 fails",
  },
  {
    expect: { "#t": "review" },
    html: p(
      "color:#888;background:#fff;font-size:20px;font-variation-settings:'wght' 700"
    ),
    name: "wght 700 at 20px between the thresholds",
    why: "the wght axis draws it bold while font-weight stays 400, and WCAG defines bold by weight only, so 3.54:1 is neither a sure pass nor a sure failure",
  },
  {
    expect: { "#t": "review" },
    html: p(
      "color:#888;background:#fff;font-size:20px;font-weight:300;font-variation-settings:'opsz' 20,'wght' 650"
    ),
    name: "wght 650 under a light font-weight",
    why: "an axis in the semibold range counts like a computed semibold",
  },
  {
    expect: { "#t": "certain" },
    html: p(
      "color:#888;background:#fff;font-size:20px;font-variation-settings:'wght' 500"
    ),
    name: "wght 500 at 20px is not large",
    why: "a medium axis is no bold reading, 3.54:1 < 4.5:1",
  },
  {
    expect: { "#t": "certain" },
    html: p(
      "color:#999;background:#fff;font-size:20px;font-variation-settings:'wght' 800"
    ),
    name: "wght 800 at 20px below 3:1",
    why: "2.85:1 fails even the large-text 3:1",
  },
  {
    expect: { "#t": "certain" },
    html: p(
      "color:#888;background:#fff;font-size:18px;font-variation-settings:'wght' 700"
    ),
    name: "wght 700 at 18px is not large",
    why: "18px < 18.66px is normal text at any weight, 3.54:1 < 4.5:1",
  },
  {
    expect: { "#t": "none" },
    html: p(
      "color:#767676;background:#fff;font-size:20px;font-variation-settings:'wght' 700"
    ),
    name: "wght 700 at 4.54:1 passes",
    why: "4.54:1 passes the normal-text 4.5:1",
  },
  {
    expect: { "#t": "certain" },
    html: p("color:color(display-p3-linear 0.2 0.2 0.2);background:#fff"),
    name: "display-p3-linear gray",
    why: "the linear p3 gray 0.2 is #7c7c7c, 4.17:1 < 4.5:1",
  },
  {
    expect: { "#t": "none" },
    html: p("color:color(display-p3-linear 0.15 0.15 0.15);background:#fff"),
    name: "display-p3-linear darker gray",
    why: "the linear p3 gray 0.15 is #6c6c6c, 5.25:1",
  },
  {
    expect: { "#t": "certain" },
    html: p("color:#888;background:#fff;font-size:23px"),
    name: "normal 23px is not large",
    why: "23px normal < 24px, needs 4.5:1",
  },
  {
    expect: { "#t": "certain" },
    html: p("color:#888;background:#fff;font-size:1.4rem", "big text"),
    name: "rem size below large",
    why: "1.4rem = 22.4px < 24px",
  },
  {
    expect: { "#t": "none" },
    html: p("color:#999;background:#fff;display:none"),
    name: "display none",
    why: "not visible, WCAG applies to visible text",
  },
  {
    expect: { "#t": "none" },
    html: p("color:#999;background:#fff;visibility:hidden"),
    name: "visibility hidden",
    why: "not visible",
  },
  {
    expect: { "#t": "none" },
    html: p("color:#999;background:#fff;opacity:0"),
    name: "opacity 0",
    why: "not visible",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="position:relative"><span style="position:absolute;opacity:0.0001"><ul style="margin:0;background:#fbf9f9"><li><p id="t" style="${BASE}color:#1b0b3b">Brand guidelines</p></li></ul></span></div>`,
    name: "a closed menu at opacity 0.0001, as mixpanel.com hides its header dropdowns",
    why: "at 1/10000 the text moves no pixel by even half a level, so nothing is painted to judge",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff"><div style="opacity:0.05"><p id="t" style="${BASE}color:#000">Faded to a trace</p></div></div>`,
    name: "text faded to 5% still paints and is asked about",
    why: "5% black over white is a visible gray far below 4.5:1, so the vanishing test must not swallow it, and it passes in full",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="color:#999;background:#fff"><p id="t" style="${BASE}position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap">screen reader only</p></div>`,
    name: "sr-only clipped text",
    why: "visually hidden text is not visible text",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="position:relative;width:620px;height:160px;overflow:hidden;border-radius:18px;background:#191918;font:13px/22px monospace"><span id="t" style="position:absolute;left:300px;top:60px;color:#444">right</span><div id="panel" style="position:absolute;z-index:10;left:250px;top:8px;width:208px;height:140px;overflow:hidden;border-radius:12px;background:linear-gradient(#f4f4f2,#e4e4e2)"><button type="button" style="display:block;margin:8px;border:0;background:none;color:#333;font:12px sans-serif">Preview</button></div></div>`,
    name: "code fully under an opaque floating preview panel",
    why: "every glyph sits inside the panel's opaque gradient, which paints above the code, so there is no visible text to judge",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:620px;height:160px;overflow:hidden;border-radius:18px;background:#191918;font:13px/22px monospace"><span id="t" style="position:absolute;left:300px;top:60px;color:#444">right</span><div id="panel" style="position:absolute;z-index:10;left:250px;top:8px;width:208px;height:140px;overflow:hidden;border-radius:12px;background:rgba(244,244,242,.95)"><button type="button" style="display:block;margin:8px;border:0;background:none;color:#333;font:12px sans-serif">Preview</button></div></div>`,
    name: "code under a 95% opaque floating panel",
    why: "the panel lets 5% of the code through, so the text is still there and the cover decides its contrast",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="position:relative;width:620px;height:160px;overflow:hidden;border-radius:18px;background:#191918;font:13px/22px monospace"><span id="t" style="position:absolute;left:220px;top:60px;color:#444">right</span><div id="panel" style="position:absolute;z-index:10;left:250px;top:8px;width:208px;height:140px;overflow:hidden;border-radius:12px;background:linear-gradient(#f4f4f2,#e4e4e2)"><button type="button" style="display:block;margin:8px;border:0;background:none;color:#333;font:12px sans-serif">Preview</button></div></div>`,
    name: "code partly under an opaque floating panel",
    why: "four of its five letters stay visible beside the panel, at 1.8:1",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="position:relative;width:360px;font:16px/24px sans-serif;background:#fff"><button type="button" style="font:inherit">Menu</button><div style="position:absolute;top:34px;left:0;z-index:1000;min-width:160px;padding:8px 0;background:#fff;background-clip:padding-box;border:1px solid rgba(0,0,0,.15);border-radius:4px"><a href="#" style="display:block;padding:4px 24px;color:#212529;text-decoration:none">Action</a><a href="#" style="display:block;padding:4px 24px;color:#212529;text-decoration:none">Another action</a><a href="#" style="display:block;padding:4px 24px;color:#212529;text-decoration:none">Something else</a></div><p id="t" style="margin:16px 0 0;color:#999">Muted note</p></div>`,
    name: "muted text under an open Bootstrap dropdown menu",
    why: "Bootstrap clips the menu's opaque fill to the padding box under a translucent border, and that fill hides every glyph of the text below",
  },
  {
    expect: { "#t": "none", "#u": "none", "#v": "review" },
    html: `<style>.row{position:relative;height:120px;background:#fff}.row p{margin:0;padding:20px;font:14px/20px Arial;color:#222}.menu{position:absolute;left:0;top:10px;width:120px;height:90px;background:#fff;border-radius:8px;box-shadow:0 6px 16px rgba(0,0,0,.08),0 9px 28px 8px rgba(0,0,0,.05)}.menu div{display:flex;padding:5px 12px;font:14px/20px Arial}.menu svg{margin-left:8px}</style><div class="row"><p id="t">Cascade selection box for selecting a province</p><div class="menu"><div>Zhejiang<svg width="12" height="12" viewBox="0 0 12 12"><path d="M4 1l5 5-5 5" fill="#888"/></svg></div></div></div><div class="row"><p id="u">Cascade selection box for selecting a province</p><div class="menu" style="box-shadow:none;border:1px solid rgba(0,0,0,.15);background-clip:padding-box"></div></div><div class="row"><p id="v">Cascade selection box for selecting a province</p><div class="menu" style="background:rgba(255,255,255,.9)"><div>Zhejiang<svg width="12" height="12" viewBox="0 0 12 12"><path d="M4 1l5 5-5 5" fill="#888"/></svg></div></div></div>`,
    name: "text half under an open menu (ant.design, getbootstrap.com)",
    why: "letters under an opaque menu are not seen, so its icon and its thin border change nothing; letters show through v",
  },
  {
    expect: { "#t": "none", "#u": "review" },
    html: `<style>.row{position:relative;height:140px;background:#fdfdfc}.row p{margin:0;padding:20px 0;width:380px;font:18px/30px Arial;color:#63635e}.menu{position:absolute;left:300px;top:5px;box-sizing:border-box;width:110px;height:120px;padding:4px;background:#fff;border-radius:4px;font:14px/20px Arial}.menu div{height:36px;box-sizing:border-box;padding:8px;white-space:nowrap;color:#222}</style><div class="row"><p id="t">A component for selecting a value within a circular range</p><div class="menu" style="box-shadow:rgba(32,16,0,.063) 0 8px 16px,rgba(25,20,0,.208) 0 0 1px"><div>Open in ChatGPT</div></div></div><div class="row"><p id="u">A component for selecting a value within a circular range</p><div class="menu" style="box-shadow:0 0 40px 10px rgba(0,0,0,.6)"><div>Open in ChatGPT</div></div></div>`,
    name: "text half under an open menu with a hairline shadow (ark-ui.com)",
    why: "the words of the menu lie on its opaque fill and its 1px shadow is a line, so neither changes the text beside it; the wide dark shadow around u does",
  },
  {
    expect: { "#t": REPLAYS ? "certain" : "review" },
    html: `<style>.mark::before{content:"";position:absolute;inset:-6px -4px;background:#1e1b4b;rotate:-2deg}</style><h2 style="position:relative;margin:20px;font:700 32px/40px sans-serif;color:#111;background:#fff"><span class="mark" style="position:absolute;left:60px;top:0;width:90px;height:40px"></span><span id="t" style="position:relative">Ship faster</span></h2>`,
    name: "heading over a marker highlight tilted by the rotate property",
    why: "the highlight's ::before turns through rotate (Tailwind v4 before:-rotate-2), so its fill cannot be placed, but it paints #1e1b4b behind part of the #111 heading, and dark on dark fails either way; the replay makes it certain, and WebKit, which has no replay, keeps it at review; the bar reaches 6px past the line box, so the letter boxes of a font whose content area is taller than the line, as on Linux, still lie on it",
  },
  {
    expect: { "#t": "none", "#u": "none", "#v": "certain" },
    html: `<style>.row{display:flex;width:300px;height:40px;background:#fff}.row p{width:100px;margin:0 0 0 -190px;font:16px/24px Arial;color:#999}.lid{width:200px;background:#fff}</style><div class="row"><div style="display:contents"><div class="lid" style="z-index:2"></div></div><p id="t">Under words</p></div><div class="row"><div class="lid" style="z-index:2"></div><p id="u">Under words</p></div><div class="row"><div style="display:contents"><div class="lid"></div></div><p id="v">Shown words</p></div>`,
    name: "text under a flex item that a display: contents wrapper holds",
    why: "the wrapper has no box, so its child is a flex item and z-index lifts it over the words without position",
  },
  {
    expect: { "#t": "none" },
    html: `<style>html{background:#111}</style><div style="color:#ccc;font:16px/24px sans-serif;padding:16px;width:600px"><figure style="margin:0;display:flex;flex-direction:column;gap:20px"><figcaption>95.88%</figcaption><div style="display:grid;grid-template-columns:auto 1fr;column-gap:12px;font-size:12px"><div style="position:relative;height:112px;width:28px"><span style="position:absolute;left:0;bottom:0">0%</span></div><div style="position:relative;height:112px"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible"><path d="M0 98 C30 90 40 10 100 8" fill="none" stroke="#eee" vector-effect="non-scaling-stroke"/></svg></div></div><div style="position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border-width:0"><table><caption>tests passing after each run</caption><thead><tr><th>Date</th><th>Passing</th><th>Share</th></tr></thead><tbody><tr><td>Nov 8</td><td>800</td><td>1.50%</td></tr><tr><td>Nov 8</td><td>1700</td><td>3.60%</td></tr><tr><td>Nov 8</td><td>2600</td><td>5.70%</td></tr><tr><td id="t">Nov 9</td><td>3500</td><td>7.80%</td></tr><tr><td>Nov 9</td><td>4400</td><td>9.90%</td></tr><tr><td>Nov 9</td><td>5300</td><td>12.00%</td></tr><tr><td>Nov 10</td><td>6200</td><td>14.10%</td></tr><tr><td>Nov 10</td><td>7100</td><td>16.20%</td></tr><tr><td>Nov 10</td><td>8000</td><td>18.30%</td></tr><tr><td>Nov 11</td><td>8900</td><td>20.40%</td></tr></tbody></table></div></figure></div>`,
    name: "table inside a clip-path sr-only wrapper",
    why: "clip-path: inset(50%) on the sr-only wrapper hides its whole table, so the cells that spill over the chart are not visible text",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="background:#111;padding:8px"><a id="t" href="#gh" style="position:relative;isolation:isolate;display:inline-flex;align-items:center;height:32px;padding:0 10px;border:1px solid transparent;border-radius:8px;color:rgb(238 238 236);font:14px/20px sans-serif;text-decoration:none">GitHub</a><style>#t::before{content:"";pointer-events:none;position:absolute;inset:-1px;z-index:-10;border-radius:inherit;background:oklch(0.21 0.002 0);box-shadow:rgba(255,255,255,.04) 0 8px 24px -4px inset,rgba(255,255,255,.05) 0 -4px 12px -4px inset,rgba(255,255,255,.1) 0 0 0 1px inset,rgba(0,0,0,.16) 0 .5px .5px 0}</style></div>`,
    name: "raised dark button painted by ::before with inset shadows",
    why: "rgb(238 238 236) on the ::before fill stays above 9:1 with every inset shadow on or off",
  },
  {
    expect: { "#a": "none", "#b": "review" },
    html: '<style>#a::before, #b::before { content: "←"; padding-right: 4px; background: #fff; transform: translateX(30px); } #b::before { display: inline-block; }</style><div style="padding:20px;background:#fff;color:#176bff;font:700 16px/20px sans-serif"><div id="a">ion-alert</div><div id="b">ion-alert</div></div>',
    name: "docusaurus pager with a shifted arrow before the page name",
    why: "a transform moves only the inline-block arrow, an inline one stays beside the words",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="background:#111;padding:8px"><button id="t" type="button" style="position:relative;isolation:isolate;display:inline-flex;align-items:center;height:32px;padding:0 10px;border:1px solid transparent;border-radius:8px;background:none;color:rgb(17 17 16);font:14px/20px sans-serif">Copy agent prompt</button><style>#t::before{content:"";pointer-events:none;position:absolute;inset:-1px;z-index:-10;border-radius:inherit;background:rgb(238 238 236);box-shadow:rgba(255,255,255,.95) 0 1px 0 0 inset,rgba(255,255,255,.7) 0 12px 16px -10px inset,rgba(0,0,0,.24) 0 -12px 16px -10px inset,rgba(0,0,0,.4) 0 0 0 1px}</style></div>`,
    name: "raised light button painted by ::before with inset shadows",
    why: "rgb(17 17 16) stays above 9:1 even where the 24% black inset shadow darkens the fill",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff;padding:8px"><button id="t" type="button" style="position:relative;isolation:isolate;height:32px;padding:0 10px;border:0;background:none;color:#666;font:14px/20px sans-serif">Save</button><style>#t::before{content:"";position:absolute;inset:0;z-index:-1;background:#fff;box-shadow:rgba(0,0,0,.6) 0 0 24px 0 inset}</style></div>`,
    name: "::before inset shadow that can darken the fill below the text",
    why: "#666 passes on #fff but not where a 60% black inset shadow lands, so it depends on the blur",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;padding:8px"><button id="t" type="button" style="position:relative;isolation:isolate;height:32px;padding:0 10px;border:0;background:none;color:#bbb;font:14px/20px sans-serif">Save</button><style>#t::before{content:"";position:absolute;inset:0;z-index:-1;background:#fff;box-shadow:rgba(0,0,0,.04) 0 0 24px 0 inset}</style></div>`,
    name: "::before inset shadow over a fill that fails either way",
    why: "#bbb is 1.9:1 on #fff and lower where the 4% black inset shadow lands",
  },
  {
    expect: { "#t": REPLAYS ? "certain" : "review" },
    html: `<div style="background:#fff;padding:8px"><button id="t" type="button" style="position:relative;isolation:isolate;height:32px;padding:0 10px;border:0;background:none;color:#707070;font:14px/20px sans-serif">Save</button><style>#t::before{content:"";position:absolute;inset:0;z-index:-1;background:#fff;box-shadow:rgba(0,0,0,.03) 0 0 0 100px inset,rgba(0,0,0,.03) 0 0 0 100px inset}</style></div>`,
    name: "two identical ::before inset shadows stack",
    why: "#707070 passes on #fff and under one 3% shadow, but the two together paint about #f0f0f0, 4.34:1; the replay reads that fill, the styles alone cannot tell how the shadows stack",
  },
  {
    expect: { "#t": REPLAYS ? "none" : "review" },
    html: `<div style="background:#fff;padding:8px"><button id="t" type="button" style="position:relative;isolation:isolate;height:32px;padding:0 10px;border:0;background:none;color:#000;font:14px/20px sans-serif">Save</button><style>#t::before{content:"";position:absolute;inset:0;z-index:-1;background:#888;box-shadow:rgba(255,255,255,.3) 0 12px 16px -10px inset,rgba(0,0,0,.1) 0 -12px 16px -10px inset,rgba(0,0,0,.1) 0 0 20px 0 inset}</style></div>`,
    name: "::before highlight with two dark inset shadows",
    why: "black passes on #888, under either dark shadow and under all three, but the two dark shadows without the highlight give about 4.1:1; the replay reads the painted fill, 5.3:1 at its darkest under the text",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="background:#fff"><button id="t" disabled style="color:#aaa;background:#fff;border:1px solid #ccc;font:16px sans-serif">Save</button></div>`,
    name: "disabled button",
    why: "inactive UI components are exempt, WCAG 1.4.3",
  },
  {
    expect: { "#t": "none" },
    html: `<label id="t" for="f" style="${BASE}color:#999;background:#fff">Email</label><input id="f" disabled>`,
    name: "label of a disabled input",
    why: "text that is part of an inactive component is exempt; ACT afw4f7 inapplicable 7",
  },
  {
    expect: { "#t": "none" },
    html: `<label id="t" style="${BASE}color:#888;background:#fff">Pet name</label><div role="textbox" aria-labelledby="t" aria-disabled="true">x</div>`,
    name: "label of an aria-disabled widget",
    why: "ACT afw4f7 inapplicable example 7",
  },
  {
    expect: { "#t": "none" },
    html: p("color:#000;background:#666", "----=====++++++____****%%%%"),
    name: "symbols only",
    why: "not human-language text; ACT afw4f7 passed example 7",
  },
  {
    expect: { "#t": "safe" },
    html: p("color:#bbb;background:#fff", "🔥🔥🔥"),
    name: "emoji only",
    why: "emoji paint in their own colors, CSS color says little",
  },
  {
    expect: { "#t": "safe" },
    html: p(
      "color:#fff;background:#3b82f6 url(data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEKAAAALAAAAAABAAEAAAICRAEAIfkEAQoAAAAsAAAAAAEAAQAAAgJEAQA7) repeat"
    ),
    name: "text over a background image",
    why: "the real background is unknown without pixels; review",
  },
  {
    expect: { "#t": "certain" },
    html: p("color:#fff;background:linear-gradient(90deg,#ffd166,#06d6a0)"),
    name: "text over a gradient",
    why: "white fails on every color of the gradient, about 1.9:1 at best",
  },
  {
    expect: { "#t": "safe" },
    html: p("color:#888;background:linear-gradient(90deg,#fff,#000 10px)"),
    name: "text over a gradient it passes on in part",
    why: "the text starts on white and runs onto black within its first letter, so every letter passes at its best pixel; review",
  },
  {
    expect: { "#t": "safe" },
    html: p(
      "color:#fff;background:#fff;text-shadow:0 0 2px #000,0 0 2px #000,0 0 2px #000"
    ),
    name: "white text with a dark halo",
    why: "a text halo can provide the contrast; not a definite failure",
  },
  {
    expect: { "#t": "safe" },
    html: `<div style="background:#fff url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%23111%22/%3E%3C/svg%3E')">${p("color:#bbb;text-shadow:0 1px 0 rgba(255,255,255,.4)")}</div>`,
    name: "gray text with a shadow over a dark picture on a white fill",
    why: "the picture hides the white fill, so the text has about 9.8:1 and the fill's 1.9:1 proves nothing",
  },
  {
    expect: { "#t": "review" },
    html: p(
      "color:#fefefe;background:linear-gradient(#141414,#3c3c3c);text-shadow:0 0 4px #000,0 0 4px #fff"
    ),
    name: "white text with a halo in two colors over a dark gradient",
    why: "the gradient alone passes, but a halo in two colors has no single color to mix beside the glyphs; review",
  },
  {
    expect: { "#t": "review" },
    html: over(
      `<progress value="100" max="100" style="position:absolute;left:0;top:18px;width:360px;height:24px"></progress>`,
      "color:#fefefe",
      "Uploading 100%"
    ),
    name: "white label over a full progress bar on a white page",
    why: "the browser draws the bar, so no style says what is under the label; pixels give up to 4.7:1, not the 1:1 of the page; review",
  },
  {
    expect: { "#t": "review" },
    html: over(
      `<progress value="100" max="100" style="appearance:none;position:absolute;left:0;top:18px;width:360px;height:24px;background:#eee;border:0"></progress>`,
      "color:#111",
      "Uploading 100%"
    ),
    name: "dark label over a progress bar without the native look",
    why: "the value bar is an inner part the browser still draws over the pale track, and the label fails on it; review",
  },
  {
    expect: { "#t": "review" },
    html: over(
      `<button type="button" tabindex="-1" aria-hidden="true" style="position:absolute;left:0;top:10px;width:360px;height:40px"></button>`,
      "color:#fefefe",
      "Label over a plain button"
    ),
    name: "white label over a button with the browser's default look",
    why: "a default button is drawn by the browser, and Safari does not paint it from the computed colors; review",
  },
  {
    expect: { "#t": "review" },
    html: over(
      `<div style="position:absolute;left:20px;top:28px;width:320px;height:4px;outline:14px solid #111"></div>`,
      "color:#fefefe",
      "Over a wide outline"
    ),
    name: "white text across the dark outline of an earlier box",
    why: "the outline paints outside the box, under the text, so the white page is not what the text sits on; review",
  },
  {
    expect: { "#t": "certain" },
    html: over(CARD, "color:#999", "Pale text inside the card"),
    name: "pale text inside a card with a hairline outline",
    why: "the outline runs around the card and never reaches the text; #999 on #fff is 2.85:1",
  },
  {
    expect: { "#t": "none" },
    html: over(CARD, "color:#222", "Dark text inside the card"),
    name: "dark text inside a card with a hairline outline",
    why: "the outline does not reach the text, and #222 on #fff passes",
  },
  {
    expect: { "#t": "none" },
    html: over(
      `<input aria-label="Email" style="${FIELD};outline:2px solid #0a58ca">`,
      "top:-2px;left:12px;padding:0 4px;background:#fff;color:#555",
      "Email"
    ),
    name: "floating label with its own background across a field's outline",
    why: "the label's opaque background covers the outline; #555 on #fff is 7.46:1",
  },
  {
    expect: { "#t": "review" },
    html: over(
      `<input aria-label="Email" style="${FIELD};outline:2px solid #0a58ca">`,
      "top:-2px;left:12px;padding:0 4px;color:#555",
      "Email"
    ),
    name: "floating label without a background across a field's outline",
    why: "the outline runs through the glyphs, and pixels there give 1.16:1; review",
  },
  {
    expect: { "#t": REPLAYS ? "certain" : "review" },
    html: over(
      `<div style="position:absolute;left:0;top:18px;width:360px;height:42px;box-sizing:border-box;border-top:24px solid #444"></div>`,
      "color:#000",
      "Text on a thick border"
    ),
    name: "black text on the thick top border of an earlier box",
    why: "the border paints under the text, and #000 on #444 is 2.16:1, not the 21:1 of the page; the replay reads it, review where the replay is off",
  },
  {
    expect: { "#t": "review" },
    html: over(
      `<div style="position:absolute;left:0;right:0;top:29px;border-top:2px solid #9ca3af"></div>`,
      "left:120px;padding:0 8px;color:#4b5563",
      "Or continue with"
    ),
    name: "divider label without a background over the divider line",
    why: "the line runs through the glyphs, and pixels there give 2.98:1; review",
  },
  {
    expect: { "#t": REPLAYS ? "review" : "none" },
    html: `<div style="display:flex;width:400px;height:80px"><div style="order:2;width:200px;margin-left:-200px"><div style="position:relative;height:80px;background:rgba(0,0,0,0.5)"></div></div><div style="order:1;width:200px"><div style="position:relative;height:80px;background:#fff"><span id="t" style="font:16px/24px sans-serif;color:#555">Text in the first item</span></div></div></div>`,
    name: "text in a positioned box under a tinted positioned box of the flex item that order puts last",
    why: "Chromium and Firefox paint the later-ordered item's positioned box above the text, and pixels there give 3.58:1; WebKit paints positioned boxes in document order, so the text keeps 7.46:1",
  },
  {
    expect: { "#t": "none" },
    html: over(
      `<div style="position:absolute;left:0;right:0;top:29px;border-top:2px solid #9ca3af"></div>`,
      "left:120px;padding:0 8px;background:#fff;color:#4b5563",
      "Or continue with"
    ),
    name: "divider label with its own background over the divider line",
    why: "the label's background covers the line; #4b5563 on #fff is 7.56:1",
  },
  {
    expect: { "#t": "certain" },
    html: over(
      `<div style="position:absolute;inset:4px;background:#fff;border:1px solid #ddd;border-radius:8px"></div>`,
      "color:#999",
      "Pale text inside the card"
    ),
    name: "pale text inside a card with a hairline border",
    why: "the text stays inside the card's padding box, so the border is not under it; #999 on #fff is 2.85:1",
  },
  {
    expect: { "#t": "review" },
    html: `<style>.lead::first-line{background:#111}</style><p id="t" class="lead" style="${BASE}color:#222;background:#fff">The quick brown fox</p>`,
    name: "dark text whose first line gets a dark background from ::first-line",
    why: "the first line sits on #111, not on the paragraph's #fff, and #222 on #111 is about 1.2:1; review",
  },
  {
    expect: { "#t": "certain" },
    html: over(
      `<input aria-label="Search" style="${FIELD}">`,
      "left:12px;color:#999",
      "Search the docs"
    ),
    name: "pale hint over a styled field",
    why: "a field with its own border and background paints from its styles; #999 on #fff is 2.85:1",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:360px;height:40px;background:#fff"><div style="opacity:0.6"><div style="position:absolute;inset:0;background:#fff"></div></div><p id="t" style="${BASE}color:#595959">Under a faded panel</p></div>`,
    name: "white panel above the text inside a wrapper at 60% opacity",
    why: "the panel is opaque by its own styles, but the wrapper lets 40% of the text through, so #595959 shows as #bdbdbd on white; text that passes on its own background and is dimmed by a layer above is asked about",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="position:relative;width:360px;height:40px;background:#fff"><div style="opacity:0"><div style="position:absolute;inset:0;background:#fff"></div></div><p id="t" style="${BASE}color:#595959">Under a hidden menu</p></div>`,
    name: "white panel above the text inside a wrapper at opacity 0",
    why: "a closed menu that waits at opacity 0 paints nothing, and #595959 on white is 7:1",
  },
  {
    expect: { "#t": REPLAYS ? "certain" : "review" },
    html: over(
      `<div style="position:absolute;inset:0;background:linear-gradient(90deg,oklch(0.852 0.199 91.936),#fff)"></div>`,
      "color:#767676",
      "On a tailwind yellow"
    ),
    name: "gray text over a sibling gradient from a tailwind yellow outside srgb to white",
    why: "#767676 is 4.54:1 on white and about 2.9:1 on yellow-400; the yellow stop lies outside srgb, and the replay finds the glyphs on the yellow end failing on both the clipped and the gamut-mapped reading",
  },
  {
    expect: { "#t": "review" },
    html: over(
      `<div style="position:absolute;inset:0;background:linear-gradient(90deg,oklch(0.586 0.253 17.585),#fff)"></div>`,
      "color:#fff",
      "On a tailwind rose"
    ),
    name: "white text over a sibling gradient from a tailwind rose outside srgb to white",
    why: "white fails on the white end and reaches about 4.5:1 on rose-600, so the gradient decides and the page color under it cannot make the failure certain",
  },
  {
    expect: { "#t": "none" },
    html: over(
      `<div style="position:absolute;inset:0;background:linear-gradient(90deg,oklch(0.685 0.169 237.323),#fff)"></div>`,
      "color:#111",
      "On a tailwind sky"
    ),
    name: "dark text over a sibling gradient from a tailwind sky outside srgb to white",
    why: "#111 is 7:1 on sky-500 as an srgb screen clips it and as a wide screen shows it, and 18.9:1 on white",
  },
  {
    expect: { "#t": "review" },
    html: over(
      `<div style="position:absolute;inset:0;background:oklch(0.696 0.17 162.48)"></div>`,
      "color:#3b3b3b",
      "On a tailwind emerald"
    ),
    name: "dark gray text on a sibling filled with a tailwind emerald outside srgb",
    why: "#3b3b3b is 4.55:1 on emerald-500 as an srgb screen clips it and 4.46:1 on the color a wide screen shows, so neither a pass nor a failure is certain",
  },
  {
    expect: { "#t": "none" },
    html: over(
      `<div style="position:absolute;inset:0;background:oklch(0.685 0.169 237.323)"></div>`,
      "color:#111",
      "On a tailwind sky"
    ),
    name: "dark text on a sibling filled with a tailwind sky outside srgb",
    why: "#111 is 7:1 on sky-500 clipped to srgb and on the color a wide screen shows",
  },
  {
    expect: { "#t": "none" },
    html: over(
      `<div style="position:absolute;left:210px;top:0;width:140px;height:60px;border-radius:9999px;background:oklch(0.685 0.169 237.323);filter:blur(40px)"></div>`,
      "color:#111",
      "Beside a soft sky"
    ),
    name: "dark text in the soft edge of a blurred tailwind sky blob outside srgb",
    why: "the blur spreads sky-500 under the text at part strength; #111 holds on white, on the clipped sky and on the sky a wide screen shows",
  },
  {
    expect: { "#t": REPLAYS ? "none" : "review" },
    html: turned(
      "rotate:90deg;left:130px;width:100px",
      "linear-gradient(90deg,#fff 60%,#0f172a 70%)"
    ),
    name: "dark text on the white end of a gradient in a tag turned by a quarter",
    why: "the gradient runs down the page after the turn, so the part under the text cannot be read from the tag's bounding box; #111 is 18.9:1 on the white end it sits on",
  },
  {
    expect: { "#t": REPLAYS ? "certain" : "review" },
    html: turned(
      "rotate:90deg;left:130px;width:100px",
      "linear-gradient(90deg,#0f172a 70%,#fff 80%)"
    ),
    name: "dark text on the navy end of a gradient in a tag turned by a quarter",
    why: "read by the bounding box the text would sit on white and pass; it sits on navy at about 1.1:1",
  },
  {
    expect: { "#t": REPLAYS ? "none" : "review" },
    html: turned(
      "rotate:180deg",
      "linear-gradient(90deg,#fff 45%,#0f172a 55%)"
    ),
    name: "dark text on the white end of a gradient in a card turned upside down",
    why: "the turn puts the white end on the right of the page, where the text is drawn",
  },
  {
    expect: { "#t": "review" },
    html: turned(
      "transform:scaleX(-1)",
      "linear-gradient(90deg,#fff 45%,#0f172a 55%)"
    ),
    name: "dark text on the white end of a gradient in a mirrored card",
    why: "a mirrored box swaps the ends of its gradient on the page, so neither a pass nor a failure can be read from the positions",
  },
  {
    expect: { "#t": "review" },
    html: turned("scale:-1 1", "linear-gradient(90deg,#fff 45%,#0f172a 55%)"),
    name: "dark text on the white end of a gradient in a card mirrored by scale",
    why: "the scale property mirrors the box the same way a transform does",
  },
  {
    expect: { "#t": "review" },
    html: turned(
      "rotate:90deg;left:130px;width:100px",
      "#fff",
      '<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(15,23,42,0.9) 70%,rgba(15,23,42,0) 80%)"></div>'
    ),
    name: "dark text under the dark end of a scrim in a photo card turned by a quarter",
    why: "read by the bounding box the scrim would be clear over the text; it covers the text at 0.9 and leaves about 1.3:1",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.faded{opacity:0.4}</style><div class="faded" style="background:#fff"><p id="t" style="${BASE}color:#000">faded by opacity</p></div>`,
    name: "dark text faded by ancestor opacity",
    why: "rendered text is #999-ish on white, below 4.5:1",
  },
  {
    expect: { "#t": "certain" },
    html: p("color:rgb(0 0 0 / 0.35);background:#fff"),
    name: "semi transparent text color",
    why: "black at 35% over white is #a6a6a6, 2.4:1",
  },
  {
    expect: { "#t": "none" },
    html: p("color:rgb(0 0 0 / 0);background:#fff"),
    name: "fully transparent text",
    why: "invisible text has no contrast requirement",
  },
  {
    expect: { "#t": "certain" },
    html: p("color:#000;-webkit-text-fill-color:#bbb;background:#fff"),
    name: "text fill color overrides color",
    why: "painted glyphs use -webkit-text-fill-color #bbb, 1.9:1",
  },
  {
    expect: { "#t": "none" },
    html: p("color:#bbb;-webkit-text-fill-color:#000;background:#fff"),
    name: "dark text fill over a faint color",
    why: "painted glyphs are black",
  },
  {
    expect: { "#t": "safe" },
    html: p("color:#555;background:#fff;mix-blend-mode:difference"),
    name: "blend mode",
    why: "blend modes change painted colors; review at most",
  },
  {
    expect: { "#t": REPLAYS ? "certain" : "safe" },
    html: `<div style="filter:invert(1);background:#fff"><p id="t" style="${BASE}color:#999">inverted</p></div>`,
    name: "filter on an ancestor",
    why: "the browser paints #666 on black, 3.66; review at most where the replay is off",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#1e293b"><p id="t" style="${BASE}color:#334155">slate on slate</p></div>`,
    name: "dark on dark (tailwind slate)",
    why: "#334155 on #1e293b is about 1.4:1",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="position:relative;background:#fff"><div style="position:absolute;inset:0;background:#e5e7eb"></div><p id="t" style="${BASE}position:relative;color:#9ca3af">over a sibling layer</p></div>`,
    name: "background from a positioned sibling",
    why: "#9ca3af fails on #e5e7eb (about 2.1:1) and on #fff, so the sibling cannot raise it",
  },
  {
    expect: { "#t": "certain" },
    html: `<p id="t" style="${BASE}color:#94a3b8;background:#fff;position:relative">before<style>#t::before{content:"";position:absolute;inset:0;z-index:-1;background:#f1f5f9}</style></p>`,
    name: "background painted by ::before",
    why: "#94a3b8 on #f1f5f9 is about 2.3:1",
  },
  {
    expect: { "#t": "none" },
    html: `<style>body{margin:0;position:relative;background:#fff}</style><div style="position:relative;height:60px;background:#292929"><h2 id="t" style="position:absolute;z-index:-1;left:0;top:0;margin:0;color:#333;font:36px/40px Arial">Site name</h2></div>`,
    name: "rendeljkinait.hu title sunk under the header, with a line shorter than its font box",
    why: "the letters stay inside the opaque header",
  },
  {
    expect: { "#t": "review" },
    html: `<style>body{margin:0;position:relative;background:#fff}</style><div style="position:relative;height:60px;background:#292929"><h2 id="t" style="position:absolute;z-index:-1;left:0;top:-12px;margin:0;color:#333;font:36px/40px Arial">Site name</h2></div>`,
    name: "title sunk under the header with letters above its edge",
    why: "the top of the letters shows above the header",
  },
  {
    expect: { "#t": "review" },
    html: `<style>body{margin:0;position:relative;background:#fff}</style><div style="position:relative;height:60px;margin-top:20px;background:#292929"><h2 id="t" style="position:absolute;z-index:-1;left:0;top:-10px;margin:0;color:#bbb;font:36px/40px Arial;transform:scaleY(-1)">gypsy</h2></div>`,
    name: "flipped title sunk under the header with descenders above its edge",
    why: "the flip lifts the descenders over the header",
  },
  {
    expect: { "#t": "certain" },
    html: `<input id="t" value="typed value" style="color:#bbb;background:#fff;border:1px solid #000;font:16px sans-serif">`,
    name: "faint input value",
    why: "the value text must meet 4.5:1, 1.9:1 here",
  },
  {
    expect: { "#t": "none" },
    html: `<input id="t" disabled value="disabled value" style="color:#bbb;background:#fff;font:16px sans-serif">`,
    name: "disabled input value",
    why: "inactive components are exempt",
  },
  {
    expect: { "#t": "certain" },
    html: `<textarea id="t" style="color:#bbb;background:#fff;border:1px solid #000;font:16px sans-serif">typed text</textarea>`,
    name: "faint textarea value",
    why: "textarea text must meet 4.5:1 like an input value, 1.9:1 here",
  },
  {
    expect: { "#t": "none" },
    html: `<textarea id="t" disabled style="color:#bbb;background:#fff;font:16px sans-serif">disabled text</textarea>`,
    name: "disabled textarea value",
    why: "inactive components are exempt",
  },
  {
    expect: { "#t": "none" },
    html: `<textarea id="t" placeholder="Write here" style="color:#000;background:#fff;font:16px sans-serif"></textarea>`,
    name: "empty textarea",
    why: "no value text to measure; the placeholder has its own rule",
  },
  {
    expect: { "#t": "none" },
    html: `<textarea id="t" style="color:#222;background:#fff;font:16px sans-serif">dark text</textarea>`,
    name: "dark textarea value",
    why: "#222 on #fff is about 16:1",
  },
  {
    expect: { "#t": "none" },
    html: `<textarea id="t" style="color:#bbb;background:#fff;font:16px sans-serif">old text</textarea>`,
    name: "textarea cleared by script",
    setup: (root) => {
      const field = root.querySelector("textarea");

      if (field) {
        field.value = "";
      }
    },
    why: "the default text is no longer shown once the value is empty",
  },
  {
    expect: { "#t": "any" },
    html: p("color:color(display-p3 0.6 0.6 0.6);background:#fff"),
    name: "p3 text color",
    why: "about 2.8:1, a clear failure; certain or review both acceptable",
  },
  {
    expect: { "#t": "certain" },
    html: p("color:oklch(70% 0 0);background:#fff"),
    name: "oklch grey",
    why: "oklch(70% 0 0) is about #a0a0a0, 2.6:1",
  },
  {
    expect: { "#t": "certain" },
    html: p("color:color-mix(in srgb,#000 30%,#fff);background:#fff"),
    name: "color-mix grey",
    why: "30% black is #b3b3b3, 2.1:1",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff"><p id="t" style="${BASE}color:#888;transform:scale(2);transform-origin:0 0">scaled up</p></div>`,
    name: "transform makes small text look large",
    why: "16px at scale 2 looks like 32px, and #888 on white is 3.54:1, so the size decides",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff;transform:scale(2);transform-origin:0 0"><p id="t" style="${BASE}color:#888">scaled up</p></div>`,
    name: "transform on a wrapper makes small text look large",
    why: "16px at scale 2 looks like 32px, and #888 on white is 3.54:1, so the size decides",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;transform:scale(2);transform-origin:0 0"><p id="t" style="${BASE}color:#999">scaled up</p></div>`,
    name: "enlarged text too faint for large text",
    why: "#999 on white is 2.84:1, below 3:1 for large text",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;padding:80px"><span id="t" style="${BASE}display:inline-block;font-size:12px;color:#888;transform:rotate(-90deg)">Scroll down</span></div>`,
    name: "turned text",
    why: "a turn leaves 12px text at 12px, so 3.54:1 fails",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;padding:80px"><span id="t" style="${BASE}display:inline-block;color:#888;transform:skewY(-6deg)">Sale</span></div>`,
    name: "skewed text",
    why: "a skew does not enlarge 16px text, so 3.54:1 fails",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff;padding:40px"><div style="scale:1.5"><span id="t" style="${BASE}display:inline-block;line-height:1.6;color:#888">Sale</span></div></div>`,
    name: "text enlarged to exactly 24px by the scale property",
    why: "16px at scale 1.5 is 24px, the size of large text",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>@keyframes pulse{from{transform:scale(1)}to{transform:scale(1.7)}}</style><div style="background:#fff;padding:40px"><div style="animation:pulse 2s infinite alternate"><span id="t" style="${BASE}display:inline-block;color:#888">Sale</span></div></div>`,
    name: "text in a pulsing box",
    why: "the answer must not depend on the moment of the pulse, and the text is set at 16px",
  },
  {
    expect: { "#t": "review" },
    html: `<style>@keyframes sway{from{transform:translateX(0) scale(2)}to{transform:translateX(20px) scale(2)}}</style><div style="background:#fff;padding:60px"><div style="transform-origin:0 0;animation:sway 2s infinite alternate"><span id="t" style="${BASE}display:inline-block;color:#888">Sale</span></div></div>`,
    name: "enlarged text in a moving box",
    why: "every keyframe draws the text at 32px, the size of large text",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;transform:scale(1.2);transform-origin:0 0"><p id="t" style="${BASE}color:#888">scaled up</p></div>`,
    name: "transform leaves text small",
    why: "16px at scale 1.2 looks like 19.2px and needs 4.5:1",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="zoom:2;background:#fff"><p id="t" style="${BASE}font-size:12px;color:#949494">zoomed</p></div>`,
    name: "css zoom makes small text large",
    why: "12px at zoom 2 renders at 24px, large text needs 3:1 and #949494 on white is 3.03:1",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="zoom:2;background:#fff"><p id="t" style="${BASE}font-size:12px;color:#b0b0b0">zoomed</p></div>`,
    name: "css zoom large text still too faint",
    why: "24px rendered, #b0b0b0 on white is 2.2:1, below 3:1",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;padding:4px"><p id="t" style="${BASE}color:#aaa"><span>nested</span> words</p></div>`,
    name: "text split across child elements",
    why: "#aaa on white is 2.3:1",
  },
  {
    expect: { "#t": "none" },
    html: `<div aria-hidden="true" style="background:#fff"><p id="t" style="${BASE}color:#999">decorative</p></div>`,
    name: "aria-hidden text that is still visible",
    why: "ACT afw4f7 assumes text meant to be ignored is hidden from assistive technologies",
  },
  {
    expect: { "#t": "safe" },
    html: `<div style="background:#fff"><p id="t" style="${BASE}color:#999;position:absolute;left:-9999px">offscreen</p></div>`,
    name: "text moved far offscreen",
    why: "offscreen text is not visible; ACT 24afc2 inapplicable 4 pattern",
  },
  {
    expect: { "#t": "none" },
    html: `<div id="t" style="position:fixed;top:300px;right:-80px;box-sizing:border-box;width:120px;padding-left:42px;font:13px/36px Arial;white-space:nowrap;color:#fff;background:#fff">Back to top</div>`,
    name: "label that starts past the right edge of the screen (acethinker.ai)",
    why: "only the icon end of the button shows, and no scroll brings the words in",
  },
  {
    expect: { "#t": "certain" },
    html: `<div id="t" style="position:fixed;top:300px;right:-80px;box-sizing:border-box;width:120px;padding-left:2px;font:13px/36px Arial;white-space:nowrap;color:#bbb;background:#fff">Back to top</div>`,
    name: "label that the right edge of the screen cuts",
    why: "its first letters are on screen",
  },
  {
    expect: { "#in": "certain", "#t": "certain" },
    html: `<div style="background:#fff;padding:20px;height:100vh;box-sizing:border-box"><p id="t" style="margin:0;width:200px;font:16px/24px Arial;color:#bbb">Reports are ready</p><p id="in" style="position:absolute;right:10px;top:calc(100vh - 50px);margin:0;font:16px/24px Arial;color:#bbb">Soon</p></div><div style="position:fixed;inset:0;clip-path:inset(calc(100% - 84px) 0 0 calc(100% - 84px));background:linear-gradient(#111,#eee)"></div>`,
    name: "text under a full-page layer cut to its corner, the heroui.com chat frame",
    why: "only 84 px of the layer show, and a widget that small is no cover",
  },
  {
    expect: { "#t": "none" },
    html: `<style>@keyframes roll{to{background-position:200% 0}}.glow{position:relative;display:block;width:120px;height:32px;padding:0;border:0;font:14px/32px Arial;color:#111;background:#fff}.glow::before{content:"";position:absolute;left:12px;bottom:-2px;width:96px;height:5px;background:linear-gradient(90deg,#f33,#93f,#39f,#f33) 0 0/200%;filter:blur(19px);animation:roll 3s linear infinite}</style><div style="background:#fff;padding:20px"><button class="glow" type="button">Edit in Chat</button><h2 id="t" style="margin:20px 0 0;font:bold 16px/24px Arial;color:#333">Customization</h2></div>`,
    name: "dark heading near the faint moving glow of a button (mui.com)",
    why: "the thin blurred line adds under a tenth of its color anywhere",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>@keyframes roll{to{background-position:200% 0}}.glow{position:relative;display:block;width:120px;height:32px;padding:0;border:0;font:14px/32px Arial;color:#111;background:#fff}.glow::before{content:"";position:absolute;left:12px;bottom:-2px;width:96px;height:5px;background:linear-gradient(90deg,#f33,#93f,#39f,#f33) 0 0/200%;filter:blur(19px);animation:roll 3s linear infinite}</style><div style="background:#fff;padding:20px"><button class="glow" type="button">Edit in Chat</button><h2 id="t" style="margin:20px 0 0;font:bold 16px/24px Arial;color:#bbb">Customization</h2></div>`,
    name: "faint heading near the faint moving glow of a button",
    why: "it fails with the glow and without it",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;padding:20px"><h2 id="t" style="margin:0;font:16px/24px Arial;color:#bbb">Pricing</h2></div><div style="position:fixed;top:0;left:-100vw;width:100vw;height:100vh;overflow:auto;background:#fff"><div style="position:absolute;top:0;left:100vw;width:100vw;height:100vh;background:#fff"><p style="font:16px/24px Arial;color:#222">Products</p></div></div>`,
    name: "heading beside a closed menu that waits past the left edge (ezlynx.com)",
    why: "the menu cuts its second level, so nothing of it is on screen",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff;padding:20px"><h2 id="t" style="margin:0;font:16px/24px Arial;color:#bbb">Pricing</h2></div><div style="position:fixed;top:0;left:-100vw;width:100vw;height:100vh;overflow:visible;background:#fff"><div style="position:absolute;top:0;left:100vw;width:100vw;height:100vh;background:#fff"><p style="font:16px/24px Arial;color:#222">Products</p></div></div>`,
    name: "heading under the second level of a menu that does not cut it",
    why: "the panel lies over the heading",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff;padding:20px;height:3000px"><p id="t" style="margin:0;width:200px;font:16px/24px Arial;color:#bbb">Reports are ready</p></div><div style="position:fixed;top:0;left:-100vw;width:100vw;height:100vh;overflow:auto;background:#fff"><button aria-label="Menu" style="position:fixed;left:0;top:0;width:250px;height:80px;background:#222;border:0"></button></div>`,
    name: "text under the fixed button of a closed menu",
    why: "the overflow of the menu does not cut a fixed child",
  },
  {
    expect: { "#t": "review" },
    html: `<style>.tab{display:block}.tab::before{content:"";position:fixed;left:0;top:0;width:250px;height:80px;background:#222}</style><div style="background:#fff;padding:20px;height:3000px"><p id="t" style="margin:0;width:200px;font:16px/24px Arial;color:#bbb">Reports are ready</p></div><nav style="position:fixed;top:0;left:-100vw;width:100vw;height:100vh;overflow:auto;background:#fff"><label class="tab">Menu</label></nav>`,
    name: "text under a fixed pseudo-element in a closed menu",
    why: "the overflow of the menu does not cut a fixed pseudo-element",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;padding:20px;height:3000px"><p id="t" style="margin:0;width:200px;font:16px/24px Arial;color:#bbb">Reports are ready</p></div><div style="position:fixed;top:0;left:0;width:100vw;height:100vh;transform:translateX(-100%);overflow:auto;background:#fff"><button aria-label="Menu" style="position:fixed;left:100vw;top:0;width:250px;height:80px;background:#222;border:0"></button></div>`,
    name: "text beside the fixed button of a closed menu that moved away by transform",
    why: "a transformed menu holds its fixed child, so the overflow cuts it",
  },
  {
    expect: { "#t": "safe" },
    html: `<div style="position:relative;background:#fff"><p id="t" style="${BASE}color:#999">covered</p><div style="position:absolute;inset:0;background:#000"></div></div>`,
    name: "text covered by an opaque element",
    why: "covered text is not visible",
  },
  {
    expect: { "#t": "safe" },
    html: `<div style="position:relative;width:300px;background:#fff"><p id="t" style="margin:0;font:16px/24px sans-serif;color:#999">Latest topics</p><div style="position:absolute;inset:0;background:#fff"></div></div>`,
    name: "text under an opaque box of its own size",
    why: "covered text is not visible, however tight the cover is",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:300px;background:#fff"><p id="t" style="margin:0;font:16px/24px sans-serif;color:#999">Latest topics</p><div style="position:absolute;inset:8px 0;background:#fff"></div></div>`,
    name: "text of which an opaque box leaves thin strips",
    why: "no letter is whole, so nobody can tell what the strips are",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:300px;background:#fff"><p id="t" style="margin:0;font:16px/24px sans-serif;color:#999">Latest topics</p><div style="position:absolute;inset:0 0 0 30px;background:#fff"></div></div>`,
    name: "text with most letters under an opaque box",
    why: "only the first letters are visible",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="position:relative;width:300px;background:#fff"><p id="t" style="margin:0;font:16px/24px sans-serif;color:#999">Latest topics</p><div style="position:absolute;inset:0 0 0 80px;background:#fff"></div></div>`,
    name: "text with its last letters under an opaque box",
    why: "most letters are visible at 2.85:1",
  },
  {
    expect: { "#t": REPLAYS ? "none" : "review" },
    html: `<div style="display:table;table-layout:fixed;overflow:hidden;width:600px"><div style="position:relative;height:120px"><div style="position:absolute;inset:-20px;background:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAIAAAAC64paAAAAEklEQVR42mNgGAWjYBSMgqELAATEAAHOCvZkAAAAAElFTkSuQmCC)"></div><p id="t" style="position:relative;margin:0;padding:20px;font:16px/24px Arial;color:#777">Podcasts for everyone</p></div></div>`,
    name: "podcastguru.io text over a picture inside a table wrapper that clips",
    why: "#777 is 4.69:1 on the black picture",
  },
  {
    expect: { "#t": REPLAYS ? "certain" : "review" },
    html: `<h2 style="position:relative;margin:20px;width:700px;font:700 64px/60px Arial;color:#0c0d0e"><span id="t" style="position:relative;z-index:1;background:#e3f2fd;color:#2ab3fd;padding:0 10px">Manage people</span><br><span style="position:relative;z-index:1;background:#e3f2fd;color:#2ab3fd;padding:0 10px"><span style="color:#0c0d0e">without extra tools</span></span></h2>`,
    name: "potok.io highlighted heading whose next line overlaps its descenders",
    why: "every letter is visible from the top to below the baseline, at 2.05:1",
  },
  {
    expect: { "#t": "review" },
    html: `<style>.lead{position:relative;padding:10px;background:#fff}.lead b{position:absolute;inset:0;background:linear-gradient(90deg,#fff 76px,#666 76px,#666 80px,#fff 80px)}.lead a{position:relative;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow:hidden;width:246px;color:#444;font:15.2px/1.1 Arial,sans-serif}</style><div class="lead"><b></b><a id="t" href="#story">The quick brown foxes extraordinarilyunbreakable</a></div>`,
    name: "newspim.com clamped headline whose hidden second line is longer than the first",
    why: "the sliver of the hidden line is not a letter, so nothing fails at 0:1",
  },
  {
    expect: { "#t": REPLAYS ? "none" : "review" },
    html: `<ul style="margin:0;padding:10px;list-style:none;background:#fff"><li style="padding-left:14px;background:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAAMCAYAAAA+ht7fAAAAJklEQVR42mNgGAWjYBQMaeDi4vIfGY96eNTDox4eBaNgFIwCugEAmxYcsZGVvKcAAAAASUVORK5CYII=) no-repeat 0 4px"><a id="t" href="#story" style="color:#444;text-decoration:none;font:15px/21px Arial,sans-serif">Students meet in front of the hall</a></li></ul>`,
    name: "newspim.com list bullet drawn by a wide see-through background picture",
    why: "the picture ends under the text, and its last pixels are empty",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="position:relative;width:300px;background:#fff"><input id="t" aria-label="Search" value="Search" style="box-sizing:border-box;width:300px;border:0;padding:4px;background:#fff;margin:0;font:16px/24px Arial;color:#999"><div style="position:absolute;inset:0 0 0 200px;background:#fff"></div></div>`,
    name: "field with a cover past its value",
    why: "the value ends well before the cover, at 2.84:1",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="position:relative;width:300px;background:#fff"><input id="t" aria-label="Search" value="Search" style="box-sizing:border-box;width:300px;border:0;padding:4px;background:#fff;margin:0;font:16px/24px Arial;color:#999"><div style="position:absolute;inset:0 100px 0 0;background:#fff"></div></div>`,
    name: "field with its value covered",
    why: "the cover hides the whole value",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="position:relative;width:300px;background:#fff"><input id="t" type="submit" value="Search" style="box-sizing:border-box;width:300px;border:0;padding:4px;background:#fff;margin:0;font:16px/24px Arial;color:#999"><div style="position:absolute;inset:0 0 0 250px;background:#fff"></div></div>`,
    name: "submit button with a cover past its centered label",
    why: "the label is centered and stays clear of the cover",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:300px;background:#fff"><textarea id="t" aria-label="Notes" style="display:block;resize:none;height:60px;box-sizing:border-box;width:300px;border:0;padding:4px;background:#fff;margin:0;font:16px/24px Arial;color:#999">Search</textarea><div style="position:absolute;inset:0 0 0 200px;background:#fff"></div></div>`,
    name: "textarea under a cover",
    why: "the lines of a textarea can not be measured",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:300px;background:#fff"><style>#t::after{content:"visible words here";position:absolute;left:150px}</style><p id="t" style="margin:0;font:16px/24px Arial;color:#999">Hidden</p><div style="position:absolute;inset:0 170px 0 0;background:#fff"></div></div>`,
    name: "covered text whose ::after words stay in view",
    why: "the generated words are not covered",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="position:relative;width:300px;background:#fff"><p id="t" style="margin:0;font:16px/24px Arial;color:#999;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;width:100px">The quick brown fox jumps over the lazy dog again</p><div style="position:absolute;inset:0 200px 0 0;background:#fff"></div></div>`,
    name: "truncated text with its visible part covered",
    why: "the letters past the cover are cut off, so nothing shows",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:300px;background:#fff"><p id="t" style="margin:0;font:16px/24px Arial;color:#999;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;width:100px">The quick brown fox jumps over the lazy dog again</p><div style="position:absolute;inset:0 220px 0 0;background:#fff"></div></div>`,
    name: "truncated text with most of its visible part covered",
    why: "only a few letters stay clear of the cover",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="position:relative;width:300px;background:#fff"><p id="t" style="margin:0;font:16px/24px Arial;color:#999">Latest topics</p><div style="position:absolute;inset:0;background:linear-gradient(#fff,#fefefe)"></div></div>`,
    name: "text under an opaque gradient",
    why: "an opaque gradient hides text like a flat fill does",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:600px;height:200px;background:#fbf3e0"><div style="position:absolute;inset:0"><img alt="" data-src="/a.jpg" style="width:100%;height:100%;opacity:0"></div><h2 id="t" style="position:relative;margin:0;font:30px Arial;color:#fefefe">Essay title</h2></div>`,
    name: "eadem.co heading over a photo that loads on scroll",
    why: "the photo is not there yet, so the page color says nothing about the final look",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:600px;height:200px;background:#f7f8fa"><img alt="" lazy-src="/a.jpg" lazy-srcset="/b.jpg 2x" style="width:100%;height:100%;opacity:0"><h2 id="t" style="position:absolute;left:20px;top:20px;margin:0;font:30px Arial;color:#fefefe">Essay title</h2></div>`,
    name: "archiproducts.com heading over a photo whose loader names it in lazy-src",
    why: "loaders keep the address in attributes of their own, with or without data-",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:300px;height:200px;background:#f7f7f7"><amp-img src="/vi/0.jpg" style="display:block;height:200px"><img alt="" src="/vi/0.jpg" style="display:none"></amp-img><p id="t" style="position:absolute;left:20px;top:20px;margin:0;font:16px/24px Arial;color:#fefefe">Videos</p></div>`,
    name: "caption over an amp-img that has not loaded",
    why: "the photo comes under the text on scroll",
  },
  {
    expect: { "#s": "certain", "#t": "review" },
    html: `<div style="position:relative;width:300px;height:200px"><picture><source data-srcset="/outerwear.jpg 640w"><lazy-img data-src="/outerwear.jpg?width=1024" style="position:absolute;inset:0;width:100%;height:100%;visibility:hidden"></lazy-img></picture><h3 id="t" style="position:absolute;left:20px;top:20px;margin:0;font:30px Arial;color:#fefefe">Outerwear Icons</h3></div><div style="position:relative;width:300px;height:200px"><lazy-panel data-src="/panel.html" style="position:absolute;inset:0;width:100%;height:100%;visibility:hidden"></lazy-panel><h3 id="s" style="position:absolute;left:20px;top:20px;margin:0;font:30px Arial;color:#fefefe">Outerwear Icons</h3></div>`,
    name: "laura.ca heading over a photo element that stays hidden until it loads",
    why: "the element names a photo in data-src and shows it on scroll, while a panel that names a page stays empty",
  },
  {
    expect: { "#b": "certain", "#t": "review" },
    html: `<div style="position:relative;width:300px;height:200px"><div style="position:absolute;left:0;top:0;width:300px;height:200px;background:#fff"><img alt="" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASwAAADIAQAAAAB6pOH4AAAAMUlEQVR42u3KMQEAAAwCIPuX1gI7FgBu0pdomqZpmqZpmqZpmqZpmqZpmqZpmqZp2mWATZQEFH8x+QAAAABJRU5ErkJggg==" style="position:absolute;left:0;top:0;width:300px;height:200px"></div><div style="position:absolute;left:0;top:0;width:300px;height:200px;background:#fff"><img alt="" data-src="/dark.jpg" style="position:absolute;left:0;top:0;width:300px;height:200px;visibility:hidden"></div><p id="t" style="position:absolute;left:20px;top:20px;margin:0;font:16px/24px Arial;color:#ccc">Linen shirt</p></div><share-button id="b" data-src="/photo.jpg" style="display:block;width:300px;background:#fff;color:#ccc;font:16px/24px Arial">Share this photo</share-button>`,
    name: "slider caption over a loaded photo and the next one still hidden, and words of an element that names a photo to share",
    why: "the hidden photo covers the loaded one once it arrives, while the element shows its own words, not the photo it names",
  },
  {
    expect: {
      "#a": "certain",
      "#b": "certain",
      "#f": "certain",
      "#t": "review",
    },
    html: `<div style="position:relative;width:300px;height:200px;background:#fff"><div style="position:absolute;inset:0;opacity:0"><img alt="" src="${MEDIA_PNG}" style="width:300px;height:200px"></div><p id="t" style="position:absolute;left:20px;top:20px;margin:0;font:16px/24px Arial;color:#fefefe">Soft blankets</p></div><div style="position:relative;width:300px;height:200px;background:#fff"><div style="position:absolute;left:0;top:120px;opacity:0"><img alt="" src="${MEDIA_PNG}" style="width:300px;height:80px"></div><p id="b" style="position:absolute;left:20px;top:20px;margin:0;font:16px/24px Arial;color:#fefefe">Soft blankets</p></div><div style="position:relative;width:300px;height:200px;background:#fff"><div style="position:absolute;inset:0;opacity:0"><img alt="" src="${MEDIA_PNG}" style="width:300px;height:200px"></div><p id="f" style="position:absolute;left:20px;top:20px;margin:0;font:16px/24px Arial;color:#fefefe;background:#fff">Soft blankets</p></div><div style="position:relative;width:300px;height:200px;background:#fff"><div style="position:absolute;inset:0;opacity:0"><img alt="" src="${MEDIA_PNG}" style="width:300px;height:200px"></div><p id="a" style="position:absolute;left:20px;top:20px;margin:0;font:16px/24px Arial;color:#999">Soft blankets</p></div>`,
    name: "thefleececompany.com title over a photo that fades in once it is scrolled to",
    why: "the photo lies under the white words but its wrapper is still see-through; a photo beside the words, a card with its own fill and gray words that fail either way keep their verdict",
  },
  {
    expect: {
      "#t": "review",
      "#low": "certain",
      "#beside": "certain",
      "#small": "certain",
      "#hidden": "certain",
      "#broken": "certain",
      "#plate": "certain",
    },
    html: `<div style="position:relative;width:300px;height:240px;background:#fff"><a href="/p" aria-label="Set" style="display:block;width:220px;height:160px;display:flex;align-items:center;justify-content:center"><img alt="" loading="lazy" src="/__pomitka/hold/product-photo" style="max-width:100%"></a><p id="t" style="${BASE}position:absolute;left:150px;top:10px;color:#cecece">New</p></div><div style="position:relative;width:300px;height:240px;background:#fff"><a href="/p" aria-label="Set" style="display:block;width:220px;height:160px;display:flex;align-items:center;justify-content:center"><img alt="" loading="lazy" src="/__pomitka/hold/product-photo" style="max-width:100%"></a><p id="low" style="${BASE}position:absolute;left:150px;top:190px;color:#cecece">New</p></div><div style="position:relative;width:300px;height:240px;background:#fff"><a href="/p" aria-label="Set" style="display:block;width:220px;height:160px;display:flex;align-items:center;justify-content:center"><img alt="" loading="lazy" src="/__pomitka/hold/product-photo" style="max-width:100%"></a><p id="beside" style="${BASE}position:absolute;left:224px;top:10px;color:#cecece">New</p></div><div style="position:relative;width:300px;height:240px;background:#fff"><a href="/p" aria-label="Set" style="display:block;width:220px;height:160px"><img alt="" loading="lazy" src="/__pomitka/hold/product-photo" style="width:40px"></a><p id="small" style="${BASE}position:absolute;left:150px;top:10px;color:#cecece">New</p></div><div style="position:relative;width:300px;height:240px;background:#fff"><a href="/p" aria-label="Set" style="display:block;width:220px;height:160px"><img alt="" loading="lazy" src="/__pomitka/hold/product-photo" style="display:none"></a><p id="hidden" style="${BASE}position:absolute;left:150px;top:10px;color:#cecece">New</p></div><div style="position:relative;width:300px;height:240px;background:#fff"><a href="/p" aria-label="Set" style="display:block;width:220px;height:160px"><img alt="" src="/__pomitka/gone.png" data-src="/__pomitka/gone.png" style="width:100%"></a><p id="broken" style="${BASE}position:absolute;left:150px;top:10px;color:#cecece">New</p></div><div style="position:relative;width:300px;height:240px;background:#fff"><a href="/p" aria-label="Set" style="display:block;width:220px;height:160px"><img alt="" loading="lazy" src="/__pomitka/hold/product-photo" style="width:100%"></a><div style="position:absolute;inset:0;background:#fff"></div><p id="plate" style="${BASE}position:absolute;left:150px;top:10px;color:#cecece">New</p></div>`,
    name: "goodlookin.pl label over a photo that has no size before it loads",
    why: "the frame keeps the room for the photo, so the photo comes under the mark; a small, hidden or broken photo, one under an opaque box and a mark below or beside the frame leave the failure alone",
  },
  {
    expect: {
      "#grow": "review",
      "#open": "review",
      "#slide": "review",
      "#t": "certain",
      "#wide": "review",
    },
    html: `<div style="position:relative;background:#fff;width:600px;height:140px;display:flex"><div style="position:relative;overflow:hidden;width:200px;height:100px"><img alt="" src="${MEDIA_PNG}" style="position: absolute; top: 0px; left: 0px; width: 600px; height: 300px; opacity: 0;"></div><p id="t" style="${BASE}position:relative;color:#a5a8ac">In stock</p></div><div style="position:relative;background:#fff;width:600px;height:140px;display:flex"><div style="position:relative;width:200px;height:100px"><img alt="" src="${MEDIA_PNG}" style="position: absolute; top: 0px; left: 0px; width: 600px; height: 300px; opacity: 0;"></div><p id="open" style="${BASE}position:relative;color:#a5a8ac">In stock</p></div><div style="position:relative;background:#fff;width:600px;height:140px;display:flex"><div style="position:relative;overflow:hidden;width:200px;height:100px"><div style="opacity: 0;"><img alt="" src="${MEDIA_PNG}" style="position: absolute; top: 0px; left: 0px; width: 600px; height: 300px;"></div></div><p id="slide" style="${BASE}position:relative;color:#fefefe">In stock</p></div><div style="position:relative;background:#fff;width:600px;height:140px;display:flex"><div style="position:relative;width:200px;height:100px"><div style="opacity: 0;"><img alt="" src="${MEDIA_PNG}" style="position: absolute; top: 0px; left: 0px; width: 600px; height: 300px;"></div></div><p id="wide" style="${BASE}position:relative;color:#fefefe">In stock</p></div><div style="position:relative;background:#fff;width:600px;height:300px"><div style="position:relative;overflow:hidden;min-height:20px"><img alt="" loading="lazy" src="/__pomitka/hold/product-photo" style="display:block;width:100%"><img alt="" loading="lazy" src="/__pomitka/hold/product-photo" style="position:absolute;left:0;top:0;width:600px;height:300px;max-width:none"></div><p id="grow" style="${BASE}position:absolute;left:300px;top:40px;color:#a5a8ac">In stock</p></div>`,
    name: "appleguyza.co.za product details beside the zoomed photo of a gallery",
    why: "the gallery cuts the see-through zoomed photo off before the words, while an uncut one, or one that has not loaded, may still show under them",
  },
  {
    expect: {
      "#a": "review",
      "#b": "certain",
      "#c": "review",
      "#d": "review",
      "#e": "review",
    },
    html: `<div style="position:relative;width:380px;height:200px;background:#fff"><div style="position:relative;min-height:20px"><img alt="" style="display:block;width:100%"><div style="position:absolute;inset:0;overflow:hidden"><img alt="" src="${MEDIA_PNG}" style="position: absolute; left: 0px; top: 0px; width: 600px; height: 300px; opacity: 0;"></div></div><p id="a" style="position:absolute;left:200px;top:60px;margin:0;font:16px/20px Arial;color:#ccc">Pale words</p></div><div style="position:relative;width:380px;height:200px;background:#fff"><div style="position:relative;height:20px;overflow:hidden"><img alt="" src="${MEDIA_PNG}" style="position: absolute; left: 0px; top: 0px; width: 600px; height: 300px; opacity: 0;"></div><p id="b" style="position:absolute;left:200px;top:60px;margin:0;font:16px/20px Arial;color:#ccc">Pale words</p></div><div style="position:relative;width:380px;height:200px;background:#fff"><div style="position:sticky;top:0;height:20px;overflow:hidden"><img alt="" src="${MEDIA_PNG}" style="position: absolute; left: 0px; top: 0px; width: 600px; height: 300px; opacity: 0;"></div><p id="c" style="position:absolute;left:200px;top:60px;margin:0;font:16px/20px Arial;color:#ccc">Pale words</p></div><div style="position:relative;width:380px;height:200px;background:#fff"><div style="overflow-x:auto;height:100px"><div style="position:relative;width:100px;height:100px;overflow:hidden"><img alt="" src="${MEDIA_PNG}" style="position: absolute; left: 0px; top: 0px; width: 600px; height: 300px; opacity: 0;"></div></div><p id="d" style="position:absolute;left:200px;top:60px;margin:0;font:16px/20px Arial;color:#ccc">Pale words</p></div><div style="position:relative;width:380px;height:200px;background:#fff"><div style="overflow:hidden;height:100px"><div style="width:900px"><div style="position:relative;width:100px;height:100px;overflow:hidden"><img alt="" src="${MEDIA_PNG}" style="position: absolute; left: 0px; top: 0px; width: 600px; height: 300px; opacity: 0;"></div></div></div><p id="e" style="position:absolute;left:200px;top:60px;margin:0;font:16px/20px Arial;color:#ccc">Pale words</p></div>`,
    name: "gallery box that a photo beside it stretches, or that moves apart from the words",
    why: "a cut holds only while the box keeps its size and its place under the words",
  },
  {
    expect: { "#g": "certain", "#h": "certain", "#t": "review" },
    html: `<div style="position:relative;width:300px;height:200px;background:#fff"><video preload="metadata" src="/__pomitka/hold/title-video" style="position:absolute;left:0;top:0;width:300px;height:200px;opacity:0"></video><p id="t" style="position:absolute;left:20px;top:20px;margin:0;font:16px/24px Arial;color:#fefefe">Gold rings</p></div><div style="position:relative;width:300px;height:200px;background:#fff"><video  style="position:absolute;left:0;top:0;width:300px;height:200px;opacity:0"></video><p id="g" style="position:absolute;left:20px;top:20px;margin:0;font:16px/24px Arial;color:#fefefe">Gold rings</p></div><div style="position:relative;width:300px;height:200px;background:#fff"><video preload="none" src="/__pomitka/hold/hover-video" style="position:absolute;left:0;top:0;width:300px;height:200px;opacity:0"></video><p id="h" style="position:absolute;left:20px;top:20px;margin:0;font:16px/24px Arial;color:#fefefe">Gold rings</p></div>`,
    name: "mia-bijoux.ca title over a video the page hides until it loads",
    why: "the video shows under the words once it has loaded, while a video without a source never does",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:300px;height:200px;background:#fdefe7"><img alt="" class="lazyload block" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='200'/%3E" style="width:100%;height:100%;opacity:0"><p id="t" style="position:absolute;left:20px;top:20px;margin:0;font:16px/24px Arial;color:#fefefe">Videos</p></div>`,
    name: "mercipourlinfo.fr caption over a loaded photo its lazy loader still hides",
    why: "the loader shows the photo once the card scrolls into view",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:300px;height:200px;background:#fdefe7"><img alt="" class="lazy not-loaded" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='200'/%3E" style="width:100%;height:100%;opacity:0"><p id="t" style="position:absolute;left:20px;top:20px;margin:0;font:16px/24px Arial;color:#fefefe">Videos</p></div>`,
    name: "caption over a hidden photo whose loader marks it as not loaded",
    why: "the class ends in loaded but says the photo is still to come",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="position:relative;width:300px;height:200px;background:#fdefe7"><img alt="" class="lazyloaded block" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='200'/%3E" style="width:100%;height:100%;opacity:0"><p id="t" style="position:absolute;left:20px;top:20px;margin:0;font:16px/24px Arial;color:#fff">Videos</p></div>`,
    name: "caption over a photo that stays hidden after its lazy loader is done",
    why: "the photo is not painted, so the text sits on the card",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="position:relative;width:300px;height:200px;background:#fdefe7"><img alt="" class="lazy entered loaded" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='200'/%3E" style="width:100%;height:100%;opacity:0"><p id="t" style="position:absolute;left:20px;top:20px;margin:0;font:16px/24px Arial;color:#fff">Videos</p></div>`,
    name: "caption over a photo for hover that vanilla-lazyload has loaded",
    why: "this loader keeps its first class and adds loaded next to it",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="position:relative;width:600px;height:200px;background:#f7f8fa"><img alt="a.jpg" title="a.jpg" onerror="this.src='/a.jpg'" style="width:100%;height:100%;opacity:0"><h2 id="t" style="position:absolute;left:20px;top:20px;margin:0;font:30px Arial;color:#fff">Essay title</h2></div>`,
    name: "heading over an image without an address",
    why: "a file name in the alt, the title or a script is not a picture that waits to load",
  },
  {
    expect: { "#t": "review" },
    html: `${LAZY_PAIRS}<style>.hero{background-image:var(--wpr-bg-1)}</style><div style="background:#fff"><section class="hero" style="padding:40px"><h2 id="t" style="margin:0;font:30px Arial;color:#fefefe">What our customers say</h2></section></div>`,
    name: "WP Rocket section whose photo waits in a variable (serveravatar.com)",
    why: "a script on the page holds the picture for a variable that is not set yet",
  },
  {
    expect: { "#t": "review" },
    html: `${LAZY_PAIRS}<style>.hero{background:var(--wpr-bg-1) no-repeat center/cover}</style><div style="background:#fff"><section class="hero" style="padding:40px"><h2 id="t" style="margin:0;font:30px Arial;color:#fefefe">What our customers say</h2></section></div>`,
    name: "WP Rocket section whose photo waits in the background shorthand",
    why: "the script names the same variable",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.hero{background:var(--brand)}</style><div style="background:#fff"><section class="hero" style="padding:40px"><h2 id="t" style="margin:0;font:30px Arial;color:#fefefe">What our customers say</h2></section></div>`,
    name: "section whose background color names a variable nobody sets",
    why: "the variable may hold a color, and the page shows none",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.hero{background-image:linear-gradient(to right, var(--tw-gradient-stops))}</style><div style="background:#fff"><section class="hero" style="padding:40px"><h2 id="t" style="margin:0;font:30px Arial;color:#fefefe">What our customers say</h2></section></div>`,
    name: "section with a Tailwind gradient class and no stops",
    why: "no script brings a picture, so the section stays bare",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>:root{--photo:none}.hero{background-image:var(--photo)}</style><div style="background:#fff"><section class="hero" style="padding:40px"><h2 id="t" style="margin:0;font:30px Arial;color:#fefefe">What our customers say</h2></section></div>`,
    name: "section whose photo variable says none",
    why: "the variable is set, so no picture is on its way",
  },
  {
    expect: { "#t": "review" },
    html: `<style>.e-con:not(.e-lazyloaded),.e-con:not(.e-lazyloaded) *{background-image:none!important}.hero{background-image:url(/a.jpg)}</style><div style="background:#fff"><section class="e-con hero" style="padding:40px"><h2 id="t" style="margin:0;font:30px Arial;color:#fefefe">Merge every channel</h2></section></div>`,
    name: "Elementor section whose photo waits for the scroll (cyberbiz.co)",
    why: "the page switches the photo off until the section comes near, so the background is not the final one",
  },
  {
    expect: { "#t": "review" },
    html: `<style>.e-con:not(.e-lazyloaded),.e-con:not(.e-lazyloaded) *{background-image:none!important}.photo{background-image:url(/a.jpg)}</style><div style="background:#fff"><section class="e-con" style="position:relative;padding:40px"><div class="photo" style="position:absolute;inset:0"></div><h2 id="t" style="position:relative;margin:0;font:30px Arial;color:#fefefe">Merge every channel</h2></section></div>`,
    name: "Elementor slide with its photo in a sibling layer",
    why: "the photo under the text is switched off for now",
  },
  {
    expect: { "#t": "review" },
    html: `<style>.lazyload{background-image:none!important}</style><div style="background:#fff"><section class="lazyload" style="padding:40px;background-image:url(/a.jpg)"><h2 id="t" style="margin:0;font:30px Arial;color:#fefefe">Merge every channel</h2></section></div>`,
    name: "inline photo switched off by a lazyload class",
    why: "the photo in the style attribute shows once the class is gone",
  },
  {
    expect: { "#t": "review" },
    html: `<style>.e-con:not(.e-lazyloaded),.e-con:not(.e-lazyloaded) *{background-image:none!important}</style><div style="background:#fff"><section class="e-con" data-settings='{"background_background":"classic"}' style="padding:40px"><h2 id="t" style="margin:0;font:30px Arial;color:#fefefe">Merge every channel</h2></section></div>`,
    name: "Elementor section whose settings name a background that a script adds later",
    why: "the section has no fill yet, but its settings say it gets one",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.e-con:not(.e-lazyloaded),.e-con:not(.e-lazyloaded) *{background-image:none!important}</style><section class="e-con" data-settings='{"background_background":"classic"}' style="padding:40px;background-color:#fff"><h2 id="t" style="margin:0;font:30px Arial;color:#ccc">Merge every channel</h2></section>`,
    name: "Elementor section whose background is a plain color",
    why: "the color is already painted, so nothing is missing",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.e-con:not(.e-lazyloaded),.e-con:not(.e-lazyloaded) *{background-image:none!important}</style><div style="background:#fff"><section class="e-con" style="padding:40px"><h2 id="t" style="margin:0;font:30px Arial;color:#ccc">Merge every channel</h2></section></div>`,
    name: "Elementor section with no photo of its own",
    why: "nothing is waiting to load under the text",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.e-con:not(.e-lazyloaded),.e-con:not(.e-lazyloaded) *{background-image:none!important}.hero{background-image:url(/a.jpg)}</style><section class="e-con hero" style="padding:40px"><div style="background:#fff;padding:20px"><h2 id="t" style="margin:0;font:30px Arial;color:#ccc">Merge every channel</h2></div></section>`,
    name: "white card inside an Elementor section whose photo waits",
    why: "the card hides the photo in any case",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.plain{background-image:none!important}.hero{background-image:url(/a.jpg)}</style><div style="background:#fff"><section class="hero plain" style="padding:40px"><h2 id="t" style="margin:0;font:30px Arial;color:#ccc">Merge every channel</h2></section></div>`,
    name: "photo removed for good by a later rule",
    why: "nothing brings the photo back",
  },
  {
    expect: { "#t": "review" },
    html: `<style>.e-con:not(.e-lazyloaded),.e-con:not(.e-lazyloaded) *{background-image:none!important}.e-con{--photo:url(/a.jpg)}.hero{background:var(--photo) center/cover}</style><div style="background:#fff"><section class="e-con hero" style="padding:40px"><h2 id="t" style="margin:0;font:30px Arial;color:#fefefe">Merge every channel</h2></section></div>`,
    name: "Elementor section whose photo comes from a variable",
    why: "the variable still holds the photo while the page switches it off",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.e-con:not(.e-lazyloaded),.e-con:not(.e-lazyloaded) *{background-image:none!important}@media print{.hero{background-image:url(/a.jpg)}}</style><div style="background:#fff"><section class="e-con hero" style="padding:40px"><h2 id="t" style="margin:0;font:30px Arial;color:#ccc">Merge every channel</h2></section></div>`,
    name: "Elementor section whose photo is for print only",
    why: "the photo never shows on a screen",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.e-con:not(.e-lazyloaded),.e-con:not(.e-lazyloaded) *{background-image:none!important}.hero:hover{background-image:url(/a.jpg)}</style><div style="background:#fff"><section class="e-con hero" style="padding:40px"><h2 id="t" style="margin:0;font:30px Arial;color:#ccc">Merge every channel</h2></section></div>`,
    name: "Elementor section whose photo shows on hover",
    why: "the section has no photo at rest",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.e-con:not(.e-lazyloaded),.e-con:not(.e-lazyloaded) *{background-image:none!important}.hero{background-image:url(/a.jpg)}</style><div style="background:#fff"><section class="e-con hero" style="padding:40px;opacity:.99"><div style="background:#fff;padding:20px"><h2 id="t" style="margin:0;font:30px Arial;color:#ccc">Merge every channel</h2></div></section></div>`,
    name: "white card in an Elementor section at 99% opacity",
    why: "the card hides the photo, and one percent changes nothing",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.e-con:not(.e-lazyloaded),.e-con:not(.e-lazyloaded) *{background-image:none!important}</style><div style="background:#fff"><section class="e-con" data-settings='{"background_background":""}' style="padding:40px"><h2 id="t" style="margin:0;font:30px Arial;color:#ccc">Merge every channel</h2></section></div>`,
    name: "Elementor section with an empty background setting",
    why: "the setting names no background",
  },
  {
    expect: { "#t": "review" },
    html: `<div data-bg="/a.jpg" style="width:600px;height:200px;background:#fbf3e0"><h2 id="t" style="position:relative;margin:0;font:30px Arial;color:#fefefe">Essay title</h2></div>`,
    name: "heading in a box whose background image loads on scroll",
    why: "data-bg names a picture the box does not show yet",
  },
  {
    expect: { "#t": "review" },
    html: `<div class="tile lazy-background" data-img="//cdn.example.com/files/tile.jpg?v=1" style="width:600px;height:200px;background:#d73246"><h2 id="t" style="position:relative;margin:0;font:16px/24px Arial;color:#fbc8ce">Essay title</h2><img alt="" src="/__pomitka/no-such-picture.png" width="20" height="20"><img alt="" src="//cdn.example.com/files/tile.jpg?v=1" style="display:none"></div>`,
    name: "wojanshop.pl tile whose lazy loader names the background in data-img",
    why: "the class says a background loads later and data-img names its file",
  },
  {
    expect: { "#t": "certain" },
    html: `<div class="tile" data-img="//cdn.example.com/files/tile.jpg?v=1" style="width:600px;height:200px;background:#d73246"><h2 id="t" style="position:relative;margin:0;font:16px/24px Arial;color:#fbc8ce">Essay title</h2></div>`,
    name: "tile with a picture name in data-img and no lazy loader",
    why: "nothing says the picture becomes the background",
  },
  {
    expect: { "#t": "certain" },
    html: `<div class="lazy lazyloaded" data-image="/a.jpg" style="width:300px;height:120px;background:#fff"><p id="t" style="margin:0;font:16px Arial;color:#bbb">Essay</p></div>`,
    name: "box whose lazy loader has finished without a background",
    why: "lazysizes adds lazyloaded once it is done, so nothing else is coming",
  },
  {
    expect: { "#t": "review" },
    html: `<div class="lazy" data-image="/p/1.jpg" style="width:300px;height:160px;background:#fff"><img alt="" width="20" height="20" src="/__pomitka/cart-1.svg"><p id="t" style="margin:0;font:16px Arial;color:#bbb">Essay</p></div>`,
    name: "lazy tile whose short file name is part of an icon's name",
    why: "the icon is another file, so the named picture is still to come",
  },
  {
    expect: { "#t": "certain" },
    html: `<div class="lazy-item" data-image="/__pomitka/no-such-picture.png?v=2" style="width:300px;background:#fff"><img alt="" src="/__pomitka/no-such-picture.png" width="300" height="100"><p id="t" style="font:16px Arial;color:#bbb">Essay</p></div>`,
    name: "lazy tile that names the picture it already shows in an img",
    why: "the picture is the image above the text, not a coming background",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:300px;height:200px;background:#ababab"><div style="position:absolute;inset:0"><div data-lazy-style="background-image: url('/a.jpg');" style="height:200px"></div></div><h2 id="t" style="position:relative;z-index:5;margin:0;font:600 16px Arial;color:#fff">Tiara Beach</h2></div>`,
    name: "tile whose photo waits in data-lazy-style (eximtours.cz)",
    why: "the style the page applies on scroll names a picture",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff"><div class="shop_lazy" data-background-img-lazy="https://shop.test/img/footer.jpg" style="width:600px;height:200px"><div id="t" style="font:30px Arial;color:#fefefe">Shop news</div></div></div>`,
    name: "parfumdo.com title in a lazy box that names its background in its own attribute",
    why: "a script puts the photo from the data attribute behind the title",
  },
  ...[
    `<div class="lazy-section" data-props='{"logo":"/logo.svg"}'>TEXT</div>`,
    '<div class="lazy-comments" data-share-image="/og.png">TEXT</div>',
    '<form class="lazy-form"><input aria-label="Match" name="matches"></form>TEXT',
  ].map((box) => ({
    expect: { "#t": "certain" as const },
    html: `<div style="background:#fff">${box.replace("TEXT", '<p id="t" style="font:16px Arial;color:#ccc">Shop news</p>')}</div>`,
    name: `text in or beside a lazy box without a coming background: ${box}`,
    why: "nothing in its attributes names a background picture",
  })),
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff"><div class="shop_lazy" data-widget="footer" style="width:600px;height:200px"><div id="t" style="font:30px Arial;color:#ccc">Shop news</div></div></div>`,
    name: "title in a lazy box whose attributes name no picture",
    why: "the box may load words, and nothing says a photo will come",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:600px;height:200px;background:#fff"><picture data-img-src="/match.jpg" data-img-alt="" style="position:absolute;inset:0"></picture><h2 id="t" style="position:relative;margin:0;font:30px Arial;color:#fefefe">Next games</h2></div>`,
    name: "fcbarcelona.es heading over an empty picture a script fills on scroll",
    why: "data-img-src names the photo that will lie under the words",
  },
  {
    expect: { "#t": REPLAYS ? "certain" : "review" },
    html: `<div style="position:relative;width:600px;height:200px;background:#fff"><picture data-ratio="16:9" style="position:absolute;inset:0"></picture><h2 id="t" style="position:relative;margin:0;font:30px Arial;color:#ccc">Next games</h2></div>`,
    name: "heading over an empty picture that names no photo",
    why: "nothing says a photo will come",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="position:relative;width:600px;height:200px;background:#fbf3e0"><img alt="" data-src="/a.jpg" style="position:absolute;inset:0;width:100%;height:100%;opacity:0"><h2 id="t" style="position:relative;margin:0;font:30px Arial;background:#fff;color:#ccc">Essay title</h2></div>`,
    name: "heading on its own fill over a photo that loads on scroll",
    why: "the fill hides the photo",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff;padding:20px"><div style="opacity:.12"><h3 id="t" style="margin:0;font:700 24px Arial;color:#040f0f">Lessons</h3><img alt="Lesson plan" src="data:," width="10" height="10"><b aria-hidden="true">Plans</b></div></div>`,
    name: "chalkie.ai card waiting for its scroll reveal",
    why: "the card is almost faded out and passes once shown in full",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;padding:20px"><p id="t" style="margin:0;font:16px/24px Arial;color:#111;opacity:.3">Classroom ready plans</p></div>`,
    name: "paragraph faded on its own",
    why: "the fade sits on the text itself, not on a block around it",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff;padding:20px"><p id="t" style="margin:0;font:600 20px/30px Arial;color:#080a28;opacity:.18">Cheaper. Faster. Simpler.</p></div>`,
    name: "whitechain.io line waiting for its scroll reveal",
    why: "text this faint is not meant to be read yet, and it passes once shown in full",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;padding:20px"><p id="t" style="margin:0;font:600 16px/30px Arial;color:#bbb;opacity:.18">Cheaper. Faster. Simpler.</p></div>`,
    name: "faint line that fails in full too",
    why: "the text fails with or without its opacity",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;padding:20px"><a id="t" href="#a" style="font:16px/30px Arial;color:#111;opacity:.18">See pricing</a></div>`,
    name: "link faded on its own",
    why: "a link can be used at any opacity",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff;padding:20px"><div style="opacity:.18"><a id="t" href="#a" style="font:16px/30px Arial;color:#111">See pricing</a></div></div>`,
    name: "link that is all its faded wrapper holds",
    why: "a wrapper with one button in it may still be fading in, like the compact header of ilpost.it",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;padding:20px"><input id="t" value="Your name" style="font:16px/24px Arial;color:#111;background:#fff;border:0;opacity:.18"></div>`,
    name: "input faded on its own",
    why: "a field can be used at any opacity",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;padding:20px"><div id="t" role="tab" tabindex="0" style="font:16px/24px Arial;color:#111;opacity:.18">Monthly</div></div>`,
    name: "tab faded on its own",
    why: "a tab can be used at any opacity",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#000;padding:20px"><div style="opacity:.15"><h2 id="t" style="margin:0;font:700 32px/40px Arial;color:#fefefe;opacity:.38">Hello there</h2><p style="margin:0;font:700 32px/40px Arial;color:#fefefe">More words here</p></div></div>`,
    name: "dimmed heading in a block waiting for its scroll reveal",
    why: "the heading passes at its own opacity once the block is shown",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;padding:20px"><div style="opacity:.1"><p id="t" style="margin:0;font:16px/24px Arial;color:#111;opacity:.5">Eyebrow</p><p style="margin:0;font:16px/24px Arial;color:#111">More words here</p></div></div>`,
    name: "half-clear line in a block waiting for its scroll reveal",
    why: "the line stays at half strength once the block is shown, and fails there",
  },
  {
    expect: { "#t": "review" },
    html: `<style>#t{position:relative;display:inline-block;color:#fffdf5;-webkit-text-stroke:12px #fffdf5}#t::before{content:"Bubble Tea";position:absolute;left:0;top:0;-webkit-text-stroke:0;color:#6b50ff}</style><h3 style="margin:0;padding:20px;background:#fffdf5;font:700 56px Arial"><span id="t">Bubble Tea</span></h3>`,
    name: "charm.sh heading drawn again by its pseudo-element",
    why: "the reader sees the copy in ::before, not the text under it",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="position:relative;width:300px;background:#fff"><input id="t" value="Go" style="margin:0;font:16px/24px Arial;color:#999;box-sizing:border-box;width:300px;border:0;padding:4px;background:#fff;text-indent:36px"><span style="position:absolute;left:0;top:0;width:32px;height:32px;background:#fff"></span></div>`,
    name: "indented field value beside an icon box",
    why: "the indent moves the value out from under the box",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>#t{position:relative;display:inline-block;overflow:hidden;color:#999;font:16px/24px Arial}#t::after{content:"Shop now";position:absolute;left:0;top:100%}</style><div style="position:relative;width:300px;background:#fff"><span id="t">Shop now</span></div>`,
    name: "label with a hover copy waiting below it",
    why: "the copy sits outside the clipped label until hover",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>#t{position:relative;display:inline-block;color:#999;font:16px/24px Arial}#t::after{content:"Shop now";position:absolute;left:0;top:0;opacity:0}</style><div style="position:relative;width:300px;background:#fff"><span id="t">Shop now</span></div>`,
    name: "label with a see-through copy over it",
    why: "the copy has no opacity, so the reader sees the text itself",
  },
  {
    expect: { "#t": "certain" },
    html: `<section data-bg="light" style="background:#fff;padding:20px"><p id="t" style="margin:0;font:16px/24px Arial;color:#999">Latest topics</p></section>`,
    name: "section with a theme name in data-bg",
    why: "the attribute names a theme, not a picture",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff"><div class="lazyload" data-bgset="/hero.jpg 800w" style="padding:20px"><p id="t" style="margin:0;font:16px/24px Arial;color:#fefefe">Latest topics</p></div></div>`,
    name: "white text over a data-bgset photo that has not loaded",
    why: "the photo that will sit under the text is not there yet",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;padding:20px"><footer style="opacity:.35;color:#111;font:16px/24px Arial"><span id="t">Copyright 2024 Acme</span> <span aria-hidden="true">All rights</span></footer></div>`,
    name: "footer that is always dim",
    why: "nothing on the footer sets up a fade, so this is its look",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff;padding:20px"><section style="opacity:.35;transition:opacity .5s;color:#111;font:16px/24px Arial"><span id="t">Copyright 2024 Acme</span> <span aria-hidden="true">All rights</span></section></div>`,
    name: "dim block with an opacity transition",
    why: "the block can still fade in",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff;padding:20px"><div style="opacity:.12;background:linear-gradient(#102030,#203040)"><h3 id="t" style="margin:0;font:700 24px Arial;color:#fefefe">Lessons</h3><b aria-hidden="true">Plans</b></div></div>`,
    name: "nearly invisible card with a gradient fill",
    why: "the card is waiting for its reveal, its own fill is a gradient",
  },
  {
    expect: { "#t": "review" },
    html: `<style>#t{position:relative;margin:0;font:700 40px/48px Arial;color:#ccc}#t::after{content:"404";position:absolute;left:0;top:0;color:#111}</style><div style="background:#fff;width:600px"><h3 id="t">404</h3></div>`,
    name: "wide heading drawn again by its pseudo-element",
    why: "the copy covers the letters, not the whole heading box",
  },
  {
    expect: { "#t": "review" },
    html: `<style>#t{position:relative;display:inline-block;padding:12px 24px;font:16px/24px Arial;color:#999}#t::after{content:"Shop now";position:absolute;left:24px;top:12px;color:#111}</style><div style="position:relative;width:300px;background:#fff"><span id="t">Shop now</span></div>`,
    name: "padded label drawn again by its pseudo-element",
    why: "the copy sits on the letters inside the padding",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>#t{position:relative;display:inline-block;font:16px/24px Arial;color:#999}#t::after{content:"Shop now";position:absolute;left:0;top:0;color:#111;clip-path:inset(0 100% 0 0)}</style><div style="position:relative;width:300px;background:#fff"><span id="t">Shop now</span></div>`,
    name: "label with a clipped copy that wipes in on hover",
    why: "the clip hides the whole copy",
  },
  {
    expect: { "#t": "certain" },
    html: `<ul style="margin:0;padding:0;list-style:none"><li data-image="//cdn.shopify.com/s/files/shirt.jpg" style="background:#fff"><p id="t" style="margin:0;font:16px/24px Arial;color:#999">Sold out</p></li></ul>`,
    name: "product card that names its picture in data-image",
    why: "the attribute feeds a script, the card has no picture behind the text",
  },
  {
    expect: { "#t": "certain" },
    html: `<div data-src="/media/large.jpg" style="background:#fff"><p id="t" style="margin:0;font:16px/24px Arial;color:#999">View the photo</p></div>`,
    name: "lightbox item with data-src",
    why: "the picture opens in a dialog, it never sits under the text",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff"><div class="lazyload" data-src="/hero.jpg" style="padding:20px"><p id="t" style="margin:0;font:16px/24px Arial;color:#fefefe">Latest topics</p></div></div>`,
    name: "white text in a lazyload box with data-src",
    why: "the lazy loader will paint the photo behind the text",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.dim{opacity:.35;transition:all .2s}</style><div style="background:#fff;padding:20px"><div class="dim" style="color:#111;font:16px/24px Arial"><span id="t">Archived plan</span> <b aria-hidden="true">Old</b></div></div>`,
    name: "dim block with a transition on everything",
    why: "a transition on all is no sign of a reveal",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;padding:20px"><div style="opacity:.15;background:linear-gradient(#fff,#fefefe)"><h3 id="t" style="margin:0;font:700 16px Arial;color:#ccc">Lessons</h3><b aria-hidden="true">Plans</b></div></div>`,
    name: "faint text that fails even without the fade",
    why: "the text fails on its own gradient at full strength too",
  },
  {
    expect: { "#t": "none" },
    html: `<style>#t::after{content:url("data:image/gif;base64,R0lGODlhAQABAAAAACw=") / "New tab"}</style><div style="position:relative;width:300px;background:#fff"><p id="t" style="margin:0;font:16px/24px Arial;color:#999">Latest topics</p><div style="position:absolute;inset:0;background:#fff"></div></div>`,
    name: "covered text with an icon that has alt text",
    why: "the alt text is not painted",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff"><div style="opacity:.1;font:16px/24px Arial"><p style="margin:0" aria-hidden="true">Our plans</p><p style="margin:0"><a id="t" href="#a" style="color:#111;background:linear-gradient(currentColor,currentColor) no-repeat 0 100%/0 1px">See pricing</a></p></div></div>`,
    name: "link with a drawn underline in a block before its reveal",
    why: "the underline gradient has no width, the page is the backdrop",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff"><div style="opacity:.1;font:16px/24px Arial"><p style="margin:0" aria-hidden="true">Our plans</p><p style="margin:0"><a id="t" href="#a" style="color:#bbb;background:linear-gradient(rgba(255,255,255,.5),rgba(255,255,255,0))">See pricing</a></p></div></div>`,
    name: "faint link on a see-through gradient that fails without the fade",
    why: "the gradient only lightens a white page",
  },
  {
    expect: { "#t": "review" },
    html: `<style>#t{position:relative;display:inline-block;font:16px/24px Arial;color:#999}#t::after{content:"Shop now";position:absolute;left:0;top:0;color:#111;clip-path:inset(0)}</style><div style="position:relative;width:300px;background:#fff"><span id="t">Shop now</span></div>`,
    name: "label under a copy at the end of its wipe",
    why: "the clip shows the whole copy",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>#t{position:relative;display:inline-block;font:16px/24px Arial;color:#999}#t::after{content:"Shop now";position:absolute;left:0;top:0;color:#111;clip:rect(2px,450px,6px,0)}</style><div style="position:relative;width:300px;background:#fff"><span id="t">Shop now</span></div>`,
    name: "label with a glitch slice over it",
    why: "the slice shows a few rows of the copy",
  },
  {
    expect: { "#t": "review" },
    html: `<style>#t{position:relative;display:inline-block;font:16px/24px Arial;color:#999}#t::after{content:"Shop now" / "";position:absolute;left:0;top:0;color:#111}</style><div style="position:relative;width:300px;background:#fff"><span id="t">Shop now</span></div>`,
    name: "label under a copy with empty alt text",
    why: "the empty alt only hides the copy from screen readers",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff"><div class="uk-background-cover" data-src="/hero.jpg" uk-img style="padding:20px"><p id="t" style="margin:0;font:16px/24px Arial;color:#fefefe">Latest topics</p></div></div>`,
    name: "UIkit background before its picture loads",
    why: "uk-img paints data-src behind the text",
  },
  {
    expect: { "#t": "certain" },
    html: `<div class="lazy-section" data-src="/fragments/reviews" style="background:#fff"><p id="t" style="margin:0;font:16px/24px Arial;color:#999">Loading reviews</p></div>`,
    name: "section that loads a fragment",
    why: "data-src names a page fragment, not a picture",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>#t{position:relative;display:inline-block;font:16px/24px Arial;color:#999}#t::before{content:"Our work";position:absolute;inset:0;color:#0a58ca;clip-path:polygon(0 0,0 0,0 100%,0 100%)}</style><nav style="background:#fff"><a id="t" href="#a">Our work</a></nav>`,
    name: "link with a polygon copy that wipes in on hover",
    why: "the polygon has no width until hover",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>#t{position:relative;display:inline-block;font:16px/24px Arial;color:#999}#t::before{content:"Our work";position:absolute;inset:0;color:#0a58ca;clip-path:circle(0)}</style><nav style="background:#fff"><a id="t" href="#a">Our work</a></nav>`,
    name: "link with a circle copy that grows on hover",
    why: "the circle has no size until hover",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>#t{position:relative;display:inline-block;font:16px/24px Arial;color:#999}#t::before{content:"Our work";position:absolute;inset:0;color:#0a58ca;clip-path:polygon(0 0,100% 0,100% 30%,0 30%)}</style><nav style="background:#fff"><a id="t" href="#a">Our work</a></nav>`,
    name: "link with a polygon slice of its copy",
    why: "the slice shows only the top rows of the copy",
  },
  {
    expect: { "#t": "review" },
    html: `<style>#t{position:relative;display:inline-block;font:16px/24px Arial;color:#999}#t::before{content:"Our work";position:absolute;inset:0;color:#0a58ca;clip-path:polygon(0 0,100% 0,100% 100%,0 100%)}</style><nav style="background:#fff"><a id="t" href="#a">Our work</a></nav>`,
    name: "link under a copy with a polygon as large as its box",
    why: "the polygon shows the whole copy",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;isolation:isolate;background:#fff"><div style="position:absolute;inset:0;background:#0b1020"></div><div style="position:relative;background:linear-gradient(rgba(255,255,255,.1),rgba(255,255,255,.03))"><div style="opacity:.1"><p style="font:16px/24px Arial;margin:0" aria-hidden="true">Our plans</p><p id="t" style="font:16px/24px Arial;margin:0;color:#fefefe">See pricing</p></div></div></div>`,
    name: "white text on a glass card over a dark sibling before its reveal",
    why: "the dark layer beside the card is the real backdrop",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff"><div style="background:rgba(0,0,0,.45)"><div style="background:rgba(0,0,0,.45)"><div style="opacity:.1"><p style="font:16px/24px Arial;margin:0" aria-hidden="true">Our plans</p><p id="t" style="font:16px/24px Arial;margin:0;color:#fefefe">See pricing</p></div></div></div></div>`,
    name: "white text on two dark tints before its reveal",
    why: "the tints add up to a dark backdrop",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff"><div style="opacity:.1"><p style="font:16px/24px Arial;margin:0" aria-hidden="true">Our plans</p><h2 id="t" style="margin:0;font:700 32px/40px Arial;color:transparent;background:linear-gradient(90deg,#111,#333);-webkit-background-clip:text;background-clip:text">See pricing</h2></div></div>`,
    name: "gradient headline before its reveal",
    why: "the gradient paints the letters once the block shows",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#111;padding:20px"><div style="opacity:.15;background:#fff"><p style="font:16px/24px Arial;margin:0" aria-hidden="true">Our plans</p><p id="t" style="font:16px/24px Arial;margin:0;color:#ccc">See pricing</p></div></div>`,
    name: "faint card on a dark page whose text fails on its own fill",
    why: "the card brings its own white fill, the dark page never sits behind the letters",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:#fff"><div class="lazy" data-src="https://images.example.com/photo-15222?w=650" style="padding:20px"><p id="t" style="font:16px/24px Arial;margin:0;color:#fefefe">Latest topics</p></div></div>`,
    name: "lazy box with a picture address without an extension",
    why: "the lazy loader will paint the picture behind the text",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff"><div style="background:rgba(0,0,0,.35)"><div style="opacity:.1"><p style="font:16px/24px Arial;margin:0" aria-hidden="true">Our plans</p><p id="t" style="font:16px/24px Arial;margin:0;color:#fefefe">See pricing</p></div></div></div>`,
    name: "white text on one light tint before its reveal",
    why: "the tint alone never gets dark enough",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff"><div style="opacity:.39;transition:opacity .3s;background:rgba(0,0,0,.5)"><p style="font:16px/24px Arial;margin:0" aria-hidden="true">Our plans</p><p id="t" style="font:16px/24px Arial;margin:0;color:#fefefe">See pricing</p></div></div>`,
    name: "white text in a dim block with its own tint",
    why: "the tint of the block gives 3.95 at full strength",
  },
  {
    expect: { "#t": "certain" },
    html: `<section class="lazy" data-src="https://example.com/fragments/news.html" style="background:#fff"><p id="t" style="font:16px/24px Arial;margin:0;color:#999">Loading news</p></section>`,
    name: "lazy section that loads a fragment from a full address",
    why: "the address names a page fragment, not a picture",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff"><button id="t" class="lazy-more" data-src="https://example.com/api/posts?page=2" style="border:0;background:none;font:16px/24px Arial;color:#999">Load more</button></div>`,
    name: "button that loads more posts",
    why: "the address names data, not a picture",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>#t{position:relative;display:inline-block;font:16px/24px Arial;color:#999}#t::before{content:"Our work";position:absolute;inset:0;color:#0a58ca;-webkit-mask:linear-gradient(#000,#000) no-repeat 0 0/0% 100%;mask:linear-gradient(#000,#000) no-repeat 0 0/0% 100%}</style><nav style="background:#fff"><a id="t" href="#a">Our work</a></nav>`,
    name: "link with a masked copy that wipes in on hover",
    why: "the mask has no width until hover",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>#t{position:relative;display:inline-block;font:16px/24px Arial;color:#999}#t::before{content:"Our work";position:absolute;inset:0;color:#0a58ca;filter:opacity(0)}</style><nav style="background:#fff"><a id="t" href="#a">Our work</a></nav>`,
    name: "link with a copy hidden by a filter",
    why: "the filter hides the whole copy",
  },
  {
    expect: { "#t": "certain" },
    html: `<section style="background:#2563eb"><div style="opacity:.1"><p style="font:16px/24px Arial;margin:0" aria-hidden="true">Our plans</p><p id="t" style="font:16px/24px Arial;margin:0;background:rgba(255,255,255,.2);color:#fff">New</p></div></section>`,
    name: "white label on a light pill before its reveal",
    why: "the pill always covers the darker blue, so the label gets 3.62",
  },
  {
    expect: { "#t": "certain" },
    html: `<section style="background:#111"><div style="background:rgba(255,255,255,.95)"><div style="opacity:.1"><p style="font:16px/24px Arial;margin:0" aria-hidden="true">Our plans</p><p id="t" style="font:16px/24px Arial;margin:0;color:#aaa">See pricing</p></div></div></section>`,
    name: "gray text on a nearly white card before its reveal",
    why: "the card always covers the dark page",
  },
  {
    expect: { "#t": "certain" },
    html: `<section style="background:linear-gradient(#ddd,#ccc)"><div style="opacity:.1"><p style="font:16px/24px Arial;margin:0" aria-hidden="true">Our plans</p><p id="t" style="font:16px/24px Arial;margin:0;color:#767676">See pricing</p></div></section>`,
    name: "gray text on a gray gradient before its reveal",
    why: "nobody sees the white page through the gradient",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;isolation:isolate;background:#fff"><div style="position:absolute;inset:0;background:#999"></div><div style="position:relative;opacity:.1;background:rgba(0,0,0,.5)"><p style="font:16px/24px Arial;margin:0" aria-hidden="true">Our plans</p><p id="t" style="font:16px/24px Arial;margin:0;color:#fefefe">See pricing</p></div></div>`,
    name: "white text in a tinted card over a gray sibling before its reveal",
    why: "the tint over the gray layer gets dark enough",
  },
  {
    expect: { "#t": "review" },
    html: `<section style="background:#000"><div style="position:relative;isolation:isolate"><div style="position:absolute;inset:0;background:#fff"></div><div style="position:relative;opacity:.1"><p style="font:16px/24px Arial;margin:0" aria-hidden="true">Our plans</p><p id="t" style="font:16px/24px Arial;margin:0;color:#999">See pricing</p></div></div></section>`,
    name: "gray text over a white sibling before its reveal",
    why: "the layer between the text and the black section leaves the verdict open until the block shows",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff"><div class="lazy" data-src="//www.youtube.com/embed/abc?w=560"><p id="t" style="font:16px/24px Arial;margin:0;color:#999">Loading video</p></div></div>`,
    name: "lazy box that loads a player",
    why: "the address names a player, not a picture",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="position:relative;width:148px;height:207px;background:#fff"><img alt="" data-src="/book.jpg" width="148" height="207" style="display:block"><div id="t" style="position:absolute;top:0;right:0;padding:2px 6px;border-radius:0 0 0 4px;background:#3ea8ff;color:#fefefe;font:700 10px/15px Arial">Free</div></div>`,
    name: "zenn.dev price badge with a rounded corner over a cover that has not loaded",
    why: "the letters sit on the badge's own fill, the cover never shows behind them",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:148px;height:207px;background:#fff"><img alt="" data-src="/book.jpg" width="148" height="207" style="display:block"><div id="t" style="position:absolute;top:0;right:0;padding:2px 6px;border-radius:0 0 0 4px;color:#fefefe;font:700 10px/15px Arial">Free</div></div>`,
    name: "price without a fill over a cover that has not loaded",
    why: "the cover will sit right behind the letters",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;z-index:0;width:289px;height:200px;background:linear-gradient(to top,rgba(1,23,41,0.4),rgba(1,23,41,0.4)) #fff"><img alt="" data-src="/van.jpg" style="position:absolute;z-index:-1;inset:0;width:100%;height:100%;visibility:hidden"><h2 id="t" style="margin:0;padding:20px;font:16px/24px Arial;color:#fefefe">Courier and delivery</h2></div>`,
    name: "geotab.com card title over a picture that stays hidden until it loads",
    why: "the script shows the picture under the letters once it has an address",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="position:relative;z-index:0;width:289px;height:200px;background:linear-gradient(to top,rgba(1,23,41,0.4),rgba(1,23,41,0.4)) #fff"><img alt="" src="/van.jpg" style="position:absolute;z-index:-1;inset:0;width:100%;height:100%;visibility:hidden"><h2 id="t" style="margin:0;padding:20px;font:16px/24px Arial;color:#fefefe">Courier and delivery</h2></div>`,
    name: "card title over a hidden picture that already has its address",
    why: "nothing says that the page will ever show the picture",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;height:200px;background:#fdf3f0"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" style="position:absolute;inset:0;width:100%;height:100%"><h2 id="t" style="position:relative;margin:0;font:700 36px/40px Arial;color:#fefefe">The community for developers</h2></div>`,
    name: "backtrace.io heading over a picture that is still a stretched one-pixel gif",
    why: "a script puts the real picture there once it comes near the screen",
  },
  {
    expect: { "#t": REPLAYS ? "certain" : "review" },
    html: `<div style="position:relative;height:200px;background:#fdf3f0"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" style="position:absolute;left:20px;top:20px;width:1px;height:1px"><h2 id="t" style="position:relative;margin:0;font:700 36px/40px Arial;color:#fefefe">The community for developers</h2></div>`,
    name: "heading over a one-pixel tracking gif",
    why: "nothing stretches the pixel, so it stands in for no picture; WebKit has no replay and cannot read the image under the letters",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="width:662px;padding:20px;background:linear-gradient(165deg,#1a2046 0.78%,#050a18 67%) #070b19"><blockquote style="margin:0;-webkit-mask:linear-gradient(#000 0px,#000 45%,transparent 55%,transparent) no-repeat 0 100%/100% 300%;mask:linear-gradient(#000 0px,#000 45%,transparent 55%,transparent) no-repeat 0 100%/100% 300%;transition:mask-position .28s"><p id="t" style="margin:0;font:24px/38px Arial;color:#e4e9ea">We want our developers focused on creativity</p></blockquote></div>`,
    name: "jfrog.com quote that a mask hides until it scrolls into view",
    why: "nobody can see the letters while the mask covers them",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="width:662px;padding:20px;background:linear-gradient(165deg,#1a2046 0.78%,#050a18 67%) #070b19"><blockquote style="margin:0;-webkit-mask:linear-gradient(#000 0px,#000 45%,transparent 55%,transparent) no-repeat 0 0/100% 300%;mask:linear-gradient(#000 0px,#000 45%,transparent 55%,transparent) no-repeat 0 0/100% 300%;transition:mask-position .28s"><p id="t" style="margin:0;font:24px/38px Arial;color:#2a3050">We want our developers focused on creativity</p></blockquote></div>`,
    name: "faint quote after its mask moved away",
    why: "the mask shows the whole quote",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="padding:20px;background:linear-gradient(#fff,#f4f4f4)"><p id="t" style="margin:0;font:32px/20px Arial;color:#ddd;-webkit-mask:linear-gradient(#000 0%,#000 30%,transparent 33%,transparent) repeat 0 100%/100% 300%;mask:linear-gradient(#000 0%,#000 30%,transparent 33%,transparent) repeat 0 100%/100% 300%">Taller than its line</p></div>`,
    name: "hidden letters that are taller than the masked box",
    why: "a mask also cuts what stands outside its box",
  },
  {
    expect: { "#t": REPLAYS ? "certain" : "review" },
    html: `<div style="padding:20px;background:linear-gradient(#fff,#f4f4f4)"><p id="t" style="margin:0;font:16px/24px Arial;color:#ddd;-webkit-mask:linear-gradient(transparent 50%,#000 50%);mask:linear-gradient(transparent 50%,#000 50%)">First line hidden<br>Second line shown</p></div>`,
    name: "two lines of which a mask hides the first",
    why: "the second line is on screen, so the text cannot be left out",
  },
  {
    expect: { "#t": REPLAYS ? "certain" : "review" },
    html: `<div style="background:linear-gradient(#fff,#f4f4f4)"><div style="height:200px;-webkit-mask:linear-gradient(#000 80%,transparent) 0 60px;mask:linear-gradient(#000 80%,transparent) 0 60px"><p id="t" style="margin:0;font:16px/24px Arial;color:#ddd">Shown by the tile above</p></div></div>`,
    name: "text above the first tile of a repeating mask",
    why: "the tile before it shows the text",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="width:200px;height:100px;background:#404040;display:grid;place-items:center;-webkit-mask:radial-gradient(circle at 50% 100%,transparent 80px,#000 81px);mask:radial-gradient(circle at 50% 100%,transparent 80px,#000 81px);transform:scale(2);transform-origin:0 0"><p id="t" style="margin:0;font:16px/20px Arial;color:#707070">Lit</p></div>`,
    name: "word in the hole of a mask on a scaled box",
    why: "the hole grows with the box and swallows the word",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="width:200px;height:100px;background:#404040;display:grid;place-items:center;-webkit-mask:radial-gradient(circle at 50% 100%,transparent 80px,#000 81px);mask:radial-gradient(circle at 50% 100%,transparent 80px,#000 81px);zoom:2"><p id="t" style="margin:0;font:16px/20px Arial;color:#707070">Lit</p></div>`,
    name: "word in the hole of a mask on a zoomed box",
    why: "the hole grows with the box and swallows the word",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="width:200px;height:100px;background:#404040;display:grid;place-items:center;-webkit-mask:linear-gradient(transparent 60px,#000 61px);mask:linear-gradient(transparent 60px,#000 61px);transform:scale(2);transform-origin:0 0"><p id="t" style="margin:0;font:16px/20px Arial;color:#707070">Lit</p></div>`,
    name: "word above the edge of a pixel fade on a scaled box",
    why: "the fade grows with the box",
  },
  {
    expect: { "#t": "none" },
    html: `<style>.bars::-webkit-scrollbar{width:12px;height:12px}</style><div class="bars" style="width:360px;height:240px;overflow:scroll;border:1px solid #ddd;mask:linear-gradient(#000 200px,transparent 208px)"><p id="t" style="margin:209px 0 0;font:16px/20px Arial;color:#bbb">Lit words</p></div>`,
    name: "words past the fade of a scroller with wide scrollbars",
    why: "scrollbars take room, they are not a scale",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="height:420px;overflow:hidden"><div style="width:300px;height:1290px;margin-top:-900px;transform-origin:0 0;transform:scaleX(1.018);mask:linear-gradient(#000 1200px,transparent 1201px)"><p id="t" style="margin:0;padding-top:1201px;font:16px/20px Arial;color:#bbb">Lit words</p></div></div>`,
    name: "words past the fade of a box stretched along one axis",
    why: "a small stretch moves the fade by many pixels in a tall box",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="width:200px;height:100px;mask-image:linear-gradient(#000 60%,transparent),linear-gradient(#000 60%,transparent);mask-size:0 100%,100% 100%;mask-composite:intersect"><p id="t" style="margin:0;font:16px/20px Arial;color:#bbb">Lit words</p></div>`,
    name: "faint words under an empty mask layer above a full one",
    why: "browsers skip the empty layer, so the words stay visible",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="width:200px;height:100px;mask-image:linear-gradient(#000,#000);mask-size:0% 100%"><p id="t" style="margin:0;font:16px/20px Arial;color:#bbb">Lit words</p></div>`,
    name: "words before a solid mask wipes in",
    why: "a solid mask without any width hides them",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="width:200px;height:100px;background:#404040;-webkit-mask:linear-gradient(#000 60%,transparent) 0 0/0 100% repeat;mask:linear-gradient(#000 60%,transparent) 0 0/0 100% repeat"><p id="t" style="margin:0;font:16px/20px Arial;color:#707070">Lit</p></div>`,
    name: "card before its mask wipes in from no width",
    why: "a mask without any size hides the card",
  },
  ...["transform:scale(1.02)", "transform:rotate(1deg)", "zoom:1.25"].map(
    (style) => ({
      expect: { "#t": "none" as const },
      html: `<div style="${style}"><div style="width:150px;height:80px;background:#fff;-webkit-mask:linear-gradient(#000,#000) 0 0/0% 100% no-repeat;mask:linear-gradient(#000,#000) 0 0/0% 100% no-repeat"><p id="t" style="margin:0;font:16px/20px Arial;color:#999">Lit</p></div></div>`,
      name: `card before its mask wipes in, inside ${style}`,
      why: "a mask without any size hides the card in any frame",
    })
  ),
  {
    expect: { "#t": "review" },
    html: `<div style="width:200px;height:300px;overflow:auto;background:#fff;transform-origin:0 0;transform:scale(1.06);-webkit-mask:linear-gradient(transparent 280px,#000 281px);mask:linear-gradient(transparent 280px,#000 281px)"><p id="t" style="margin:267px 0 0;font:10px/11px Arial;color:#999">Upcoming</p></div>`,
    name: "words before the edge of a mask on a slightly scaled scroller",
    why: "the box grows by unequal amounts, so scrollbars are not the reason",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="width:200px;height:100px;background:#404040;display:grid;place-items:center;-webkit-mask:radial-gradient(circle at 50% 50%,transparent 60px,#000 61px) 0 0/200% 100% round;mask:radial-gradient(circle at 50% 50%,transparent 60px,#000 61px) 0 0/200% 100% round;"><p id="t" style="margin:0;font:16px/20px Arial;color:#707070">Lit</p></div>`,
    name: "mask tile that round shrinks to the box",
    why: "the shrunk hole sits over the word",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="width:200px;height:100px;background:#404040;display:grid;place-items:center;-webkit-mask:linear-gradient(#000 70%,transparent);mask:linear-gradient(#000 70%,transparent);transform:scale(.9)"><p id="t" style="margin:0;font:16px/20px Arial;color:#707070">Lit</p></div>`,
    name: "faint word in the solid part of a scaled mask",
    why: "the fade starts under the word at any scale",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="width:350px;height:200px;box-sizing:border-box;background:#404040;-webkit-mask:radial-gradient(11px at 50% 100%,transparent 11px,#000 11.8px) -17px 0/34px 100% repeat-x;mask:radial-gradient(11px at 50% 100%,transparent 11px,#000 11.8px) -17px 0/34px 100% repeat-x;padding:20px"><p id="t" style="margin:0;font:16px/24px Arial;color:#fff">The complete event platform</p></div>`,
    name: "flicket.io ticket card with a scalloped edge",
    why: "the band above the holes is solid across every tile",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="width:350px;height:200px;box-sizing:border-box;background:#404040;-webkit-mask:radial-gradient(11px at 50% 100%,transparent 11px,#000 11.8px) -17px 0/34px 100% repeat-x;mask:radial-gradient(11px at 50% 100%,transparent 11px,#000 11.8px) -17px 0/34px 100% repeat-x;padding:176px 20px 0"><p id="t" style="margin:0;font:16px/24px Arial;color:#707070">The complete event platform</p></div>`,
    name: "faint text over the scalloped edge of a ticket card",
    why: "the holes cut into the letters",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="width:350px;height:200px;box-sizing:border-box;background:#404040;-webkit-mask:radial-gradient(11px at 50% 100%,transparent 11px,#000 11.8px);mask:radial-gradient(11px at 50% 100%,transparent 11px,#000 11.8px);padding:20px"><p id="t" style="margin:0;font:16px/24px Arial;color:#fff">The complete event platform</p></div>`,
    name: "ticket card with one notch in its bottom edge",
    why: "the hole of the mask is far from the text",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="width:350px;height:200px;box-sizing:border-box;background:#404040;-webkit-mask:radial-gradient(11px at 50% 100%,transparent 11px,#000 11.8px);mask:radial-gradient(11px at 50% 100%,transparent 11px,#000 11.8px);padding:20px"><p id="t" style="margin:0;font:16px/24px Arial;color:#707070">The complete event platform</p></div>`,
    name: "faint text on a ticket card with a notch",
    why: "the mask leaves the text as it is",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="width:350px;height:200px;box-sizing:border-box;background:#404040;-webkit-mask:radial-gradient(11px at 50% 100%,transparent 11px,#000 11.8px);mask:radial-gradient(11px at 50% 100%,transparent 11px,#000 11.8px);padding:176px 20px 0"><p id="t" style="margin:0;font:16px/24px Arial;color:#707070">The complete event platform is here for you</p></div>`,
    name: "faint text over the notch of a ticket card",
    why: "a sharp hole takes some letters away, and the rest keep the low contrast",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="width:350px;height:200px;box-sizing:border-box;background:#404040;-webkit-mask:radial-gradient(circle closest-side,#000 80%,transparent);mask:radial-gradient(circle closest-side,#000 80%,transparent);display:grid;place-items:center"><p id="t" style="margin:0;font:16px/24px Arial;color:#fff">Lit</p></div>`,
    name: "text in the solid middle of a round fade",
    why: "the fade starts outside the text",
  },
  {
    expect: { "#t": REPLAYS ? "certain" : "review" },
    html: `<div style="width:350px;height:200px;box-sizing:border-box;background:#404040;-webkit-mask:radial-gradient(circle closest-side,#000 80%,transparent);mask:radial-gradient(circle closest-side,#000 80%,transparent);display:grid;place-items:center"><p id="t" style="margin:0;font:16px/24px Arial;color:#707070">The complete event platform is here</p></div>`,
    name: "faint text that a round fade reaches",
    why: "the fade can only lower the contrast, which the replay proves",
  },
  {
    expect: { "#t": "certain" },
    html: `<div class="lazy" data-src="/widgets/chat?fm=1" style="background:#fff"><p id="t" style="margin:0;font:16px/24px Arial;color:#999">Loading chat</p></div>`,
    name: "lazy box that loads a widget from the same site",
    why: "a path without a picture extension names a fragment",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#fff;padding:20px"><div style="opacity:.35;transition:background-color .2s;color:#111;font:16px/24px Arial"><span id="t">Archived plan</span> <b aria-hidden="true">Old</b></div></div>`,
    name: "dim block with an inline transition on its fill",
    why: "the transition does not touch the opacity",
  },
  {
    expect: { "#t": "none" },
    html: `<style>body{margin:0;background:#fff}.menu{position:relative;z-index:13;padding:16px}.menu a{position:relative;color:#111;font:16px/24px Arial,sans-serif}.bar{position:sticky;top:0;z-index:12;height:80px}.bar div{height:100%;background:#412496}.rest{height:3000px}</style><nav class="menu"><a id="t" href="#support">Support</a></nav><header class="bar"><div></div></header><main class="rest"></main>`,
    name: "wasabisys.com menu above a sticky header that paints below it",
    why: "the header never moves above its own place in the page, so it can't get under the menu",
  },
  {
    expect: { "#t": "review" },
    html: `<h2 style="position:relative;margin:20px;width:700px;font:700 64px/30px Arial;color:#0c0d0e"><span id="t" style="position:relative;z-index:1;background:#e3f2fd;color:#2ab3fd;padding:0 10px">Manage people</span><br><span style="position:relative;z-index:1;background:#e3f2fd;color:#2ab3fd;padding:0 10px"><span style="color:#0c0d0e">without extra tools</span></span></h2>`,
    name: "highlighted heading half under the next line",
    why: "the next line hides the lower half of every letter",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="background:#000"><p id="t" style="${BASE}color:#222">near black on black</p></div>`,
    name: "near black on black",
    why: "1.3:1",
  },
  {
    expect: { "#t": "certain" },
    html: `<a id="t" href="#" style="${BASE}display:inline-block;color:#9ca3af;background:#fff">faint link</a>`,
    name: "faint link",
    why: "links are text too, 2.5:1",
  },
  {
    expect: { "#t": "none" },
    html: '<p style="margin:20px;width:360px;background:#fff"><a href="#" style="color:#fff;background:#111;padding:10px 16px;font:15px/20px sans-serif"><span id="t" style="display:inline-block;">Compare every licence</span></a></p>',
    name: "alamy.de white in a box inside a dark inline link",
    why: "the fill of the link holds the whole box, 18.9:1",
  },
  {
    expect: { "#t": "certain" },
    html: '<p style="margin:20px;width:360px;background:#fff"><a href="#" style="color:#fff;background:#60a5fa;padding:10px 16px;font:15px/20px sans-serif"><span id="t" style="display:inline-block;">Compare every licence</span></a></p>',
    name: "white in a box inside an inline link",
    why: "the fill of the link holds the whole box, 2.5:1",
  },
  {
    expect: { "#t": REPLAYS ? "none" : "review" },
    html: '<p style="margin:20px;width:360px;background:#fff"><a href="#" style="color:#fff;background:#111;padding:10px 16px;font:15px/20px sans-serif"><span id="t" style="display:inline-block;padding:24px 0">Compare every licence</span></a></p>',
    name: "a box taller than the inline link around it",
    why: "the fill ends above and below the box",
  },
  {
    expect: { "#t": REPLAYS ? "certain" : "review" },
    html: '<p style="margin:20px;width:360px;background:#fff"><a href="#" style="color:#fff;background:#111;padding:10px 16px;font:15px/20px sans-serif"><span id="t" style="display:inline-block;width:40px;white-space:nowrap">Compare every licence</span></a></p>',
    name: "words that run out of a box inside an inline link",
    why: "the fill ends before the words do",
  },
  {
    expect: { "#t": "certain" },
    html: `<button id="t" style="color:#fff;background:#60a5fa;border:0;font:16px sans-serif;padding:8px">Continue</button>`,
    name: "white on light blue button",
    why: "#fff on #60a5fa is 2.5:1",
  },
  {
    expect: { "#a": "review", "#b": "review", "#c": "certain" },
    html: `<style>*,*::before,*::after{box-sizing:border-box}</style><div style="background:#fff;font:16px/24px Arial"><div id="a" style="color:#fff">0</div><p style="margin:0;color:#222">Kick-off <span id="b" style="color:#fff">ISFWEB05</span></p><p id="c" style="margin:0;color:#fdfdfd">Sold out</p></div>`,
    name: "words in the exact color of the page (aqicn.org, fotball.no)",
    why: "a spacer or a note for the maintainers hides this way on purpose, so it is a question, while words a shade off are still a failure",
  },
];

const GRADIENTS: readonly EdgeCase[] = [
  {
    expect: { "#t": "any" },
    html: p(
      "color:oklch(0.99 0 0);font-weight:550;background:linear-gradient(120deg,oklch(0.82 0.1 300),oklch(0.86 0.12 200))"
    ),
    name: "near white on a light oklch gradient",
    why: "about 1.6:1 everywhere under the text, a clear failure",
  },
  {
    expect: { "#t": "any" },
    html: p("color:#fff;background:linear-gradient(90deg,#ddd,#eee)"),
    name: "white on a light grey gradient",
    why: "about 1.3:1",
  },
  {
    expect: { "#t": "none" },
    html: p("color:#fff;background:linear-gradient(90deg,#111,#333)"),
    name: "white on a dark gradient",
    why: "above 12:1 everywhere",
  },
  {
    expect: { "#t": "safe" },
    html: p("color:#fff;background:linear-gradient(90deg,#000,#fff)"),
    name: "white on black to white gradient",
    why: "passes on the left, fails on the right",
  },
  {
    expect: { "#t": "review" },
    html: p(
      "display:inline-block;color:rgb(34,34,34);background:linear-gradient(to right,rgb(249,62,185),rgb(9,251,136)) 0 0/100% 100%"
    ),
    name: "dark text on a pink to green gradient that dips between its samples",
    why: "each of nine evenly spaced colors is above 4.51:1, but the luminance of the blend sinks to 4.48:1 between two of them",
  },
  {
    expect: { "#t": REPLAYS ? "certain" : "review" },
    html: p(
      "display:inline-block;color:#000;background:linear-gradient(to right in oklab,rgb(161,22,218),rgb(45,221,0))"
    ),
    name: "black text on a purple to green oklab gradient",
    why: "3.6:1 on the purple end, above 10:1 on the green end, so the letters on the purple end fail at their best pixel",
  },
  {
    expect: { "#t": "none" },
    html: p(
      "display:inline-block;color:#000;background:linear-gradient(to right in oklab,rgb(18,192,135),rgb(176,97,78))"
    ),
    name: "black text on a teal to brown oklab gradient just above the threshold",
    why: "the darkest color of the blend is 4.67:1",
  },
  {
    expect: { "#t": "none" },
    html: p("color:#222;background:linear-gradient(90deg,#fff,#f2f2f2)"),
    name: "dark text on a near white gradient",
    why: "above 14:1 everywhere",
  },
  {
    expect: { "#t": "review" },
    html: glowRow(119),
    name: "gray text over a faint glow from a wide-gamut purple to an srgb red",
    why: "black is 4.6:1, every stop tone at 10% keeps 4.5:1, but the oklab blend between the two stops lightens to 4.46:1 and the screen shows 4.45:1 to 4.47:1",
  },
  {
    expect: { "#t": "none" },
    html: glowRow(121),
    name: "lighter gray text over the same faint wide-gamut glow",
    why: "4.6:1 on the lightest point of the blend",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="padding:8px;background:oklch(0.18 0 0)"><span style="display:inline-flex;padding:0 7px;border:1px solid transparent;border-radius:999px;font:500 11px/16px sans-serif;background:linear-gradient(135deg,oklch(0.235 0.016 300),oklch(0.24 0.014 65)) padding-box,linear-gradient(100deg,oklch(0.48 0.06 300),oklch(0.52 0.055 65)) border-box"><span id="t" style="background-image:linear-gradient(100deg,oklch(0.82 0.07 300),oklch(0.86 0.065 70));background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent">Pro</span></span></div>`,
    name: "uiarc.dev gradient Pro label on a gradient-bordered badge",
    why: "every color of the lilac to peach fill is above 9:1 on every color of the dark badge",
  },
  {
    expect: { "#t": "none" },
    html: `<section style="padding:16px;background:rgb(13,23,56)"><h4 id="t" style="display:inline-block;margin:0;font:300 48px/1.1 sans-serif;color:#fff;-webkit-text-fill-color:transparent;background-color:rgb(227,236,247);background-image:linear-gradient(68deg,rgba(83,58,253,0.08) 0.78%,rgba(255,140,108,0.8) 30.61%,rgba(218,75,254,0.8) 79.02%),none;background-clip:text;-webkit-background-clip:text">500m+</h4></section>`,
    name: "stripe.com stat in translucent gradient text over its clipped background color",
    why: "the translucent stops sit on the light background color inside the glyphs, and every mix is above 9:1 on the navy section",
  },
  {
    expect: { "#t": "certain" },
    html: p(
      "background-color:#fff;background-image:linear-gradient(90deg,#ccc,#ddd);background-clip:text;-webkit-background-clip:text;color:transparent"
    ),
    name: "light grey gradient text on white",
    why: "the fill runs from 1.6:1 to 1.4:1 on white; the white background-color is clipped to the text with it",
  },
  {
    expect: { "#t": "review" },
    html: p(
      "display:inline-block;background:linear-gradient(90deg,#000,#fff);background-clip:text;-webkit-background-clip:text;color:transparent"
    ),
    name: "black to white gradient text on white",
    why: "the black end passes and the white end fails, so a person has to look",
  },
  {
    expect: { "#t": "review" },
    html: p(
      `background:linear-gradient(90deg,#000,#222),url(data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%274%27%20height=%274%27/%3E);background-clip:text;-webkit-background-clip:text;color:transparent`
    ),
    name: "gradient text with an image layer",
    why: "the image may paint any color inside the glyphs",
  },
  {
    expect: { "#t": "none" },
    html: `<style>@keyframes edge-holo{50%{background-position:100% 50%}}.holo-page::before{content:"";position:fixed;inset:0;opacity:.19;background-image:linear-gradient(rgba(255,255,255,.02) 1px,transparent 1px);background-size:44px 44px;mask-image:linear-gradient(#000,transparent 62%)}.holo-main{position:relative;z-index:1;padding:20px;background:rgba(0,0,0,.2)}.holo-main em{display:inline-block;padding:4px 8px;font:700 10px/12px Arial;animation:edge-holo 4s linear infinite}</style><div class="holo-page" style="background:#050505"><div class="holo-main"><em id="t" style="color:#050505;background:linear-gradient(270deg,#91fff2,#9bc7ff,#d3b0ff,#ffbbea,#ffe18b,#91fff2) 0 0/800% 800%">Sale now</em></div></div>`,
    name: "dark text on a moving opaque gradient over a masked grid passes (taggrading.com)",
    why: "the gradient repeats, so it covers the grid below at every position",
  },
  {
    expect: { "#t": "none" },
    html: '<div style="width:400px;padding:8px;background:#fff;clip-path:polygon(0 0,0 0,0 100%,0 100%)"><p id="t" style="margin:0;width:300px;font:16px/24px Arial;color:#bbb">Reports are ready</p></div>',
    name: "text in a block clipped to a polygon without width",
    why: "a reveal that has not started paints nothing",
  },
  {
    expect: { "#t": "none" },
    html: '<div style="width:400px;padding:8px;background:#fff;clip-path:polygon(0 100%,100% 100%,100% 100%,0 100%)"><p id="t" style="margin:0;width:300px;font:16px/24px Arial;color:#bbb">Reports are ready</p></div>',
    name: "text in a block clipped to a polygon without height",
    why: "a reveal that has not started paints nothing",
  },
  {
    expect: { "#t": "none" },
    html: '<div style="width:400px;padding:8px;background:#fff;clip-path:inset(0 0 0 80%)"><p id="t" style="margin:0;width:300px;font:16px/24px Arial;color:#bbb">Reports are ready</p></div>',
    name: "text in the part an inset cuts off",
    why: "the words end before the part that shows",
  },
  {
    expect: { "#t": "certain" },
    html: '<div style="width:400px;padding:8px;background:#fff;clip-path:inset(0 20% 0 0)"><p id="t" style="margin:0;width:300px;font:16px/24px Arial;color:#bbb">Reports are ready</p></div>',
    name: "text in the part an inset keeps",
    why: "the words are painted and too light",
  },
  {
    expect: { "#t": "certain" },
    html: '<div style="width:400px;padding:8px;background:#fff;height:100px;clip-path:inset(0 0 60px 0)"><div style="height:40px;overflow:auto"><div style="height:60px"></div><p id="t" style="margin:0;width:300px;font:16px/24px Arial;color:#bbb">Reports are ready</p></div></div>',
    name: "text scrolled inside a clipped block",
    why: "scrolling the inner box brings the words into the part that shows",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>@keyframes edge-holo{50%{background-position:100% 50%}}.holo-page::before{content:"";position:fixed;inset:0;opacity:.19;background-image:linear-gradient(rgba(255,255,255,.02) 1px,transparent 1px);background-size:44px 44px;mask-image:linear-gradient(#000,transparent 62%)}.holo-main{position:relative;z-index:1;padding:20px;background:rgba(0,0,0,.2)}.holo-main em{display:inline-block;padding:4px 8px;font:700 10px/12px Arial;animation:edge-holo 4s linear infinite}</style><div class="holo-page" style="background:#050505"><div class="holo-main"><em id="t" style="color:#999;background:#fff">Sale now</em></div></div>`,
    name: "an animated background position without a picture moves nothing",
    why: "the plate has one flat color the whole time",
  },
  {
    expect: { "#t": "none" },
    html: `<style>@keyframes edge-pan{to{background-position:100% 0}}</style>${p(
      "background:linear-gradient(90deg,#000,#222);background-size:200% 100%;background-clip:text;-webkit-background-clip:text;color:transparent;animation:edge-pan 2s linear infinite"
    )}`,
    name: "gradient text with a panning background",
    why: "the fill moves, but the text holds on every color of the gradient",
  },
  {
    expect: { "#t": "review" },
    html: `<style>@keyframes edge-sweep{to{background-position:100% 0}}</style>${p(
      "background:linear-gradient(90deg,#000,#eee);background-size:200% 100%;background-clip:text;-webkit-background-clip:text;color:transparent;animation:edge-sweep 2s linear infinite"
    )}`,
    name: "gradient text with a panning background that gets too light",
    why: "the fill moves, so the colors under the glyphs keep changing",
  },
  {
    expect: { "#t": "none" },
    html: p(
      "box-sizing:border-box;width:400px;padding:0 0 0 250px;background:linear-gradient(90deg,#000 0 50%,#fff 50%);background-origin:content-box;background-clip:text;-webkit-background-clip:text;color:transparent",
      "Hi"
    ),
    name: "gradient text laid across its content box",
    why: "the gradient starts at the content box, so the text sits on its black half at 21:1",
  },
  {
    expect: { "#t": "certain" },
    html: p(
      "box-sizing:border-box;width:400px;padding:0 0 0 250px;background:linear-gradient(90deg,#fff 0 50%,#000 50%);background-origin:content-box;background-clip:text;-webkit-background-clip:text;color:transparent",
      "Hi"
    ),
    name: "white half of gradient text laid across its content box",
    why: "the text sits on the white half of the content-box gradient, 1:1 on white",
  },
  {
    expect: { "#t": "certain" },
    html: p(
      "box-sizing:border-box;width:600px;padding:0 0 0 200px;border-left:300px solid transparent;background:linear-gradient(90deg,#fff 0 80%,#000 80%);background-clip:text;-webkit-background-clip:text;color:transparent",
      "Hi"
    ),
    name: "gradient text behind a thick left border",
    why: "the gradient runs across the 300 px padding box, so the text from 200 px sits on white up to 240 px; across the border box it would start at 83%, on black",
  },
  {
    expect: { "#t": "review" },
    html: p(
      "box-sizing:border-box;width:400px;padding:0 0 0 250px;background:linear-gradient(90deg,#000 0 25%,#fff 25%);background-position:300px 0;background-clip:text;-webkit-background-clip:text;color:transparent",
      "Hi"
    ),
    name: "gradient text with a shifted background position",
    why: "the shifted tile is not modeled, so every color of the gradient counts and black passes while white fails",
  },
  {
    expect: { "#t": "review" },
    html: `<p style="${BASE}background:linear-gradient(90deg,#000,#222);background-clip:text;-webkit-background-clip:text;color:transparent">Plain <span id="t" style="display:inline-block;transform:translateX(1px)">moved</span></p>`,
    name: "transformed span inside gradient text",
    why: "Chrome paints the parent's gradient only partly through a transformed child",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="position:relative;background:#fff;padding:8px"><h2 id="t" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(1px,1px,1px,1px);clip-path:inset(50%);margin:0;font:700 1px/1px sans-serif;color:transparent">All articles</h2><p style="${BASE}color:#111">Visible</p></div>`,
    name: "yna.co.kr: positioned screen reader heading with transparent text",
    why: "no ancestor clips a background to text, so nothing paints the transparent glyphs",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="background:linear-gradient(90deg,#000,#222);background-clip:text;-webkit-background-clip:text;color:transparent"><p style="${BASE}position:relative">Plain <span id="t" style="position:absolute;left:0;top:0">lifted</span></p></div>`,
    name: "positioned span below gradient text further up",
    why: "a lifted child of gradient text may or may not show the ancestor's fill",
  },
  {
    expect: { "#t": "certain" },
    html: `<p style="${BASE}background:linear-gradient(90deg,#ccc,#ddd);background-clip:text;-webkit-background-clip:text;color:transparent">Gradient <span id="t">inner words</span></p>`,
    name: "light grey gradient text through a plain inner span",
    why: "the span inherits the transparent fill and shows the paragraph's fill at 1.6:1 or less on white",
  },
];

const AAA: readonly EdgeCase[] = [
  {
    expect: { "#t": "none" },
    html: p("color:#000;font-size:14pt;font-weight:700;background:#777"),
    level: "aaa",
    name: "bold 14pt black on #777",
    why: "4.69:1, large text needs 4.5:1 at AAA; ACT 09o5cg passed example 6",
  },
  {
    expect: { "#t": "certain" },
    html: p("color:#767676;background:#fff"),
    level: "aaa",
    name: "4.54:1 fails enhanced",
    why: "AAA needs 7:1, WCAG 1.4.6",
  },
  {
    expect: { "#t": "none" },
    html: p("color:#595959;background:#fff"),
    level: "aaa",
    name: "7:1 passes enhanced",
    why: "#595959 on white is 7.0:1",
  },
  {
    expect: { "#t": "none" },
    html: p("color:#767676;background:#fff;font-size:24px"),
    level: "aaa",
    name: "large text at 4.54 passes enhanced",
    why: "AAA large text needs 4.5:1",
  },
  {
    expect: { "#t": "review" },
    html: p(
      "color:#666;background:#fff;font-size:20px;font-variation-settings:'wght' 700"
    ),
    level: "aaa",
    name: "wght 700 at 20px between the enhanced thresholds",
    why: "5.74:1 passes AAA large text but not AAA normal text",
  },
];

const MEDIA: readonly EdgeCase[] = [
  {
    expect: { "#t": REPLAYS ? "none" : "review" },
    html: `<style>.carousel-item{position:relative;z-index:1}.carousel-item img{display:block;width:600px;height:300px}.mask{position:absolute;inset:0;z-index:999}.caption{position:absolute;top:40px;left:40px;z-index:1000;color:#fefefe}</style><div class="carousel-item"><picture><img src="${MEDIA_PNG}" alt=""></picture><div class="mask"></div><div class="caption"><h2 id="t" style="font:700 45px/45px sans-serif;margin:0">Vote for the best</h2></div></div>`,
    name: "privatbank caption over a sibling slide image",
    why: "the styles say nothing about the image under the text and axe says incomplete, while its pixels are dark enough for white text",
  },
  {
    expect: { "#t": "review", "#u": "review" },
    html: `<style>body{background:#fff}header{position:sticky;top:0;z-index:5}nav{padding:40px}nav a{color:#fefefe;text-decoration:none;font:14px sans-serif;margin-right:24px}.topper{position:relative;height:500px;margin-top:-120px}.topper figure{position:absolute;inset:0;margin:0;z-index:-1}.topper video{display:block;width:100%;height:100%;object-fit:cover}</style><header><nav><a id="t" href="#news">News</a><a href="#gallery">Gallery</a></nav></header><section class="topper"><figure><video muted playsinline poster="${MEDIA_PNG}"></video></figure><h1 id="u" style="color:#fefefe;padding:160px 40px 0;margin:0;font:32px sans-serif">Hero</h1></section>`,
    name: "whitehouse nav over a z-index -1 hero video",
    why: "the video paints behind the body's content but above the canvas",
  },
  {
    expect: { "#t": "review" },
    html: `<style>body{background:#fff}</style><video muted poster="${MEDIA_PNG}" style="position:fixed;inset:0;width:100%;height:100%;z-index:-1;object-fit:cover"></video><p id="t" style="color:#fefefe;font:16px sans-serif;margin:40px">Text straight on the body</p>`,
    name: "body text over a fixed background video",
    why: "a negative z-index video paints over the body background",
  },
  {
    expect: { "#t": "review" },
    html: `<style>body{background:#fff}</style><div style="position:fixed;inset:0;z-index:-1;background:linear-gradient(#fff 0 30%,#000 30% 100%)"></div><p id="t" style="position:absolute;top:200vh;left:40px;margin:0;color:#111;font:16px sans-serif">Dark text far down the page</p><div style="height:400vh"></div>`,
    name: "dark text that scrolls through a fixed half-dark layer",
    why: "scrolling carries the text through the whole height of the fixed layer, so it meets the dark part too",
  },
  {
    expect: { "#t": "none" },
    html: `<style>body{background:#fff}</style><div style="position:fixed;inset:0;z-index:-1;background:#fff"></div><p id="t" style="position:absolute;top:200vh;left:40px;margin:0;color:#111;font:16px sans-serif">Dark text far down the page</p><div style="height:400vh"></div>`,
    name: "dark text that scrolls through a fixed white layer",
    why: "every part of the layer the text can reach is white, 18:1",
  },
  {
    expect: { "#t": "none" },
    html: `<style>body{background:#fff;margin:0}</style><div style="position:fixed;left:0;right:0;bottom:0;height:40px;background:#323232"><div style="white-space:nowrap;padding-left:100%"><a id="t" href="/withdrawal" style="color:#fff;font:15px sans-serif">Withdrawal</a></div></div>`,
    name: "trauerhilfe.at link past the right edge of a fixed footer",
    why: "a fixed bar never scrolls, so nobody sees what lies beside the screen",
  },
  {
    expect: { "#t": "review" },
    html: `<style>body{background:#fff;margin:0}</style><div style="position:fixed;left:0;right:0;bottom:0;height:40px;background:#323232"><div style="white-space:nowrap;padding-left:100%;transform:translateX(0)"><a id="t" href="/withdrawal" style="color:#fefefe;font:15px sans-serif">Withdrawal</a></div></div>`,
    name: "white link that waits beside the screen on a moving row of a fixed bar",
    why: "the row can slide into view",
  },
  {
    expect: { "#t": "none" },
    html: `<style>body{background:#fff}</style><div style="position:fixed;inset:0;z-index:-1;background:linear-gradient(#000 0 50%,#fff 50% 100%)"></div><div style="position:fixed;left:0;right:0;bottom:0;padding:16px"><p id="t" style="margin:0;color:#111;font:16px sans-serif">Fixed bar text</p></div><div style="height:400vh"></div>`,
    name: "fixed bar text over the white half of a fixed layer",
    why: "both stay put on screen, so the text never meets the dark half; 18:1",
  },
  {
    expect: { "#t": "review" },
    html: `<style>body{background:#fff;margin:0}</style><div style="position:fixed;inset:0;z-index:-1;background:linear-gradient(#000 0 50%,#fff 50% 100%)"></div><main style="height:100vh;overflow:auto"><p style="margin:0;height:75vh"></p><p id="t" style="margin:0;color:#111;font:16px sans-serif">Text in a scrolling main</p><div style="height:200vh"></div></main>`,
    name: "dark text that its own scroller carries over the dark half of a fixed layer",
    why: "scrolling main moves the text from the white half into the dark half",
  },
  {
    expect: { "#t": "review" },
    html: `<style>body{background:#fff;margin:0}</style><div style="position:fixed;inset:0;z-index:-1;background:linear-gradient(#000 0 50%,#fff 50% 100%)"></div><main style="height:100vh;overflow:auto"><p style="margin:0;height:75vh"></p><p id="t" style="margin:0;color:#111;font:16px sans-serif">Text in a scrolled main</p><div style="height:200vh"></div></main>`,
    name: "dark text in a scroller already scrolled past the fixed layer",
    setup: (root) => {
      const main = root.querySelector("main");

      if (main) {
        main.scrollTop = main.scrollHeight;
      }
    },
    why: "the verdict comes from the scroller at rest, so where it is scrolled to does not change it",
  },
  {
    expect: { "#t": "none" },
    html: `<style>body{background:#fff;margin:0}</style><div style="position:fixed;inset:0;z-index:-1;background:linear-gradient(#000 0 50%,#fff 50% 100%)"></div><main style="position:fixed;left:0;right:0;bottom:0;height:40vh;overflow:auto"><p id="t" style="margin:0;color:#111;font:16px sans-serif">Text in a scroller over the white half</p><div style="height:200vh"></div></main>`,
    name: "dark text in a scroller that sits over the white half of a fixed layer",
    why: "the scroller clips the text to its own box, which never leaves the white half; 18:1",
  },
  {
    expect: { "#t": "none" },
    html: `<style>body{background:#fff;margin:0}</style><div style="position:fixed;inset:0;z-index:-1;background:linear-gradient(#000 0 50%,#fff 50% 100%)"></div><main style="position:fixed;left:0;right:0;bottom:0;height:40vh;overflow:auto"><p id="t" style="margin:0;color:#111;font:16px sans-serif">Text scrolled out of its scroller</p><div style="height:200vh"></div></main><div style="height:300vh"></div>`,
    name: "dark text scrolled out of a fixed scroller over the white half of a fixed layer",
    setup: (root) => {
      const main = root.querySelector("main");

      if (main) {
        main.scrollTop = main.clientHeight;
      }
    },
    why: "the verdict comes from the scroller at rest, and the scroller clips the text to the white half; 18:1",
  },
  {
    expect: { "#t": "none" },
    html: `<style>body{background:#fff}</style><div style="transform:translateZ(0)"><div style="position:fixed;left:0;top:0;width:100%;height:400px;z-index:-1;background:linear-gradient(#000 0 50%,#fff 50% 100%)"></div><p style="margin:0;height:300px"></p><p id="t" style="margin:0;color:#111;font:16px sans-serif">Text over the white half</p><div style="height:400vh"></div></div>`,
    name: "dark text over a fixed layer that a transformed ancestor makes scroll with the page",
    why: "position fixed inside a transform is fixed to that ancestor, so the layer scrolls with the text; 18:1 on the white half",
  },
  {
    expect: { "#t": "review" },
    html: `<style>body{background:#fff}</style><canvas id="c" width="400" height="400" style="position:fixed;inset:0;width:100%;height:100%;z-index:-1"></canvas><p id="t" style="position:absolute;top:200vh;left:40px;margin:0;color:#111;font:16px sans-serif">Dark text far down the page</p><div style="height:400vh"></div>`,
    name: "dark text that scrolls through a fixed canvas drawn dark in its lower half",
    setup: (root) => {
      const canvas = root.querySelector("canvas");
      const paint = canvas?.getContext("2d");

      if (paint) {
        paint.fillStyle = "#000";
        paint.fillRect(0, 200, 400, 200);
      }
    },
    why: "the dark half of the canvas reaches the text as the page scrolls, and drawn canvas pixels are unknown",
  },
  {
    expect: { "#t": "review" },
    html: '<div style="position:relative;width:400px;height:120px"><canvas width="400" height="120" style="position:absolute;inset:0"></canvas><p id="t" style="position:relative;color:#fefefe;margin:0;padding:40px;font:16px sans-serif">Over a canvas</p></div>',
    name: "text over a sibling canvas",
    why: "canvas pixels are unknown",
  },
  {
    expect: { "#t": REPLAYS ? "none" : "review" },
    html: `<div style="position:relative;width:400px;height:120px"><div style="position:absolute;inset:0;background-image:url(${MEDIA_PNG})"></div><p id="t" style="position:relative;color:#fefefe;margin:0;padding:40px;font:16px sans-serif">Over a sibling with a background image</p></div>`,
    name: "text over a sibling background image",
    why: "the replay reads the tiled navy image, 18:1 under white text; without the replay the image backdrop is unknown",
  },
  {
    expect: { "#t": "certain" },
    html: '<div style="position:relative;width:400px;height:120px"><div style="position:absolute;inset:0;background:#fff"></div><p id="t" style="position:relative;color:#eee;margin:0;padding:40px;font:16px sans-serif">Over a plain white sibling</p></div>',
    name: "text over a plain opaque sibling",
    why: "the sibling is a solid color, 1.16:1, and the text fails on it and on the page",
  },
  {
    expect: { "#t": "certain" },
    html: '<form><input id="t" type="submit" value="Search" style="color:#fff;background:#dadde3;border:0;font:16px sans-serif;padding:4px 8px"></form>',
    name: "submit button value text",
    why: "the value is rendered text, 1.36:1",
  },
  {
    expect: { "#r": "certain", "#s": "certain", "#t": "none" },
    html: '<style>input{color:#fff;background:#0098ff;border:0;font:600 16px sans-serif;padding:4px 8px}</style><form><input id="s" type="submit"><input id="r" type="reset"><input id="t" type="submit" value=""></form>',
    name: "endpointdev.com submit button without a value",
    why: "the browser writes Submit and Reset itself, 3:1, and an empty value draws no text",
  },
  {
    expect: {
      "#a": "none",
      "#b": "none",
      "#c": "none",
      "#d": "certain",
      "#e": "certain",
    },
    html: '<style>input{color:#fff;background:#0098ff;border:0;font:600 16px sans-serif;width:120px}</style><form><input id="a" type="submit" style="box-sizing:content-box;height:0;padding:32px 0 0;overflow:hidden"><input id="b" type="submit" value="Search" style="height:32px;padding:40px 0 0"><input id="c" type="submit" style="height:32px;padding:0;line-height:100px"><input id="d" type="submit" style="height:32px;padding:8px 0;line-height:32px"><input id="e" type="submit" style="height:20px;padding:10px 0"></form>',
    name: "submit button with its label pushed out of the box",
    why: "a, b and c draw no part of the label, d draws all of it and e cuts only its lower half",
  },
  {
    expect: { "#t": "none" },
    html: '<form><input id="t" type="submit" value="Search" disabled style="color:#fff;background:#dadde3;border:0;font:16px sans-serif"></form>',
    name: "disabled submit button",
    why: "inactive components are exempt",
  },
  {
    expect: { "#t": "review", "#u": "none" },
    html: '<style>td{width:27px;height:27px;text-align:center;font:14px sans-serif}td.disabled{background:#ddd;color:#666}</style><table><tr><td id="t" class="disabled">16</td><td><a id="u" href="#e" style="color:#00e">23</a></td></tr></table>',
    name: "craigslist past calendar day",
    why: "looks disabled, inactive components are exempt",
  },
  {
    expect: { "#t": "review" },
    html: '<div class="day--disabled" style="background:#fff"><span id="t" style="color:#bbb;font:14px sans-serif">17</span></div>',
    name: "bem disabled modifier",
    why: "looks disabled",
  },
  {
    expect: {
      "#button": "review",
      "#pager": "certain",
      "#size": "review",
      "#step": "review",
      "#zoom": "certain",
      "#zoom-link": "certain",
    },
    html: '<style>ul{background:#fff}span{color:#bbb;font:14px sans-serif}</style><ul><li class="ast-magnify-disabled"><span id="zoom">Chairs</span> <a href="/chair"><span id="zoom-link">Chair</span></a></li><li class="swiper swiper-navigation-disabled"><span id="pager">Lamps</span></li><li class="size-disabled"><span id="size">XL</span> <a href="/notify" style="color:#111">Notify me</a></li><li class="steps-item-disabled"><span id="step">Payment</span> <a href="/help" style="color:#111">Help</a></li><li><button type="button" class="map-zoom-disabled" style="background:#fff"><span id="button">Zoom in</span></button></li></ul>',
    name: "card whose class turns off one of its features (sersimo.ro)",
    why: "a card without a photo zoom is still active; a size, a step or a zoom button that is off is exempt",
  },
  {
    expect: { "#t": "review" },
    html: '<div data-disabled="" role="option" style="background:#fff"><span id="t" style="color:#bbb;font:14px sans-serif">Option</span></div>',
    name: "radix data-disabled item",
    why: "looks disabled",
  },
  {
    expect: { "#t": "certain", "#u": "review", "#v": "review" },
    html: '<style>span{color:#bbb;font:14px sans-serif}</style><div role="region" data-disabled="" style="background:#fff"><ul><li><a href="#c"><span id="t">Container</span></a></li><li><a href="#d" style="pointer-events:none"><span id="u">Drawer</span></a></li><li><span id="v">Editor</span></li></ul></div>',
    name: "link inside a section that cannot be folded (ui.nuxt.com)",
    why: "t takes a click, so only the fold is off; u and v may be off themselves",
  },
  {
    expect: { "#t": "review" },
    html: '<ul style="background:#fff;font:14px sans-serif"><li data-disabled><a id="t" href="?page=2" style="color:#aaa;cursor:not-allowed">Next</a></li></ul>',
    name: "pager link in a disabled item whose cursor says it can't be pressed",
    why: "a script may block the press, and inactive components are exempt",
  },
  {
    expect: {
      "#a": "certain",
      "#b": "certain",
      "#c": "certain",
      "#t": "review",
      "#u": "review",
      "#v": "certain",
      "#w": "certain",
      "#x": "review",
    },
    html: '<style>a,button{color:#111;font:14px sans-serif;border:0;background:#fff}.off{pointer-events:none}.dim{opacity:0.5}</style><nav style="background:#fff"><a id="t" class="off dim" href="#p">Previous</a><span class="off dim"><a id="u" href="#n">Next</a></span><button id="v" type="button" class="dim">More</button><span id="w" class="off dim" style="font:14px sans-serif;color:#111">Page 1</span><span class="dim"><a id="a" class="off" href="#q">First</a></span><a href="#r"><button type="button" class="off"><span id="b" class="dim">Read more</span></button></a><a class="off" href="#s"><span id="c" class="dim" style="pointer-events:auto">Last</span></a><button id="x" type="button" style="opacity:0.5;pointer-events:none">Back</button></nav>',
    name: "shadcn pagination link that is faded and takes no clicks",
    why: "t, u and x look disabled; v, a, b and c still take a click on the text or on the link around it, and plain text is never disabled",
  },
  {
    expect: { "#t": "certain", "#u": "none", "#v": "none" },
    html: `<select id="t" style="appearance:none;border:1px solid #ddd;font:14px Arial;color:#999;background:#f9f9f9;padding:8px"><option>Select a reason</option><option>Other</option></select><select id="u" style="appearance:none;border:1px solid #ddd;font:14px Arial;color:#333;background:#f9f9f9;padding:8px"><option>Select a reason</option><option>Other</option></select><select id="v" style="appearance:none;border:1px solid #ddd;font:14px Arial;color:#111;background:#fff"><option style="color:#ccc">Gray option</option></select>`,
    name: "select text, which the browser draws from the select's own color",
    why: "2.7:1, 12:1, and the color of an option does not show in a closed select",
  },
  {
    expect: { "#t": "certain", "#u": "none", "#v": "none" },
    html: `<select id="t" style="appearance:none;border:1px solid #ddd;font:14px Arial;color:#999;padding:8px 32px 8px 8px;background:#fff url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Cpath d='M2 5l6 6 6-6' stroke='black' fill='none'/%3E%3C/svg%3E&quot;) no-repeat right 8px center"><option>Country</option><option>Other</option></select><select id="u" style="appearance:none;border:1px solid #ddd;font:14px Arial;color:#333;padding:8px 32px 8px 8px;background:#fff url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Cpath d='M2 5l6 6 6-6' stroke='black' fill='none'/%3E%3C/svg%3E&quot;) no-repeat right 8px center"><option>Country</option><option>Other</option></select><select id="v" style="appearance:none;border:1px solid #ddd;font:14px Arial;color:#333;padding:8px 32px 8px 8px;background:#fff url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Cpath d='M2 5l6 6 6-6' stroke='black' fill='none'/%3E%3C/svg%3E&quot;) no-repeat right 8px center;width:240px;padding:8px;text-align-last:center"><option>Country</option><option>Other</option></select>`,
    name: "select with a chevron picture clear of its text",
    why: "the picture ends to the right of the words, so only the white fill is under them",
  },
  {
    expect: { "#t": "certain", "#u": "none", "#v": "review" },
    html: `<select id="t" style="appearance:none;box-sizing:border-box;border:1px solid #ddd;width:170px;height:41px;padding:0 16px;font:14px Arial;color:#acacac;text-indent:0.01em;background:#fff url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='30' height='60'%3E%3Cpath d='M0 0h30v60H0z' fill='gray'/%3E%3C/svg%3E&quot;) no-repeat 100% 45%"><option>Sexo</option><option>Otro</option></select><select id="u" style="appearance:none;box-sizing:border-box;border:1px solid #ddd;width:170px;height:41px;padding:0 16px;font:14px Arial;color:#333;text-indent:0.01em;background:#fff url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='30' height='60'%3E%3Cpath d='M0 0h30v60H0z' fill='gray'/%3E%3C/svg%3E&quot;) no-repeat 100% 45%"><option>Sexo</option><option>Otro</option></select><select id="v" style="appearance:none;box-sizing:border-box;border:1px solid #ddd;width:170px;height:41px;padding:0 16px;font:14px Arial;color:#333;text-indent:90px;background:#fff url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='30' height='60'%3E%3Cpath d='M0 0h30v60H0z' fill='gray'/%3E%3C/svg%3E&quot;) no-repeat 100% 45%"><option>Sexo</option><option>Otro</option></select>`,
    name: "select with a small text indent and a picture at its end",
    why: "the words end before the picture, unless the indent pushes them onto it",
  },
  {
    expect: { "#t": "certain", "#u": "none", "#v": "review" },
    html: `<div style="position:relative;width:240px"><select id="t" style="appearance:none;border:1px solid #ddd;font:14px Arial;color:#999;background:#fff;padding:8px;width:100%;box-sizing:border-box"><option>Country</option><option>Other</option></select><svg width="16" height="16" style="position:absolute;right:8px;top:9px;pointer-events:none"><path d="M2 5l6 6 6-6" stroke="#000" fill="none"/></svg></div><div style="position:relative;width:240px"><select id="u" style="appearance:none;border:1px solid #ddd;font:14px Arial;color:#333;background:#fff;padding:8px;width:100%;box-sizing:border-box"><option>Country</option><option>Other</option></select><svg width="16" height="16" style="position:absolute;right:8px;top:9px;pointer-events:none"><path d="M2 5l6 6 6-6" stroke="#000" fill="none"/></svg></div><div style="position:relative;width:110px"><select id="v" style="appearance:none;border:1px solid #ddd;font:14px Arial;color:#333;background:#fff;padding:8px;width:100%;box-sizing:border-box"><option>Longer than the room it has</option><option>Other</option></select><svg width="16" height="16" style="position:absolute;right:8px;top:9px;pointer-events:none"><path d="M2 5l6 6 6-6" stroke="#000" fill="none"/></svg></div>`,
    name: "select with a chevron icon laid over its end",
    why: "the icon meets the words only in the narrow one",
  },
  {
    expect: {
      "#a": "none",
      "#b": "none",
      "#c": "none",
      "#d": "none",
      "#e": "none",
      "#f": "none",
      "#g": "none",
      "#h": "certain",
    },
    html: `<style>.p{appearance:none;box-sizing:border-box;display:block;margin:8px;width:44px;height:44px;padding:0;border:1px solid #ccc;background:#fff;color:#999;font:14px Arial}</style><select id="a" class="p" style="text-indent:-9999px"><option>English</option></select><select id="b" class="p" style="text-indent:100%;overflow:hidden"><option>English</option></select><select id="c" class="p" style="text-indent:100px"><option>English</option></select><select id="d" class="p" style="padding-left:42px"><option>English</option></select><select id="e" class="p" style="padding-top:42px"><option>English</option></select><select id="f" class="p" style="height:30px;line-height:200px"><option>English</option></select><input id="g" class="p" value="English" style="text-indent:-9999px"><select id="h" class="p" style="width:120px;text-indent:1px"><option>English</option></select>`,
    name: "language picker that shows only an icon",
    why: "the words are pushed out of the box, so nobody sees them",
  },
  {
    expect: {
      "#a": "review",
      "#b": "review",
      "#c": "review",
      "#d": "certain",
      "#e": "certain",
    },
    html: `<style>.c{position:relative;width:480px;font:20px Arial;color:#fefefe}.t{position:absolute;left:20px;top:100px;margin:0}</style><div class="c"><p id="a" class="t">A new era</p><div><img loading="lazy" src="data:text/html,x" data-media-pc="/a.jpg" alt="The system" style="width:100%"></div></div><div style="height:200px"></div><div class="c" style="height:300px"><p id="b" class="t">A new era</p><img data-src="/a.jpg" alt="The system" style="width:480px;height:300px"></div><div class="c" style="height:300px"><div style="position:absolute;inset:0"><img data-src="/a.jpg" alt="The system" style="width:100%;height:100%"></div><p id="c" class="t">A new era</p></div><div class="c"><img data-src="/a.jpg" alt="The system" style="width:480px;height:300px"><p id="d" style="color:#ccc">A new era</p></div><div class="c" style="height:300px"><img data-src="/a.jpg" alt="The system" style="width:480px;height:300px"><p id="e" class="t" style="top:0;background:#fff;color:#ccc">Sale</p></div>`,
    name: "hyundai.com title over a photo that a script loads on scroll",
    why: "until then the browser draws the alt text in a small box, and the photo will reach under the title",
  },
  {
    expect: {
      "#a": "certain",
      "#b": "certain",
      "#c": "certain",
      "#d": "certain",
      "#e": "certain",
      "#f": "review",
      "#g": "review",
      "#h": "review",
      "#i": "review",
    },
    html: `<style>.c{position:relative;font:16px Arial;color:#bbb}.t{position:absolute;margin:0}</style><div class="c" style="height:1700px"><div style="width:300px"><img data-src="/a.jpg" alt="Shoe" style="width:100%"></div><p id="a" class="t" style="top:1500px">Copyright</p></div><div class="c" style="height:60px"><img data-src="/a.png" alt="Acme" style="width:100px;height:30px"><p id="b" class="t" style="left:200px;top:10px">Pricing</p></div><div class="c" style="height:220px"><img data-src="/a.jpg" alt="Shoe" style="width:200px;height:200px"><p id="c" class="t" style="left:300px;top:20px">Sizes</p></div><div class="c" style="height:3200px"><div style="width:300px"><img data-src="/a.jpg" alt="Shoe" style="width:300px"></div><p id="d" class="t" style="top:3000px">Copy</p></div><div style="width:600px;height:200px"><img data-src="/a.jpg" alt="Shoe" style="width:40px;height:40px"></div><p id="e" style="width:200px;margin:-80px 0 60px 200px;font:16px Arial;color:#bbb">Copy</p><div class="c" style="display:flex;width:600px;height:200px"><picture><img data-src="/a.jpg" alt="Shoe"></picture><p id="f" class="t" style="left:200px;top:80px">Copy</p></div><style>.full{width:100%;height:auto}</style><div class="c" style="width:800px"><img class="full" data-src="/a.jpg" alt="Shoe" width="400" height="300"><p id="g" class="t" style="left:8px;top:450px">Copy</p></div><div class="c" style="width:600px;margin-top:500px"><table><tr><td><img data-src="/a.jpg" alt="Shoe"></td></tr></table><p id="h" class="t" style="left:200px;top:150px">Copy</p></div><div class="c" style="display:grid;grid-template-columns:auto 1fr;width:600px;margin-top:300px"><div><img data-src="/a.jpg" alt="Shoe"></div><p>Text</p><p id="i" class="t" style="left:200px;top:150px">Copy</p></div>`,
    name: "text that a photo not loaded yet cannot reach",
    why: "the size written on the image, or the width around it, says how far it can grow",
  },
  {
    expect: {
      "#a": "certain",
      "#b": "certain",
      "#c": "certain",
      "#d": "certain",
      "#e": "none",
      "#f": "none",
      "#g": "none",
    },
    html: `<style>.p{appearance:none;box-sizing:border-box;display:block;margin:8px;width:200px;height:40px;border:1px solid #ccc;background:#fff;color:#aaa;font:14px Arial}</style><input id="a" class="p" value="Country" style="padding:26px 12px 10px"><input id="b" class="p" value="Country" style="line-height:70px"><input id="c" class="p" value="Country" style="text-align:right;text-indent:-10px"><select id="d" class="p" style="text-align:right;text-indent:-10px"><option>Country</option></select><select id="e" class="p" style="padding:26px 12px 10px"><option>Country</option></select><select id="f" class="p" style="width:44px;text-indent:calc(100% + 1px)"><option>English</option></select><input id="g" class="p" value="English" style="width:44px;text-indent:calc(100% + 1px)">`,
    name: "field with more padding or indent than room",
    why: "an input keeps its value visible where a select cuts it",
  },
  {
    expect: { "#t": "certain", "#u": "none" },
    html: `<style>.field{position:relative;width:209px;height:40px;margin:8px;background:#f9f9f9}.field::after{content:"";position:absolute;inset:0;border-bottom:1px solid rgba(0,0,0,.1);pointer-events:none}.field select{appearance:none;border:0;background:none;width:197px;height:40px;padding:0 12px;font:14px Arial}</style><div class="field"><select id="t" style="color:#999"><option>Company size</option></select></div><div class="field"><select id="u" style="color:#333"><option>Company size</option></select></div>`,
    name: "getmaxim.ai select under a hairline of its wrapper",
    why: "the line runs along the bottom edge, clear of the words in the middle",
  },
  {
    expect: {
      "#t": "none",
      "#u": "none",
      "#v": "none",
      "#w": "none",
      "#x": "none",
    },
    html: `<select id="t" disabled style="color:#999;background:#fff"><option>Off</option></select><select id="u" multiple style="color:#999;background:#fff"><option>One</option></select><select id="v" style="color:#999;background:#fff"><option></option><option>One</option></select><div style="position:relative;width:200px">Country<select id="w" style="position:absolute;inset:0;opacity:0;color:#999"><option>Country</option></select></div><select id="x" style="color:transparent;background:#fff"><option>One</option></select>`,
    name: "selects without visible text of their own",
    why: "disabled, a list box, an empty choice, an invisible overlay and transparent text",
  },
  {
    expect: { "#a": "none", "#b": "certain", "#c": "review" },
    html: `<style>.bar{position:sticky;top:0;z-index:9;height:64px;font:16px/24px Arial}.bar::after{content:"";position:absolute;inset:0;z-index:-1;background-image:linear-gradient(rgb(113,44,249),rgba(113,44,249,.95))}.bar a{position:relative;display:inline-block;padding:20px 8px;text-decoration:none}</style><div class="bar"><a id="a" href="/a" style="color:rgba(255,255,255,.85)">Examples</a><a id="b" href="/b" style="color:rgb(180,140,250)">Icons</a><a id="c" href="/c" style="color:#fefefe;z-index:-2">Blog</a></div>`,
    name: "getbootstrap.com links on a bar that paints its gradient through a pseudo-element",
    why: "the gradient covers the whole link, so its tones decide; a link that sinks below it is hidden",
  },
  {
    expect: { "#a": "none", "#b": "certain", "#c": "none", "#d": "certain" },
    html: `<style>.nav{position:relative;width:240px;height:200px;background:#f8fafc;font:14px/20px Arial}.fade{mask-image:linear-gradient(#000 0%,#000 calc(100% - 40px),transparent 100%)}.nav p{margin:0;padding:6px 12px}.side::before{content:"";position:absolute;top:0;left:0;width:1px;height:100%;background:#e2e8f0}.under::before{content:"";position:absolute;top:0;left:0;width:200px;height:100%;background:#64748b}.under p{position:relative}</style><div class="nav fade"><p id="a" style="color:#64748b">Basic</p><p id="b" style="color:#94a3b8">Template</p></div><div class="nav fade side" style="overflow:auto"><p id="c" style="color:#64748b">Basic</p><div style="height:600px"></div></div><div class="nav under"><p id="d" style="color:#64748b">Basic</p></div>`,
    name: "primevue.dev side menu under a mask that is opaque at the text, with a line down its side",
    why: "4.54:1 holds, the mask starts to fade 40px from the bottom and the line runs beside the words",
  },
  {
    expect: { "#a": "none", "#b": "none", "#c": "review" },
    html: `<style>code{padding:2px 8px;font:500 14px/27px Arial}</style><p><code id="a" style="background:#f4f4f5;color:oklab(0.204625 0 0 / 0.6)">class</code></p><p style="background:#f6f7f9"><code id="b" style="background:rgba(255,255,255,.7);color:rgb(35,133,81)">children</code></p><p><code id="c" style="background:#f4f4f5;color:oklab(0.204625 0 0 / 0.597)">class</code></p>`,
    name: "bits-ui.com and blueprintjs.com code whose see-through colors add up to just above the threshold",
    why: "the stated colors give 4.54:1 and 4.52:1, and WCAG compares the stated colors; just below it the painted pixel may still reach it",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="position:relative;width:300px;background:#fff;overflow:hidden auto"><div style="height:1600px"><div style="position:sticky;top:20px;height:1100px"><div style="height:210px;background:url(${MEDIA_PNG}) 0 0/cover"></div></div></div><div style="position:relative;height:600px"><p id="t" style="margin:200px 0;color:rgb(0 0 0/.4)">Sport</p></div></div>`,
    name: "gray text below a sticky column in a wrapper that never scrolls (delo.si)",
    why: "the column stays where it is, so it never passes over the text",
  },
  {
    expect: { "#t": "review" },
    html: `<div style="position:relative;width:300px;background:#fff;overflow:auto"><div style="display:flex;width:900px"><div style="position:sticky;left:0;flex:none;width:120px;height:60px;background:url(${MEDIA_PNG}) 0 0/cover"></div><div style="position:relative"><p id="t" style="margin:20px;color:rgb(0 0 0/.4)">Sport</p></div></div></div>`,
    name: "gray text beside a sticky first column in a row that scrolls sideways",
    why: "scrolling carries the text over the column",
  },
  {
    expect: { "#a": "review", "#b": "review" },
    html: `<div style="position:relative;width:300px;max-height:480px;background:#fff;overflow:auto"><div style="position:sticky;top:0;height:60px;background:url(${MEDIA_PNG}) 0 0/cover"></div><div style="position:relative"><p id="a" style="margin:60px 0;color:rgb(0 0 0/.4)">Sport</p><p id="b" style="margin:0;color:#444">Sport</p></div></div>`,
    name: "text below a sticky photo in a short panel that has nothing to scroll yet",
    why: "the next row can make the panel scroll and carry the text over the photo",
  },
  {
    expect: {
      "#a": "none",
      "#b": "none",
      "#c": "certain",
      "#d": "review",
    },
    html: `<div style="background:#fff;padding:8px;font:16px/24px Arial;color:#363636"><p><s id="a" style="opacity:.68">39,99</s></p><div style="opacity:.68"><p id="b">39,99</p></div><p><s id="c" style="opacity:.67">39,99</s></p><p><s id="d" style="opacity:.678">39,99</s></p></div>`,
    name: "eminza.it old prices faded by opacity to just above the threshold",
    why: "the stated colors give 4.52:1, 4.39:1 and 4.49:1, the same as see-through text",
  },
  {
    expect: { "#a": "none", "#b": "certain", "#c": "review" },
    html: `<style>.view{position:relative;width:200px;height:90px;overflow:hidden;font:14px/20px Arial}.cell{position:absolute;left:0;top:10px;width:300px}.low{top:50px}.rows{position:absolute;width:200px;height:45402px;overflow:hidden;box-sizing:border-box;border-bottom:1px solid #f2f2f5}.bar{position:absolute;right:0;top:0;width:10px;height:90px;z-index:1;background:rgba(229,229,234,.4);opacity:.6}.wide{width:60px}</style><div class="view"><div id="a" class="cell" style="color:#343434">Abigayle Heidenreich and company</div><div id="b" class="cell low" style="color:#999">Abigayle Heidenreich and company</div><div class="rows"></div><div class="bar" role="scrollbar" aria-controls="a" aria-valuenow="0"></div></div><div class="view"><div id="c" class="cell" style="color:#343434">Abigayle Heidenreich and company</div><div class="rows"></div><div class="bar wide" role="scrollbar" aria-controls="c" aria-valuenow="0"></div></div>`,
    name: "rsuitejs.com table cell that ends under a drawn scrollbar",
    why: "a thin scrollbar only passes over the row, a wide box is a cover",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `<style>.table{position:relative;width:340px;height:100px;overflow:hidden;font:14px/20px Arial}.moved{transform:translateY(108px)}.cell{position:absolute;left:180px;width:100px;color:#575757}.next{width:200px;height:60px;border-bottom:3px solid}.next div{width:320px;height:40px;background:#fff}</style><div class="table"><div class="moved"><div id="a" class="cell">Kshlerin Port</div></div></div><div class="next"><div></div></div><div class="table"><div class="moved"><div id="b" class="cell">Kshlerin Port</div></div></div><div class="next" style="overflow:hidden"><div></div></div>`,
    name: "rsuitejs.com table cells below the cut of the table, where the next block of the page lies",
    why: "nothing outside the table can cover a cell that only shows inside it",
  },
  {
    expect: {
      "#a": "none",
      "#b": "certain",
      "#c": "review",
    },
    html: `<style>.page{width:300px;font:16px/24px Arial}.page::after{content:"";display:block;width:0;height:0;overflow:hidden;background:url(${MEDIA_PNG}) 0 0/cover fixed}.page.tall::after{width:200px;height:200px;margin-top:-200px}.foot{padding:20px;background:#464343;color:#fff}.row{display:flex;margin:-8px}.row p{margin:8px}</style><div class="page"><div class="foot"><div class="row"><p id="a">Payroll</p><p id="b" style="color:#777">Payroll</p></div></div><noscript>x</noscript></div><div class="page tall"><div class="foot"><div class="row"><p id="c">Payroll</p></div></div><noscript>x</noscript></div>`,
    name: "freee.co.jp footer of a page that loads a tracking picture in an empty ::after",
    why: "a box without width or height shows none of its picture",
  },
  {
    expect: { "#a": "none", "#b": "certain", "#c": "review" },
    html: `<style>.page{width:300px;padding:8px;font:16px/24px Arial;background:radial-gradient(circle at 8% 0%,rgba(0,143,104,.07) 0%,transparent 42%) 0 0/100% 100% no-repeat fixed,linear-gradient(#f6faf8,#f7fbf9) 0 0/100% 100% no-repeat fixed}.part{background-size:100% 50%}</style><div style="background:#111"><div class="page"><p id="a" style="color:#4c5a57">Refunds</p><p id="b" style="color:#9aa5a2">Refunds</p></div><div class="page part"><p id="c" style="color:#4c5a57">Refunds</p></div></div>`,
    name: "tripozo.com text on fixed gradients sized 100% 100%",
    why: "a gradient of full size leaves no gap, half the height does",
  },
  {
    expect: { "#a": "none", "#b": "review", "#c": "none" },
    html: `<style>.fade{position:relative;width:300px;font:16px/24px Arial;background:#fff}.fade::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgb(255 255 255/0) 60%,#333);pointer-events:none}.cart{display:block;height:60px;text-align:right}.sr{position:absolute;right:0;width:44px;height:48px;overflow:hidden;clip:rect(0,0,0,0)}</style><div class="fade"><div class="cart"><span id="a" class="sr">0</span></div><div class="cart"><span id="b">Cart</span></div><div class="cart"><span class="sr"><b id="c">0</b></span></div></div>`,
    name: "lafourche.fr number for screen readers under the faded edge of a carousel",
    why: "the clip hides the number wherever it stands, the visible word meets the fade",
  },
  {
    expect: {
      "#a": "none",
      "#b": "certain",
      "#c": "none",
      "#d": "review",
      "#e": "review",
    },
    html: `<style>.go{display:block;width:220px;margin:24px 8px;font:400 20px/22px Arial;color:#24595f;background:#fff}.go::after{content:"";display:inline-block;vertical-align:middle;width:23px;height:16px;margin:-4px 0 0 10px;background:#24595f}.base::after{vertical-align:baseline;margin-top:-3px}.high::after{margin-top:-24px}.top::after{vertical-align:top}</style><a id="a" class="go" href="#x">Timetable for the bus and the tram</a><a id="b" class="go" style="color:#bbb" href="#x">Timetable for the bus and the tram</a><a id="c" class="go base" href="#x">Timetable for the bus and the tram</a><a id="d" class="go high" href="#x">Timetable for the bus and the tram</a><a id="e" class="go top" href="#x">Timetable for the bus and the tram</a>`,
    name: "arrow after a link pulled up by a negative margin, muenchen-klinik.de",
    why: "a small pull keeps the arrow on its own line, a larger one can reach the line above",
  },
  {
    expect: { "#a": "none", "#b": "certain", "#c": "review", "#d": "review" },
    html: `<style>.lock{width:220px;margin:8px;font:700 28px/37px Arial;color:#333;background:#fff}.lock::before{content:"";display:inline-block;vertical-align:top;position:relative;top:3px;width:25px;height:25px;background:#f3bf00}.low::before{top:20px}.tight{line-height:28px}</style><p id="a" class="lock">Ribeira moves house again this year</p><p id="b" class="lock" style="color:#bbb">Ribeira moves house again this year</p><p id="c" class="lock low">Ribeira moves house again this year</p><p id="d" class="lock tight">Ribeira moves house again this year</p>`,
    name: "hautanjou.fr headline after an inline lock that hangs from the top of its line",
    why: "the lock moved down 3px still ends inside its own line, unless it drops further or the line is no taller than the letters",
  },
  {
    expect: { "#a": "none", "#b": "none", "#c": "review" },
    html: `<style>.slider{position:relative;width:240px;margin:8px;font:14px/16px Arial;color:#444;background:#fff}.row{display:flex;gap:8px;height:130px;overflow:auto hidden;scroll-snap-type:x mandatory}.slide{flex:0 0 200px;height:160px;padding-top:100px;box-sizing:border-box;scroll-snap-align:start}.slide p{margin:0}.arrow{position:absolute;left:0;top:10px;width:50px;height:80px;background:rgba(255,255,255,.8)}.low .arrow{top:50px}</style><div class="slider"><div class="row"><div class="slide"><p id="a">News</p></div><div class="slide"><p id="b">News</p></div></div><div class="arrow"></div></div><div class="slider low"><div class="row"><div class="slide"><p id="c">News</p></div><div class="slide"></div></div><div class="arrow"></div></div>`,
    name: "hautanjou.fr slider labels below the arrow, in a row that scrolls only sideways",
    why: "overflow-y hidden beside a sideways scroll keeps a label at its height, an arrow at that height covers it",
  },
  ...(
    [
      ["", "brightness(.42)", REPLAYS ? "none" : "review"],
      ["a brighter ", "brightness(.9)", "review"],
      ["a blended ", "brightness(.42);mix-blend-mode:screen", "review"],
      [
        "a picture in a brighter wrapper over ",
        "brightness(.42)}.glow{filter:brightness(2.2)",
        "review",
      ],
      [
        "a picture in a blended wrapper over ",
        "brightness(.42)}.glow{mix-blend-mode:screen",
        "review",
      ],
    ] as const
  ).map(([kind, filter, white]): EdgeCase => ({
    expect: { "#a": white, "#b": white, "#c": "review" },
    html: `<style>body{background:#0a0a0a}.glow{position:fixed;inset:0;z-index:-1;overflow:hidden}.glow::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(10,10,10,0),rgba(10,10,10,.5))}.glow div{position:absolute;inset:-60px;background:url(${MEDIA_PNG}) 0 0/cover fixed;filter:blur(20px) saturate(1.3) ${filter}}.row{display:flex;width:300px;overflow:auto hidden}.row p{flex:0 0 200px}</style><div class="glow"><div></div></div><p id="a" style="font:16px/24px Arial;color:#fff">Trending now</p><div class="row"><p id="b" style="font:16px/24px Arial;color:#fff">Trending now</p><p></p></div><p id="c" style="font:16px/24px Arial;color:#aaa">Trending now</p>`,
    name: `yenime.net text over ${kind}picture fixed behind the page, darkened by a filter`,
    why: "a filter that leaves 42% of the light bounds the picture at gray, white text clears that and gray text may not",
  })),
  {
    expect: {
      "#check": "none",
      "#flex": "none",
      "#pre": "none",
      "#two": "review",
      "#wide": "review",
    },
    html: `<style>body{background:#fff}label{display:flex;align-items:center;padding:5px 10px;width:240px;font:14px/21px Arial;color:#666}.box{appearance:none;flex:none;box-sizing:border-box;width:24px;height:18px;margin:3px 0 0}.box::after{content:"";display:block;position:relative;z-index:1;left:1px;box-sizing:border-box;width:14px;height:14px;background:#fff;box-shadow:#979797 0 0 .3px 1px}.pre{white-space:pre}.flex{display:flex}.wide::after{width:26px}.two::before{content:"";display:block;width:14px;height:2px;background:#fff}</style>${[
      ["check", ""],
      ["pre", "pre"],
      ["flex", "flex"],
      ["wide", "wide"],
      ["two", "two"],
    ]
      .map(
        ([id, kind]) =>
          `<label><input type="radio" class="box ${kind}"><span id="${id}">Laminate panels</span></label>`
      )
      .join("")}`,
    name: "podlogi-drzwi.pl labels right beside a radio whose box is a pseudo-element with a ring",
    why: "the pseudo-element stands alone in the radio, so its place is known and the ring ends before the label",
  },
  {
    expect: { "#t": "certain" },
    html: '<div data-disabled="false" style="background:#fff"><span id="t" style="color:#bbb;font:14px sans-serif">Option</span></div>',
    name: "data-disabled false",
    why: "explicitly enabled, 1.92:1",
  },
];

const SUITES = {
  contrast: { contrast: CONTRAST },
  "contrast-aaa": { contrast: AAA },
  "contrast-gradients": { contrast: GRADIENTS },
  "contrast-media": { contrast: MEDIA },
} satisfies Readonly<
  Record<string, Readonly<Record<string, readonly EdgeCase[]>>>
>;

export { SUITES };
