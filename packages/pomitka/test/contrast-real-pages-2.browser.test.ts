import { afterEach, describe, expect, it, vi } from "vitest";

import { COVERED_REASON, MEDIA_REASON } from "../src/core/reasons";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const GLOW =
  "radial-gradient(circle, rgba(45, 115, 255, 0.18), rgba(0, 0, 0, 0) 62%)";

const still = (fill: string): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 120;
  canvas.height = 120;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = fill;
    paint.fillRect(0, 0, 120, 120);
  }

  return canvas.toDataURL("image/png");
};

const corner = (fill: string): string => `url("${still(fill)}")`;

type Card = { back: string; band?: string; ring: string; sunk: string };

const MENTHA_LIGHT: Card = {
  back: "rgb(249, 249, 249)",
  ring: "rgba(255, 255, 255, 0.8) 0 0 0 1px inset",
  sunk: "rgb(240, 240, 240)",
};

const MENTHA_DARK: Card = {
  back: "rgb(25, 25, 25)",
  ring: "rgba(255, 255, 255, 0.16) 0 0 0 1px inset",
  sunk: "rgb(17, 17, 17)",
};

const codeLines = (color: string, count: number): string =>
  Array.from(
    { length: count },
    (_, line) =>
      `<span style="color: ${color}">const row${line} = use(${line});</span>`
  ).join("\n");

const collapsed = (
  { back, band, ring, sunk }: Card,
  lines: string,
  verdict = ""
): string => `
  <style>
    .cb-card { position: relative; display: flex; flex-direction: column; overflow: hidden; contain: layout paint; border-radius: 6px; background: ${back}; }
    .cb-card::after { content: ""; pointer-events: none; position: absolute; inset: 0; border-radius: inherit; box-shadow: ${ring}; }
    .cb-card::before { content: ""; pointer-events: none; position: absolute; left: 0; right: 0; bottom: 0; height: 30px; background: ${band ?? "transparent"}; }
    .cb-view { min-height: 0; flex: 1; max-height: 288px; overflow-x: auto; overflow-y: hidden; }
    .cb-pre { position: relative; margin: 0; padding: 4px 12px 4px 44px; overflow-x: auto; overflow-y: hidden; font: 500 13px/28px monospace; white-space: pre; color: ${band === undefined ? "inherit" : "rgb(180, 180, 180)"}; }
  </style>
  <div style="display: flex; flex-direction: column; gap: 4px; width: 720px; padding: 4px; background: ${sunk}; font: 14px/20px sans-serif">
    <div class="cb-card"><div class="cb-view" id="cb-view" role="group"><pre class="cb-pre"${verdict === "" ? "" : ` data-expect="${verdict}"`}>${lines}</pre></div></div>
    <button type="button" aria-controls="cb-view" aria-expanded="false" style="all: unset; color: ${back === MENTHA_DARK.back ? "rgb(255, 255, 255)" : "rgb(17, 17, 17)"}">Show all lines</button>
  </div>
  <div style="position: relative; height: 900px; background: ${sunk}"><div style="position: absolute; inset: 0; background-image: radial-gradient(rgb(128, 128, 128) 1px, transparent 1px); background-size: 8px 8px"></div></div>`;

const bordered = (wash: string, rows: string): string => `
  <div style="width: 236px; padding: 1px; border-radius: 7px; background: rgb(255, 255, 255) linear-gradient(in oklab, rgb(204, 230, 255), rgb(235, 235, 235))">
    <div style="border-radius: 6px; ${wash}">
      <div style="position: relative; display: flex; flex-direction: column; justify-content: flex-end; height: 200px; padding: 8px; border-radius: 6px; background-image: linear-gradient(in oklab, rgb(235, 245, 255) 0%, rgba(0, 0, 0, 0) 50%); font: 500 14px/20px sans-serif">${rows}</div>
    </div>
  </div>`;

const pillOf = (id: string, color: string, fill = "fill"): string =>
  `<div class="pill ${fill}" style="color: ${color}"><span id="${id}">New</span></div>`;
const heroOf = (back: string, banner: string, pills: string): string => `
  <div style="position: relative; isolation: isolate; width: 800px; height: 120px; background: ${back}">
    <div style="position: absolute; inset: 0; z-index: 0"><canvas width="800" height="120" style="position: absolute; inset: 0; width: 800px; height: 120px"></canvas></div>
    <div style="position: relative; z-index: ${banner}; display: flex; gap: 16px; padding: 40px 200px">${pills}</div>
  </div>`;

const mixPill = (fill: string, color: string, mark = ""): string =>
  `<div class="mix ${fill}" style="color: ${color}"><b ${mark} style="position: relative">New</b></div>`;
const capPill = (inner: string): string =>
  `<div class="cap" style="color: rgb(160, 200, 255)">${inner}</div>`;

const CHIP_RING =
  "rgba(255, 255, 255, 0.145) 0 0 0 1px, rgba(0, 0, 0, 0.04) 0 4px 8px 0, rgb(0, 0, 0) 0 0 0 1px";
const chipOf = (id: string, style: string, text: string): string =>
  `<div style="display: flex; padding: 8px 12px; border-radius: 8px; width: fit-content; font: 13px/19.5px monospace; ${style}"><span id="${id}">${text}</span></div>`;
const stackOf = (chips: string): string =>
  `<div style="background: rgb(0, 0, 0); padding: 40px"><div style="display: flex; flex-direction: column; gap: 8px; width: 149px">${chips}</div></div>`;

const CASES: readonly { name: string; html: string }[] = [
  {
    html: `${bordered(
      "background: rgb(255, 255, 255)",
      `<p data-expect="contrast:certain" style="margin: 0; color: rgb(180, 180, 180)">Custom Rules</p><p style="margin: 0; color: rgb(23, 23, 23)">Bot Protection</p>`
    )}${bordered(
      "background: rgb(255, 255, 255); opacity: 0.9",
      `<p data-expect="contrast:review" style="margin: 0; color: rgb(23, 23, 23)">Custom Rules</p>`
    )}`,
    name: "vercel.com card with a gradient border: a wash that fades out over an opaque card hides the border gradient below",
  },
  {
    html: `
      <table style="border-collapse: collapse; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <colgroup><col><col style="background: rgb(238, 242, 255)"></colgroup>
        <tr>
          <th data-expect="contrast:review" style="padding: 12px">Starter</th>
          <th style="padding: 12px"><div style="display: inline-block; padding: 2px 8px; border-radius: 9999px; background: rgb(17, 24, 39); color: rgb(255, 255, 255)">Most popular</div></th>
        </tr>
      </table>`,
    name: "pricing table badge on its own fill in a highlighted column",
  },
  {
    html: `
      <style>
        @keyframes hp-ring { from { stroke-dashoffset: 1px; } to { stroke-dashoffset: 0px; } }
        .hp-ring { animation: hp-ring 6838ms cubic-bezier(0.37, 0, 0.63, 1) both; }
        .hp-ring.held { animation-play-state: paused; }
      </style>
      <ol style="margin: 0; padding: 40px; list-style: none; background: rgb(255, 255, 255); font: 22px/26px sans-serif">
        <li style="position: relative; width: 614px">
          <button type="button" style="all: unset; position: relative; display: block; width: 100%; overflow: hidden; padding: 20px 24px; box-sizing: border-box; border-radius: 22px; background: rgb(255, 255, 255)">
            <span style="display: block; color: rgb(36, 36, 36)">Stop chasing a time over email</span>
            <span data-expect="contrast:certain" style="display: block; color: rgb(170, 170, 170); font-size: 16px; line-height: 22px">Four people, three time zones</span>
          </button>
          <span aria-hidden="true" style="pointer-events: none; position: absolute; inset: 0; z-index: 1">
            <svg aria-hidden="true" style="position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible">
              <defs><clipPath id="hp-0"><rect height="103" width="311" x="307" y="-4"></rect></clipPath><clipPath id="hp-1"><rect height="103" width="311" x="-4" y="-4"></rect></clipPath></defs>
              <path class="hp-ring" clip-path="url(#hp-0)" d="M307 2H592A20 20 0 0 1 612 22V73A20 20 0 0 1 592 93H307" fill="none" pathLength="1" stroke="rgb(214, 214, 216)" stroke-dasharray="1 2" stroke-linecap="round" stroke-width="4"></path>
              <path class="hp-ring held" clip-path="url(#hp-1)" d="M307 2H22A20 20 0 0 0 2 22V73A20 20 0 0 0 22 93H307" fill="none" pathLength="1" stroke="rgb(214, 214, 216)" stroke-dasharray="1 2" stroke-linecap="round" stroke-width="4"></path>
            </svg>
          </span>
        </li>
      </ol>`,
    name: "cal.com story rows under a progress ring whose dashes run along the card edge",
  },
  {
    html: `
      <style>
        @keyframes hp-blink { 50% { visibility: hidden; } }
        .hp-blink { animation: hp-blink 1s steps(1) infinite; }
      </style>
      <ol style="margin: 0; padding: 40px; list-style: none; background: rgb(255, 255, 255); font: 22px/26px sans-serif">
        <li style="position: relative; width: 614px">
          <button type="button" style="all: unset; position: relative; display: block; width: 100%; overflow: hidden; padding: 20px 24px; box-sizing: border-box; border-radius: 22px; background: rgb(255, 255, 255)">
            <span data-expect="contrast:review" style="display: block; color: rgb(36, 36, 36)">Stop chasing a time over email</span>
            <span data-expect="contrast:review" style="display: block; color: rgb(170, 170, 170); font-size: 16px; line-height: 22px">Four people, three time zones</span>
          </button>
          <span aria-hidden="true" style="pointer-events: none; position: absolute; inset: 0; z-index: 1">
            <svg aria-hidden="true" style="position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible">
              <path class="hp-blink" d="M307 2H592A20 20 0 0 1 612 22V73A20 20 0 0 1 592 93H307" fill="none" stroke="rgb(214, 214, 216)" stroke-linecap="round" stroke-width="4"></path>
            </svg>
          </span>
        </li>
      </ol>`,
    name: "cal.com story rows under a ring that blinks through visibility",
  },
  {
    html: `
      <div style="background: rgb(26, 188, 156); padding: 8px; font: 35px Arial, sans-serif">
        <a href="#donate" data-expect="contrast:review" style="color: rgb(255, 255, 255); text-decoration: none; text-shadow: rgb(19, 140, 116) 0 0 4px">Donate</a>
      </div>
      <div style="background: rgb(26, 188, 156); padding: 8px; font: 35px Arial, sans-serif">
        <a href="#shop" style="color: rgb(255, 255, 255); text-decoration: none; text-shadow: rgb(0, 0, 0) 0 0 1px, rgb(0, 0, 0) 0 0 1px">Shop</a>
      </div>
      <div style="background: rgb(115, 115, 115); font: 16px sans-serif">
        <p style="margin: 0; color: rgb(0, 0, 0); text-shadow: white 0 0 3px">haloed</p>
      </div>`,
    name: "fsf.org Donate with a 4 px halo that reaches well under half its color beside the glyphs",
  },
  {
    html: `
      <div style="background: rgb(250, 249, 248); font: 12px sans-serif; text-align: center">
        <article style="position: relative; padding-top: 120px">
          <div style="pointer-events: none; position: absolute; left: 50%; top: 0; height: 320px; width: 672px; transform: translateX(-50%); border-radius: 9999px; background: ${GLOW}; filter: blur(64px)"></div>
          <div style="position: relative; height: 330px"></div>
          <div data-expect="contrast:review" style="position: relative; margin-top: 24px; color: rgb(113, 113, 122)">Apr 16, 2026</div>
          <div style="position: relative; margin-top: 260px; color: rgb(113, 113, 122)">Back to blog</div>
        </article>
      </div>`,
    name: "cosine.sh date below a blurred glow whose box ends above it",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255); font: 12px sans-serif">
        <div style="position: relative; overflow: hidden; height: 200px">
          <div style="position: absolute; inset: 0; background: rgb(147, 197, 253); filter: blur(64px)"></div>
        </div>
        <p data-expect="contrast:certain" style="position: relative; margin: 10px 0 0; color: rgb(119, 119, 119)">Clipped glow above</p>
      </div>`,
    name: "a blurred glow clipped by its parent never reaches text below the parent",
  },
  {
    html: `
      <div style="position: relative; isolation: isolate; background: rgb(255, 255, 255); padding: 40px; font: 12px sans-serif">
        <div style="position: absolute; z-index: -1; left: 0; top: 0; width: 400px; height: 120px; background: ${GLOW}; filter: blur(64px)"></div>
        <div style="margin-top: 140px; padding: 16px; background: rgb(255, 255, 255)">
          <p data-expect="contrast:certain" style="margin: 0; color: rgb(119, 119, 119)">Card under the glow layer</p>
        </div>
      </div>`,
    name: "a blurred glow behind an opaque card leaves the card text measured",
  },
  {
    html: `
      <style>
        .uscb-bg { position: relative; padding: 20px 48px; background: rgb(255, 255, 255); font: 16px sans-serif }
        .uscb-bg::before { content: ""; position: absolute; top: 0; left: 0; width: 100%; height: 100%; z-index: 1; background-color: rgb(231, 234, 237); background-image: url(""); }
        .uscb-fg { position: relative; z-index: 2 }
      </style>
      <div class="uscb-bg">
        <div class="uscb-fg">
          <h2 style="margin: 0; color: rgb(19, 19, 19); font-size: 30px">Need help with a survey?</h2>
          <p style="margin: 0; color: rgb(51, 51, 51)">Find answers to your questions about surveys.</p>
          <a href="#help" data-expect="contrast:certain" style="color: rgb(43, 116, 183)">Get Survey Help</a>
        </div>
      </div>
      <div style="padding: 20px; background: rgb(231, 234, 237) url(''); font: 16px sans-serif">
        <a href="#data" data-expect="contrast:certain" style="color: rgb(43, 116, 183)">Explore data</a>
      </div>`,
    name: "census.gov text over a pseudo-element whose background image is an empty url",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255); font: 20px sans-serif">
        <div class="hr-acc_item" role="button" tabindex="0" aria-expanded="false">
          <p class="hr-acc_h-inactive" data-expect="contrast:certain" style="margin: 0; color: rgb(138, 136, 133); cursor: pointer">Meetings protection</p>
          <div class="hr-acc_panel" style="height: 0; overflow: hidden"><p class="hr-acc_blurb-text">Detect synthetic voices and faces in real time.</p></div>
        </div>
        <div class="hr-acc_item" role="button" tabindex="0" aria-expanded="false" aria-disabled="true">
          <p class="hr-acc_h-inactive" style="margin: 0; color: rgb(138, 136, 133)">KYC + account onboarding</p>
        </div>
        <ul style="margin: 0; padding: 0; list-style: none">
          <li class="page-inactive" data-expect="contrast:review" style="color: rgb(138, 136, 133)">Next</li>
        </ul>
      </div>`,
    name: "resemble.ai collapsed accordion header with an inactive class inside an operable button",
  },
  {
    html: `
      <div style="position: relative; overflow-x: clip; min-height: 600px; background: rgb(255, 255, 255)">
        <div style="pointer-events: none; position: absolute; inset: 0"><canvas style="position: fixed; inset: 0; width: 100%; height: 100%"></canvas></div>
        <div style="position: relative; background: rgb(255, 255, 255); padding: 40px 24px; font: 16px sans-serif">
        <section style="display: flex; flex-direction: column; gap: 16px">
          <p style="margin: 0; color: rgb(24, 24, 27); font: 700 11px monospace">Latest Blocks</p>
          <div style="border-bottom: 1px solid rgb(228, 228, 231); background: oklab(0.999994 0.0000455677 0.0000200868 / 0.8); backdrop-filter: blur(8px)">
            <div style="display: grid; grid-template-columns: 120px 48px 1fr; gap: 16px; padding: 8px 24px; color: rgb(159, 159, 169); font: 10px monospace; text-transform: uppercase">
              <span data-expect="contrast:certain">Height</span><span data-expect="contrast:certain">Txs</span><span data-expect="contrast:certain">Gas</span>
            </div>
            <div style="padding: 10px 24px; color: rgb(24, 24, 27); font: 12.5px monospace">102,575,953</div>
          </div>
          <div style="background: oklab(0.999994 0.0000455677 0.0000200868 / 0.8); backdrop-filter: blur(8px)">
            <div style="padding: 8px 24px; color: rgb(113, 113, 122); font: 16px sans-serif">Block time</div>
          </div>
        </section>
        </div>
      </div>`,
    name: "docs.avax.network header row on an 80% white fill under a backdrop blur, failing on any backdrop",
  },
  {
    html: `
      <div style="position: relative; min-height: 400px; font: 16px sans-serif">
        <canvas style="position: absolute; inset: 0; width: 100%; height: 100%"></canvas>
        <div style="position: relative; margin: 40px; background: rgba(255, 255, 255, 0.3); backdrop-filter: blur(8px)">
          <div data-expect="contrast:review" style="padding: 8px 24px; color: rgb(221, 221, 221)">Pending</div>
          <div data-expect="contrast:certain" style="padding: 8px 24px; color: rgb(180, 180, 180)">Height</div>
        </div>
      </div>`,
    name: "a translucent blurred bar over a canvas keeps text that clears a dark backdrop in review",
  },
  {
    html: `
      <style>
        .mw-body a.external { color: rgb(51, 102, 187); background-image: linear-gradient(transparent, transparent), url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12'%3E%3Cpath fill='%23fff' stroke='%2336c' d='M1.5 4.518h5.982V10.5H1.5z'/%3E%3Cpath fill='%2336c' d='M5.765 1H11v5.39L9.427 7.937l-1.31-1.31L5.393 9.35l-2.69-2.688 2.81-2.808L4.2 2.544z'/%3E%3C/svg%3E"); background-position: center right; background-repeat: no-repeat; padding-right: 13px; }
      </style>
      <div class="mw-body" style="background: rgb(255, 255, 255); font: 14px sans-serif">
        <ul><li><a class="external text" href="#pr808">TDE/tdebase#808</a></li></ul>
      </div>`,
    name: "wiki.trinitydesktop.org external link icon that sits in the link's right padding",
  },
  {
    html: `
      <div class="navbar_component" style="position: fixed; top: 0; left: 0; right: 0; z-index: 1000; font: 14px sans-serif">
        <div class="navbar_announcement-banner">
          <section style="background: rgb(223, 31, 94)">
            <a class="ann-banner_component" href="#boomi" style="display: block; padding: 8px 16px; background: rgb(255, 36, 182); text-decoration: none">
              <div class="ann-banner_text" data-expect="contrast:certain" style="color: rgb(255, 255, 255)">Elementary is joining Boomi</div>
            </a>
          </section>
        </div>
        <div style="height: 64px; background: rgb(255, 255, 255)"></div>
      </div>
      <div class="iubenda-cs-banner" style="position: fixed; inset: 0; z-index: 99999998; pointer-events: none; display: flex; align-items: flex-end">
        <div class="iubenda-cs-container" style="position: relative; width: 280px; margin: 16px; pointer-events: auto">
          <div style="padding: 16px; border-radius: 8px; background: rgb(255, 255, 255); box-shadow: rgba(0, 0, 0, 0.1) 0 4px 16px; color: rgb(51, 51, 51); font: 14px sans-serif">We use cookies to improve your experience.</div>
        </div>
      </div>
      <div style="height: 3000px; background: rgb(249, 247, 247)"></div>`,
    name: "elementary-data.com fixed announcement bar beside a fixed bottom-left cookie card that can never reach it",
  },
  {
    html: `
      <div style="position: fixed; top: 0; left: 0; right: 0; z-index: 1000; font: 14px sans-serif">
        <a href="#boomi" style="display: block; padding: 8px 16px; background: rgb(255, 36, 182); text-decoration: none">
          <div data-expect="contrast:review" style="color: rgb(255, 255, 255)">Elementary is joining Boomi</div>
        </a>
      </div>
      <div class="iubenda-cs-banner iubenda-cs-top" style="position: fixed; inset: 0; z-index: 99999998; pointer-events: none">
        <div style="position: relative; width: 280px; margin: 4px 16px; pointer-events: auto">
          <div style="padding: 16px; border-radius: 8px; background: rgba(255, 255, 255, 0.9); color: rgb(51, 51, 51); font: 14px sans-serif">We use cookies to improve your experience.</div>
        </div>
      </div>
      <div style="height: 3000px; background: rgb(249, 247, 247)"></div>`,
    name: "a fixed top cookie card over a fixed announcement bar stays cover",
  },
  {
    html: `
      <div style="padding: 40px 16px; background: rgb(0, 5, 20); color: rgb(255, 255, 255); font: 700 32px sans-serif">
        <div style="position: relative">
          <h2 style="margin: 0; width: 360px">Real breaches. Real companies.</h2>
          <div class="home-breaches__ellipse" style="position: absolute; z-index: -1; left: 240px; top: 30px; width: 300px; height: 300px; border-radius: 50%; background-image: linear-gradient(rgba(173, 0, 0, 0.25) 20.28%, rgba(0, 26, 109, 0.25)); filter: blur(50px)"></div>
        </div>
        <div style="position: relative; margin-top: 200px">
          <div style="position: absolute; left: 100px; top: 0">
            <div class="home-product-tag__bg-ellipse" style="display: inline-block; width: 65px; height: 36px; background: rgb(41, 90, 190); filter: blur(39px)"></div><div class="home-product-tag__bg-ellipse is--teal" style="display: inline-block; width: 65px; height: 36px; background: rgb(0, 190, 170); filter: blur(39px)"></div>
          </div>
          <h2 style="position: relative; margin: 0; padding-top: 60px">The Credential Security Platform</h2>
        </div>
      </div>`,
    name: "gitguardian.com headings beside blurred glows whose colors stay known",
  },
  {
    html: `
      <div style="display: grid; row-gap: 40px; width: 320px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <div style="position: relative; display: flex; flex-direction: column">
          <p data-expect="contrast:certain" style="margin: 0; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; color: rgb(153, 153, 153)">Together with a research lab we tested how coding agents read documentation, which pages they open first, where they give up, and what they need to finish a task without help from a person. We then rewrote the pages that failed most often and measured again, page by page, until every agent finished.</p>
        </div>
        <div style="position: relative; display: flex; flex-direction: column">
          <div style="position: relative; height: 180px; overflow: hidden">
            <img alt="" src="${still("rgb(20, 20, 20)")}" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover">
          </div>
        </div>
      </div>`,
    name: "mintlify.com blog excerpt whose clamped lines run under the next card's image",
  },
  {
    html: `
      <div style="display: grid; row-gap: 40px; width: 320px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <div style="position: relative; display: flex; flex-direction: column">
          <p data-expect="contrast:certain" style="margin: 0; overflow: clip; height: 40px; color: rgb(153, 153, 153)">Together with a research lab we tested how coding agents read documentation, which pages they open first, where they give up, and what they need to finish a task without help from a person. We then rewrote the pages that failed most often and measured again, page by page, until every agent finished.</p>
        </div>
        <div style="position: relative; display: flex; flex-direction: column">
          <div style="position: relative; height: 180px; overflow: hidden">
            <img alt="" src="${still("rgb(20, 20, 20)")}" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover">
          </div>
        </div>
      </div>`,
    name: "an excerpt cut by overflow clip whose hidden lines run under the next card's image",
  },
  {
    html: `
      <div style="position: relative; width: 320px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <p data-expect="contrast:review" style="margin: 0; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; color: rgb(153, 153, 153)">Together with a research lab we tested how coding agents read documentation, which pages they open first, where they give up, and what they need to finish a task without help from a person. We then rewrote the pages that failed most often and measured again, page by page, until every agent finished.</p>
        <img alt="" src="${still("rgb(20, 20, 20)")}" style="position: absolute; left: 0; top: 24px; width: 120px; height: 30px">
      </div>`,
    name: "a clamped excerpt whose shown second line sits under another box stays cover",
  },
  {
    html: `
      <div style="position: relative; width: 400px; height: 400px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <span data-expect="contrast:certain" style="position: absolute; left: 250px; top: 340px; color: rgb(153, 153, 153)">November 21, 2026</span>
        <span data-expect="contrast:certain" style="position: absolute; left: 60px; top: 92px; color: rgb(153, 153, 153)">On the line</span>
        <svg aria-hidden="true" viewBox="0 0 400 400" fill="none" style="position: absolute; inset: 0; width: 400px; height: 400px; pointer-events: none">
          <g style="color: rgba(0, 0, 0, 0.05)">
            <path d="M 0 400 Q 0 0 400 0" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"></path>
            <path d="M 0 380 Q 20 20 380 0" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"></path>
          </g>
        </svg>
      </div>`,
    name: "mintlify.com card text inside the box of a decorative curve whose stroke runs far away",
  },
  {
    html: `
      <div style="position: relative; width: 400px; height: 200px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <span data-expect="contrast:certain" style="position: absolute; left: 20px; top: 40px; color: rgb(153, 153, 153)">Faint line across</span>
        <span data-expect="contrast:review" style="position: absolute; left: 220px; top: 40px; color: rgb(118, 118, 118)">Dark line across</span>
        <span data-expect="contrast:review" style="position: absolute; left: 220px; top: 140px; color: rgb(130, 130, 130)">Black line across</span>
        <svg aria-hidden="true" viewBox="0 0 400 200" fill="none" style="position: absolute; inset: 0; width: 400px; height: 200px; pointer-events: none">
          <path d="M 0 50 L 400 50" stroke="rgba(0, 0, 0, 0.05)" stroke-width="1"></path>
          <path d="M 200 150 L 400 150" stroke="rgb(0, 0, 0)" stroke-width="1"></path>
        </svg>
      </div>`,
    name: "mintlify.com text crossed by a faint decorative stroke is judged with the stroke on and off",
  },
  {
    html: `
      <div style="position: relative; width: 400px; height: 200px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <span data-expect="contrast:certain" style="position: absolute; left: 20px; top: 40px; color: rgb(130, 130, 130)">Outside the band</span>
        <span data-expect="contrast:review" style="position: absolute; left: 20px; top: 140px; color: rgb(130, 130, 130)">Inside the band</span>
        <svg aria-hidden="true" viewBox="0 0 400 200" fill="none" style="position: absolute; inset: 0; width: 400px; height: 200px; pointer-events: none">
          <defs>
            <mask id="sweep-band">
              <rect x="0" y="0" width="400" height="200" fill="#000"></rect>
              <rect x="0" y="120" width="400" height="80" fill="#fff"></rect>
            </mask>
          </defs>
          <g mask="url(#sweep-band)">
            <path d="M 0 50 L 400 50" stroke="rgb(0, 0, 0)" stroke-width="1.15"></path>
            <path d="M 0 150 L 400 150" stroke="rgb(0, 0, 0)" stroke-width="1.15"></path>
          </g>
        </svg>
      </div>`,
    name: "mintlify.com text under a dark stroke that a mask hides outside its band",
  },
  {
    html: collapsed(MENTHA_LIGHT, codeLines("rgb(74, 74, 74)", 30)),
    name: "mintlify.design collapsed code block, light, lines below the cut sit on the card, not on the inset ring at its edge",
  },
  {
    html: collapsed(MENTHA_DARK, codeLines("rgb(180, 180, 180)", 30)),
    name: "mintlify.design collapsed code block, dark, lines below the cut sit on the card, not on the inset ring at its edge",
  },
  {
    html: collapsed(
      MENTHA_LIGHT,
      `${codeLines("rgb(74, 74, 74)", 12)}\n<span data-expect="contrast:certain" style="color: rgb(170, 170, 170)">hidden faint line</span>`
    ),
    name: "mintlify.design collapsed code block keeps judging a faint line below the cut against the card",
  },
  {
    html: collapsed(
      { ...MENTHA_DARK, band: "rgb(255, 255, 255)" },
      `${codeLines("rgb(180, 180, 180)", 9)}\n<span data-expect="contrast:certain">last line on the band</span>\n${codeLines("rgb(180, 180, 180)", 20)}`
    ),
    name: "mintlify.design collapsed code block, trap: a line still in view stays judged on a band its card paints at the edge",
  },
  {
    html: collapsed(
      { ...MENTHA_DARK, band: "rgb(255, 255, 255)" },
      Array.from(
        { length: 30 },
        (_, line) => `const row${line} = use(${line});`
      ).join("\n"),
      "contrast:review"
    ),
    name: "mintlify.design collapsed code block, trap: plain code in one text node across the cut stays judged on the band",
  },
];

describe("contrast on more rows taken from real pages", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(CASES)("$name", async ({ html }) => {
    document.body.innerHTML = `<section>${html}</section>`;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("mintlify.design collapsed code block scrolled by a script keeps the lines above the cut on the card", async () => {
    document.body.innerHTML = `<section>${collapsed(MENTHA_DARK, codeLines("rgb(180, 180, 180)", 30))}</section>`;
    document.querySelector("#cb-view")?.scrollTo(0, 140);
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("docs.unsloth.ai link under a flat translucent image reports the colors seen through it", async () => {
    const veil =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==";

    document.body.innerHTML = `<section>
      <style>
        .lid { position: relative; display: grid; width: 245px; height: 56px; }
        .lid::before { content: ""; position: relative; z-index: 10; grid-area: 1 / 1; background: url("${veil}") 0 0 / cover; }
        .lid > div { position: relative; grid-area: 1 / 1; padding: 16px 40px; background: rgb(255, 255, 255); }
        .lid a { position: relative; z-index: 5; color: rgb(85, 180, 140); font: 16px / 24px sans-serif; }
      </style>
      <div style="background: rgb(255, 255, 255); padding: 8px"><div class="lid"><div><a id="win" href="#win">Windows</a></div></div></div>
    </section>`;

    engine = await audit("aa", [contrast]);

    const running = engine;

    await vi.waitFor(
      async () => {
        expect(running.loading()).toBe(false);
        await running.flushNow();
        expect(running.loading()).toBe(false);
      },
      { interval: 50, timeout: 6000 }
    );

    const [issue] = [...engine.issues.values()];

    expect([issue?.tier, issue?.data?.ratio, issue?.data?.bg]).toStrictEqual([
      "certain",
      1.55,
      "rgb(255 255 128)",
    ]);
  });

  it("mintlify.com testimonial text over a photo card names the photo, not cover, unless a plain panel also blocks it", async () => {
    document.body.innerHTML = `<section>
      <div style="position: relative; width: 480px; height: 360px; background: rgb(250, 248, 245); font: 14px/20px sans-serif">
        <button type="button" style="all: unset; display: inline-block; width: 100%; height: 100%">
          <img alt="" src="${still("rgb(90, 90, 90)")}" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover">
          <div style="position: absolute; inset: 0; background-image: linear-gradient(to top, rgba(0, 0, 0, 0.9), rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0))"></div>
          <div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 24px">
            <p id="quote" style="margin: 0; color: rgb(255, 255, 255)">Matt Palmer</p>
          </div>
        </button>
        <span style="pointer-events: none; position: absolute; inset: 0; z-index: 10; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.1)"></span>
      </div>
      <div style="position: relative; width: 480px; height: 60px; background: rgb(250, 248, 245); font: 14px/20px sans-serif">
        <p id="boxed" style="margin: 0; padding: 20px 0 0; color: rgb(255, 255, 255)">Photo over the text</p>
        <img alt="" src="${still("rgb(20, 20, 20)")}" style="position: absolute; left: 0; top: 16px; width: 60px; height: 30px">
      </div>
      <div style="position: relative; width: 480px; height: 60px; background: rgb(30, 30, 30); font: 14px/20px sans-serif">
        <img alt="" src="${still("rgb(90, 90, 90)")}" style="position: absolute; left: 0; top: 0; width: 80px; height: 60px">
        <div style="position: absolute; left: 80px; top: 0; width: 80px; height: 60px; background: rgb(200, 200, 200)"></div>
        <p id="split" style="position: relative; margin: 0; padding: 20px 0 0; color: rgb(255, 255, 255)">A photo and a pale panel under the text</p>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()]
        .map((issue) => `${issue.el.id}:${issue.tier}:${issue.reason ?? ""}`)
        .toSorted()
    ).toStrictEqual([
      `boxed:review:${COVERED_REASON}`,
      `quote:review:${MEDIA_REASON}`,
      `split:review:${COVERED_REASON}`,
    ]);
  });

  it("a translucent svg fill over passing text is judged like a div veil", async () => {
    document.body.innerHTML = `<section>
      <div style="position: relative; width: 300px; height: 60px; background: rgb(255, 255, 255); font: 16px sans-serif">
        <p id="svg-veil" style="margin: 0; color: rgb(0, 0, 0)">Under an svg veil</p>
        <svg aria-hidden="true" width="300" height="60" style="position: absolute; inset: 0; pointer-events: none"><rect width="300" height="60" fill="rgba(255, 255, 255, 0.5)"></rect></svg>
      </div>
      <div style="position: relative; width: 300px; height: 60px; background: rgb(255, 255, 255); font: 16px sans-serif">
        <p id="div-veil" style="margin: 0; color: rgb(0, 0, 0)">Under a div veil</p>
        <div style="position: absolute; inset: 0; background: rgba(255, 255, 255, 0.5)"></div>
      </div>
      <div style="position: relative; width: 300px; height: 60px; background: rgb(255, 255, 255); font: 16px sans-serif">
        <p id="faint-veil" style="margin: 0; color: rgb(0, 0, 0)">Under a faint svg veil</p>
        <svg aria-hidden="true" width="300" height="60" style="position: absolute; inset: 0; pointer-events: none"><rect width="300" height="60" fill="rgba(255, 255, 255, 0.05)"></rect></svg>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()]
        .map((issue) => `${issue.el.id}:${issue.tier}`)
        .toSorted()
    ).toStrictEqual(["div-veil:review", "svg-veil:review"]);
  });

  it("text crossed by an animated faint stroke stays review", async () => {
    document.body.innerHTML = `<section>
      <div style="position: relative; width: 400px; height: 100px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <span id="still" style="position: absolute; left: 20px; top: 40px; color: rgb(153, 153, 153)">Faint line across</span>
        <svg aria-hidden="true" viewBox="0 0 400 100" fill="none" style="position: absolute; inset: 0; width: 400px; height: 100px; pointer-events: none">
          <path id="drawn" d="M 0 50 L 400 50" stroke="rgba(0, 0, 0, 0.05)" stroke-width="1"></path>
        </svg>
      </div>
    </section>`;

    document
      .querySelector("#drawn")
      ?.animate(
        [{ stroke: "rgba(0, 0, 0, 0.05)" }, { stroke: "rgb(0, 0, 0)" }],
        {
          duration: 60_000,
        }
      );

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()].map((issue) => `${issue.el.id}:${issue.tier}`)
    ).toStrictEqual(["still:review"]);
  });

  it("a dot subpath between long strokes still counts as ink", async () => {
    document.body.innerHTML = `<section>
      <div style="position: relative; width: 400px; height: 320px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <span id="dotted" style="position: absolute; left: 90px; top: 140px; color: rgb(130, 130, 130)">Dot on it</span>
        <svg aria-hidden="true" viewBox="0 0 400 320" fill="none" style="position: absolute; inset: 0; width: 400px; height: 320px; pointer-events: none">
          <path d="M 0 2 L 400 2 M 100 150 h .01 M 0 318 L 400 318" stroke="rgb(0, 0, 0)" stroke-width="12" stroke-linecap="round"></path>
        </svg>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()].map((issue) => `${issue.el.id}:${issue.tier}`)
    ).toStrictEqual(["dotted:review"]);
  });

  it("a mask in alpha mode shows what its black rect would hide", async () => {
    document.body.innerHTML = `<section>
      <div style="position: relative; width: 400px; height: 200px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <span id="alpha" style="position: absolute; left: 20px; top: 40px; color: rgb(130, 130, 130)">Alpha mask</span>
        <span id="luma" style="position: absolute; left: 20px; top: 140px; color: rgb(130, 130, 130)">Luminance mask</span>
        <svg aria-hidden="true" viewBox="0 0 400 200" fill="none" style="position: absolute; inset: 0; width: 400px; height: 200px; pointer-events: none">
          <defs><mask id="all-black"><rect x="0" y="0" width="400" height="200" fill="#000"></rect></mask></defs>
          <g mask="url(#all-black)" style="mask-mode: alpha"><path d="M 0 50 L 400 50" stroke="rgb(0, 0, 0)" stroke-width="2"></path></g>
          <g mask="url(#all-black)"><path d="M 0 150 L 400 150" stroke="rgb(0, 0, 0)" stroke-width="2"></path></g>
        </svg>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()]
        .map((issue) => `${issue.el.id}:${issue.tier}`)
        .toSorted()
    ).toStrictEqual(["alpha:review", "luma:certain"]);
  });

  it.each([0, 380])(
    "text in a hidden scroll box keeps one verdict at scrollLeft %i",
    async (scroll) => {
      document.body.innerHTML = `<section>
        <div id="box" style="position: relative; width: 200px; overflow: hidden; white-space: nowrap; font: 16px/24px sans-serif">
          <div style="position: relative; width: 600px; height: 24px; background: linear-gradient(to right, rgb(255, 255, 255) 300px, rgb(17, 17, 17) 300px)">
            <p id="wide" style="position: relative; margin: 0; width: 600px; color: rgb(136, 136, 136)">${"Wide line of text that runs on. ".repeat(3)}</p>
          </div>
        </div>
      </section>`;

      const box = document.querySelector("#box");

      if (box !== null) {
        box.scrollLeft = scroll;
      }

      engine = await audit("aa", [contrast]);

      expect(
        [...engine.issues.values()]
          .filter((issue) => issue.el.id === "wide")
          .map((issue) => issue.tier)
      ).toStrictEqual(["review"]);
    }
  );

  it.each([0, 160])(
    "reshaped.so sidebar items under a fixed header fade keep their verdicts at inner scrollTop %i",
    async (scroll) => {
      document.body.innerHTML = `<section>
        <style>
          .rs-side { position: fixed; top: 60px; left: 16px; width: 248px; height: 400px; overflow: hidden; font: 700 14px/20px sans-serif; background: rgb(255, 255, 255); }
          .rs-side::before { content: ""; position: fixed; top: 0; width: 248px; height: 140px; z-index: 9; background: rgb(255, 255, 255); }
          .rs-side::after { content: ""; position: fixed; top: 140px; width: 248px; height: 40px; z-index: 9; background: linear-gradient(rgb(255, 255, 255), rgba(0, 0, 0, 0)); }
          .rs-scroll { position: relative; height: 100%; overflow-y: auto; }
          .rs-menu { position: relative; display: flex; flex-direction: column; gap: 20px; padding: 104px 8px 1200px; }
        </style>
        <div class="rs-side"><div class="rs-scroll" id="rs-scroll"><div class="rs-menu">
          <div data-expect="contrast:review" style="color: rgb(31, 31, 31)">Getting Started</div>
          <div style="color: rgb(31, 31, 31)">Overview</div>
          <div style="color: rgb(97, 97, 97)">Our principles</div>
          <div data-expect="contrast:certain" style="color: rgb(170, 170, 170)">Integrations</div>
          <div style="color: rgb(31, 31, 31)">Releases</div>
        </div></div></div>
      </section>`;

      document.querySelector("#rs-scroll")?.scrollTo(0, scroll);
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([0, 100, 250])(
    "sidebar items in a zoomed panel under a fixed header fade stay review at inner scrollTop %i, where scroll offsets and page rects use different units",
    async (scroll) => {
      document.body.innerHTML = `<section>
        <style>
          .zm-side { position: fixed; top: 60px; left: 16px; width: 248px; height: 400px; overflow: hidden; font: 700 14px/20px sans-serif; background: rgb(255, 255, 255); zoom: 1.25; }
          .zm-side::before { content: ""; position: fixed; top: 0; left: 16px; width: 248px; height: 140px; z-index: 9; background: rgb(255, 255, 255); }
          .zm-side::after { content: ""; position: fixed; top: 140px; left: 16px; width: 248px; height: 40px; z-index: 9; background: linear-gradient(rgb(255, 255, 255), rgba(0, 0, 0, 0)); }
          .zm-scroll { position: relative; height: 100%; overflow-y: auto; }
          .zm-menu { display: flex; flex-direction: column; gap: 20px; padding: 24px 8px 1200px; }
        </style>
        <div class="zm-side"><div class="zm-scroll" id="zm-scroll"><div class="zm-menu">
          <div data-expect="contrast:review" style="color: rgb(31, 31, 31)">Getting Started</div>
          <div data-expect="contrast:review" style="color: rgb(170, 170, 170)">Integrations</div>
          <div data-expect="contrast:review" style="color: rgb(31, 31, 31)">Releases</div>
        </div></div></div>
      </section>`;

      document.querySelector("#zm-scroll")?.scrollTo(0, scroll);
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([0, 80.5, 160])(
    "a label that escapes an inner scroller keeps its verdict under a fixed header at scrollTop %f",
    async (scroll) => {
      document.body.innerHTML = `<section>
        <style>
          .es-side { position: fixed; top: 60px; left: 16px; width: 248px; height: 400px; overflow: hidden; font: 700 14px/20px sans-serif; background: rgb(255, 255, 255); }
          .es-side::before { content: ""; position: fixed; top: 0; width: 248px; height: 140px; z-index: 9; background: rgb(255, 255, 255); }
          .es-scroll { height: 100%; overflow-y: auto; }
        </style>
        <div class="es-side"><div class="es-scroll" id="es-scroll">
          <div style="height: 1600px"></div>
          <div data-expect="contrast:review" style="position: absolute; top: 20px; left: 8px; color: rgb(170, 170, 170)">Escaped label</div>
        </div></div>
      </section>`;

      document.querySelector("#es-scroll")?.scrollTo(0, scroll);
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([0, 200])(
    "rows hidden below a fixed panel's scroll box at rest stay clear of a bar under the panel at scrollTop %i",
    async (scroll) => {
      document.body.innerHTML = `<section>
        <style>
          .bar-side { position: fixed; top: 0; left: 0; width: 248px; height: 300px; overflow-y: auto; background: rgb(255, 255, 255); font: 14px/20px sans-serif; }
          .bar-side::after { content: ""; position: fixed; top: 300px; left: 0; width: 248px; height: 80px; z-index: 9; background: rgba(255, 255, 255, 0.85); }
        </style>
        <div class="bar-side" id="bar-side"><div style="padding: 0 8px 600px">
          ${Array.from({ length: 18 }, (_, row) => `<div style="color: rgb(110, 110, 110)">Row ${row}</div>`).join("")}
        </div></div>
      </section>`;

      document.querySelector("#bar-side")?.scrollTo(0, scroll);
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([0, 120])(
    "clipped sidebar labels stay clear of a fixed veil their hidden overflow reaches at scrollTop %i",
    async (scroll) => {
      document.body.innerHTML = `<section>
        <style>
          .cl-side { position: fixed; top: 0; left: 0; width: 248px; height: 300px; background: rgb(255, 255, 255); font: 14px/20px sans-serif; }
          .cl-side::after { content: ""; position: fixed; top: 0; left: 200px; width: 48px; height: 300px; z-index: 9; background: rgba(255, 255, 255, 0.75); }
          .cl-scroll { height: 100%; overflow-y: auto; }
          .cl-row { display: flex; padding: 0 8px; }
          .cl-label { width: 150px; overflow: hidden; white-space: nowrap; color: rgb(90, 90, 90); }
        </style>
        <div class="cl-side"><div class="cl-scroll" id="cl-scroll"><div style="padding-bottom: 900px">
          <div class="cl-row"><div class="cl-label">Integrations and connected workspace apps</div></div>
          <div class="cl-row"><div class="cl-label" style="text-overflow: ellipsis">Integrations and connected workspace apps</div></div>
        </div></div></div>
      </section>`;

      document.querySelector("#cl-scroll")?.scrollTo(0, scroll);
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("lilypond.org text off two no-repeat corner images that an absolute body hands to the canvas", async () => {
    document.body.innerHTML = `<section><style>html { background: none; } body { position: absolute; top: 0; left: 100px; width: 280px; margin: 0; background-color: rgb(245, 252, 242); background-image: ${corner("rgb(120, 140, 120)")}, ${corner("rgb(60, 80, 60)")}; background-position: 100% 0%, 0% 0%; background-repeat: no-repeat, no-repeat; }</style>
      <p style="margin: 40px 0 0 30px; font: 16px sans-serif"><a href="#gnu" style="color: rgb(12, 81, 171)">GNU</a></p>
      <p style="margin: 300px 0 0 30px; font: 16px sans-serif"><a href="#de" style="color: rgb(12, 81, 171)">Deutsch</a></p>
    </section>`;

    try {
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    } finally {
      document.body.replaceChildren();
    }
  });

  it("vercel.com pill whose fill screens over an empty banner is judged on that fill, not on the canvas below", async () => {
    document.body.innerHTML = `<section>
      <style>
        .pill { position: relative; display: inline-flex; border-radius: 33554400px; padding: 2px 10px; font: 500 12px/24px sans-serif; }
        .pill > span { position: relative; }
        .pill.fill::before { content: ""; position: absolute; inset: 0; border-radius: inherit; background: rgb(10, 40, 80); mix-blend-mode: screen; }
        .pill.flat::before { content: ""; position: absolute; inset: 0; border-radius: inherit; background: rgb(10, 40, 80); }
        .pill > i { position: absolute; inset: 0; border-radius: inherit; background: rgb(10, 40, 80); mix-blend-mode: screen; }
      </style>
      ${heroOf("rgb(0, 0, 0)", "74", `${pillOf("screened", "rgb(82, 168, 255)")}${pillOf("screened-dim", "rgb(20, 60, 120)")}${pillOf("flat", "rgb(82, 168, 255)", "flat")}<div class="pill" style="color: rgb(82, 168, 255)"><i></i><span id="sibling">New</span></div>`)}
      ${heroOf("rgb(0, 0, 0)", "auto", pillOf("open", "rgb(82, 168, 255)"))}
      <div style="position: relative; isolation: isolate; width: 800px; height: 120px; background: rgb(255, 255, 255)">
        <div style="position: relative; z-index: 74; display: flex; gap: 16px; padding: 40px 200px">${pillOf("white", "rgb(82, 168, 255)")}${pillOf("white-dim", "rgb(20, 60, 120)")}</div>
      </div>
      <div style="background: rgb(255, 255, 255); padding: 40px 200px">
        <div style="will-change: scroll-position; display: flex">${pillOf("loose", "rgb(82, 168, 255)")}</div>
      </div>
    </section>`;

    for (const canvas of document.querySelectorAll("canvas")) {
      const paint = canvas.getContext("2d");

      if (paint !== null) {
        paint.fillStyle = "rgb(0, 0, 0)";
        paint.fillRect(0, 0, 800, 120);
        paint.fillStyle = "rgb(255, 255, 255)";
        paint.fillRect(380, 0, 40, 120);
      }
    }

    engine = await audit("aa", [contrast]);

    const running = engine;

    await vi.waitFor(
      async () => {
        expect(running.loading()).toBe(false);
        await running.flushNow();
        expect(running.loading()).toBe(false);
      },
      { interval: 50, timeout: 6000 }
    );

    expect(
      [...engine.issues.values()]
        .map(
          (issue) =>
            `${issue.el.id}:${issue.tier}:${issue.reason ?? issue.data?.bg ?? ""}`
        )
        .toSorted()
    ).toStrictEqual([
      "loose:certain:rgb(255 255 255)",
      `open:review:${MEDIA_REASON}`,
      "screened-dim:certain:rgb(10 40 80)",
      `sibling:review:${MEDIA_REASON}`,
      "white-dim:certain:rgb(10 40 80)",
    ]);
  });

  it("a blended pill fill shows its own color inside a sticky header, a turned wrapper and a flex item with z-index, which isolate it like any stacking context", async () => {
    document.body.innerHTML = `<section>
      <style>
        .mix { position: relative; display: inline-flex; padding: 4px 12px; font: 500 14px/24px sans-serif; }
        .mix::before { content: ""; position: absolute; inset: 0; background: rgb(10, 40, 80); }
        .mix.lighten::before { mix-blend-mode: lighten; }
        .mix.screen::before { mix-blend-mode: screen; }
      </style>
      <div style="background: rgb(255, 255, 255); padding: 20px">
        <div style="position: sticky; top: 0">${mixPill("lighten", "rgb(160, 200, 255)")}${mixPill("screen", "rgb(20, 60, 120)", `data-expect="contrast:certain"`)}</div>
        <div style="rotate: 0deg">${mixPill("lighten", "rgb(160, 200, 255)")}</div>
        <div style="display: flex"><div style="z-index: 1">${mixPill("lighten", "rgb(160, 200, 255)")}</div></div>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("a pseudo-element fill is no floor where the page paints around it in another order: over a wrapper's own background, or sunk under a block on a host that only hints will-change: scroll-position", async () => {
    document.body.innerHTML = `<section>
      <style>
        .cap { position: relative; display: inline-flex; padding: 4px 12px; font: 500 14px/24px sans-serif; }
        .cap::before { content: ""; position: absolute; inset: 0; background: rgb(10, 40, 80); }
        .cap.low { will-change: scroll-position; }
        .cap.low::before { z-index: -1; }
      </style>
      <div style="background: rgb(255, 255, 255); padding: 20px">
        ${capPill(`<b style="position: relative">New</b>`)}
        ${capPill(`<div style="background: rgba(255, 255, 255, 0.5)"><b data-expect="contrast:review" style="position: relative">New</b></div>`)}
        ${capPill(`<div style="background: rgb(255, 255, 255)"><b data-expect="contrast:review" style="position: relative">New</b></div>`)}
        <div class="cap low" style="color: rgb(160, 200, 255)"><b data-expect="contrast:certain">New</b></div>
      </div>
      <div style="padding: 30px; background: rgb(255, 255, 255) linear-gradient(in oklab, rgb(0, 0, 0), rgb(40, 40, 40))">
        <div style="position: relative; z-index: -1; background: rgb(255, 255, 255)">
          <div style="position: relative; height: 120px; padding: 8px; background-image: linear-gradient(in oklab, rgb(235, 245, 255) 0%, rgba(0, 0, 0, 0) 50%); font: 500 14px/20px sans-serif">
            <p data-expect="contrast:review" style="margin: 0; color: rgb(23, 23, 23)">Custom Rules</p>
          </div>
        </div>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("vercel.com tilted chips: a neighbor's shadow ring counts only where its turned box reaches the glyphs", async () => {
    document.body.innerHTML = `<section>
      ${stackOf(
        `${chipOf("ip", `position: relative; z-index: 1; rotate: 1deg; background: rgb(10, 10, 10); color: rgb(161, 161, 161); box-shadow: ${CHIP_RING}`, "198.51.100.227")}
        ${chipOf("tls", "rotate: -10deg; background: rgb(42, 19, 20); color: rgb(229, 72, 77); border: 1px solid rgb(103, 30, 33)", "t13d1726h2")}
        ${chipOf("path", `position: relative; z-index: 2; transform: translateX(24px) rotate(4deg); background: rgb(10, 10, 10); color: rgb(161, 161, 161); box-shadow: ${CHIP_RING}`, "/wp-admin")}
        ${chipOf("geo", `rotate: -5deg; background: rgb(10, 10, 10); color: rgb(161, 161, 161); box-shadow: ${CHIP_RING}`, "continent=europe")}`
      )}
      ${stackOf(
        `${chipOf("lit", "position: relative; z-index: 2; rotate: 4deg; background: rgb(10, 10, 10); color: rgb(161, 161, 161); box-shadow: rgb(255, 255, 255) 0 0 0 24px", "/wp-admin")}
        ${chipOf("lit-under", "rotate: -5deg; background: rgb(10, 10, 10); color: rgb(161, 161, 161)", "continent=europe")}`
      )}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()]
        .map((issue) => `${issue.el.id}:${issue.tier}`)
        .toSorted()
    ).toStrictEqual(["lit-under:review", "tls:certain"]);
  });
});
