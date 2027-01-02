import { afterEach, describe, expect, it, vi } from "vitest";

import { contrast } from "../src/rules/contrast";
import { nonTextContrast } from "../src/rules/non-text-contrast";
import { placeholderContrast } from "../src/rules/placeholder";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";
import { replayed } from "./replayed";
import { settle } from "./settle";

const RING = (fill: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 48" fill="none">${fill}</svg>`
  )}`;

const THIN = RING(
  '<ellipse cx="50" cy="24" rx="47" ry="21" stroke="black" stroke-width="2"/>'
);

const SOLID = RING('<ellipse cx="50" cy="24" rx="40" ry="16" fill="black"/>');

const marked = (url: string, text: string, want = ""): string => `
  <p style="margin: 24px 0; font: 700 36px/36px sans-serif; color: rgb(0, 0, 0)">
    <span ${want} style="position: relative">${text}</span>
  </p>
  <style>
    [data-mark="${text}"]::after { content: ""; position: absolute; top: 50%; left: 50%; width: 100px; height: 48px; transform: translate(-50%, -50%); background: rgb(180, 39, 39); mask-image: url("${url}"); -webkit-mask-image: url("${url}"); mask-size: 100% 100%; -webkit-mask-size: 100% 100%; mask-repeat: no-repeat; -webkit-mask-repeat: no-repeat; pointer-events: none }
  </style>`;

const FADE =
  "linear-gradient(rgb(0, 0, 0) 0%, rgb(0, 0, 0) 40%, rgba(0, 0, 0, 0) 90%), linear-gradient(to right, rgb(0, 0, 0) 0%, rgb(0, 0, 0) 68%, rgba(0, 0, 0, 0) 96%)";

const TAIL =
  "linear-gradient(90deg, rgb(0, 0, 0) calc(100% - 32px), rgba(0, 0, 0, 0))";

const command = (
  color: string,
  text: string,
  { mask = TAIL, want = "", width = "283px" } = {}
): string => `
  <div style="display: flex; padding: 4px 4px 4px 16px; background: oklch(0.215 0 0); font: 13px/21.6px monospace">
    <code ${want} tabindex="0" style="display: block; width: ${width}; overflow: hidden; white-space: nowrap; color: ${color}; mask-image: ${mask}; -webkit-mask-image: ${mask}">${text}</code>
  </div>`;

const MCP = "claude mcp add --transport http arc https://uiarc.dev/api/mcp";

const CASES: readonly { name: string; html: string }[] = [
  {
    html: command("oklch(0.96 0 0)", MCP),
    name: "uiarc.dev install command cut by a fade where it overflows",
  },
  {
    html: command("oklch(0.4 0 0)", MCP, {
      want: 'data-expect="contrast:certain"',
    }),
    name: "dim install command cut by a fade where it overflows",
  },
  {
    html: command("oklch(0.96 0 0)", "npx uiarc", { width: "200px" }),
    name: "short command ends before the fade",
  },
  {
    html: command("oklch(0.96 0 0)", "npx uiarc add", {
      want: 'data-expect="contrast:review"',
      width: "14ch",
    }),
    name: "command that fits fades out at its end",
  },
  {
    html: command("oklch(0.96 0 0)", MCP, {
      mask: "linear-gradient(90deg, rgb(0, 0, 0) 40%, rgba(0, 0, 0, 0.2) 50%, rgb(0, 0, 0) 60%, rgb(0, 0, 0) calc(100% - 32px), rgba(0, 0, 0, 0))",
      want: 'data-expect="contrast:review"',
    }),
    name: "overflowing command with a fade in the middle",
  },
  {
    html: command("oklch(0.96 0 0)", MCP, {
      mask: "linear-gradient(90deg, rgb(0, 0, 0) 12px, rgba(0, 0, 0, 0))",
      want: 'data-expect="contrast:review"',
      width: "300px",
    }),
    name: "overflowing command that fades over almost its whole box",
  },
  {
    html: command("oklch(0.96 0 0)", MCP, {
      mask: "linear-gradient(90deg, rgb(0, 0, 0) calc(100% - 32px), rgba(0, 0, 0, 0)); mask-size: 150px 100%; -webkit-mask-size: 150px 100%; mask-repeat: no-repeat; -webkit-mask-repeat: no-repeat",
      want: 'data-expect="contrast:review"',
      width: "300px",
    }),
    name: "overflowing command under a fade sized to half its box",
  },
  {
    html: command("oklch(0.96 0 0)", MCP, {
      mask: "linear-gradient(90deg, rgb(0, 0, 0) calc(100% - 64px), rgba(0, 0, 0, 0) calc(100% - 32px))",
      want: 'data-expect="contrast:review"',
    }),
    name: "overflowing command that is fully hidden before the clip edge",
  },
  {
    html: command("oklch(0.96 0 0)", MCP, {
      mask: `url('${RING('<rect width="80" height="48" fill="black"/>')}')`,
      want: 'data-expect="contrast:review"',
    }),
    name: "overflowing command under an image mask",
  },
  {
    html: command("oklch(0.96 0 0)", MCP, {
      mask: "linear-gradient(90deg, rgba(0, 0, 0, 0), rgb(0, 0, 0) 32px, rgb(0, 0, 0) calc(100% - 32px), rgba(0, 0, 0, 0))",
      want: 'data-expect="contrast:review"',
    }),
    name: "overflowing command that also fades in at its start",
  },
  {
    html: `
      <div style="width: 320px; padding: 16px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <p style="height: 60px; margin: 0; overflow: hidden; color: rgb(85, 85, 85); mask-image: linear-gradient(rgb(0, 0, 0) 50%, rgba(0, 0, 0, 0)); -webkit-mask-image: linear-gradient(rgb(0, 0, 0) 50%, rgba(0, 0, 0, 0))">${"A long release note that keeps going past the clamp. ".repeat(6)}</p>
      </div>`,
    name: "release note clamped by a bottom fade",
  },
  {
    html: `
      <div style="width: 320px; padding: 16px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <p data-expect="contrast:review" style="width: 160px; height: 80px; margin: 0; overflow: hidden; white-space: pre-line; color: rgb(85, 85, 85); mask-image: linear-gradient(rgb(0, 0, 0) 50%, rgba(0, 0, 0, 0)); -webkit-mask-image: linear-gradient(rgb(0, 0, 0) 50%, rgba(0, 0, 0, 0))">Short note
ends three
lines down</p>
      </div>`,
    name: "short note fades out without overflowing its box",
  },
  {
    html: `
      <div style="background: rgb(8, 9, 10); padding: 10px; font: 13px/20px sans-serif">
        <div style="position: relative; width: 380px; height: 500px; mask-image: ${FADE}; -webkit-mask-image: ${FADE}; mask-composite: intersect; -webkit-mask-composite: source-in">
          <div style="position: absolute; inset: 0; background: rgb(15, 16, 17)"></div>
          <p style="position: absolute; left: 10px; top: 20px; margin: 0; color: rgb(208, 214, 224)">In the opaque zone</p>
          <p data-expect="contrast:certain" style="position: absolute; left: 10px; top: 60px; margin: 0; color: rgb(98, 102, 109)">Fails in the opaque zone</p>
          <p data-expect="contrast:certain" style="position: absolute; left: 10px; top: 400px; margin: 0; color: rgb(138, 143, 152)">Faded near the bottom</p>
          <p data-expect="contrast:review" style="position: absolute; left: 10px; top: 210px; margin: 0; line-height: 220px; color: rgb(208, 214, 224)">Bright text across the fade</p>
          <p style="position: absolute; left: 10px; top: 470px; margin: 0; color: rgb(208, 214, 224)">Not painted below the fade</p>
        </div>
        <div style="position: relative; width: 380px; height: 200px; transform: scale(0.9); mask-image: ${FADE}; -webkit-mask-image: ${FADE}; mask-composite: intersect; -webkit-mask-composite: source-in">
          <div style="position: absolute; inset: 0; background: rgb(15, 16, 17)"></div>
          <p data-expect="contrast:review" style="position: absolute; left: 10px; top: 150px; margin: 0; color: rgb(138, 143, 152)">A scaled mask</p>
        </div>
      </div>`,
    name: "linear.app product mock-up under intersected edge fades",
  },
  {
    html: `
      <style>
        .reel { overflow: hidden; width: 400px; mask-image: linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgb(0, 0, 0) 20%, rgb(0, 0, 0) 80%, rgba(0, 0, 0, 0) 100%); }
        .reel div { display: flex; gap: 40px; min-width: max-content; font: 14px sans-serif; color: rgb(60, 60, 60); }
        .reel p { flex: none; width: 160px; margin: 0; }
      </style>
      <div class="reel" style="background: rgb(255, 255, 255)"><div style="will-change: transform"><p data-expect="contrast:review">Fraud losses fell</p><p>Manual reviews fell</p><p>Approvals went up</p></div></div>
      <div class="reel" style="background: rgb(255, 255, 255)"><div style="display: block; will-change: transform"><div><p data-expect="contrast:review">Fraud losses fell</p><p>Manual reviews fell</p><p>Approvals went up</p></div></div></div>
      <div class="reel" style="width: 420px; background: rgb(255, 255, 255)"><div style="will-change: transform"><p data-expect="contrast:review">Fraud losses fell</p><p>Manual reviews fell</p><p>Approvals went up</p></div></div>
      <div style="width: 300px; max-height: 180px; overflow: hidden; background: rgb(255, 255, 255); mask-image: linear-gradient(rgb(0, 0, 0) 40%, rgba(0, 0, 0, 0))"><div style="will-change: transform; font: 14px/20px Arial, sans-serif; color: rgb(68, 68, 68)"><p style="margin: 0 0 12px; padding: 12px">Great product</p><p style="margin: 0 0 12px; padding: 12px">Twice as fast</p><p data-expect="contrast:certain" style="margin: 0 0 12px; padding: 12px">Support is excellent</p><p style="margin: 0 0 12px; padding: 12px">Would buy it again</p></div></div>
      <div class="reel" style="background: rgb(255, 255, 255)"><div><p data-expect="contrast:review">Fraud losses fell</p><p>Manual reviews fell</p></div></div>`,
    name: "sardine.ai quotes on a track that waits for its script under the fade of a mask",
  },
  {
    html: `
      <div style="background: rgb(8, 9, 10); padding: 10px; font: 13px/20px sans-serif">
        <div style="position: relative; width: 380px; height: 140px; mask-image: linear-gradient(to left, rgba(0, 0, 0, 0) 0px, rgb(0, 0, 0) 100px); -webkit-mask-image: linear-gradient(to left, rgba(0, 0, 0, 0) 0px, rgb(0, 0, 0) 100px)">
          <div style="position: relative; background: rgb(15, 16, 17); height: 140px">
            <p style="position: absolute; left: 10px; top: 20px; margin: 0; color: rgb(98, 102, 109)">Hidden under the panel</p>
            <p data-expect="contrast:certain" style="position: absolute; left: 10px; top: 60px; margin: 0; color: rgb(98, 102, 109)">Under a translucent panel</p>
            <p data-expect="contrast:certain" style="position: absolute; left: 10px; top: 100px; margin: 0; color: rgb(98, 102, 109)">Half under the panel</p>
          </div>
          <div style="position: absolute; left: 0; top: 10px; width: 260px; height: 40px; background: rgb(15, 16, 17)"></div>
          <div style="position: absolute; left: 0; top: 50px; width: 260px; height: 40px; background: rgb(15, 16, 17); opacity: 0.9"></div>
          <div style="position: absolute; left: 80px; top: 90px; width: 260px; height: 40px; background: rgb(15, 16, 17)"></div>
        </div>
      </div>`,
    name: "linear.app list rows under the opaque diff panel",
  },
  {
    html: `
      <div style="background: rgb(8, 9, 10); padding: 10px; font: 13px/20px sans-serif">
        <div style="padding: 12px; background: rgb(15, 16, 17) linear-gradient(rgba(255, 255, 255, 0.02), rgba(255, 255, 255, 0.02))">
          <p style="margin: 0; color: rgb(208, 214, 224)">Remove UI inconsistencies</p>
          <p data-expect="contrast:certain" style="margin: 0; color: rgb(98, 102, 109)">ENG-926</p>
        </div>
        <div style="padding: 0 12px; background: rgb(15, 16, 17) linear-gradient(rgb(255, 255, 255), rgb(255, 255, 255)) no-repeat 0 0 / 100% 10px">
          <p data-expect="contrast:review" style="margin: 0; color: rgb(98, 102, 109)">Half on a white band</p>
        </div>
      </div>`,
    name: "linear.app issue cards with a flat gradient over the card color",
  },
  {
    html: `
      <div style="position: relative; background: rgb(15, 16, 17); padding: 40px; font: 13px/20px sans-serif">
        <div style="position: absolute; left: 0; top: 0; width: 400px; height: 400px; background: radial-gradient(circle, rgba(255, 255, 255, 0.04) 0%, rgba(0, 0, 0, 0) 50%); mix-blend-mode: lighten"></div>
        <p style="position: relative; margin: 0; color: rgb(208, 214, 224)">Replace isFullySynced</p>
        <p data-expect="contrast:certain" style="position: relative; margin: 0; color: rgb(98, 102, 109)">ENG-2498</p>
      </div>
      <div style="position: relative; background: rgb(15, 16, 17); padding: 40px; font: 13px/20px sans-serif">
        <div style="position: absolute; left: 0; top: 0; width: 400px; height: 400px; background: radial-gradient(circle, rgba(255, 255, 255, 0.8) 0%, rgba(0, 0, 0, 0) 50%); mix-blend-mode: lighten"></div>
        <p data-expect-webkit="contrast:review" style="position: relative; margin: 0; color: rgb(208, 214, 224)">Under a bright glow</p>
      </div>`,
    name: "linear.app rows beside a faint lighten glow",
  },
  {
    html: `
      <style>
        .ring { position: relative; margin: 10px; padding: 16px; background: rgb(15, 16, 17); font: 13px/20px sans-serif }
        .ring::after { content: ""; position: absolute; inset: 0; z-index: 1; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 12px; pointer-events: none; mask-image: radial-gradient(100px 100px at 0 0, black, transparent); -webkit-mask-image: radial-gradient(100px 100px at 0 0, black, transparent) }
        .ring.filled::after { background: rgb(240, 240, 240) }
      </style>
      <div style="background: rgb(8, 9, 10); padding: 10px">
        <div class="ring"><p style="margin: 0; color: rgb(208, 214, 224)">Right now we show a spinner forever</p></div>
        <div class="ring filled"><p data-expect="contrast:review" style="margin: 0; color: rgb(208, 214, 224)">Under a masked fill</p></div>
      </div>`,
    name: "linear.app comment card with a masked edge highlight ring",
  },
  {
    html: `
      <div style="background: rgb(8, 9, 10); padding: 20px; font: 12px/16px monospace">
        <span data-expect="contrast:certain" style="opacity:0.4;color:rgb(138, 143, 152)">FIG 0.1</span>
        <p style="opacity:0.8;margin:0;color:rgb(255, 255, 255)">Pulse</p>
        <span data-expect="contrast:review" style="opacity: 0.4; color: rgb(138, 143, 152);">Written by a script</span>
      </div>`,
    name: "linear.app figure labels at a static inline opacity from the markup",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255); padding: 20px">
        ${marked(THIN, "why").replace('style="position: relative"', 'data-mark="why" style="position: relative"')}
        ${marked(THIN, "faint", 'data-expect="contrast:certain"')
          .replace(
            'style="position: relative"',
            'data-mark="faint" style="position: relative"'
          )
          .replace("color: rgb(0, 0, 0)", "color: rgb(170, 170, 170)")}
        ${marked(SOLID, "solid", 'data-expect="contrast:review"').replace('style="position: relative"', 'data-mark="solid" style="position: relative"')}
      </div>`,
    name: "invisibledetails.com words circled by a masked pseudo-element",
  },
  {
    html: `
      <header style="position: fixed; top: 0; left: 0; right: 0; height: 60px; display: flex; gap: 24px; align-items: center; padding: 0 24px; font: 14px sans-serif; z-index: 5">
        <a href="#a" style="color: rgb(40, 40, 46)">Platform</a>
        <a href="#b" data-expect="contrast:certain" style="color: rgb(170, 170, 176)">Pricing</a>
      </header>
      <div style="height: 400px; background: rgb(252, 252, 253)"></div>
      <div style="height: 400px; background: rgb(10, 10, 11)"></div>
      <div style="position: absolute; left: 250px; top: 0; width: 150px; height: 60px; background: rgb(10, 10, 11)"></div>
      <div style="position: fixed; top: 0; left: 260px; height: 60px; display: flex; align-items: center; font: 14px sans-serif; z-index: 6">
        <a href="#c" data-expect="contrast:certain" data-expect-webkit="contrast:review" style="color: rgb(40, 40, 46)">At rest</a>
      </div>`,
    name: "laravel.com/cloud header links judged where the header rests",
  },
  {
    html: `
      <style>
        .frame::before { content: ""; position: fixed; top: 0; left: 0; right: 0; height: 128px; z-index: 9; pointer-events: none; background: linear-gradient(rgb(255, 255, 255) 0px, rgba(255, 255, 255, 0.54) 34%, rgba(255, 255, 255, 0.28) 56.5%, rgba(255, 255, 255, 0.125) 73%, rgba(255, 255, 255, 0)) }
      </style>
      <div class="frame" style="background: rgb(253, 253, 252); padding: 80px 20px 400px; font: 14px/20px sans-serif">
        <h1 style="margin: 0; font: 500 14px/20px sans-serif; color: rgb(17, 17, 17)">Benji Taylor</h1>
        <p data-expect="contrast:certain" style="margin: 0; color: rgb(170, 170, 170)">Designer</p>
      </div>`,
    name: "benji.org name under a fixed white top fade",
  },
  {
    html: `
      <div style="background: rgb(8, 9, 10); padding: 10px; font: 13px/20px sans-serif">
        <div style="position: relative; width: 600px; height: 200px; overflow: hidden; mask-image: linear-gradient(to top, rgba(0, 0, 0, 0), rgb(0, 0, 0) 30px); -webkit-mask-image: linear-gradient(to top, rgba(0, 0, 0, 0), rgb(0, 0, 0) 30px)">
          <div style="position: relative; height: 200px; background: rgb(15, 16, 17)">
            <p style="position: absolute; left: 10px; top: 20px; margin: 0; white-space: nowrap; color: rgb(208, 214, 224)">Replace isFullySynced with a sync status</p>
            <p style="position: absolute; left: 300px; top: 60px; margin: 0; color: rgb(98, 102, 109)">Hidden list row</p>
            <p data-expect="contrast:review" style="position: absolute; left: 120px; top: 100px; margin: 0; white-space: nowrap; color: rgb(208, 214, 224)">Under a thin panel on the right</p>
          </div>
          <div style="position: absolute; left: 230px; top: 0; width: 370px; height: 90px; overflow: hidden; background: rgb(15, 16, 17)">
            <pre style="position: relative; margin: 0; padding: 10px 0 0 30px; font: 13px/20px monospace; color: rgb(247, 156, 224)">import React from 'react'</pre>
            <p data-expect="contrast:certain" style="position: absolute; left: 70px; top: 50px; margin: 0; color: rgb(80, 84, 90)">import</p>
          </div>
          <div style="position: absolute; left: 230px; top: 92px; width: 370px; height: 40px; background: rgba(15, 16, 17, 0.9)"></div>
        </div>
      </div>`,
    name: "linear.app diff panel over the list inside a masked stage",
  },
  {
    html: `
      <div style="background: rgb(15, 16, 17); padding: 10px; font: 13px/20px sans-serif">
        <div style="position: relative; width: 600px; height: 120px">
          <p style="position: absolute; left: 10px; top: 20px; margin: 0; white-space: nowrap; color: rgb(208, 214, 224)">Row text under a soft panel shadow</p>
          <p style="position: absolute; left: 10px; top: 70px; margin: 0; white-space: nowrap; color: rgb(176, 181, 190)">Row text under a spread shadow</p>
          <div style="position: absolute; left: 230px; top: 0; width: 300px; height: 50px; background: rgb(15, 16, 17); box-shadow: rgba(8, 9, 10, 0.8) 0px 0px 32px 0px"></div>
          <div style="position: absolute; left: 230px; top: 60px; width: 300px; height: 40px; background: rgb(15, 16, 17); box-shadow: rgba(8, 9, 10, 0.8) -12px 0px 32px 12px"></div>
        </div>
      </div>`,
    name: "linear.app list rows near a panel shadow",
  },
  {
    html: `
      <div style="position: relative; width: 600px; height: 200px; background: rgb(9, 10, 11); overflow: hidden; font: 13px/20px sans-serif">
        <div style="position: absolute; inset: 0; background: rgb(16, 17, 18)"></div>
        <div style="position: relative; background: rgba(255, 255, 255, 0.01); height: 200px">
          <div style="opacity: 0.8; padding: 20px">
            <span data-expect="contrast:certain" style="color: rgb(138, 143, 152)">Properties</span>
          </div>
        </div>
      </div>`,
    name: "linear.app properties column at 80% over the frame background",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <canvas width="300" height="200" style="position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none"></canvas>
        <header style="position: sticky; top: 0; z-index: 40; background: rgba(255, 255, 255, 0.85); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); padding: 18px">
          <a style="color: rgb(82, 82, 91)">Developers</a>
          <a data-expect="contrast:certain" style="color: rgb(187, 187, 187)">Ecosystem</a>
        </header>
        <header style="position: sticky; top: 56px; z-index: 40; background: rgba(255, 255, 255, 0.3); padding: 18px">
          <a data-expect="contrast:review" style="color: rgb(82, 82, 91)">Console</a>
        </header>
        <div style="height: 1500px"></div>
      </div>`,
    name: "docs.avax.network header over a fixed canvas",
  },
  {
    html: `
      <style>
        .rule-title { display: flex; align-items: last baseline; gap: 20px; width: 811px; margin: 0; color: rgb(32, 32, 32); font: 600 30px/40px sans-serif }
        .rule-title::after { content: ""; display: block; flex: 1 0 32px; height: 7px; translate: 0px 6px; background-image: linear-gradient(rgb(22, 110, 63), rgb(22, 110, 63)), linear-gradient(rgb(230, 233, 231), rgb(230, 233, 231)); background-size: 7px 7px, 100% 1px; background-position: 100% 0px, 0px 3px; background-repeat: no-repeat }
        .rule-back::after { translate: -400px -20px; height: 40px; background-size: 100% 100%, 100% 1px }
      </style>
      <div style="background: rgb(255, 255, 255); padding: 20px">
        <h1 class="rule-title">Quickstart</h1>
        <h1 class="rule-title rule-back" data-expect="contrast:review">Pulled back</h1>
      </div>`,
    name: "mintlify.com page title with a rule drawn after it",
  },
  {
    html: `
      <style>
        .frame-narrow::before { content: ""; position: fixed; top: 0; left: 0; right: 0; height: 40px; z-index: 9; pointer-events: none; background: linear-gradient(rgb(255, 255, 255) 0px, rgba(255, 255, 255, 0.737) 19%, rgba(255, 255, 255, 0.54) 34%, rgba(255, 255, 255, 0.38) 47%, rgba(255, 255, 255, 0.28) 56.5%, rgba(255, 255, 255, 0.192) 65%, rgba(255, 255, 255, 0.125) 73%, rgba(255, 255, 255, 0.075) 80.2%, rgba(255, 255, 255, 0.043) 86.1%, rgba(255, 255, 255, 0.02) 91%, rgba(255, 255, 255, 0.008) 95.2%, rgba(255, 255, 255, 0.004) 98.2%, rgba(255, 255, 255, 0)) }
      </style>
      <div class="frame-narrow" style="background: rgb(253, 253, 252); padding: 32px 20px 400px; font: 14px/20px sans-serif">
        <h1 style="margin: 0; font: 500 14px/20px sans-serif; color: rgb(17, 17, 17)">Benji Taylor</h1>
      </div>`,
    name: "benji.org name half under a short top fade",
  },
  {
    html: `
      <style>
        .frame-deep::before { content: ""; position: fixed; top: 0; left: 0; right: 0; height: 40px; z-index: 9; pointer-events: none; background: linear-gradient(rgb(255, 255, 255) 0px, rgba(255, 255, 255, 0.737) 19%, rgba(255, 255, 255, 0.54) 34%, rgba(255, 255, 255, 0.38) 47%, rgba(255, 255, 255, 0.28) 56.5%, rgba(255, 255, 255, 0.192) 65%, rgba(255, 255, 255, 0.125) 73%, rgba(255, 255, 255, 0.075) 80.2%, rgba(255, 255, 255, 0.043) 86.1%, rgba(255, 255, 255, 0.02) 91%, rgba(255, 255, 255, 0.008) 95.2%, rgba(255, 255, 255, 0.004) 98.2%, rgba(255, 255, 255, 0)) }
      </style>
      <div class="frame-deep" style="background: rgb(253, 253, 252); padding: 22px 20px 400px; font: 14px/20px sans-serif">
        <h1 data-expect="contrast:review" style="margin: 0; font: 500 14px/20px sans-serif; color: rgb(100, 100, 100)">Benji Taylor</h1>
      </div>`,
    name: "a gray name half under a short top fade",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255); padding: 20px; font: 600 12px/16px sans-serif">
        <div style="position: relative; width: 300px; height: 40px">
          <span style="color: rgb(28, 30, 28)">FOR DEVELOPERS</span>
          <button style="position: absolute; left: 30px; top: 0; z-index: 10; width: 32px; height: 32px; scale: 0; padding: 0; border: 0; background: rgb(255, 255, 255); box-shadow: rgba(20, 20, 20, 0.9) 0px 1px 2px 0px"></button>
        </div>
        <div style="position: relative; width: 300px; height: 40px">
          <span data-expect="contrast:review" style="color: rgb(28, 30, 28)">FOR DEVELOPERS</span>
          <button style="position: absolute; left: 30px; top: 0; z-index: 10; width: 0; height: 0; padding: 0; border: 0; box-shadow: rgba(20, 20, 20, 0.9) 0px 1px 2px 8px"></button>
        </div>
      </div>`,
    name: "docs.mantle.xyz sidebar title under the shadow of a button scaled to nothing",
  },
  {
    html: `
      <div style="width: 400px; padding-left: 200px; background: rgb(0, 0, 0); color: rgb(255, 255, 255); font: 16px/24px sans-serif; mask-image: linear-gradient(to right, transparent 0, black 300px); -webkit-mask-image: linear-gradient(to right, transparent 0, black 300px); mask-repeat: no-repeat; -webkit-mask-repeat: no-repeat; mask-size: 100% 100%; -webkit-mask-size: 100% 100%; mask-origin: content-box; -webkit-mask-origin: content-box"><span data-expect="contrast:review" style="margin-left: 110px">Fades from the content box</span></div>
      <div style="width: 400px; padding-left: 200px; background: rgb(0, 0, 0); color: rgb(255, 255, 255); font: 16px/24px sans-serif; mask-image: linear-gradient(to right, transparent 0, black 300px); -webkit-mask-image: linear-gradient(to right, transparent 0, black 300px); mask-repeat: no-repeat; -webkit-mask-repeat: no-repeat; mask-size: 100% 100%; -webkit-mask-size: 100% 100%"><span style="margin-left: 110px">Past the border box fade</span></div>`,
    name: "a mask laid out from the content box",
  },
  {
    html: `<p style="margin: 0; color: rgb(0, 0, 0); background: rgb(255, 255, 255); font: 16px/24px sans-serif"><span data-expect="contrast:review" style="position: relative">Sale ends tonight<span style="position: absolute; inset: 0; background: rgba(255, 255, 255, 0.1); border-top: 12px solid rgba(255, 255, 255, 0.9)"></span></span></p>`,
    name: "a sheen whose top border washes over the upper half of the text",
  },
];

const BLOCK =
  '<div style="position: absolute; left: 0; top: 0; width: 200px; height: 60px; background: rgb(10, 10, 11)"></div>';

const BAR =
  "position: fixed; top: 0; left: 0; z-index: 5; display: flex; align-items: center; box-sizing: border-box; width: 600px; height: 60px; padding: 0 24px";

const tiers = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.tier}`)
    .toSorted();

const band = (top: number): string =>
  `<div style="position: absolute; left: 0; right: 0; top: ${top}px; height: 240px; background: rgb(20, 20, 20)"></div>`;

const hiddenBox = (
  back: string,
  box: string,
  ink: string,
  want: string
): string =>
  `<div style="padding: 20px; background: ${back}"><div style="visibility: hidden; background: ${box}"><p style="visibility: visible; margin: 0; color: ${ink}; font: 16px/24px Arial" ${want}>Read more</p></div></div>`;

const shown = (ink: string, want = "", more = ""): string =>
  `<p style="visibility: visible; margin: 0; color: ${ink}; font: 16px/24px Arial" data-expect="${want}" ${more}>Read more</p>`;

describe("contrast on faded, masked and pinned layers", () => {
  let current: Engine | null = null;

  afterEach(() => {
    current?.stop();
    current = null;
    document.body.replaceChildren();
    scrollTo(0, 0);
  });

  it.each([
    ["the backdrop of a closed menu (agilityportal.io)", "certain", ""],
    ["a curtain a script fades out", "review", "opacity: 0"],
  ])(
    "reads a scrolled opaque header under %s as %s",
    async (_, tier, inline) => {
      document.body.innerHTML = `<style>.shade { position: absolute; inset: 0; z-index: 50; background: rgba(0, 0, 0, 0.5); opacity: 0; visibility: hidden }</style>
      <div style="position: relative; height: 4000px; background: #fff; font: 16px/20px Arial">
        <header style="position: fixed; inset: 0 0 auto; z-index: 50; height: 70px; background: #0f1831"><a style="position: absolute; left: 40px; top: 10px; padding: 12px; background: #2ba84a; color: #fff" data-expect="contrast:${tier}">See demo</a></header>
        <div class="shade" style="${inline}"></div>
      </div>`;

      scrollTo(0, 2000);

      const engine = await audit("aa", [contrast]);

      current = engine;
      await engine.flushNow();
      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("keeps a fixed header's verdict when scrolling restyles it", async () => {
    document.body.innerHTML = `<section>
      <div style="background: rgb(19, 18, 17); font: 14px/20px sans-serif">
        <header id="bar" style="position: fixed; inset: 0 0 auto; z-index: 50; height: 56px; background: rgba(19, 18, 17, 0.92); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border-bottom: 1px solid transparent">
          <nav style="padding: 18px"><a style="color: rgba(255, 255, 255, 0.6)">Business</a> <a style="color: rgba(255, 255, 255, 0.6)">Pricing</a></nav>
        </header>
        <div style="height: 462px"></div>
        <div style="height: 660px; margin: 0 72px; border-radius: 28px; overflow: hidden; background: rgb(32, 31, 29)"><p style="margin: 40px; color: rgb(252, 252, 252)">Launch Bot</p></div>
        <div style="height: 2000px"></div>
      </div></section>`;

    const engine = await audit("aa", [contrast]);

    current = engine;
    await engine.flushNow();
    expect(mismatches(engine, "aa")).toStrictEqual([]);

    scrollTo(0, 600);

    const bar = document.querySelector<HTMLElement>("#bar");

    if (bar) {
      bar.dataset.scrolled = "";
      bar.style.borderBottomColor = "rgb(40, 40, 40)";
    }

    await vi.waitFor(
      async () => {
        await engine.flushNow();
        expect(mismatches(engine, "aa")).toStrictEqual([]);
      },
      { interval: 100, timeout: 4000 }
    );
  });

  it("laravel.com/cloud header links keep the verdict of the blocks under them at rest while the page scrolls, and a header that scrolls with a translated wrapper is not moved", async () => {
    document.body.innerHTML = `<section>
      <div style="position: relative; height: 1600px; background: rgb(252, 252, 253); font: 14px/20px sans-serif">
        ${BLOCK}
        <header style="${BAR}">
          <a href="#a" data-expect="contrast:certain" data-expect-webkit="contrast:review" style="color: rgb(40, 40, 46)">Platform</a>
          <a href="#b" style="margin-left: 200px; color: rgb(40, 40, 46)">Pricing</a>
        </header>
      </div>
      <div style="position: relative; height: 800px; transform: translate3d(0px, 0px, 0px); background: rgb(252, 252, 253); font: 14px/20px sans-serif">
        ${BLOCK}
        <header style="${BAR}">
          <a href="#c" data-expect="contrast:review" style="color: rgb(40, 40, 46)">Work</a>
          <a href="#d" style="margin-left: 200px; color: rgb(40, 40, 46)">About</a>
        </header>
      </div></section>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    for (const y of [0, 900, 0]) {
      scrollTo(0, y);

      await vi.waitFor(
        async () => {
          await replayed(engine);
          expect(mismatches(engine, "aa")).toStrictEqual([]);
        },
        { interval: 100, timeout: 4000 }
      );
    }
  });

  it.skipIf(!REPLAYS)(
    "leaves a failing fixed header link for review while the page was first seen scrolled, and fails it once the page is back at the top",
    async () => {
      document.body.innerHTML = `<section>
        <div style="position: relative; height: 1600px; background: rgb(252, 252, 253); font: 14px/20px sans-serif">
          ${BLOCK}
          <header style="${BAR}">
            <a id="platform" href="#a" style="color: rgb(40, 40, 46)">Platform</a>
            <a id="pricing" href="#b" style="margin-left: 200px; color: rgb(40, 40, 46)">Pricing</a>
          </header>
        </div></section>`;

      scrollTo(0, 900);

      const engine = await audit("aa", [contrast]);

      current = engine;
      await replayed(engine);

      expect(tiers(engine)).toStrictEqual(["platform:review"]);

      scrollTo(0, 0);

      await vi.waitFor(
        async () => {
          await replayed(engine);
          expect(tiers(engine)).toStrictEqual(["platform:certain"]);
        },
        { interval: 100, timeout: 4000 }
      );
    }
  );

  it.each<[string, { at: number; hero: string; look: string }]>([
    ["at the top", { at: 0, hero: "", look: "" }],
    [
      "scrolled over a moved hero",
      { at: 300, hero: "transform: translateY(1px)", look: "" },
    ],
    ["sticky", { at: 0, hero: "", look: "position: sticky" }],
  ])(
    "never judges a solid bar in a see-through wrapper over the page color alone, %s",
    async (_name, { at, hero, look }) => {
      document.body.innerHTML = `
        <style>body { margin: 0; }</style>
        <div style="height: 700px; margin-bottom: -700px; background: #222; ${hero}"></div>
        <div style="opacity: 0.6; height: 2700px; position: relative">
          <div style="position: fixed; top: 0; left: 0; width: 300px; background: #fff; ${look}">
            <p style="margin: 0; color: #444; font: 16px/24px Arial" data-expect="contrast:review">Read more</p>
          </div>
        </div>`;

      window.scrollTo(0, at);

      const engine = await audit("aa", [contrast]);

      current = engine;

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("looks past the background of a hidden box with visible text", async () => {
    document.body.innerHTML = `
      ${hiddenBox("#fff", "#222", "#eee", 'data-expect="contrast:certain"')}
      ${hiddenBox("#222", "#fff", "#999", "")}
      ${hiddenBox("#fff", "linear-gradient(#222, #222)", "#eee", 'data-expect="contrast:certain"')}
      <div style="height: 700px; background: #222"></div>
      <div style="position: fixed; bottom: 0; left: 0; width: 300px; visibility: hidden; background: #fff"><p style="visibility: visible; margin: 0; color: #eee; font: 16px/24px Arial" data-expect-webkit="contrast:review">Read more</p></div>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["body", "#eee", ""],
    ["body", "#444", "contrast:certain"],
    ["html", "#eee", ""],
    ["html", "#444", "contrast:certain"],
  ])(
    "reads the page color of a hidden %s under %s text",
    async (tag, ink, want) => {
      document.body.innerHTML = `
        <style>${tag} { visibility: hidden; background: #111; }</style>
        <p style="visibility: visible; color: ${ink}; font: 16px/24px Arial" data-expect="${want}">Read more</p>`;

      const engine = await audit("aa", [contrast]);

      current = engine;

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("counts only what a hidden box still paints", async () => {
    document.body.innerHTML = `
      <table><col style="background: #111"><tr><td style="visibility: hidden">${shown("#eee", "contrast:certain")}</td></tr></table>
      <table><col style="background: #111"><tr><td style="visibility: hidden">${shown("#444")}</td></tr></table>
      <div style="visibility: hidden; -webkit-backdrop-filter: invert(1); backdrop-filter: invert(1)">${shown("#444", "contrast:review")}</div>
      <div style="visibility: hidden; box-shadow: inset 0 80px 0 0 #111">${shown("#eee", "contrast:certain")}${shown("#444")}</div>
      <div style="visibility: hidden; background: color(display-p3 0 0.2 0)">${shown("#eee", "contrast:certain")}${shown("#444")}</div>
      <div style="background: linear-gradient(#222, #333)"><div style="visibility: hidden; background: linear-gradient(#fff, #eee)">${shown("#eee")}${shown("#444", "contrast:certain")}</div></div>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "a dark sibling",
      '<div style="position: absolute; inset: 0; background: #222"></div>',
      "",
    ],
    [
      "a light tile on a dark page",
      "<style>body { background: #222; }</style>",
      '<i style="visibility: visible; position: absolute; top: 0; left: 0; width: 20px; height: 20px; background: #fff"></i>',
    ],
  ])(
    "never takes a hidden scroller for the floor over %s",
    async (_name, under, tile) => {
      document.body.innerHTML = `
        <div style="position: relative">${under}
          <div style="visibility: hidden; position: relative; overflow: auto; height: 60px; background: #fff">${tile}
            <div style="position: relative">${shown("#444", "contrast:review")}</div>
            <div style="height: 300px"></div>
          </div>
        </div>`;

      const engine = await audit("aa", [contrast]);

      current = engine;

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("looks past a hidden box at the fixed bar under it", async () => {
    document.body.innerHTML = `
      <div style="position: fixed; top: 0; left: 0; width: 300px; height: 60px; background: #111"></div>
      <div style="position: absolute; top: 10px; left: 0; z-index: 1; visibility: hidden; background: #fff"><p style="visibility: visible; margin: 0; color: #eee; font: 16px/24px Arial" data-expect-webkit="contrast:review">Read more</p></div>
      <div style="height: 2000px"></div>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["opacity: 0.6", "background: #fff", "", "#666", ""],
    ["opacity: 0.6", "background: #fff", "", "#aaa", "contrast:certain"],
    ["filter: invert(1)", "background: #fff", "", "#666", ""],
    ["opacity: 0.6", "background: none", "background: #fff", "#666", ""],
    [
      "opacity: 0.6; background: #fff",
      "background: #111",
      "",
      "#444",
      "contrast:certain",
    ],
    ["opacity: 0.6", "background: none", "", "#666", "contrast:review"],
    [
      "opacity: 0.6",
      "background: #fff; opacity: 0.9",
      "",
      "#666",
      "contrast:review",
    ],
  ])(
    "keeps the effects of a wrapper (%s) off a modal dialog (%s) with a card (%s) and %s text",
    async (wrap, box, card, ink, want) => {
      document.body.innerHTML = `<div style="${wrap}"><dialog style="border: 0; ${box}"><div style="${card}"><p style="margin: 0; color: ${ink}; font: 16px/24px Arial" data-expect="${want}">Read more</p></div></dialog></div>`;

      document.querySelector("dialog")?.showModal();

      const engine = await audit("aa", [contrast]);

      current = engine;

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    ["solid white", "background: #fff", "", ""],
    ["see-through white", "background: rgba(255, 255, 255, 0.9)", "", "review"],
    ["faded", "background: #fff; opacity: 0.95", "", "review"],
    ["clear", "background: none", "", "review"],
    [
      "clear, on a solid page",
      "background: none",
      "background: #fff; min-height: 100vh",
      "review",
    ],
  ])(
    "keeps the opacity of a wrapper off the fields of a %s dialog",
    async (_name, box, page, want) => {
      const of = (rule: string): string =>
        want === "" ? "" : `${rule}:${want}`;

      document.body.innerHTML = `
        <style>input { background: none; } input::placeholder { color: #666; opacity: 1; }</style>
        <main style="${page}"><div style="opacity: 0.6"><dialog style="border: 0; ${box}">
          <input placeholder="Search" style="border: 0" data-expect="${of("placeholder-contrast")}">
          <input type="checkbox" style="appearance: none; width: 20px; height: 20px; border: 2px solid #777" data-expect="${of("non-text-contrast")}">
        </dialog></div></main>`;

      document.querySelector("dialog")?.showModal();

      const engine = await audit("aa", [placeholderContrast, nonTextContrast]);

      current = engine;

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    ["american-giant.com, waits at 1% to be scrolled to", 0.01, ""],
    ["a fade paused on its way at 10%", 0.1, "contrast:review"],
  ])(
    "judges text in a section whose fade is paused: %s",
    async (_name, from, want) => {
      document.body.innerHTML = `
        <style>@keyframes appear { from { opacity: ${from}; } to { opacity: 1; } }</style>
        <section style="background: #fff; animation: appear 0.3s forwards paused">
          <p style="color: #111" data-expect="${want}">Holiday gift guide</p>
        </section>`;

      const engine = await audit("aa", [contrast]);

      current = engine;

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    ["openelab.io, waits at 1% to be scrolled to", "0.01", "#555", ""],
    ["a dark placeholder at 10%", "0.1", "#555", "review"],
    ["a light placeholder at 10%", "0.1", "#999", "certain"],
    ["a dark placeholder dimmed to half", "0.5", "#555", "certain"],
  ])(
    "judges the placeholder of a field in a faint section: %s",
    async (_name, opacity, color, want) => {
      document.body.innerHTML = `
        <style>input::placeholder { color: ${color}; opacity: 1; }</style>
        <section style="padding: 20px; background: #fff"><div style="opacity: ${opacity}">
          <input placeholder="Enter email" style="border: 0; background: #fff" data-expect="${want === "" ? "" : `placeholder-contrast:${want}`}">
        </div></section>`;

      const engine = await audit("aa", [placeholderContrast]);

      current = engine;

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    ["rgba(0, 0, 0, 0.8)", "background: none", "#fff", "contrast:review"],
    ["rgba(0, 0, 0, 0.8)", "background: none", "#444", "contrast:review"],
    [
      "linear-gradient(#000, #222)",
      "background: none",
      "#fff",
      "contrast:review",
    ],
    ["#000; opacity: 0.8", "background: none", "#fff", "contrast:review"],
    ["none", "background: none", "#fefefe", "contrast:certain"],
    ["rgba(0, 0, 0, 0.1)", "background: rgba(255, 255, 255, 0.95)", "#666", ""],
    [
      "none; box-shadow: inset 0 0 0 100vmax rgba(0, 0, 0, 0.8)",
      "background: none",
      "#fff",
      "contrast:review",
    ],
    [
      "none; backdrop-filter: blur(16px)",
      "background: none",
      "#666",
      "contrast:review",
    ],
    ["#000", "background: rgba(255, 255, 255, 0.9)", "#666", "contrast:review"],
    ["#000", "background: #fff", "#666", ""],
    ["#000", "background: linear-gradient(#fff, #eee)", "#444", ""],
    [
      "#000",
      "background: linear-gradient(#fff, #eee)",
      "#999",
      "contrast:certain",
    ],
    [
      "#000",
      "background: linear-gradient(#fff, rgba(255, 255, 255, 0.5))",
      "#666",
      "contrast:review",
    ],
    [
      "none; border: 0 solid",
      "background: rgba(255, 255, 255, 0.9)",
      "#999",
      "contrast:certain",
    ],
  ])(
    "asks about text in a dialog when the backdrop %s shows through (%s), %s text",
    async (back, box, ink, want) => {
      document.body.innerHTML = `
        <style>dialog::backdrop { background: ${back}; }</style>
        <dialog style="border: 0; ${box}">${shown(ink, want)}<div style="background: #fff">${shown("#666")}</div></dialog>`;

      document.querySelector("dialog")?.showModal();

      const engine = await audit("aa", [contrast]);

      current = engine;

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("keeps the verdict of text that an opaque dialog cuts or scrolls, at any scroll offset", async () => {
    document.body.innerHTML = `
      <style>dialog::backdrop { background: rgba(0, 0, 0, 0.8); }</style>
      <dialog style="border: 0; width: 300px; height: 200px; overflow: auto; background: #fff">
        <p data-expect="" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #666">a.very.long.file.name.that.does.not.fit.in.the.dialog.pdf</p>
        <p data-expect="contrast:certain" style="color: #999">${"Every price is public. ".repeat(20)}</p>
        <p data-expect="" style="color: #666">${"Every price is public. ".repeat(20)}</p>
      </dialog>`;

    const dialog = document.querySelector("dialog");

    dialog?.showModal();

    const engine = await audit("aa", [contrast]);

    current = engine;

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    dialog?.scrollTo(0, 90);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["wrapper", "background: none", "opacity: 0.6"],
    ["dialog", "background: #fff; opacity: 0.9", ""],
  ])(
    "asks about an opaque card in a see-through %s over a backdrop",
    async (_name, box, wrap) => {
      document.body.innerHTML = `
      <style>dialog::backdrop { background: rgba(0, 0, 0, 0.8); }</style>
      <dialog style="border: 0; ${box}"><div style="${wrap}"><div style="background: #fff; padding: 24px">${shown("#222", "contrast:review")}</div></div></dialog>`;

      document.querySelector("dialog")?.showModal();

      const engine = await audit("aa", [contrast]);

      current = engine;

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("asks about a see-through popover over the backdrop of another dialog", async () => {
    document.body.innerHTML = `
      <style>dialog::backdrop { background: rgba(0, 0, 0, 0.8); } [popover] { border: 0; inset: auto 0 0 auto; }</style>
      <dialog style="border: 0; background: #fff">${shown("#666")}</dialog>
      <div popover="manual" style="background: rgba(0, 0, 0, 0.5)">${shown("#fff", "contrast:review")}</div>
      <div popover="manual" style="inset: auto auto 0 0; background: #fff">${shown("#666")}</div>`;

    document.querySelector("dialog")?.showModal();

    for (const toast of document.querySelectorAll<HTMLElement>("[popover]")) {
      toast.showPopover();
    }

    const engine = await audit("aa", [contrast]);

    current = engine;

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["in a see-through wrapper", "opacity: 0.6", ""],
    ["with a hidden background", "", "visibility: hidden"],
  ])(
    "waits for the resting place of a fixed bar %s on a scrolled page",
    async (_name, wrap, look) => {
      document.body.innerHTML = `<section>
        <div style="height: 1600px; transform: translateY(40px); background: rgb(230, 230, 230)"></div>
        <div style="${wrap}"><div style="position: fixed; left: 0; bottom: 0; width: 100%; padding: 20px; background: #fff; ${look}">${shown("#999", "contrast:review")}</div></div></section>`;

      scrollTo(0, 900);

      const engine = await audit("aa", [contrast]);

      current = engine;

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("fails text on a solid fixed bar on a scrolled page, whatever scrolling moved under the bar", async () => {
    document.body.innerHTML = `<section>
      <div style="height: 1600px; transform: translateY(40px); background: rgb(230, 230, 230)"></div>
      <div style="position: fixed; left: 0; bottom: 0; width: 100%; padding: 20px; background: #fff; font: 14px/20px sans-serif">
        <p style="margin: 0; color: #999" data-expect="contrast:certain">This site uses cookies</p>
        <p style="margin: 0; color: #888; opacity: 0.8" data-expect="contrast:certain">Show details</p>
      </div></section>`;

    scrollTo(0, 900);

    const engine = await audit("aa", [contrast]);

    current = engine;

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges text stuck to the bottom of the viewport where it rests", async () => {
    document.body.innerHTML = `<section>
      <div style="position: relative; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        ${band(innerHeight - 120)}
        <div style="height: 2000px"></div>
        <p data-expect="contrast:review" style="position: sticky; bottom: 0; margin: 0; color: rgb(255, 255, 255)">Resting on the dark band</p>
        <div style="height: 400px"></div>
      </div>
      <div style="position: relative; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        ${band(innerHeight - 400)}
        <div style="height: 2000px"></div>
        <p data-expect="contrast:certain" style="position: sticky; bottom: 0; margin: 0; color: rgb(222, 222, 222)">Resting on white below the band</p>
        <div style="height: 400px"></div>
      </div></section>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    for (const y of [0, 900, 0]) {
      scrollTo(0, y);

      await vi.waitFor(
        async () => {
          await engine.flushNow();
          expect(mismatches(engine, "aa")).toStrictEqual([]);
        },
        { interval: 100, timeout: 4000 }
      );
    }
  });

  it.each(CASES)("$name", async ({ html }) => {
    document.body.innerHTML = `<section>${html}</section>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    await vi.waitFor(
      async () => {
        await engine.flushNow();
        expect(mismatches(engine, "aa")).toStrictEqual([]);
      },
      { interval: 100, timeout: 4000 }
    );
  });
});
