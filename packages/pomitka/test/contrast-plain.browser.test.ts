import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";

const PIXEL =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEKAAAALAAAAAABAAEAAAICRAEAIfkEAQoAAAAsAAAAAAEAAQAAAgJEAQA7";

const STRIPES =
  "repeating-linear-gradient(115deg, rgb(68, 170, 255) 0px, rgb(68, 170, 255) 50px, rgba(0, 0, 0, 0) 110px, rgba(0, 0, 0, 0) 150px)";

const dots = (id: string, color: string, extra = ""): string => `
  <svg style="position: absolute; inset: 0; color: ${color}" width="100%" height="100%">
    <defs><pattern id="${id}" x="-3" y="-3" width="9.5" height="9.5" patternUnits="userSpaceOnUse"><rect x="1" y="1" width="1.5" height="1.5" fill="currentColor" rx="0.75"></rect></pattern></defs>
    <rect fill="url(#${id})" width="100%" height="100%"></rect>${extra}
  </svg>`;

const dark = (layer: string, text: string, want = ""): string => `
  <div style="position: relative; isolation: isolate; overflow: hidden; background: rgb(10, 10, 11); padding: 32px; font: 16px sans-serif">
    <div style="position: absolute; inset: 0; z-index: -10">${layer}</div>
    <p ${want} style="margin: 0; color: rgb(255, 255, 255)">${text}</p>
  </div>`;

const veiledRow = (layer: string, want: string): string => `
  <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif; padding: 8px 0">
    <div style="position: relative"><p ${want} style="margin: 0; color: rgb(0, 0, 0)">Text under a later sibling</p></div>
    <div style="${layer}; height: 24px; margin-top: -24px; background: rgba(255, 255, 255, 0.7)"></div>
  </div>`;

const disc = (radius: string, want: string): string => `
  <div style="position: relative; isolation: isolate; background: rgb(255, 255, 255); font: 12px/16px sans-serif; margin-bottom: 20px">
    <div style="position: absolute; left: 0; top: 0; width: 100px; height: 100px; z-index: -1; background: rgb(0, 0, 0)"></div>
    <div style="width: 400px; height: 400px; box-sizing: border-box; padding: 30px; border-radius: ${radius}; background: rgb(255, 255, 255)"><span ${want} style="color: rgb(153, 153, 153)">Ab</span></div>
  </div>`;

const scrimmed = (scrim: string, color: string, want = ""): string => `
  <div style="position: relative; width: 300px; height: 60px; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
    <div style="position: absolute; inset: 0; box-sizing: border-box; ${scrim}"></div>
    <p ${want} style="position: relative; margin: 0; padding: 16px; color: ${color}">Sample words here</p>
  </div>`;

const TWO_SHADES =
  "background: rgba(0, 0, 0, 0.5) linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5))";

const SHADED_RIM =
  "border: 30px solid rgba(0, 0, 0, 0.5); background: rgba(0, 0, 0, 0.5)";

const UNPLAYED = 'data-expect-webkit="contrast:review"';

const FAILS = `data-expect="contrast:certain" ${UNPLAYED}`;

const clipped = (stops: string, own = "", want = ""): string => `
  <h2 ${own} style="margin: 0; background-color: rgb(255, 255, 255); background-image: linear-gradient(90deg, ${stops}); -webkit-background-clip: text; background-clip: text; color: rgba(0, 0, 0, 0); font: 700 32px/40px sans-serif">Ship <span ${want} style="position: relative">faster</span></h2>`;

const CASES: readonly { name: string; html: string }[] = [
  {
    html: `
      ${clipped("rgb(0, 90, 0), rgb(0, 70, 0)", "", UNPLAYED)}
      ${clipped("rgb(200, 230, 200), rgb(210, 235, 210)", 'data-expect="contrast:certain"', FAILS)}`,
    name: "a word in a relatively positioned span takes the gradient its heading clips to the text, except in WebKit, which does not paint that word",
  },
  {
    html: `
      ${scrimmed(TWO_SHADES, "rgb(255, 255, 255)", UNPLAYED)}
      ${scrimmed(TWO_SHADES, "rgb(0, 0, 0)", FAILS)}
      ${scrimmed(SHADED_RIM, "rgb(255, 255, 255)", UNPLAYED)}
      ${scrimmed(SHADED_RIM, "rgb(0, 0, 0)", FAILS)}
      <div style="height: 16px"></div>
      ${scrimmed(`filter: blur(2px); ${TWO_SHADES}`, "rgb(255, 255, 255)", UNPLAYED)}
      <div style="height: 16px"></div>
      ${scrimmed(`filter: blur(2px); ${TWO_SHADES}`, "rgb(0, 0, 0)", FAILS)}
      <div style="height: 16px"></div>
      <div style="position: relative; width: 300px; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <p data-expect="contrast:review" style="margin: 0; padding: 16px; color: rgb(0, 0, 0)">Sample words here</p>
        <div style="position: absolute; inset: 0; background: rgba(255, 255, 255, 0.4) linear-gradient(rgba(255, 255, 255, 0.4), rgba(255, 255, 255, 0.4))"></div>
      </div>
      <div style="position: relative; width: 300px; background: rgb(10, 10, 11); font: 16px/24px sans-serif">
        <div style="position: absolute; inset: 0; box-sizing: border-box; border: 1px solid rgba(255, 255, 255, 0.1); background: rgba(0, 0, 0, 0.4)"></div>
        <p style="position: relative; margin: 0; padding: 16px; color: rgb(255, 255, 255)">Sample words here</p>
      </div>`,
    name: "a scrim's translucent color, gradient and border count at their combined strength, under the text and above it",
  },
  {
    html: `${disc("50%", 'data-expect-webkit="contrast:review"')}${disc("8px", 'data-expect="contrast:certain"')}`,
    name: "text in the corner of a disc rounded by a percentage",
  },
  {
    html: `
      ${veiledRow("opacity: 0.999", 'data-expect="contrast:review"')}
      ${veiledRow("perspective: 100px", 'data-expect="contrast:review"')}
      ${veiledRow("view-transition-name: veil", 'data-expect="contrast:review"')}
      ${veiledRow("color: rgb(0, 0, 0)", "")}`,
    name: "a later sibling that stacks through perspective or a view transition name",
  },
  {
    html: `
      <div style="background: rgb(252, 252, 253); font: 14px sans-serif">
        <div style="filter: blur(0px) grayscale(0); padding: 16px">
          <h2 style="margin: 0; color: rgb(28, 32, 36)">The cloud that understands your framework</h2>
          <p data-expect="contrast:certain" style="color: rgb(139, 141, 152)">Laravel, Rails, Python, Rust and Node</p>
        </div>
        <div style="filter: saturate(1) brightness(100%) opacity(1) hue-rotate(0deg) drop-shadow(rgba(0, 0, 0, 0) 3px 4px 5px); padding: 16px">
          <p style="margin: 0; color: rgb(28, 32, 36)">Identity functions only</p>
        </div>
        <div style="filter: blur(0px) grayscale(0.5); padding: 16px">
          <p data-expect="contrast:review" style="margin: 0; color: rgb(139, 141, 152)">A real grayscale</p>
        </div>
        <div style="filter: brightness(1.2); padding: 16px">
          <p data-expect-webkit="contrast:review" style="margin: 0; color: rgb(28, 32, 36)">A real brightness change</p>
        </div>
        <div style="filter: hue-rotate(360deg); padding: 16px">
          <p data-expect="contrast:certain" style="margin: 0; color: rgb(139, 141, 152)">A full turn of hue</p>
        </div>
        <div style="filter: hue-rotate(180deg); padding: 16px">
          <p data-expect="contrast:certain" data-expect-webkit="contrast:review" style="margin: 0; color: rgb(139, 141, 152)">Half a turn of hue</p>
        </div>
      </div>`,
    name: "laravel.com/cloud hero under the end state of a blur entrance animation",
  },
  {
    html: `
      <div style="background: rgb(252, 252, 253); padding: 0 200px; font: 14px sans-serif">
        <div style="padding: 24px 0">
          <p data-expect="contrast:certain" style="margin: 0; color: rgb(139, 141, 152)">Scale from zero to enterprise.</p>
          <p style="margin: 8px 0 0; color: rgb(96, 100, 108)">Apps, databases and cache scale on their own.</p>
        </div>
        <section style="position: relative; height: 60px; background: rgb(10, 10, 11); box-shadow: rgb(10, 10, 11) 0 0 0 1440px; clip-path: inset(0 -1440px)"></section>
        <div style="padding: 24px 0">
          <p style="margin: 0; color: rgb(96, 100, 108)">Pricing that also scales to zero.</p>
        </div>
      </div>`,
    name: "laravel.com/cloud text beside a full-bleed shadow that its own clip-path cuts to the section height",
  },
  {
    html: `
      <div style="background: rgb(252, 252, 253); padding: 0 200px; font: 14px sans-serif">
        <div style="padding: 24px 0">
          <p data-expect="contrast:review" style="margin: 0; color: rgb(96, 100, 108)">Text inside the shadow reach</p>
        </div>
        <section style="position: relative; height: 60px; background: rgb(10, 10, 11); box-shadow: rgb(10, 10, 11) 0 0 0 1440px; clip-path: inset(-40px -1440px)"></section>
      </div>
      <div style="background: rgb(252, 252, 253); padding: 0 200px; font: 14px sans-serif">
        <div style="padding: 24px 0">
          <p data-expect="contrast:review" style="margin: 0; color: rgb(96, 100, 108)">Text beside a rotated section</p>
        </div>
        <section style="position: relative; height: 60px; rotate: 90deg; background: rgb(10, 10, 11); box-shadow: rgb(10, 10, 11) 0 0 0 1440px; clip-path: inset(0 -1440px)"></section>
      </div>`,
    name: "a full-bleed shadow whose clip lets it reach the text, or whose owner is rotated, still covers",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255); font: 16px sans-serif">
        <details><summary style="color: rgb(0, 0, 0)">Diagram description</summary><p><img src="${PIXEL}" alt="" width="600" height="400"></p></details>
        <footer style="padding: 8px">
          <p style="margin: 0; color: rgb(30, 30, 30)">Updated 5 May 2026.</p>
          <p style="margin: 0; color: rgb(30, 30, 30)"><a href="#mastodon" style="color: rgb(0, 82, 147)">Mastodon</a></p>
        </footer>
        <div style="content-visibility: hidden; height: 0"><img src="${PIXEL}" alt="" width="600" height="200"></div>
        <p style="margin: 0; color: rgb(30, 30, 30)">After a hidden block</p>
      </div>`,
    name: "w3.org footer below the laid out but unpainted image of a closed details",
  },
  {
    html: `
      <div style="position: relative; background: rgb(255, 255, 255); font: 16px sans-serif">
        <details open><summary style="color: rgb(0, 0, 0)">Open diagram</summary><img src="${PIXEL}" alt="" style="position: absolute; left: 0; top: 30px; width: 600px; height: 60px"></details>
        <p data-expect="contrast:review" style="position: relative; margin: 10px 0 0; color: rgb(30, 30, 30)">Under the open image</p>
      </div>`,
    name: "the image of an open details still covers the text",
  },
  {
    html: `
      ${dark(dots("dots-a", "rgba(255, 255, 255, 0.1)"), "Dedicated Kubernetes cluster in a private network")}
      ${dark(dots("dots-b", "rgba(255, 255, 255, 0.95)"), "Dots nearly as light as the text", 'data-expect="contrast:review"')}
      ${dark(dots("dots-c", "rgba(255, 255, 255, 0.1)", `<image href="${PIXEL}" width="100%" height="100%"></image>`), "Dots with an image", 'data-expect="contrast:review"')}`,
    name: "laravel.com/cloud private cloud text over a faint dot pattern svg",
  },
  {
    html: `
      ${dark(`<div style="position: absolute; inset: 0; opacity: 0.2; filter: saturate(2)"><div style="position: absolute; inset: 0; filter: blur(12px)"><div style="position: absolute; inset: 0 40% 0 0; background: ${STRIPES}"></div></div></div>`, "Managed RDS and ElastiCache")}
      ${dark(`<div style="position: absolute; inset: 0; opacity: 0.9"><div style="position: absolute; inset: 0; filter: blur(12px)"><div style="position: absolute; inset: 0 40% 0 0; background: ${STRIPES.replaceAll("68, 170, 255", "250, 250, 255")}"></div></div></div>`, "Stripes nearly at full strength", `data-expect="contrast:${REPLAYS ? "certain" : "review"}"`)}`,
    name: "laravel.com/cloud text over blurred stripes under a 20% opacity group",
  },
  {
    html: `
      <div style="background: rgb(252, 252, 253); padding: 60px 16px 16px; font: 14px/30px sans-serif">
        <p style="margin: 0; color: rgb(28, 32, 36)">App infrastructure that deploys, secures and scales</p>
        <div style="margin-top: -15px; height: 60px; overflow: hidden">
          <div style="margin-top: -100px; height: 40px; background: rgb(255, 255, 255); box-shadow: rgba(0, 0, 0, 0.06) 0 1px 2px 0, rgb(0, 26, 51) 0 0 0 30px"></div>
        </div>
      </div>
      <div style="background: rgb(252, 252, 253); padding: 60px 16px 16px; font: 14px/30px sans-serif">
        <p data-expect="contrast:review" style="margin: 0; color: rgb(28, 32, 36)">Next to a shadow the clip lets through</p>
        <div style="margin-top: -15px; height: 60px; overflow: hidden">
          <div style="margin-top: 20px; height: 40px; background: rgb(255, 255, 255); box-shadow: rgb(0, 26, 51) 0 0 0 30px"></div>
        </div>
      </div>`,
    name: "laravel.com/cloud heading near a card shadow that its overflow clip cuts away",
  },
  {
    html: `
      <svg width="0" height="0" style="position: absolute"><defs><linearGradient id="glow-a"><stop offset="0" stop-color="rgb(255, 0, 0)"></stop></linearGradient></defs></svg>
      <div style="position: relative; isolation: isolate; background: rgb(2, 4, 32); height: 180px; font: 14px sans-serif">
        <svg viewBox="0 0 1440 181" fill="none" preserveAspectRatio="none" style="position: absolute; z-index: -10; top: 0; left: 0; width: 100%; height: 181px">
          <path d="M0 0H1440V181H0V0Z" fill="url(#glow-a)" fill-opacity="0.22"></path>
          <path d="M0 2H1440V-2H0V2Z" fill="url(#glow-b)"></path>
          <defs>
            <linearGradient id="glow-a"><stop offset="0" stop-color="rgb(0, 220, 130)"></stop><stop offset="1" stop-color="rgb(0, 220, 130)" stop-opacity="0"></stop></linearGradient>
            <linearGradient id="glow-b"><stop offset="0" stop-color="rgb(0, 220, 130)"></stop></linearGradient>
          </defs>
        </svg>
        <p style="position: absolute; top: 120px; left: 20px; margin: 0; color: rgb(200, 202, 214)">Routing</p>
        <p data-expect="contrast:review" style="position: absolute; top: -6px; left: 120px; margin: 0; color: rgb(60, 180, 120)">On the line</p>
      </div>`,
    name: "nuxt.com tabs over a faint header glow whose bright line runs only along the top",
  },
  {
    html: `
      <div style="position: relative; background: rgb(253, 253, 252); padding: 40px 20px; font: 14px/24px sans-serif">
        <h2 style="margin: 0; color: rgb(0, 0, 0); -webkit-text-stroke: 0.001px rgba(0, 0, 0, 0)">Benji Taylor</h2>
        <h2 style="margin: 0; color: rgb(0, 0, 0); -webkit-text-stroke: 2px rgb(0, 0, 0)">Same color stroke</h2>
        <h2 data-expect="contrast:review" style="margin: 0; color: rgb(0, 0, 0); -webkit-text-stroke: 2px rgb(200, 200, 200)">Light stroke</h2>
        <p data-expect="contrast:certain" style="margin: 8px 0 0; color: rgba(0, 0, 0, 0.42)">Head of Design for X</p>
        <p data-expect="contrast:review" style="margin: 0; color: rgba(0, 0, 0, 0.42)">Under the figure</p>
        <svg viewBox="0 0 464 324" style="position: absolute; z-index: 2; left: 0; top: 0; width: 464px; height: 324px" fill="none">
          <defs><clipPath id="man-above"><rect width="464" height="40"></rect></clipPath></defs>
          <path d="M420 10 L425 30 L430 10" stroke="rgb(0, 0, 0)" stroke-width="2" clip-path="url(#man-above)"></path>
          <path d="M10 152 L300 152" stroke="rgb(0, 0, 0)" stroke-width="4"></path>
        </svg>
      </div>`,
    name: "benji.org rows beside a line figure svg painted above them, and an inert text stroke",
  },
];

describe("contrast on plain framework and docs sites", () => {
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
});
