import { afterEach, describe, expect, it, vi } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";
import { withPrototype } from "./prototype";

const ICON =
  "url('data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Cpath d=%27M7 10l5 5 5-5z%27/%3E%3C/svg%3E')";

const GRADIENT =
  "linear-gradient(to right bottom in oklab, rgb(0, 0, 0) 15%, rgb(49, 28, 51) 65%, rgb(28, 24, 38) 100%)";

const PHOTO =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==";

const SPECKLE =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGNgYGBo+P//fwMADAAD/jYVGcgAAAAASUVORK5CYII=";

const TEXTURE =
  "url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAKklEQVR42j3JtwEAMAwCMP6/FTfwAclkrQJJ2zNTVYiI3ZXU3cjMS/y9fJHvLQetYHeXAAAAAElFTkSuQmCC')";

const NOISE =
  "url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAGElEQVR42mNgYGD4//9/Q0ODg4MDA3EcAByIFPWz814pAAAAAElFTkSuQmCC')";

const ARROW =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEKAAAALAAAAAABAAEAAAICRAEAIfkEAQoAAAAsAAAAAAEAAQAAAgJEAQA7";

const tinted = (fill: string): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 4;
  canvas.height = 4;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = fill;
    paint.fillRect(0, 0, 4, 4);
  }

  return `url("${canvas.toDataURL("image/png")}")`;
};

const PHOTO_GRAY = tinted("rgb(150, 150, 160)").slice(5, -2);

const halves = (
  width: number,
  height: number,
  left: string,
  right: string
): string => {
  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = left;
    paint.fillRect(0, 0, width / 2, height);
    paint.fillStyle = right;
    paint.fillRect(width / 2, 0, width / 2, height);
  }

  return `url("${canvas.toDataURL("image/png")}")`;
};

const PAGE = halves(400, 120, "rgb(0, 0, 0)", "rgb(255, 255, 255)");

const VEIL = halves(
  400,
  40,
  "rgba(200, 0, 0, 0.9)",
  "rgba(160, 175, 169, 0.55)"
);

const KREA: readonly { name: string; html: string }[] = [
  {
    html: `
      <style>
        .kd-feature { display: block; position: relative; isolation: isolate; overflow: hidden; height: 400px; background: rgb(17, 17, 17); }
        .kd-feature::after { content: ""; position: absolute; inset: 0; z-index: 1; background: linear-gradient(rgba(0, 0, 0, 0) 35%, rgba(0, 0, 0, 0.72) 100%); }
        .kd-feature img { position: absolute; display: block; width: 100%; height: 100%; object-fit: cover; }
        .kd-feature-body { position: absolute; inset: 160px 0 0; z-index: 2; display: flex; padding: 32px; color: rgb(255, 255, 255); }
        .kd-feature-tag { display: inline-block; padding: 4px 10px; border-radius: 999px; background: rgba(255, 255, 255, 0.16); backdrop-filter: blur(12px); font: 500 12px / 20px sans-serif; }
      </style>
      <a href="#k" class="kd-feature"><span style="display: contents"><span style="display: contents"><img alt="" src="${PHOTO_GRAY}"></span></span><div class="kd-feature-body"><div><span class="kd-feature-tag" data-expect="contrast:certain" data-expect-webkit="contrast:review">New model</span></div></div></a>`,
    name: "docs.krea.ai blurred chip over the card photo inside a dark card",
  },
  {
    html: `
      <style>
        .kd-plain { display: block; position: relative; isolation: isolate; overflow: hidden; height: 400px; background: rgb(17, 17, 17); }
        .kd-plain-body { position: absolute; inset: 160px 0 0; z-index: 2; padding: 32px; }
        .kd-plain-tag { display: inline-block; padding: 4px 10px; border-radius: 999px; color: rgb(255, 255, 255); background: rgba(255, 255, 255, 0.16); backdrop-filter: blur(12px); font: 500 12px / 20px sans-serif; }
      </style>
      <a href="#k" class="kd-plain"><div class="kd-plain-body"><span class="kd-plain-tag">New model</span></div></a>`,
    name: "docs.krea.ai blurred chip on a dark card with no photo",
  },
  {
    html: `
      <style>
        .kd-side { display: block; position: relative; isolation: isolate; overflow: hidden; height: 400px; background: rgb(17, 17, 17); }
        .kd-side img { position: absolute; top: 0; left: 0; width: 100%; height: 120px; display: block; }
        .kd-side-body { position: absolute; inset: 200px 0 0; z-index: 2; padding: 32px; }
        .kd-side-tag { display: inline-block; padding: 4px 10px; border-radius: 999px; color: rgb(255, 255, 255); background: rgba(255, 255, 255, 0.16); backdrop-filter: blur(12px); font: 500 12px / 20px sans-serif; }
      </style>
      <a href="#k" class="kd-side"><img alt="" src="${PHOTO_GRAY}"><div class="kd-side-body"><span class="kd-side-tag">New model</span></div></a>`,
    name: "docs.krea.ai blurred chip on a dark card whose photo stays far above it",
  },
];

const CASES: readonly { name: string; html: string }[] = [
  {
    html: `
      <style>
        .stage { position: relative; isolation: isolate; overflow: hidden; height: 240px; background: rgb(25, 25, 28); }
        .glow { position: absolute; inset: -40% 30% 0 -40%; background: radial-gradient(rgba(253, 54, 110, 0.12) 0%, rgba(253, 54, 110, 0.04) 38%, rgba(0, 0, 0, 0) 72%); }
        .glow + .glow { inset: -30% -40% 0 20%; background: radial-gradient(rgba(124, 103, 254, 0.11) 0%, rgba(124, 103, 254, 0.04) 40%, rgba(0, 0, 0, 0) 74%); }
        .ask { position: relative; z-index: 1; display: flex; justify-content: center; padding-top: 80px; }
        .pill { display: inline-flex; gap: 10px; padding: 6px 12px; border: 1px solid rgb(46, 46, 50); border-radius: 999px; background: rgba(26, 25, 29, 0.8); backdrop-filter: blur(8px); font: 13px sans-serif; }
      </style>
      <section class="stage">
        <div class="glow"></div>
        <div class="glow"></div>
        <div class="ask"><div class="pill"><span style="color: rgb(159, 159, 169)">Are you an agent?</span></div></div>
      </section>
      <section class="stage">
        <div class="glow" style="background: rgb(255, 255, 255)"></div>
        <div class="ask"><div class="pill"><span data-expect="contrast:certain" data-expect-webkit="contrast:review" style="color: rgb(159, 159, 169)">Start with zero setup</span></div></div>
      </section>`,
    name: "appwrite.io pill blurs only a flat section and two faint glows",
  },
  {
    html: `
      <style>
        .hero { position: relative; background: rgb(255, 255, 255) url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="#fff"/><image href="data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACwAAAAAAQABAAACAkQBADs=" width="10" height="10"/></svg>')}") center / cover; }
        .shade { position: relative; z-index: 2; padding: 50px; }
        .shade::before { content: ""; position: absolute; inset: 0; background: rgb(10, 14, 20); opacity: 0.7; }
      </style>
      <div class="hero">
        <div class="shade">
          <section style="position: relative; font: 16px sans-serif">
            <h3 style="margin: 0"><span style="color: rgb(255, 255, 255)">MUNKATERHELÉS ÉS INFORMATIKAI INFRASTRUKTÚRA</span></h3>
            <p data-expect="contrast:review" style="color: rgb(150, 150, 150)">Megoldások</p>
          </section>
        </div>
      </div>
      <div class="hero">
        <div class="shade">
          <div style="position: absolute; inset: 0; background: rgb(255, 255, 255)"></div>
          <p data-expect="contrast:certain" data-expect-webkit="contrast:review" style="position: relative; margin: 0; color: rgb(255, 255, 255); font: 16px sans-serif">Card</p>
        </div>
      </div>`,
    name: "dell.com hero text over a dark overlay on a photo it can't read",
  },
  {
    html: `
      <style>html { background-color: rgb(238, 243, 248); background-image: radial-gradient(1100px 620px at 92% -160px, rgba(111, 214, 234, 0.3), rgba(0, 0, 0, 0) 70%); background-repeat: no-repeat; }</style>
      <nav style="position: sticky; top: 0; z-index: 2; padding: 6px 15px; background-color: rgba(250, 250, 253, 0.62); background-image: radial-gradient(760px at 16% -120%, rgba(255, 255, 255, 0.34), rgba(0, 0, 0, 0) 62%); backdrop-filter: blur(34px) saturate(1.8)">
        <div style="display: flex; gap: 8px; padding: 6px; border-radius: 999px; background: rgba(255, 255, 255, 0.6); font: 500 13px sans-serif">
          <a href="#releases" style="color: rgb(76, 82, 102)">Releases</a>
          <a href="#blog" data-expect="contrast:certain" data-expect-webkit="contrast:review" style="color: rgb(150, 150, 150)">Blog</a>
        </div>
      </nav>
      <div style="height: 1200px"></div>`,
    name: "electronjs.org navbar pill on a blurred translucent bar with a radial glow",
  },
  {
    html: `
      <div style="padding: 40px; background: rgb(13, 20, 33)">
        <div style="padding: 10px; border-radius: 18px; filter: drop-shadow(rgba(53, 82, 135, 0.16) -22px -42px 80px); background-image: radial-gradient(52.71% 52.71% at 50% 0%, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0) 100%), linear-gradient(160deg, rgba(36, 46, 66, 0.28) 6.06%, rgba(36, 46, 66, 0) 86.51%)">
          <div style="position: relative; overflow: hidden; border-radius: 16px">
            <div style="padding: 10px; background: rgb(7, 12, 22); font: 12px sans-serif">
              <span data-expect="contrast:certain" style="color: rgb(91, 102, 119)">onboarding</span>
              <span style="color: rgb(200, 210, 220)">semaphore run</span>
            </div>
          </div>
        </div>
        <div style="padding: 10px; filter: drop-shadow(rgba(53, 82, 135, 0.16) -22px -42px 80px)">
          <div style="opacity: 0.6">
            <div style="padding: 10px; background: rgb(7, 12, 22); font: 12px sans-serif">
              <span data-expect="contrast:review" style="color: rgb(91, 102, 119)">deploy</span>
            </div>
          </div>
        </div>
      </div>`,
    name: "semaphore.io terminal bar inside a frame with a drop shadow filter",
  },
  {
    html: `
      <style>
        .grow { color: rgb(103, 7, 182); font: 500 16px sans-serif; background-image: linear-gradient(rgba(0, 0, 0, 0) calc(100% - 2px), rgb(103, 7, 182) 2px); background-size: 0 100%; background-position: 100% 100%; background-repeat: no-repeat; }
      </style>
      <div style="padding: 20px; background: rgb(255, 255, 255)">
        <a class="grow" href="#free">1 free cluster</a>
        <a class="grow" href="#gray" data-expect="contrast:certain" style="color: rgb(153, 153, 153)">Contact sales</a>
      </div>`,
    name: "singlestore.com link underline that grows from zero width on hover",
  },
  {
    html: `
      <div style="padding: 20px; background: rgb(255, 255, 255)">
        <button aria-label="Close" style="color: rgb(102, 102, 102); background: rgb(0, 0, 0)">X</button>
        <a href="#next" aria-label="Next page" style="color: rgb(170, 170, 170)">›</a>
        <button data-expect="contrast:certain" style="color: rgb(102, 102, 102); background: rgb(0, 0, 0)">X</button>
        <button aria-label="Close X" data-expect="contrast:certain" style="color: rgb(102, 102, 102); background: rgb(0, 0, 0)">X</button>
      </div>`,
    name: "a one-character glyph in a control labeled by other words is not text",
  },
  {
    html: `
      <div style="padding: 20px; background: rgb(255, 255, 255)">
        <button aria-label="Search the docs" style="position: relative; display: flex; align-items: center; width: 199px; height: 32px; border: 1px solid rgb(228, 228, 226); background: transparent; color: rgb(99, 99, 94); font: 14px sans-serif">
          <span>Search</span>
          <kbd style="margin-left: auto; display: flex; gap: 2px; color: rgb(141, 141, 134)"><span style="font: 16px/1 sans-serif">⌘</span><span data-expect="contrast:certain" style="font: 13px monospace">K</span></kbd>
        </button>
      </div>`,
    name: "laravel.com the K of a key hint in a labeled search button is text",
  },
  {
    html: `
      <div style="padding: 18px; background: rgb(170, 170, 170); font-size: 32px">
        <i data-expect="contrast:review" style="font-style: normal; color: rgb(102, 102, 102); text-shadow: 0 0 0.03em rgb(68, 68, 68), 0 0 0.03em rgb(68, 68, 68), 0 0 0.03em rgb(68, 68, 68)">Outlined</i>
      </div>
      <div style="padding: 18px; background: rgb(102, 102, 102); font-size: 32px">
        <i data-expect="contrast:review" style="font-style: normal; color: rgb(170, 170, 170); text-shadow: 0 0 0.03em rgb(255, 255, 255), 0 0 0.03em rgb(255, 255, 255), 0 0 0.03em rgb(255, 255, 255)">Outlined</i>
      </div>
      <div style="padding: 18px; background: rgb(170, 170, 170); font-size: 12px">
        <i data-expect="contrast:certain" style="font-style: normal; color: rgb(102, 102, 102); text-shadow: 0 0 0.25em rgb(0, 0, 0), 0 0 0.25em rgb(0, 0, 0), 0 0 0.25em rgb(0, 0, 0)">Blurred</i>
      </div>`,
    name: "a thin text shadow that outlines low contrast text against the background",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255); padding: 20px">
        <button>Save</button>
        <button type="submit">x</button>
        <button><span>Cancel</span></button>
        <input type="button" value="Open">
      </div>`,
    name: "default buttons on a white page keep the browser's own colors",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255); padding: 20px">
        <div style="color-scheme: dark"><button>Close</button></div>
      </div>`,
    name: "a default button in a dark color scheme keeps the browser's own colors",
  },
  {
    html: `
      <pre style="margin: 0; padding: 16px; background: rgb(253, 250, 235); color: rgb(77, 77, 76); font: 14.4px/21px monospace">
        <div><span data-expect="contrast:certain" style="color: rgb(245, 135, 31)">1</span><span style="color: rgb(77, 77, 76)"> n </span></div>
      </pre>
      <kbd style="color: rgb(170, 170, 170); background: rgb(255, 255, 255)">⌘</kbd>`,
    name: "babeljs.io prism tokens judge one character, symbols stay out",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255); padding: 20px 0 0">
        <span data-expect="contrast:certain" style="display: block; margin: 40px 0 0; color: rgb(119, 119, 119); font-size: 20px">Compute verified, expert-level answers</span>
      </div>`,
    name: "wolframalpha.com exact ratio just under the threshold",
  },
  {
    html: `
      <a style="display: flex; align-items: center; color: oklch(0.3757 0.022 281.8); font-size: 14px">Buttons<span data-expect="contrast:certain" style="display: flex; margin: 0 0 0 8px; padding: 0 8px; border-radius: 9999px; color: oklch(0.5759 0.247 287.24); background-color: oklab(0.95759 0.00732046 -0.0235903); font-size: 12px">v2.4.1</span></a>
      <span data-expect="contrast:certain" style="display: inline-flex; padding: 0 9px; border: 1px solid oklab(0.971 0.0188697 0.00450513); color: oklch(0.71 0.194 13.428); background-color: oklab(0.9768 0.0150957 0.0036041); font-size: 12px">Style</span>`,
    name: "flyonui.com and daisyui.com wide-gamut badges fail clipped and mapped",
  },
  {
    html: `
      <style>.idle { opacity: 0.4; }</style>
      <div style="position: relative; overflow: hidden; width: 1374px; height: 905px; border: 1px solid rgb(30, 41, 59); background-image: ${GRADIENT}">
        <div style="position: absolute; left: 488px; top: 742px; display: flex; gap: 32px">
          <div style="padding: 0 16px; color: lab(96.286 -0.852436 -2.46847)"><p style="margin: 8px 0; line-height: 26px">Supabase</p></div>
          <div class="idle" style="padding: 0 16px; color: lab(96.286 -0.852436 -2.46847)"><p data-expect="contrast:certain" style="margin: 8px 0; line-height: 26px">Use Cases</p></div>
        </div>
      </div>`,
    name: "reactflow.dev tabs on an in-oklab gradient",
  },
  {
    html: `
      <ul style="display: flex; margin: 0; padding: 0; list-style: none; background: rgb(255, 255, 255)">
        <li style="padding: 0 0 0 32px; color: rgb(83, 82, 80); background: ${ICON} 0 0 / 24px 24px no-repeat">Products, payments, and marketing fully connected</li>
      </ul>
      <section style="padding: 12px 15px; background: rgb(255, 255, 255)">
        <a style="padding: 0 0 0 24px; color: rgb(149, 149, 149); background: ${ICON} 0 1px / 20px 16px no-repeat; font-size: 14px"><time data-expect="contrast:certain">6 hours ago</time></a>
        <a style="padding: 0 0 0 24px; color: rgb(149, 149, 149); background: ${ICON} 0 1px / 20px 16px repeat-x; font-size: 14px"><time data-expect="contrast:certain" data-expect-firefox="contrast:review" data-expect-webkit="contrast:review">6 hours ago</time></a>
      </section>`,
    name: "kajabi.com and elixirforum.com no-repeat icons beside the text",
  },
  {
    html: `
      <div style="position: relative; background: rgb(255, 255, 255)">
        <h1 style="position: absolute; left: 600px; top: 0; width: 1px; height: 1px; margin: 0; overflow: hidden; clip: rect(0 0 0 0)">Ruby on Rails</h1>
        <div style="position: absolute; inset: -1px; z-index: -1; opacity: 0; background: rgb(0, 0, 0)"></div>
        <table><thead><tr><th style="padding: 12px 4px 12px 12px; text-align: left"><span data-expect="contrast:certain" style="color: rgb(128, 128, 128)">Topic</span></th></tr></thead></table>
      </div>
      <div style="position: fixed; inset: 0; z-index: -1; visibility: hidden; background: rgba(0, 0, 0, 0.7)"></div>
      <div style="background: rgb(255, 255, 255)"><div data-expect="contrast:certain" style="display: inline-block; color: rgb(136, 136, 136); font-size: 11px">2026.12.01</div></div>`,
    name: "discuss.rubyonrails.org, wolframalpha.com and toyota.co.jp boxes that paint nothing over the text",
  },
  {
    html: `
      <div style="position: fixed; top: 0; right: 0; left: -33554428px; width: 100vw; height: 100vh; z-index: 50; background: rgba(85, 77, 86, 0.5)"></div>
      <div style="background: rgb(255, 255, 255); padding: 8px"><a href="/" data-expect="contrast:certain" style="display: inline-block; padding: 8px 16px; color: rgb(255, 255, 255); background: rgb(57, 137, 249); font: 500 18px/24px sans-serif">Get started</a></div>`,
    name: "zeplin.io video modal parked far off the screen is not a dimmer over the page",
  },
  {
    html: `
      <div style="position: fixed; inset: 0; z-index: 50; background: rgba(85, 77, 86, 0.5)"></div>
      <div style="background: rgb(255, 255, 255); padding: 8px"><a href="/" data-expect="contrast:certain" style="display: inline-block; padding: 8px 16px; color: rgb(255, 255, 255); background: rgb(57, 137, 249); font: 500 18px/24px sans-serif">Get started</a></div>`,
    name: "the same modal open over the page changes nothing for the button behind it",
  },
  {
    html: `
      <main style="position: relative; isolation: isolate; height: 2400px; background: rgb(235, 227, 218)">
        <section style="position: relative"><div style="position: fixed; inset: 0; z-index: -1; opacity: 0.45; background: rgb(255, 255, 255)"></div><div style="height: 300px"></div></section>
      </main>
      <footer style="padding: 20px; background: rgb(248, 245, 241)"><a href="/" data-expect="contrast:certain" style="display: inline-block; color: rgb(123, 116, 115); font: 16px/24px sans-serif">Available on iOS and Android</a></footer>`,
    name: "wheely.com see-through layer behind a tall section is not a dimmer over the footer",
  },
  {
    html: `
      <header style="position: relative; z-index: 10; height: 60px; background: rgb(255, 255, 255)">
        <div style="position: fixed; inset: 0; z-index: -1; background: rgba(0, 0, 0, 0.45)"></div>
        <nav style="height: 60px; background: rgb(255, 255, 255)"></nav>
      </header>
      <footer style="padding: 20px; background: rgb(248, 245, 241)"><a href="/" data-expect="contrast:certain" style="display: inline-block; color: rgb(123, 116, 115); font: 16px/24px sans-serif">Available on iOS and Android</a></footer>`,
    name: "a dimmer an open menu puts behind its own header changes nothing for the page under it",
  },
  {
    html: `
      <footer style="padding: 20px; background: rgb(248, 245, 241)"><a href="/" data-expect="contrast:certain" style="display: inline-block; color: rgb(123, 116, 115); font: 16px/24px sans-serif">Available on iOS and Android</a></footer>
      <div style="position: relative; z-index: 10; min-height: 300vh"><div style="position: fixed; inset: 0; z-index: -1; background: rgba(0, 0, 0, 0.45)"></div><div role="dialog" aria-modal="true" aria-label="Offer" style="background: rgb(255, 255, 255)"><p style="color: rgb(0, 0, 0)">Join us</p></div></div>`,
    name: "a dimmer behind a dialog in a full-height wrapper changes nothing for the page under it",
  },
  {
    html: `
      <footer style="padding: 20px; background: rgb(248, 245, 241)"><a href="/" data-expect="contrast:certain" style="display: inline-block; color: rgb(123, 116, 115); font: 16px/24px sans-serif">Available on iOS and Android</a></footer>
      <div role="dialog" aria-modal="true" aria-label="Offer" style="position: relative; z-index: 10; min-height: 300vh"><div style="position: fixed; inset: 0; z-index: -1; background: rgba(0, 0, 0, 0.45)"></div><p style="background: rgb(255, 255, 255); color: rgb(0, 0, 0)">Join us</p></div>`,
    name: "a dimmer inside a tall dialog changes nothing for the page under it",
  },
  {
    html: `
      <footer style="padding: 20px; background: rgb(248, 245, 241)"><a href="/" data-expect="contrast:certain" style="display: inline-block; color: rgb(123, 116, 115); font: 16px/24px sans-serif">Available on iOS and Android</a></footer>
      <div style="position: relative; z-index: 10; min-height: 100vh"><div style="position: fixed; inset: 0; z-index: -1; background: rgba(0, 0, 0, 0.45)"></div><p style="background: rgb(255, 255, 255); color: rgb(0, 0, 0)">Join us</p></div>`,
    name: "a dimmer in a popup wrapper as tall as the screen changes nothing for the page under it",
  },
  {
    html: `
      <footer style="padding: 20px; background: rgb(248, 245, 241)"><a href="/" data-expect="contrast:certain" style="display: inline-block; color: rgb(123, 116, 115); font: 16px/24px sans-serif">Available on iOS and Android</a></footer>
      <div style="position: absolute; inset: 0; z-index: 10; height: 2400px"><div style="position: fixed; inset: 0; z-index: -1; background: rgba(0, 0, 0, 0.45)"></div><div style="width: 200px; margin: 100px auto; background: rgb(255, 255, 255)">Offer</div></div>`,
    name: "a dimmer behind a popup in an absolute wrapper changes nothing for the page under it",
  },
  {
    html: `
      <style>
        .chevron::after { content: ""; display: block; width: 20px; height: 20px; margin-left: auto; background: ${ICON} center / 2rem 2rem no-repeat; transform: rotate(180deg); }
        .grow::after { content: ""; display: block; width: 100%; height: 2px; background: currentColor; transform: scaleX(0); }
      </style>
      <div style="width: 292px; background: rgb(255, 255, 255)">
        <a class="chevron" style="display: flex; align-items: center; padding: 6px 12px; color: rgb(158, 132, 0)"><span data-expect="contrast:certain" style="display: flow-root; overflow: hidden">Guides</span></a>
        <a class="grow" style="color: rgb(32, 32, 32)">Learning resources</a>
      </div>`,
    name: "babeljs.io and elixirforum.com in-flow pseudos that stay in their own box",
  },
  {
    html: `
      <p style="color: rgb(0, 6, 36); background: rgb(255, 255, 255); font-size: 15px; text-shadow: rgba(0, 0, 0, 0) 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px">Create your site from a prompt</p>
      <div style="background: rgb(255, 255, 255)">
        <span data-expect="contrast:certain" style="display: block; color: rgb(71, 127, 247); font-size: 14px; text-shadow: rgb(71, 127, 247) -0.2px 0px 0px, rgb(71, 127, 247) 0.2px 0px 0px">Introduction</span>
      </div>`,
    name: "wix.com transparent shadows and docs.beam.cloud same-color shadows",
  },
  {
    html: `
      <style>body { min-height: 0; overflow: hidden; background: rgb(34, 38, 48); }</style>
      <div style="position: fixed; inset: 0; overflow: hidden">
        <nav style="position: absolute; top: 0; left: 0; z-index: 1; width: 230px; height: 900px">
          <div style="padding: 170px 0 0"><button data-expect="contrast:certain" type="button" aria-expanded="true" style="display: flex; position: relative; overflow: hidden; border: 0; color: rgb(121, 129, 134); background: none; font: 700 11px sans-serif"><span style="display: block; width: 6px; height: 3px"></span>Utils</button></div>
        </nav>
      </div>`,
    name: "react.daisyui.com sidebar in a fixed box under an overflow-hidden body",
  },
  {
    html: `
      <style>body { background: rgb(207, 207, 224) linear-gradient(145deg, rgb(207, 207, 224), rgb(186, 186, 202)); }</style>
      <div style="display: flex; gap: 16px; padding: 600px 0 0">
        <button type="button" style="position: relative; border: 0; padding: 0; background: none"><span><span data-expect="contrast:certain" style="color: rgb(87, 87, 87); font: 16px sans-serif">Rate options</span></span></button>
        <button type="button" style="position: relative; border: 0; padding: 0; background: none"><span><span style="color: rgb(34, 34, 34); font: 16px sans-serif">Result</span></span></button>
      </div>`,
    name: "d-cide.me step labels on a body gradient",
  },
  {
    html: `
      <style>html, body { overflow: hidden auto; } body { min-height: 0; background: rgb(255, 255, 255); }</style>
      <div style="position: absolute; top: 50px; right: 0; bottom: 0; left: 0; overflow: auto">
        <div>
          <div style="position: absolute; inset: 0; overflow: auto; background: rgb(243, 244, 250)">
            <h3 style="margin: 0; padding: 40px 20px 0; font: 16px sans-serif"><span data-expect="contrast:certain" style="color: rgb(148, 156, 177)">line</span></h3>
            <h3 style="margin: 0; padding: 20px; font: 16px sans-serif"><span style="color: rgb(46, 50, 56)">bar</span></h3>
          </div>
        </div>
      </div>`,
    name: "echarts.apache.org absolute panels under a body that scrolls",
  },
  {
    html: `
      <style>html { background-image: linear-gradient(rgb(0, 0, 0), rgb(98, 86, 202)); } body { background: rgb(255, 255, 255); }</style>
      <div style="overflow: hidden">
        <h2 style="margin: 0; padding: 40px; color: rgb(0, 0, 0); font: 700 48px/44px sans-serif">Накопичення</h2>
      </div>`,
    name: "monobank.ua white body under a root gradient",
  },
  {
    html: `
      <div style="position: relative; overflow: hidden; width: 360px">
        <button type="button" aria-label="Copy code" style="position: absolute; top: 10px; right: 10px; z-index: 2; width: 28px; height: 28px; border: 0; background: rgb(20, 21, 23)"></button>
        <div style="position: relative; overflow: hidden">
          <div style="overflow: scroll; scrollbar-width: none">
            <div style="display: table; min-width: 100%">
              <pre style="position: relative; margin: 0; padding: 12px 0; background: rgb(20, 21, 23); color: rgb(206, 212, 218); font: 13px/22.1px monospace">
                <div style="display: flex; padding: 0 16px"><div data-expect="contrast:certain" style="width: 23px; color: rgb(55, 58, 64)">1</div><div>const table = useTable();</div></div>
                <div style="display: flex; padding: 0 16px"><div data-expect="contrast:certain" style="width: 23px; color: rgb(55, 58, 64)">2</div><div>return &lt;Table /&gt;;</div></div>
              </pre>
            </div>
          </div>
        </div>
      </div>`,
    name: "mantine-react-table.com line numbers in a code block with a copy button",
  },
  {
    html: `
      <style>.arrow-end::after { content: ""; position: absolute; top: 24px; right: 20px; left: 0; height: 2px; border-top: 1px solid rgb(0, 85, 213); transform: scaleX(0); transform-origin: 0 0; }</style>
      <div style="background: rgb(255, 255, 255)">
        <a class="arrow-end" href="#start" style="display: flex; position: relative; color: rgb(0, 85, 213); font: 14px/21px sans-serif; text-decoration: none"><span>Get started with GitHub Copilot</span></a>
      </div>`,
    name: "resources.github.com link underline scaled to zero until hover",
  },
  {
    html: `
      <style>.bd-content::after { content: ""; position: absolute; top: 0; right: 0; z-index: -1; width: 300px; height: 300px; border-radius: 150px; background-size: 300px 300px; filter: blur(100px); }</style>
      <div style="position: relative; background: rgb(255, 255, 255)">
        <div class="bd-content">
          <p style="margin: 0; color: rgb(34, 39, 43); font: 16px sans-serif">Ray is an open source framework.</p>
          <p style="margin: 0; font: 16px sans-serif"><a data-expect="contrast:certain" href="#more" style="color: rgb(2, 160, 207)">Learn more</a></p>
        </div>
      </div>`,
    name: "docs.ray.io blurred glow pseudo with nothing to blur",
  },
  {
    html: `
      <style>.gh-card-date::before { content: ""; display: inline-flex; width: 2px; height: 2px; margin: 0 6px 0 4px; border-radius: 50%; background-color: rgb(153, 153, 153); transform: translateY(-3px); }</style>
      <footer style="background: rgb(255, 255, 255); font: 11px/17.6px sans-serif">
        <span>Kelly Brown</span>
        <time data-expect="contrast:certain" class="gh-card-date" datetime="2022-03-03" style="display: inline-block; color: rgb(153, 153, 153)">03 Mar 2022</time>
      </footer>`,
    name: "headline.ghost.io date dot lifted beside the text",
  },
  {
    html: `
      <style>.jumbotron-resources::before { content: ""; position: absolute; top: -270px; right: 0; bottom: 0; left: 0; background-image: conic-gradient(from 90deg at -6.56% 100%, rgb(18, 19, 68) 0deg, rgb(151, 153, 228) 180deg, rgb(91, 92, 182) 270deg, rgb(18, 19, 68) 342deg); }</style>
      <div style="position: relative; background: rgb(255, 255, 255)">
        <header style="z-index: 5">
          <nav style="position: relative; z-index: 999; display: flex; padding: 13px 56px">
            <a data-expect-webkit="contrast:review" href="#pricing" style="position: relative; z-index: 2; padding: 19px 16px; color: rgb(255, 255, 255); font: 14px sans-serif">Pricing</a>
          </nav>
        </header>
        <section class="jumbotron-resources" style="position: relative; height: 400px; margin-top: 72px"></section>
      </div>`,
    name: "onesignal.com header links over a hero pseudo that reaches up behind them",
  },
  {
    html: `
      <div style="position: relative; background: rgb(255, 255, 255)">
        <div class="Section__background" style="position: absolute; inset: 0; background: rgb(246, 249, 252)"></div>
        <section style="position: relative; z-index: 2; padding: 16px 180px">
          <ol style="display: flex; margin: 0; padding: 0; list-style: none"><li style="position: relative"><a data-expect="contrast:review" href="#blog" style="color: rgb(99, 91, 255); font: 15px/23px sans-serif">Blog</a></li></ol>
        </section>
      </div>`,
    name: "stripe.com/blog breadcrumb over a sibling section background",
  },
  {
    html: `
      <div style="position: relative">
        <div class="bg__dune-05" style="position: absolute; inset: 0; z-index: -1; background: rgb(243, 240, 236)"></div>
        <div style="padding: 24px"><div data-expect="contrast:certain" data-expect-webkit="contrast:review" style="color: rgb(48, 107, 234); font: 14px sans-serif">Company news</div></div>
        <div style="padding: 24px; background: rgb(255, 255, 255)"><div style="color: rgb(48, 107, 234); font: 14px sans-serif">Read the report</div></div>
      </div>`,
    name: "fivetran.com blog tag over a z-index -1 band on the canvas, and a card that hides the band",
  },
  {
    html: `
      <div style="position: relative; background: rgb(255, 255, 255)">
        <div class="bg-blog" style="position: absolute; inset: 0; z-index: -1; overflow: hidden; background: rgb(255, 255, 255)">
          <div style="position: absolute; top: 0; left: 16%; width: 580px; height: 400px; filter: blur(96px); background: oklab(0.86689 -0.0926714 -0.0385773 / 0.5)"></div>
        </div>
        <p style="margin: 0; padding: 40px; color: rgb(26, 32, 44); font: 16px sans-serif">Prisma Is Building the Stack</p>
      </div>`,
    name: "prisma.io blog title over a blurred light glow",
  },
  {
    html: `
      <style>.post-block__link::before { content: ""; position: absolute; top: 5px; left: -7px; width: 14px; height: 14px; box-sizing: border-box; border: 2px solid rgb(66, 71, 76); border-radius: 50%; background: rgb(255, 255, 255); }</style>
      <div style="background: rgb(255, 255, 255)">
        <div class="post-block__content" style="position: relative; padding: 0 0 0 40px">
          <h3 style="margin: 0"><a class="post-block__link" href="#apple-pay" style="color: rgb(66, 71, 76); font: 20px sans-serif">Apple Pay now available in more countries</a></h3>
        </div>
      </div>`,
    name: "changelog.shopify.com timeline dot placed by a positioned ancestor of its static host",
  },
  {
    html: `
      <div style="height: 300px; overflow-x: clip">
        <div style="height: 600px"></div>
        <nav><a data-expect="contrast:certain" href="#page-2" style="color: rgb(208, 208, 208); font: 14px sans-serif">2</a></nav>
      </div>`,
    name: "airbyte.com/blog pagination below a box that clips only across",
  },
  {
    html: `
      <style>.ab-body-dot-grid::before { content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none; background-image: radial-gradient(0.75px, rgb(251, 251, 251) 99%, rgba(0, 0, 0, 0) 100%); background-size: 7px 7px; }</style>
      <div class="ab-body-dot-grid">
        <p data-expect="contrast:certain" style="margin: 0; color: rgb(138, 138, 138); font: 14px sans-serif">1,198 resources</p>
      </div>`,
    name: "airbyte.com/learn count over a fixed dot grid that fills the screen",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255)">
        <h1 style="margin: 0; color: rgb(170, 170, 170); font: 48px sans-serif"><span data-expect="contrast:certain" style="display: inline-block; filter: blur(0px)">S</span><span data-expect="contrast:certain" style="display: inline-block; filter: blur(0px)">u</span></h1>
      </div>`,
    name: "razorpay.com letters left at blur(0px) after a reveal",
  },
  {
    html: `
      <div style="position: relative; overflow: hidden; background: rgb(1, 1, 1)">
        <div style="position: relative; overflow: hidden; height: 300px">
          <img alt="" src="${PHOTO}" style="position: absolute; inset: 0; z-index: 0; width: 100%; height: 100%; object-fit: cover">
          <div style="position: relative; z-index: 2; padding: 40px">
            <h3 data-expect-webkit="contrast:review" style="margin: 0; color: rgb(255, 255, 255); font: 28px sans-serif">Courses</h3>
          </div>
        </div>
        <p style="margin: 0; padding: 20px 40px; color: rgb(255, 255, 255); font: 16px sans-serif">Sell what you know</p>
      </div>`,
    name: "kajabi.com slide title over a half see-through cover image placed above the section background is judged with the image",
  },
  {
    html: `
      <div style="position: relative; background: rgb(255, 255, 255)">
        <img alt="" src="${PHOTO}" style="position: absolute; top: 0; left: 0; z-index: -1; width: 100%; height: 200px">
        <p style="margin: 0; padding: 40px; color: rgb(66, 71, 76); font: 16px sans-serif">Read the story</p>
      </div>`,
    name: "about.gitlab.com hero image sunk under the opaque section background",
  },
  {
    html: `
      <style>.terminal-window-tabs::before { content: ""; display: block; grid-area: 1 / 1 / auto / span 3; background: rgb(45, 65, 72); }</style>
      <figure style="margin: 0; background: rgb(7, 27, 34)">
        <fieldset class="terminal-window-tabs" style="display: grid; grid-template-columns: repeat(3, 130px); margin: 0; padding: 0; border: 0">
          <label style="grid-area: 1 / 2; padding: 5px 8px"><span data-expect="contrast:review" style="color: rgb(122, 137, 143); font: 11px monospace">netlify dev</span></label>
        </fieldset>
      </figure>`,
    name: "netlify.com/platform terminal tab over a grid-placed ::before band",
  },
  {
    html: `
      <div style="background: rgb(0, 0, 0)">
        <div style="display: contents; overflow: clip; position: relative; background: rgb(255, 255, 255)">
          <div style="position: relative; overflow: hidden; padding: 40px">
            <div style="position: relative; overflow: clip; width: 75px; height: 17px">
              <p data-expect="contrast:certain" style="margin: 0; color: rgba(255, 255, 255, 0.4); font: 12px sans-serif">Framer Team</p>
            </div>
          </div>
        </div>
      </div>`,
    name: "framer.com/blog translucent byline inside a display: contents wrapper that sets overflow",
  },
  {
    html: `
      <div style="position: fixed; inset: 0; z-index: 0" aria-hidden="true">
        <div style="position: absolute; inset: 0; background: radial-gradient(38% 65%, rgb(145, 70, 255) 0%, rgb(145, 70, 255) 55%, rgb(133, 50, 255) 100%)"></div>
        <div style="position: absolute; inset: 0; opacity: 0; background: rgb(145, 71, 255)"></div>
      </div>
      <div style="position: relative; z-index: 0; padding: 200px 0 0 300px">
        <p style="margin: 0; font: 10px sans-serif"><a data-expect="contrast:certain" data-expect-webkit="contrast:review" style="color: rgb(92, 22, 197); font-weight: 600">Learn more</a></p>
      </div>`,
    name: "twitch.tv/turbo link over a fixed full-screen gradient layer stacked under the page",
  },
  {
    html: `
      <section style="position: relative; height: 200px; background: rgb(255, 255, 255)">
        <div style="position: absolute; inset: 0; background: rgb(33, 33, 33); opacity: 0; transform: translate(0px, 150px)"></div>
        <div style="position: relative; padding: 10px"><p data-expect="contrast:review" style="margin: 0; color: rgb(5, 248, 181); font: 14px/21px sans-serif">Telemach</p></div>
      </section>
      <section style="position: relative; height: 200px; background: rgb(255, 255, 255)">
        <div style="position: absolute; inset: 0; background: rgb(33, 33, 33); opacity: 0; transform: translate(0px, 150px)"></div>
        <div style="position: relative; padding: 10px"><p data-expect="contrast:certain" style="margin: 0; color: rgb(130, 130, 130); font: 14px/21px sans-serif">Telemach</p></div>
      </section>
      <section style="position: relative; height: 200px; background: rgb(255, 255, 255)">
        <div style="position: absolute; inset: 0; background: rgb(33, 33, 33); left: 100%; width: 100%; opacity: 0; transform: translate(0px, 150px)"></div>
        <div style="position: relative; padding: 10px"><p data-expect="contrast:certain" style="margin: 0; color: rgb(5, 248, 181); font: 14px/21px sans-serif">Telemach</p></div>
      </section>`,
    name: "telemach.hr light text over a dark plate that a script hides and pushes down until it scrolls into view",
  },
  {
    html: `
      <div style="background: rgb(242, 241, 238)">
        <header style="position: sticky; top: 0; z-index: 30; height: 64px">
          <div style="position: absolute; inset: 0; background: rgb(242, 241, 238)"></div>
          <div style="position: relative; padding: 20px"><a style="color: rgb(79, 79, 79); font: 500 14px sans-serif">Changelog</a></div>
        </header>
        <main style="height: 400px"><span style="position: fixed; inset: 0; pointer-events: none; background-image: ${NOISE}"></span></main>
      </div>`,
    name: "docs.coval.ai header nav sealed by its own fill above a fixed full-screen image layer",
  },
  {
    html: `
      <div style="background: rgb(242, 241, 238)">
        <header style="position: sticky; top: 0; z-index: 30; height: 64px">
          <div style="position: relative; padding: 20px"><a data-expect="contrast:review" style="color: rgb(79, 79, 79); font: 500 14px sans-serif">Changelog</a></div>
        </header>
        <main style="height: 400px"><span style="position: fixed; inset: 0; pointer-events: none; background-image: ${NOISE}"></span></main>
      </div>`,
    name: "docs.coval.ai header nav with no fill of its own over a fixed full-screen image layer",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255)">
        <header style="position: absolute; top: 0; right: 0; left: 0; z-index: 20">
          <nav style="padding: 40px 200px"><a style="position: relative; color: rgb(255, 255, 255); font: 500 16px sans-serif" data-expect="contrast:review">Novera</a></nav>
        </header>
        <main style="position: relative">
          <section style="height: 600px"></section>
          <section style="position: fixed; inset: 0; z-index: 5; overflow: hidden; background: rgb(0, 181, 173)"><img alt="" src="${PHOTO}" style="position: absolute; top: 20px; left: 30px; width: 400px; height: 300px"></section>
        </main>
      </div>`,
    name: "rigetti.com header nav with no fill over a fixed full-screen hero above the body",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255)">
        <header style="position: absolute; top: 0; right: 0; left: 0; z-index: 20; background: rgb(255, 255, 255)">
          <nav style="padding: 40px 200px"><a style="position: relative; color: rgb(254, 254, 254); font: 500 16px sans-serif" data-expect="contrast:certain">Novera</a></nav>
        </header>
        <main style="position: relative">
          <section style="height: 600px"></section>
          <section style="position: fixed; inset: 0; z-index: 5; overflow: hidden; background: rgb(0, 181, 173)"><img alt="" src="${PHOTO}" style="position: absolute; top: 20px; left: 30px; width: 400px; height: 300px"></section>
        </main>
      </div>`,
    name: "rigetti.com header nav sealed by the header's own fill over a fixed full-screen hero",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255)">
        <div style="position: fixed; inset: 0; background: rgb(0, 0, 205)">
          <div style="position: fixed; inset: 0; background-image: ${TEXTURE}; background-size: cover"></div>
          <div style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.55)"></div>
        </div>
        <div style="position: absolute; inset: 0">
          <div style="position: absolute; right: 0; bottom: 0; left: 0; z-index: 99; text-align: right; font: 12px sans-serif">
            <a href="#t" data-expect-webkit="contrast:review" style="color: rgb(255, 255, 255)">Terms of use</a>
            <a href="#p" data-expect-webkit="contrast:review" style="color: rgb(255, 255, 255)">Privacy &amp; cookies</a>
          </div>
        </div>
      </div>`,
    name: "imperial.ac.uk sign-in footer links over a fixed full-screen campus photo under a dark tint pass on every pixel the photo can have",
  },
  {
    html: `
      <div style="position: relative; overflow: hidden; height: 300px">
        <div style="position: absolute; inset: 0; overflow: hidden; filter: blur(15px)">
          <svg aria-hidden="true" width="300" height="300" viewBox="0 0 300 300" style="margin-left: 120px">
            <defs><linearGradient id="louvre-fill" x1="1" y1="0" x2="0" y2="1"><stop stop-color="#CDD5FC"></stop><stop offset="0.5" stop-color="#F5D1FB" stop-opacity="0.6"></stop><stop offset="1" stop-color="#FDD4C3" stop-opacity="0.4"></stop></linearGradient></defs>
            <path d="M0 0H300V300H0Z" fill="url(#louvre-fill)"></path>
          </svg>
        </div>
        <div style="position: relative; z-index: 1; padding: 100px 0 0 30px">
          <p data-expect="contrast:${REPLAYS ? "certain" : "review"}" style="max-width: 520px; margin: 0; color: rgb(117, 117, 117); font: 22px/28px sans-serif">Mono helps businesses link their customers accounts for financial data, bank payments and identity verification across Africa.</p>
        </div>
      </div>`,
    name: "mono.co hero paragraph over a blurred pastel svg that covers part of it",
  },
  {
    html: `
      <div style="position: relative; overflow: hidden; height: 300px">
        <div style="position: absolute; inset: 0; overflow: hidden; filter: blur(15px)">
          <svg aria-hidden="true" width="100" height="22" viewBox="0 0 100 22" style="position: absolute; top: 131px; left: 430px">
            <path d="M0 0H100V22H0Z" fill="#CDD5FC"></path>
          </svg>
        </div>
        <div style="position: relative; z-index: 1; padding: 100px 0 0 30px">
          <p style="width: max-content; margin: 0; white-space: nowrap; color: rgb(117, 117, 117); font: 22px/28px sans-serif">Mono helps businesses link their customers accounts<br>across Africa.</p>
        </div>
      </div>`,
    name: "mono.co hero paragraph beside a blurred pastel svg in the room after its short last line",
  },
  {
    html: `
      <style>body { background: rgb(248, 250, 252) }</style>
      <div style="width: 1000px">
        <div style="position: relative; overflow: hidden; height: 300px; margin-bottom: -300px; background-color: rgb(90, 69, 255); background-image: linear-gradient(rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0) 40%, rgb(248, 250, 252) 90%, rgb(248, 250, 252) 100%), radial-gradient(75% 55% at 50% 32%, rgba(90, 69, 255, 0.95), rgba(90, 69, 255, 0.4) 55%, rgba(0, 0, 0, 0) 80%), radial-gradient(80% 70% at 100% -5%, rgba(56, 189, 248, 0.95), rgba(56, 189, 248, 0.35) 50%, rgba(0, 0, 0, 0) 75%), radial-gradient(75% 65% at -5% 12%, rgba(236, 72, 153, 0.95), rgba(236, 72, 153, 0.35) 50%, rgba(0, 0, 0, 0) 75%), radial-gradient(65% 60% at 92% 38%, rgba(245, 158, 11, 0.85), rgba(245, 158, 11, 0.3) 50%, rgba(0, 0, 0, 0) 75%)"></div>
        <main style="position: relative; z-index: 10">
          <div style="position: relative; height: 600px; background-image: linear-gradient(oklab(0.968254 -0.00253484 -0.00633037 / 0.5) 0%, rgb(248, 250, 252) 20%, oklab(0.984146 -0.00124145 -0.00314122 / 0.8) 100%)">
            <p data-expect="contrast:certain" data-expect-webkit="contrast:review" style="margin: 0; padding: 40px 0 0 200px; color: oklch(0.511 0.262 276.966); font: 12px/16px monospace; letter-spacing: 0.1em; text-transform: uppercase">Product update</p>
          </div>
        </main>
      </div>`,
    name: "draftbit.com eyebrow over a half transparent gradient that lets the purple hero through",
  },
  {
    html: `
      <style>body { background: rgb(248, 250, 252) }</style>
      <div style="width: 1000px">
        <div style="position: relative; overflow: hidden; height: 300px; margin-bottom: -300px; background-color: rgb(90, 69, 255); background-image: linear-gradient(rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0) 40%, rgb(248, 250, 252) 90%, rgb(248, 250, 252) 100%), radial-gradient(75% 55% at 50% 32%, rgba(90, 69, 255, 0.95), rgba(90, 69, 255, 0.4) 55%, rgba(0, 0, 0, 0) 80%), radial-gradient(80% 70% at 100% -5%, rgba(56, 189, 248, 0.95), rgba(56, 189, 248, 0.35) 50%, rgba(0, 0, 0, 0) 75%), radial-gradient(75% 65% at -5% 12%, rgba(236, 72, 153, 0.95), rgba(236, 72, 153, 0.35) 50%, rgba(0, 0, 0, 0) 75%), radial-gradient(65% 60% at 92% 38%, rgba(245, 158, 11, 0.85), rgba(245, 158, 11, 0.3) 50%, rgba(0, 0, 0, 0) 75%)"></div>
        <main style="position: relative; z-index: 10">
          <div style="position: relative; height: 600px; background-image: linear-gradient(rgb(248, 250, 252) 0%, rgb(248, 250, 252) 20%, oklab(0.984146 -0.00124145 -0.00314122 / 0.8) 100%)">
            <p style="margin: 0; padding: 40px 0 0 200px; color: oklch(0.511 0.262 276.966); font: 12px/16px monospace; letter-spacing: 0.1em; text-transform: uppercase">Product update</p>
          </div>
        </main>
      </div>`,
    name: "draftbit.com eyebrow over an opaque gradient that hides the purple hero",
  },
  {
    html: `
      <div style="background: rgb(15, 25, 31)">
        <div style="position: sticky; top: 0; z-index: 10">
          <div style="position: relative; z-index: 2; display: flex; justify-content: flex-end; align-items: center; height: 118px; padding-right: 100px">
            <a href="#c" style="color: rgb(169, 213, 196); font: 16px/14px sans-serif">EUR</a>
          </div>
        </div>
        <main style="position: relative; overflow: hidden auto">
          <div style="display: flex; justify-content: flex-end; padding: 300px 60px 900px">
            <div style="position: relative; width: 330px; height: 440px; background: rgba(169, 213, 196, 0.1)"><img alt="" src="${PHOTO}" style="display: block; width: 100%; height: 100%"></div>
          </div>
        </main>
      </div>`,
    name: "store.neovim.io sticky currency link over product photos inside a main that scrolls on its own",
  },
  {
    html: `
      <div style="background: rgb(15, 25, 31)">
        <div style="position: sticky; top: 0; z-index: 10">
          <div style="position: relative; z-index: 2; display: flex; justify-content: flex-end; align-items: center; height: 118px; padding-right: 100px">
            <a href="#c" style="color: rgb(169, 213, 196); font: 16px/14px sans-serif">EUR</a>
          </div>
        </div>
        <main style="position: relative; overflow: hidden auto">
          <div style="display: flex; justify-content: flex-start; padding: 300px 60px 900px">
            <div style="position: relative; width: 100px; height: 440px; background: rgba(169, 213, 196, 0.1)"><img alt="" src="${PHOTO}" style="display: block; width: 100%; height: 100%"></div>
          </div>
        </main>
      </div>`,
    name: "store.neovim.io sticky currency link over a main whose product photos never pass under it",
  },
  {
    html: `
      <div style="background: rgb(242, 241, 238)">
        <header style="position: sticky; top: 0; z-index: 30; height: 64px">
          <div style="position: absolute; inset: 0; opacity: 0.5; background: rgb(242, 241, 238)"></div>
          <div style="position: relative; padding: 20px"><a data-expect="contrast:review" style="color: rgb(79, 79, 79); font: 500 14px sans-serif">Changelog</a></div>
        </header>
        <main style="height: 400px"><span style="position: fixed; inset: 0; pointer-events: none; background-image: ${NOISE}"></span></main>
      </div>`,
    name: "docs.coval.ai header nav over a translucent header fill and a fixed full-screen image layer",
  },
  {
    html: `
      <style>.tw ::before, .tw ::after { content: var(--tw-content); }</style>
      <div class="tw" style="background: rgb(242, 241, 238)">
        <nav style="position: relative; z-index: 10; width: 256px; padding: 20px 32px"><a style="color: rgb(79, 79, 79); font: 14px sans-serif">List runs</a> <a data-expect="contrast:certain" style="color: rgb(160, 160, 160); font: 14px sans-serif">Get run</a></nav>
        <main style="height: 400px"><span style="position: fixed; inset: 0; pointer-events: none; background: url('/__pomitka/missing/frame.svg') 100% 0% / auto no-repeat fixed"></span></main>
      </div>`,
    name: "docs.coval.ai sidebar over a fixed full-screen layer whose image fails to load",
  },
  {
    html: `
      <div style="background: rgb(242, 241, 238)">
        <nav style="position: relative; z-index: 10; width: 256px; padding: 0"><a data-expect="contrast:review" style="color: rgb(79, 79, 79); font: 14px sans-serif">List runs</a></nav>
        <main style="height: 400px"><span style="position: fixed; inset: 0; pointer-events: none; background: url('${ARROW}') 0 0 / 2000px 2000px no-repeat"></span></main>
      </div>`,
    name: "docs.coval.ai sidebar over a fixed full-screen layer whose image covers it",
  },
  {
    html: `
      <div style="background: rgb(242, 241, 238)">
        <nav style="position: relative; z-index: 10; width: 256px; padding: 0"><a data-expect="contrast:review" style="color: rgb(79, 79, 79); font: 14px sans-serif">List runs</a></nav>
        <main style="height: 400px"><span style="position: fixed; inset: 0; pointer-events: none; background: url('/__pomitka/flaky/coval-frame') 0 0 / 2000px 2000px no-repeat fixed"></span></main>
      </div>`,
    name: "docs.coval.ai sidebar over a fixed full-screen layer whose image fails only for the checker once",
  },
  {
    html: `
      <ul style="margin: 0; padding: 0; list-style: none; background: rgb(255, 255, 255); width: 660px">
        <li><a style="position: relative; display: block; padding: 9px 70px 6px 18px; background: url('${ARROW}') 7px 13px no-repeat; color: rgb(17, 17, 17); font: 14px sans-serif">Headline <span data-expect="contrast:certain" style="color: rgb(120, 120, 113); font-size: 12px">01:11</span></a></li>
        <li><a style="position: relative; display: block; padding: 9px 70px 6px 18px; background: url('${ARROW}') 7px 13px no-repeat; color: rgb(17, 17, 17); font: 14px sans-serif">Headline <span style="color: rgb(90, 90, 90); font-size: 12px">01:12</span></a></li>
      </ul>`,
    name: "asahi.com/news time in a link whose small arrow tile sits left of the text",
  },
  {
    html: `
      <ul style="margin: 0; padding: 0; list-style: none; background: rgb(255, 255, 255); width: 660px">
        <li><a style="position: relative; display: block; padding: 9px 70px 6px 0; background: url('${ARROW}') 7px 13px no-repeat; color: rgb(17, 17, 17); font: 14px sans-serif"><span data-expect="contrast:review" style="color: rgb(120, 120, 113); font-size: 12px">01:11</span></a></li>
        <li><a style="position: relative; display: block; padding: 9px 70px 6px 18px; background: url('data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27%3E%3Crect width=%2710%27 height=%2710%27/%3E%3C/svg%3E') 7px 13px no-repeat; color: rgb(17, 17, 17); font: 14px sans-serif"><span data-expect="contrast:certain" data-expect-webkit="contrast:review" data-expect-firefox="contrast:review" style="color: rgb(120, 120, 113); font-size: 12px">01:12</span></a></li>
      </ul>`,
    name: "asahi.com/news time under the arrow tile, or beside an svg tile with no size of its own that the replay draws",
  },
  {
    html: `
      <div style="background: color(srgb 0.890118 0.942353 0.954118); padding: 10px">
        <p data-expect="contrast:certain" style="margin: 0; color: color(srgb 0.28902 0.441569 0.555294); font: 14px sans-serif">MariaDB Foundation</p>
        <p data-expect="contrast:review" style="margin: 0; color: color(srgb 0.28902 0.441569 0.554902); font: 14px sans-serif">MariaDB Server</p>
        <p style="margin: 0; color: color(srgb 0.2 0.3 0.4); font: 14px sans-serif">Read more</p>
      </div>`,
    name: "mariadb.org text in color(srgb) mixes, a clear 4.46 fail and a channel on a rounding tie",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255)">
        <div style="height: 40px; background: rgb(23, 23, 23)"><p style="margin: 0; color: rgb(255, 255, 255); font: 14px sans-serif">GoReleaser v2.20 is out!</p></div>
        <div style="position: sticky; top: 0; z-index: 20; height: 56px"><nav style="padding: 18px"><a style="color: rgb(74, 85, 101); font: 14px sans-serif">Getting Started</a> <a data-expect="contrast:certain" style="color: rgb(160, 160, 160); font: 14px sans-serif">Blog</a></nav></div>
        <div style="height: 1500px"><p style="margin: 0; color: rgb(17, 17, 17); font: 14px sans-serif">Release engineering, simplified.</p></div>
      </div>`,
    name: "goreleaser.com sticky nav below a banner it never travels up over",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255)">
        <div style="position: relative; height: 40px; background: rgb(23, 23, 23)"><p style="margin: 0; color: rgb(255, 255, 255); font: 14px sans-serif">GoReleaser v2.20 is out!</p></div>
        <div style="position: sticky; top: 0; z-index: 20; height: 56px"><nav style="padding: 18px"><a style="color: rgb(74, 85, 101); font: 14px sans-serif">Docs</a></nav></div>
        <div style="height: 1500px"></div>
      </div>`,
    name: "goreleaser.com sticky nav below a relatively positioned banner, judged where it rests",
  },
  {
    html: `
      <table style="background: rgb(255, 255, 255); width: 640px; font: 500 14px sans-serif"><tbody><tr>
        <td style="width: 120px">Kernel</td>
        <td><a data-expect="contrast:certain" style="color: rgb(16, 185, 129)">CVE-2026-23172</a>, <a data-expect="contrast:certain" style="color: rgb(16, 185, 129)">CVE-2026-23216</a>, <a data-expect="contrast:certain" style="color: rgb(16, 185, 129)">CVE-2026-23270</a>, <a data-expect="contrast:certain" style="color: rgb(16, 185, 129)">CVE-2026-23392</a>, <a data-expect="contrast:certain" style="color: rgb(16, 185, 129)">CVE-2026-31692</a>, <a data-expect="contrast:certain" style="color: rgb(16, 185, 129)">CVE-2026-43362</a>, <a data-expect="contrast:certain" style="color: rgb(16, 185, 129)">CVE-2026-45861</a></td>
      </tr></tbody></table>`,
    name: "rockylinux.org CVE link that wraps across two lines among other links",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255); width: 300px; font: 14px sans-serif">
        <a data-expect="contrast:review" style="color: rgb(16, 185, 129)">CVE-2026-31692</a>
        <span style="position: relative; margin-left: -110px; color: rgb(255, 255, 255); background-color: rgb(0, 0, 0)">overlap</span>
      </div>`,
    name: "rockylinux.org CVE link under a label that paints over its glyphs",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255)">
        <div style="position: sticky; top: 0; z-index: 50">
          <div style="pointer-events: none; position: absolute; left: 0; right: 0; top: 0; bottom: -24px; background-image: linear-gradient(rgb(255, 255, 255) 60%, rgba(255, 255, 255, 0) 90%); backdrop-filter: blur(8px); mask-image: linear-gradient(rgb(0, 0, 0) 60%, rgba(0, 0, 0, 0) 90%)"></div>
          <header style="position: relative; display: grid; grid-template-columns: 1fr auto; padding: 24px"><div style="display: flex"><span style="color: rgb(85, 86, 87); font: 16px sans-serif">On-demand movers</span></div></header>
        </div>
        <main style="height: 1500px"></main>
      </div>`,
    name: "lugg.com header text over its own white fade layer, opaque where the mask is solid",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255)">
        <div style="position: sticky; top: 0; z-index: 50">
          <div style="pointer-events: none; position: absolute; left: 0; right: 0; top: 0; bottom: -24px; background-image: linear-gradient(rgb(0, 0, 0) 60%, rgba(0, 0, 0, 0) 90%); mask-image: linear-gradient(rgb(0, 0, 0) 60%, rgba(0, 0, 0, 0) 90%)"></div>
          <header style="position: relative; padding: 24px"><span data-expect="contrast:certain" data-expect-webkit="contrast:review" style="color: rgb(85, 86, 87); font: 16px sans-serif">Dark fade</span></header>
        </div>
        <main style="height: 1500px"></main>
      </div>
      <div style="background: rgb(255, 255, 255)">
        <div style="position: sticky; top: 0; z-index: 50">
          <div style="pointer-events: none; position: absolute; left: 0; right: 0; top: 0; height: 30px; background-image: linear-gradient(rgb(40, 40, 40) 60%, rgba(40, 40, 40, 0) 90%); mask-image: linear-gradient(rgb(0, 0, 0) 20%, rgba(0, 0, 0, 0) 90%)"></div>
          <header style="position: relative; padding: 4px 24px"><span data-expect="contrast:review" style="color: rgb(85, 86, 87); font: 16px sans-serif">Partly masked</span></header>
        </div>
        <main style="height: 1500px"></main>
      </div>`,
    name: "lugg.com header text over a dark fade layer, or where the mask fades out",
  },
  {
    html: `
      <div style="overflow-x: clip; background: rgb(255, 255, 255)">
        <div style="position: sticky; top: 0; z-index: 50">
          <div style="pointer-events: none; position: absolute; left: 0; right: 0; top: 0; bottom: -24px; background-image: linear-gradient(rgb(255, 255, 255) 60%, rgba(255, 255, 255, 0) 90%); mask-image: linear-gradient(rgb(0, 0, 0) 60%, rgba(0, 0, 0, 0) 90%)"></div>
          <header style="position: relative; padding: 24px"><span style="color: rgb(85, 86, 87); font: 16px sans-serif">On-demand movers</span></header>
        </div>
        <main style="height: 1500px"><div style="height: 400px; background: rgb(20, 40, 90)"></div></main>
      </div>`,
    name: "lugg.com sticky header under an overflow clip wrapper, sealed by its fade from the dark cards it slides over",
  },
  {
    html: `
      <div style="overflow-x: clip; background: rgb(255, 255, 255)">
        <div style="position: sticky; top: 0; z-index: 50">
          
          <header style="position: relative; padding: 24px"><span style="color: rgb(85, 86, 87); font: 16px sans-serif">On-demand movers</span></header>
        </div>
        <main style="height: 1500px"><div style="height: 400px; background: rgb(20, 40, 90)"></div></main>
      </div>
      <div style="overflow-x: clip; background: rgb(255, 255, 255)">
        <div style="position: sticky; top: 0; z-index: 50">
          <div style="pointer-events: none; position: absolute; left: 0; right: 0; top: 0; bottom: -24px; background-image: linear-gradient(rgb(255, 255, 255) 60%, rgba(255, 255, 255, 0) 90%); mask-image: linear-gradient(rgb(0, 0, 0) 60%, rgba(0, 0, 0, 0) 90%)"></div>
          <header style="position: relative; padding: 24px"><span data-expect="contrast:review" style="color: rgb(85, 86, 87); font: 16px sans-serif">Moving help</span></header>
        </div>
        <main style="height: 1500px"><div style="position: relative; z-index: 60; height: 400px; background: rgba(20, 40, 90, 0.5)"></div></main>
      </div>`,
    name: "lugg.com sticky header with no fade over dark cards, or cards raised above the header",
  },
  {
    html: `
      <div style="position: relative; background: rgb(10, 12, 16)">
        <div style="pointer-events: none; position: absolute; top: 0; left: 0; right: 0; height: 600px; background-image: radial-gradient(circle, rgb(236, 238, 242) 10%, rgba(0, 0, 0, 0) 5%); background-size: 12px 12px; mask-image: radial-gradient(circle at 50% 0px, rgba(11, 12, 14, 0.1) 0%, rgba(11, 12, 14, 0) 56.77%)"></div>
        <div style="position: relative; padding: 120px 40px"><span style="color: rgb(192, 193, 195); font: 700 16px sans-serif">No user-based pricing</span></div>
      </div>`,
    name: "signoz.io/pricing text over a dot pattern whose mask never passes 10%",
  },
  {
    html: `
      <div style="position: relative; background: rgb(10, 12, 16)">
        <div style="pointer-events: none; position: absolute; top: 0; left: 0; right: 0; height: 600px; background-image: radial-gradient(circle, rgb(236, 238, 242) 10%, rgba(0, 0, 0, 0) 5%); background-size: 12px 12px; mask-image: radial-gradient(circle at 50% 0px, rgb(11, 12, 14) 0%, rgba(11, 12, 14, 0) 56.77%)"></div>
        <div style="position: relative; padding: 120px 40px"><span data-expect="contrast:review" style="color: rgb(192, 193, 195); font: 700 16px sans-serif">No user-based pricing</span></div>
      </div>`,
    name: "signoz.io/pricing text over a dot pattern whose mask is solid at the top",
  },
  {
    html: `
      <div style="position: relative; isolation: isolate; background: rgb(253, 253, 253)">
        <svg aria-hidden="true" style="position: absolute; inset: 0; z-index: -10; width: 100%; height: 100%; opacity: 0.4; pointer-events: none"><rect width="100%" height="100%" fill="rgb(0, 0, 0)"></rect></svg>
        <p style="margin: 0; padding: 16px; color: rgb(23, 23, 23); font: 14px sans-serif">Launch Week 16</p>
      </div>
      <div style="position: relative; isolation: isolate; background: rgb(253, 253, 253)">
        <svg aria-hidden="true" style="position: absolute; inset: 0; z-index: -10; width: 100%; height: 100%; opacity: 0.9; pointer-events: none"><rect width="100%" height="100%" fill="rgb(0, 0, 0)"></rect></svg>
        <p data-expect="contrast:certain" data-expect-webkit="contrast:review" style="margin: 0; padding: 16px; color: rgb(23, 23, 23); font: 14px sans-serif">Claim your ticket</p>
      </div>`,
    name: "supabase.com/blog banner over a faint decorative svg passes, and fails over a strong one",
  },
  {
    html: `
      <style>
        .layout { display: grid; grid-template-columns: 288px minmax(0, 1fr) 0; grid-template-rows: auto auto 1fr; background: rgb(248, 249, 248); }
        .layout::before { content: ""; grid-column: 1; grid-row: 1 / span 3; border-right: 1px solid rgb(230, 233, 231); }
        .layout::after { content: ""; grid-column: 3; grid-row: 1 / span 3; border-left: 1px solid rgb(230, 233, 231); }
        .dark::before { background: rgb(40, 40, 40); }
      </style>
      <div class="layout">
        <nav style="grid-column: 1; grid-row: 1 / span 3; padding: 8px"><a style="color: rgb(74, 74, 74); font: 14px sans-serif">Quickstart</a></nav>
        <main style="grid-column: 2; grid-row: 1; height: 300px"></main>
      </div>
      <div class="layout dark">
        <nav style="grid-column: 1; grid-row: 1 / span 3; padding: 8px"><a data-expect="contrast:review" style="color: rgb(74, 74, 74); font: 14px sans-serif">Quickstart</a></nav>
        <main style="grid-column: 2; grid-row: 1; height: 300px"></main>
      </div>`,
    name: "mintlify.com/docs sidebar over grid-placed pseudo-elements that draw only column borders",
  },
  {
    html: `
      <div style="padding: 16px; background: rgb(9, 10, 11)">
        <div style="opacity: 0.8"><button style="border: 0; background: none; color: rgb(208, 214, 224); font: 13px sans-serif"><span>Inbox</span></button></div>
        <div style="opacity: 0.3"><button style="border: 0; background: none; color: rgb(208, 214, 224); font: 13px sans-serif"><span data-expect="contrast:certain">My issues</span></button></div>
      </div>`,
    name: "linear.app sidebar a script fades in passes at its opacity and at full opacity",
  },
  {
    html: `
      <style>.perks::before { content: ""; position: absolute; top: 0; left: 0; width: 40px; height: 40px; background: rgb(88, 204, 2); }</style>
      <div class="perks" style="position: relative; padding: 60px 0 0; background: rgb(255, 255, 255)">
        <p data-expect="contrast:certain" style="margin: 0; color: rgb(119, 119, 119); font: 17px sans-serif">Share with up to 5 people</p>
      </div>`,
    name: "duolingo.com/family exact gray on white beside a pseudo-element that paints elsewhere",
  },
  {
    html: `
      <p data-expect="contrast:certain" style="margin: 0; padding: 20px; color: rgb(153, 153, 153); background: rgb(255, 255, 255); font: 16px sans-serif">Privacy Policy</p>
      <div class="fc-consent-root" style="position: fixed; inset: 0; z-index: 2147483644">
        <div class="fc-dialog-overlay" style="position: fixed; inset: 0; z-index: -1; opacity: 0.6; background: rgb(0, 0, 0)"></div>
        <div role="dialog" style="position: fixed; top: 90px; left: 20px; padding: 20px; background: rgb(255, 255, 255)"><p style="margin: 0; color: rgb(51, 51, 51); font: 16px sans-serif">We value your privacy</p></div>
      </div>`,
    name: "techcrunch.com consent root whose child dims the page changes nothing for the text under it",
  },
  {
    html: `
      <div style="padding: 20px; background: rgb(255, 255, 255)">
        <a style="display: inline-flex; padding: 8px 16px; border-radius: 8px; background: rgb(240, 95, 43); font: 700 14px sans-serif"><span data-expect="contrast:certain" style="display: contents; color: rgb(255, 255, 255)">Download Browser</span></a>
        <p style="margin: 0; font: 16px sans-serif"><span data-expect="contrast:certain" style="display: contents; color: rgb(153, 153, 153)">Privacy</span></p>
      </div>`,
    name: "duckduckgo.com text whose own span is display: contents",
  },
  {
    html: `
      <style>
        body { background: rgb(255, 255, 255); }
        .band::after { --tw-translate-x: 0; --tw-translate-y: 0; }
        .after\\:absolute::after { content: var(--tw-content); position: absolute; }
        .after\\:top-0::after { content: var(--tw-content); top: 0; }
        .after\\:bottom-0::after { content: var(--tw-content); bottom: 0; }
        .after\\:left-1\\/2::after { content: var(--tw-content); left: 50%; }
        .after\\:-z-10::after { content: var(--tw-content); z-index: calc(-10); }
        .after\\:w-screen::after { content: var(--tw-content); width: 2000px; }
        .after\\:-translate-x-1\\/2::after { content: var(--tw-content); --tw-translate-x: calc(calc(1/2*100%)*-1); translate: var(--tw-translate-x)var(--tw-translate-y); }
        .after\\:bg-gray::after { content: var(--tw-content); background-color: rgb(245, 247, 250); }
        .band { --tw-content: ""; }
      </style>
      <div class="band after:bg-gray after:absolute after:top-0 after:bottom-0 after:left-1/2 after:-z-10 after:w-screen after:-translate-x-1/2" style="position: relative; width: 600px; margin: 0 48px; padding: 40px 0 0">
        <nav style="display: flex; padding: 64px 0">
          <ul style="display: flex; gap: 4px; margin: 0; padding: 0; list-style: none">
            <li><a href="#1" style="display: inline-block; padding: 8px; color: rgb(0, 120, 205); font: 16px sans-serif"><span data-expect="contrast:certain" style="display: flex">1</span></a></li>
          </ul>
        </nav>
      </div>`,
    name: "honeycomb.io pagination on a band an ancestor paints with a negative z-index ::after",
  },
  {
    html: `
      <style>
        @keyframes slide-in { from { opacity: 0.02; transform: translateX(-1080px); } to { opacity: 1; transform: none; } }
        @keyframes logo-loop-scroll { to { transform: translateX(-50%); } }
      </style>
      <div style="background: rgb(255, 255, 255); padding: 20px; overflow: hidden">
        <div style="animation: slide-in 600s linear">
          <p data-expect="contrast:review" style="margin: 0; color: rgb(19, 0, 50); font: 16px sans-serif">5 minutes to create agreement packages</p>
        </div>
        <div style="display: flex; width: max-content; animation: logo-loop-scroll 30s linear infinite">
          <span style="color: rgb(19, 0, 50); font: 16px sans-serif">Trusted by teams</span>
        </div>
      </div>`,
    name: "docusign.com slide caught mid-fade is review, a marquee still passes",
  },
  {
    html: `
      <style>body { background: rgb(14, 15, 17); }</style>
      <section style="position: relative; padding: 160px 80px">
        <p style="margin: 0; color: rgb(236, 238, 241); font: 22px sans-serif">Run agents and everything they need</p>
        <p data-expect="contrast:certain" style="margin: 0; color: rgb(85, 85, 85); font: 16px sans-serif">Trusted by engineering teams</p>
      </section>
      <div style="height: 2000px"></div>
      <footer style="height: 900px">
        <div style="position: sticky; bottom: 0; z-index: -1; display: flex; height: 111px; background: rgba(14, 15, 17, 0.7)"><img alt="" src="${PHOTO}" width="1226" height="202"></div>
      </footer>`,
    name: "northflank.com hero text far above a sticky footer bar with a negative z-index",
  },
  {
    html: `
      <main style="padding: 1200px 32px 32px">
        <p data-expect="contrast:review" style="margin: 0; color: rgb(161, 161, 170); font: 14px sans-serif">Prices in USD</p>
        <div style="position: relative; width: 100%">
          <div style="background: rgb(255, 255, 255); padding: 24px">
            <p data-expect="contrast:certain" style="margin: 0; color: rgb(161, 161, 170); font: 14px sans-serif">Billed yearly</p>
            <p style="margin: 0; color: rgb(21, 23, 26); font: 14px sans-serif">Publish with Ghost</p>
          </div>
        </div>
      </main>
      <div style="height: 2000px"></div>
      <div style="position: fixed; right: 0; bottom: 0; left: 0; z-index: -10; height: 320px; background: rgb(21, 23, 26)"></div>`,
    name: "ghost.org pricing card over a fixed footer reveal with a negative z-index",
  },
  {
    html: `
      <div class="nav_wrapper" style="position: sticky; top: 0; z-index: 999999; height: 120px; background: rgb(250, 250, 250)">
        <header class="nav" style="position: relative; top: 39px; z-index: 1000; height: 81px; backdrop-filter: blur(60px)">
          <div style="position: relative; display: flex; gap: 24px; padding: 20px 80px">
            <div style="position: relative; z-index: 900"><div style="color: rgb(34, 34, 34); font: 14px sans-serif">Products</div></div>
            <a href="#pricing" style="color: rgb(34, 34, 34); font: 14px sans-serif">Pricing</a>
          </div>
        </header>
      </div>
      <div style="height: 1500px; background: rgb(250, 250, 250)"></div>`,
    name: "growthbook.io nav whose blurred header sits inside an opaque sticky bar",
  },
  {
    html: `
      <div style="background: rgb(1, 16, 27)">
        <header style="position: sticky; top: 0; z-index: 50; height: 64px; background: oklab(0.164603 -0.0178004 -0.0286517 / 0.5); backdrop-filter: blur(8px)">
          <nav style="display: flex; gap: 32px; padding: 22px 80px"><a href="#pricing" style="color: rgba(255, 255, 255, 0.7); font: 600 14px monospace">PRICING</a></nav>
        </header>
        <div style="height: 600px"></div>
        <div style="height: 900px; background: rgb(128, 135, 141)"></div>
      </div>`,
    name: "tower.dev nav in a blurred sticky header that page content scrolls under",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255); padding: 16px">
        <button style="display: flex; gap: 8px; border: 0; padding: 8px 12px; background: oklab(0.156 -0.004 -0.003 / 0.03); font: 14px sans-serif"><span style="color: rgb(111, 115, 116)">Search docs...</span><kbd style="color: rgb(111, 115, 116); font: 12px sans-serif">K</kbd></button>
        <button style="border: 0; padding: 8px 12px; background: oklab(0.156 -0.004 -0.003 / 0.03); color: rgb(104, 108, 109); font: 14px sans-serif">Ask AI</button>
      </div>`,
    name: "docs.hightouch.com search text a hair over the threshold on a 3% fill the screen rounds",
  },
  {
    html: `
      <div style="position: relative; overflow: hidden; width: 916px; height: 150px; border-radius: 32px; background-image: linear-gradient(rgb(253, 253, 253) 0%, rgb(253, 253, 253) 50%, oklab(0.610463 0.0499122 0.115787 / 0.04) 100%)">
        <div style="position: absolute; inset: 1px 32px 76px; background-color: oklab(0.610463 0.0499122 0.115787 / 0.1); filter: blur(64px)"></div>
        <div style="position: relative; z-index: 10; display: flex; gap: 12px; padding: 13px 17px">
          <div style="width: 212px; text-align: center"><li data-expect="contrast:review" style="position: relative; display: block; color: oklch(0.5553 0 0); font: 600 12px/22px sans-serif">API</li></div>
        </div>
      </div>`,
    name: "vike.dev feature grid heading over a blurred orange glow",
  },
  {
    html: `
      <div style="background: rgb(252, 252, 252)">
        <header style="position: sticky; top: 0; z-index: 50; height: 64px">
          <div style="position: absolute; inset: 0 0 auto">
            <nav style="display: flex; gap: 24px; padding: 21px 120px"><button style="border: 0; padding: 0; background: none; color: rgb(105, 99, 90); font: 14px sans-serif">Products</button></nav>
          </div>
        </header>
        <div style="height: 600px"></div>
        <div style="height: 900px; background: rgb(191, 190, 190)"></div>
        <p style="margin: 0; color: rgb(105, 99, 90); font: 14px sans-serif">Trusted by finance teams</p>
      </div>`,
    name: "hyperline.co nav in a transparent sticky header that gray content scrolls under",
  },
  {
    html: `
      <div style="background: rgb(252, 252, 252)">
        <header style="position: sticky; top: 0; z-index: 50; height: 64px">
          <nav style="display: flex; gap: 24px; padding: 21px 120px"><a href="#pricing" style="color: rgb(105, 99, 90); font: 14px sans-serif">Pricing</a></nav>
        </header>
        <div style="height: 600px"></div>
        <div style="height: 900px; background: rgb(244, 243, 240)"><p style="margin: 0; color: rgb(24, 24, 27); font: 32px sans-serif">Billing for modern finance teams</p></div>
      </div>`,
    name: "transparent sticky header over light content passes",
  },
  {
    html: `
      <article style="padding: 24px 32px; background: rgb(250, 250, 250)">
        <p style="margin: 0; color: rgb(119, 119, 119); font: 16px sans-serif">Most API errors return a JSON body</p>
      </article>
      <div class="pointer-events-none fixed inset-0 z-[80]" data-expect="contrast:review" style="position: fixed; inset: 0; z-index: 80; pointer-events: none">
        <div aria-hidden="true" style="position: absolute; top: 70px; left: 13px; width: 196px; height: 42px; border-radius: 0.55rem; box-shadow: rgba(0, 0, 0, 0.55) 0px 0px 0px 9999px; transition: top 0.15s, left 0.15s"></div>
      </div>`,
    name: "coolify.io docs text under an onboarding spotlight drawn with a wide box-shadow",
  },
  {
    html: `
      <style>
        html { background: rgb(39, 43, 51); }
        body::before { content: ""; position: fixed; inset: 0 0 auto; z-index: 1000; height: 2px; background: linear-gradient(270deg, rgb(209, 244, 250), rgb(121, 237, 131) 34.37%, rgb(32, 241, 245) 71.35%, rgb(209, 244, 250)); }
      </style>
      <nav style="position: sticky; top: 0; z-index: 200; height: 104px; background: rgb(39, 43, 51)">
        <a href="#home" style="display: inline-block; margin: 34px 60px; color: rgb(255, 255, 255); font: 600 16px sans-serif">Home</a>
      </nav>
      <p style="margin: 400px 60px 0; color: rgb(255, 255, 255); font: 16px sans-serif">Fine-grained authorization</p>
      <p data-expect="contrast:review" style="position: absolute; right: 0; top: 0; margin: 0; color: rgb(255, 255, 255); font: 12px/1 sans-serif">Beta</p>
      <div style="height: 2000px"></div>`,
    name: "openfga.dev text never met by a fixed two pixel bar at the top of the screen, text under it stays review",
  },
  {
    html: `
      <style>
        .tag { position: relative; display: inline-block; padding: 0 8px 0 16px; border: 1px solid rgb(218, 221, 225); border-left: 0; color: rgb(81, 47, 201); font: 16px/26px sans-serif; text-decoration: none; }
        .tag::before { content: ""; position: absolute; top: 13.1875px; left: -9.4375px; width: 18.875px; height: 18.875px; border-top: 1px solid rgb(218, 221, 225); border-left: 1px solid rgb(218, 221, 225); transform: translateY(-50%) rotate(-45deg); }
        .tag::after { content: ""; position: absolute; top: 13.1875px; left: 0; width: 8px; height: 8px; border: 1px solid rgb(218, 221, 225); border-radius: 50%; transform: translateY(-50%); }
        .over::before { left: 40px; }
      </style>
      <ul style="margin: 0; padding: 40px; list-style: none; background: rgb(255, 255, 255)">
        <li><a class="tag" href="#access">Access Requests<span style="margin-left: 8px; padding: 1.6px 6.4px; border-radius: 6.4px; color: rgb(0, 0, 0); background: rgb(235, 237, 240)">30</span></a></li>
        <li><a class="tag over" href="#audit" data-expect="contrast:review">Audit</a></li>
      </ul>`,
    name: "goteleport.com docs tag pill whose rotated pseudo-elements draw only borders beside the text, or over it",
  },
  {
    html: `
      <div style="position: relative; width: 345px; padding: 20px; background: rgb(255, 255, 255)">
        <div style="position: relative; padding: 20px 0; background-image: radial-gradient(at 100% 50%, rgb(242, 242, 242), rgb(255, 255, 255) 80%)">
          <ul style="margin: 0; padding: 0 20px; list-style: none; text-shadow: rgb(255, 255, 255) 0 1px 0; font: 15px/33px sans-serif">
            <li><a href="#draggable" style="color: rgb(77, 77, 77)">Draggable</a></li>
            <li><a href="#droppable" data-expect="contrast:certain" style="color: rgb(153, 153, 153)">Droppable</a></li>
          </ul>
        </div>
      </div>`,
    name: "jqueryui.com sidebar links with a white text shadow on a light radial gradient, where the light link fails over every tone even with the shadow at full strength",
  },
  {
    html: `
      <style>
        .details { display: flex; align-items: center; color: rgb(2, 47, 88); font: 600 15px sans-serif; text-shadow: rgba(255, 255, 255, 0.04) 1px 1px 1px; }
        .details::after { content: ""; display: block; width: 8.4375px; height: 8.4375px; margin-left: 15px; border-top: 2px solid rgb(24, 61, 109); border-right: 2px solid rgb(24, 61, 109); transform: rotate(45deg); }
        .tight::after { margin-left: 0; }
      </style>
      <div style="padding: 24px; border-radius: 8px; background: rgb(255, 255, 255)">
        <a class="details" href="#details">Show details</a>
        <a class="details tight" href="#more" data-expect="contrast:review">More</a>
      </div>`,
    name: "bunny.net and testmuai.com Cookiebot link with a rotated chevron beside the text in a flex row",
  },
  {
    html: `
      <section style="display: grid; grid-template-columns: 333px 1fr; padding: 24px; background: rgb(255, 255, 255)">
        <div style="position: relative; grid-area: 1 / 1 / 2 / -1">
          <canvas style="position: absolute; inset: 0; width: 100%; height: 100%"></canvas>
        </div>
        <nav style="z-index: 1; grid-area: 1 / 1; padding: 12px; background: rgb(255, 255, 255)">
          <button type="button" style="border: 0; background: none; font: 14px sans-serif"><span data-expect="contrast:certain" style="color: rgb(162, 174, 157)">Model APIs</span></button>
        </nav>
        <nav style="grid-area: 1 / 2; padding: 12px; background: rgb(255, 255, 255)">
          <span data-expect="contrast:review" style="color: rgb(162, 174, 157); font: 14px sans-serif">Training</span>
        </nav>
      </section>`,
    name: "baseten.co tabs on a z-indexed grid item above a positioned canvas",
  },
  {
    html: `
      <section style="display: grid; grid-template-columns: 333px 1fr; padding: 24px; background: rgb(255, 255, 255)">
        <div style="position: relative; grid-area: 1 / 1 / 2 / -1">
          <div style="position: absolute; inset: 0; background: rgb(0, 0, 0)"></div>
        </div>
        <nav style="z-index: 1; grid-area: 1 / 1; padding: 12px; background: rgb(255, 255, 255); visibility: hidden">
          <span data-expect-webkit="contrast:review" style="visibility: visible; color: rgb(170, 170, 170); font: 14px sans-serif">Hidden floor</span>
        </nav>
      </section>
      <section style="display: grid; grid-template-columns: 333px 1fr; padding: 24px; background: rgb(255, 255, 255)">
        <div style="position: relative; grid-area: 1 / 1 / 2 / -1">
          <div style="position: absolute; inset: 0; background: rgb(0, 0, 0)"></div>
        </div>
        <nav style="z-index: 1; grid-area: 1 / 1; padding: 30px; background: rgb(255, 255, 255) content-box">
          <span data-expect-webkit="contrast:review" style="display: block; margin: -28px 0 0 -28px; color: rgb(170, 170, 170); font: 14px sans-serif">Padding</span>
        </nav>
      </section>
      <section style="display: grid; grid-template-columns: 333px 1fr; padding: 24px; background: rgb(255, 255, 255)">
        <div style="position: relative; grid-area: 1 / 1 / 2 / -1">
          <div style="position: absolute; inset: 0; background: rgb(0, 0, 0)"></div>
        </div>
        <nav style="z-index: 1; grid-area: 1 / 1; border: 20px solid transparent; background: rgb(255, 255, 255) padding-box">
          <span data-expect-webkit="contrast:review" style="display: block; margin: -19px 0 0 -19px; color: rgb(170, 170, 170); font: 14px sans-serif">Border</span>
        </nav>
      </section>`,
    name: "a floor that is hidden or clips its background away from the text is judged on the painter under it, or stays review where the replay is off",
  },
  {
    html: `
      <div style="padding: 0 120px; background: rgb(255, 255, 255)">
        <div style="display: flex; gap: 32px">
          <div style="position: sticky; top: 74px; align-self: flex-start; width: 264px">
            <ul style="margin: 0; padding: 0; list-style: none; font: 14px/24px sans-serif">
              <li><a href="#why" data-expect="contrast:certain" style="color: rgb(121, 123, 130)">Why Quill</a></li>
            </ul>
          </div>
          <div style="flex: 1; height: 1600px">
            <pre style="margin: 0; padding: 16px; background: rgb(245, 245, 245); color: rgb(20, 20, 20)">npm install quill</pre>
          </div>
        </div>
        <div style="position: relative; display: flex; gap: 32px">
          <div style="position: sticky; top: 74px; align-self: flex-start; width: 264px">
            <a href="#api" data-expect="contrast:review" style="color: rgb(121, 123, 130); font: 14px/24px sans-serif">API</a>
          </div>
          <div style="flex: 1; height: 1600px"></div>
          <div style="position: absolute; left: 0; top: 900px; width: 100%; height: 200px; background: rgb(51, 51, 51)"></div>
        </div>
        <div style="height: 1200px"></div>
      </div>`,
    name: "quilljs.com docs sidebar that sticks over nothing but its page, and one that slides over a dark band",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255)">
        <div style="display: flex">
          <div style="position: sticky; top: 48px; align-self: flex-start; width: 240px; height: 48px">
            <div style="height: 774px; overflow: auto">
              <ul style="margin: 0; padding: 120px 0 0; list-style: none; height: 981px; font: 14px/26px sans-serif"><li><a href="#intro" style="color: rgb(33, 33, 33)">Introduction</a></li></ul>
            </div>
          </div>
          <div style="flex: 1; height: 2816px"></div>
        </div>
        <footer style="height: 34px; background: rgba(0, 0, 0, 0.87); color: rgb(255, 255, 255); font: 12px sans-serif">Copyright</footer>
      </div>`,
    name: "developer.copper.com sidebar that the page can never scroll down to its footer passes",
  },
  {
    html: `
      <div style="padding: 20px; background: rgb(128, 128, 128) linear-gradient(to right, rgb(255, 255, 255), rgb(250, 250, 250)); background-blend-mode: multiply">
        <p data-expect="contrast:certain" data-expect-webkit="contrast:review" style="margin: 0; color: rgb(85, 85, 85); font: 14px/22px sans-serif">Get started</p>
      </div>`,
    name: "jetify.com background layers blended with the background color fail on the blended color, or stay review where the replay is off",
  },
  {
    html: `
      <style>body { background: rgb(244, 244, 244) ${TEXTURE}; }</style>
      <p style="margin: 20px; color: rgb(0, 0, 0); font: 14px/22px sans-serif">Backbone.js gives structure to web applications</p>
      <div style="padding: 20px; background: ${NOISE}"><p data-expect="contrast:review" style="margin: 0; color: rgb(119, 119, 119); font: 14px/22px sans-serif">Models and views</p></div>`,
    name: "backbonejs.org black text on a light texture image, gray text on a noisy one",
  },
  {
    html: `
      <div style="position: fixed; right: 0; bottom: 0; left: 0; z-index: 50; padding: 32px; background-image: linear-gradient(to right bottom in oklab, rgb(255, 114, 75) 0px, rgb(209, 63, 19) 100%)">
        <button type="button" style="padding: 10px 24px; border: 0; color: rgb(165, 49, 15); background-image: linear-gradient(to right bottom, rgb(255, 255, 255), rgb(255, 255, 255)); font: 600 16px sans-serif">Accept All</button>
        <button type="button" style="padding: 10px 24px; border: 0; color: rgb(165, 49, 15); background-image: linear-gradient(to right bottom, rgba(255, 255, 255, 0.5), rgb(255, 255, 255)); font: 600 16px sans-serif">Decline</button>
      </div>`,
    name: "tina.io cookie buttons with a flat or a translucent gradient on a gradient banner",
  },
  {
    html: `
      <style>
        body { background: rgb(21, 21, 21); }
        body::before { content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none; background-image: radial-gradient(95% 65% at 32% -14%, rgba(240, 239, 236, 0.05), rgba(0, 0, 0, 0) 60%); mask-image: linear-gradient(rgb(0, 0, 0) 0%, rgb(0, 0, 0) 48%, rgba(0, 0, 0, 0) 90%); }
      </style>
      <h1 style="margin: 40px; color: rgb(240, 239, 236); font: 500 48px sans-serif">Managed Agent Platform</h1>
      <p data-expect="contrast:certain" style="margin: 40px; color: rgb(80, 80, 80); font: 16px sans-serif">Trusted by teams</p>`,
    name: "ellipsis.dev hero text under a masked full-screen glow",
  },
  {
    html: `
      <style>body::before { content: ""; position: fixed; right: 0; left: 0; top: 250px; z-index: -1; height: 50px; background: rgb(0, 0, 0); }</style>
      <div style="height: 200px; margin-top: 100px; overflow-y: auto">
        <p data-expect="contrast:review" style="margin: 0; color: rgb(60, 60, 60); font: 14px sans-serif">Inbox</p>
        <div style="height: 600px"></div>
      </div>`,
    name: "openfga.dev text in an inner scroller can scroll over a fixed bar under it",
  },
  {
    html: `
      <style>body { background: rgb(64, 255, 255) ${tinted("rgba(191, 0, 255, 0.8667)")}; }</style>
      <p data-expect="contrast:review" style="margin: 20px; color: rgb(0, 0, 0); font: 16px sans-serif">Translucent image</p>`,
    name: "an image at one alpha is judged at that alpha, not at sampled ones",
  },
  {
    html: `
      <style>
        .dip { position: relative; z-index: 0; padding: 20px; background: rgb(64, 255, 255); }
        .dip::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(rgb(191, 0, 255), rgb(191, 0, 255)); mask-image: linear-gradient(to right, #000 0%, rgba(0, 0, 0, 0.875) 30%, rgba(0, 0, 0, 0.875) 70%, transparent 100%); }
      </style>
      <div class="dip"><p data-expect="contrast:review" style="margin: 0; color: rgb(0, 0, 0); font: 16px sans-serif">Text over a masked band that spans the whole width</p></div>`,
    name: "a masked gradient pseudo-element is bounded at every alpha below its own",
  },
  {
    html: `
      <style>
        .tile { position: relative; isolation: isolate; margin: 4px; padding: 4px 8px; background: rgb(255, 255, 255); }
        .wash, .wash::before { position: absolute; inset: 0; background-image: ${tinted("rgb(197, 212, 191)")}; }
        .wash { z-index: -1; opacity: 0.2; }
        .wash::before { content: ""; }
        .tile p { margin: 0; color: rgb(150, 150, 150); font: 14px sans-serif; }
      </style>
      ${Array.from({ length: 24 }, (_, index) => `<div class="tile"><div class="wash"></div><p data-expect="contrast:certain">Lane ${index}</p></div>`).join("")}`,
    name: "nuvocargo.com image colors stay the same however many texts share the image",
  },
  {
    html: `
      <div style="background: rgb(0, 0, 0); padding: 20px">
        <button data-expect-webkit="contrast:review" style="position: relative; isolation: isolate; display: inline-flex; height: 40px; align-items: center; padding: 0 18px; border: 0; border-radius: 9999px; background: rgb(10, 10, 11); color: rgb(10, 10, 11); font: 600 14px/20px sans-serif">
          <span style="pointer-events: none; position: absolute; inset: 0; z-index: -10; border-radius: inherit; background-image: radial-gradient(100% 100% at 50% 0%, rgb(84, 255, 209) 56%, rgb(73, 181, 250) 100%)"></span>
          Start trial
        </button>
        <button data-expect="contrast:certain" style="position: relative; display: inline-flex; height: 40px; align-items: center; padding: 0 18px; border: 0; border-radius: 9999px; background: rgb(10, 10, 11); color: rgb(40, 40, 40); font: 600 14px/20px sans-serif">
          <span style="pointer-events: none; position: absolute; inset: 0; z-index: -10; border-radius: inherit; background-image: radial-gradient(100% 100% at 50% 0%, rgb(84, 255, 209) 56%, rgb(73, 181, 250) 100%)"></span>
          Start trial
        </button>
      </div>`,
    name: "instatus.com text over a negative z-index gradient inside an isolated button is never judged on the button's fill",
  },
  {
    html: `
      <style>
        .terminal { height: 200px; border-radius: 8px; overflow: hidden; background: rgb(10, 10, 10); box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25); }
        .soft { height: 200px; border-radius: 8px; background: rgb(10, 10, 10); box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
        .caption { margin: 12px 0 0; text-align: center; font: 12px/16px sans-serif; }
      </style>
      <div style="background: rgb(255, 255, 255); padding: 20px 20px 80px">
        <div class="terminal"></div>
        <p class="caption" data-expect="contrast:certain" data-expect-webkit="contrast:review" style="color: rgb(106, 114, 130)">The <a href="#t" data-expect="contrast:certain" data-expect-webkit="contrast:review" style="color: inherit">tutorial spider</a>, crawling quotes.toscrape.com</p>
        <div class="terminal" style="margin-top: 40px"></div>
        <p class="caption" style="color: rgb(51, 51, 51)">Ink dark enough for the shadow</p>
        <div class="terminal" style="margin-top: 40px"></div>
        <p class="caption" data-expect="contrast:certain" style="color: rgb(153, 153, 153)">Ink too light even on white</p>
        <div class="terminal" style="margin-top: 40px"></div>
        <p class="caption" style="margin-top: 70px; color: rgb(106, 114, 130)">Below where the shadow reaches</p>
        <div class="soft" style="margin-top: 40px"></div>
        <p class="caption" style="color: rgb(106, 114, 130)">A small shadow that stops short</p>
      </div>`,
    name: "scrapy.org caption in the drop shadow of the terminal card above it",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255)">
        <header style="position: relative; height: 40px; background: rgb(255, 255, 255); box-shadow: rgba(0, 0, 0, 0.15) 0px 2px 8px 0px"></header>
        <nav style="height: 60px; overflow: auto; font: 14px/20px sans-serif">
          <a href="#m" style="display: block; color: rgb(2, 48, 58)">Gradle User Manual</a>
          <a href="#g" data-expect="contrast:review" style="display: block; margin-top: -20px; padding-left: 200px; color: rgb(118, 118, 118)">Getting Started</a>
          <a href="#t" style="display: block; color: rgb(118, 118, 118)">Troubleshooting</a>
          <div style="height: 200px"></div>
        </nav>
      </div>`,
    name: "docs.gradle.org sidebar links under the header's small shadow",
  },
  {
    html: `
      <style>
        .bar { display: flex; gap: 24px; padding: 20px; background: rgb(25, 39, 56); font: 14px sans-serif; }
        .link { position: relative; display: inline-block; padding: 2px 4px; }
        .pw { position: relative; z-index: 1; overflow: clip; }
        .pw p { margin: 0; color: rgb(238, 242, 245); }
        .wipe { position: absolute; inset: 0; background: rgb(238, 242, 245); }
      </style>
      <nav class="bar" style="width: max-content">
        <a class="link" href="#a"><div class="pw"><p>About</p></div><div class="wipe" style="clip-path: inset(100% 0% 0%)"></div></a>
        <a class="link" href="#t"><div class="pw"><p>Technology</p></div><div class="wipe" style="clip-path: inset(0% 100% 0% 0%)"></div></a>
        <a class="link" href="#o"><div class="pw"><p>Orion</p></div><div class="wipe" style="clip-path: circle(0px)"></div></a>
        <a class="link" href="#n"><div class="pw"><p>News</p></div><div style="clip-path: inset(50% 50%)"><div class="wipe"></div></div></a>
        <a class="link" href="#b"><div class="pw"><p data-expect="contrast:review">Blog</p></div><div class="wipe" style="clip-path: inset(40% 0% 0%)"></div></a>
        <a class="link" href="#f"><div class="pw"><p data-expect="contrast:certain" data-expect-webkit="contrast:review">Faq</p></div><div class="wipe" style="clip-path: inset(0px 0px 1px)"></div></a>
        <a class="link" href="#c"><div class="pw"><p data-expect="contrast:review">Careers</p></div><div class="wipe" style="clip-path: inset(10% 20%)"></div></a>
      </nav>`,
    name: "helionenergy.com nav hover wipe clipped away to nothing",
  },
  {
    html: `
      <style>
        .docs a { position: relative; display: block; height: 24px; padding: 4px 12px; overflow: hidden; background: rgb(249, 249, 249); color: rgb(51, 51, 51); font: 14px/24px sans-serif; }
        .docs a::before { content: ""; float: left; width: 16px; height: 16px; margin: 4px 10px 0 0; background: rgb(0, 0, 0); }
        .docs a.tight::before { margin-right: -60px; }
        .docs span { display: block; overflow: hidden; }
      </style>
      <nav class="docs">
        <a href="#css"><span>CSS</span></a>
        <a href="#html">HTML</a>
        <a href="#js" class="tight"><span data-expect="contrast:review">JavaScript</span></a>
      </nav>`,
    name: "devdocs.io sidebar sprite floated beside the link text",
  },
  {
    html: `
      <style>
        .bar a { display: flex; align-items: center; padding: 0 12px; height: 64px; background: rgb(255, 252, 249); color: rgb(44, 36, 40); font: 500 14px sans-serif; }
        .bar a::after { content: ""; display: block; width: 11px; height: 11px; margin: -1px 0 0 4px; background: rgb(117, 105, 113); }
        .bar a.over::after { margin-left: -40px; }
      </style>
      <nav class="bar">
        <a href="#v"><span>mise-versions</span></a>
        <a href="#o" class="over"><span data-expect="contrast:review">mise-versions</span></a>
      </nav>`,
    name: "mise.jdx.dev external link icon after the text in a flex row",
  },
  {
    html: `
      <style>
        .releases span { display: block; color: rgb(139, 34, 82); background: rgb(255, 252, 249); font: 600 15px sans-serif; }
        .releases span::before { content: ""; display: inline-block; width: 5px; height: 5px; margin: 0 7px 2px 1.4px; border-right: 1px solid; border-bottom: 1px solid; transform: rotate(-45deg); }
        .releases span.over::before { width: 30px; height: 12px; margin-right: -30px; background: rgb(139, 34, 82); transform: none; }
      </style>
      <div class="releases">
        <span>2026.12.5</span>
        <span class="over" data-expect="contrast:review">2026.12.4</span>
      </div>`,
    name: "mise.jdx.dev release version after a rotated inline chevron",
  },
  {
    html: `
      <style>
        .menu { width: 115px; background: rgb(255, 255, 255); font: 500 16px/26px sans-serif; }
        .menu a { color: rgb(28, 30, 33); }
        .menu a::after { content: ""; display: inline-block; position: relative; top: 2px; margin-left: 5px; border: 6px solid transparent; border-top-color: currentcolor; border-bottom: 0; transform: translateY(-50%); }
        .menu a.high::after { transform: translateY(-300%); }
        .menu a.tall::after { border-top-width: 20px; }
      </style>
      <div class="menu">
        <a>30.5</a><br>
        <a>Documentation pages</a><br>
        <a style="color: rgb(150, 150, 150)" data-expect="contrast:certain">29.7</a><br>
        <a class="high" data-expect="contrast:review">Documentation pages</a><br>
        <a class="tall" data-expect="contrast:review">Documentation pages</a>
      </div>`,
    name: "docusaurus.io, playwright.dev and jestjs.io version menu with a lifted caret after the text",
  },
  {
    html: `
      <style>
        html { overflow: auto; }
        .page { position: relative; }
        .page::after { content: ""; position: fixed; top: 80px; right: 24px; width: 85px; height: 225px; z-index: 10; background: rgb(200, 0, 0); }
        .page.wide::after { left: 0; right: 0; width: auto; }
        .page h1 { margin: 0; width: 300px; color: rgb(17, 17, 17); font: 30px sans-serif; }
      </style>
      <div class="page"><h1>Introduction to Compute</h1><div style="height: 2000px"></div></div>`,
    name: "fal.ai docs column with a fixed decoration to the side of the text",
  },
  {
    html: `
      <style>
        html { overflow: auto; }
        .page { position: relative; }
        .page::after { content: ""; position: fixed; top: 0; left: 0; width: 400px; height: 225px; z-index: 10; background: rgba(200, 0, 0, 0.5); }
        .page h1 { margin: 0; width: 300px; color: rgb(17, 17, 17); font: 30px sans-serif; }
      </style>
      <div class="page"><h1>Introduction to Compute</h1><div style="height: 2000px"></div></div>`,
    name: "fal.ai docs column with a fixed decoration over the text",
  },
  {
    html: `
      <style>
        .page { position: relative; width: 400px; height: 120px; margin-bottom: 10px; background: rgb(255, 255, 255) ${PAGE} no-repeat 0 0; font: 14px sans-serif; }
        .page span { position: absolute; top: 50px; color: rgb(0, 0, 0); white-space: nowrap; }
        .page .light { color: rgb(255, 255, 255); }
        .veil { position: relative; height: 40px; background: ${VEIL} no-repeat 0 0; }
        .veil span { position: absolute; top: 12px; }
      </style>
      <div class="page"><span style="left: 240px">search samba.org</span><span class="light" style="left: 20px">think Samba</span></div>
      <div class="page" style="background-size: 200px 60px"><span style="left: 120px; top: 70px">Releases</span><span style="left: 60px; top: 10px" data-expect="contrast:${REPLAYS ? "certain" : "review"}">Where is Steve?</span></div>
      <div class="page" style="background-repeat: repeat-x; background-size: 100px 120px; width: 400px"><span style="left: 256px">Go</span><span style="left: 256px; top: 80px" data-expect="contrast:${REPLAYS ? "certain" : "review"}">get Samba</span></div>
      <div class="page"><span style="left: 20px" data-expect="contrast:certain">On the dark half</span><span style="left: 160px" data-expect="contrast:${REPLAYS ? "certain" : "review"}">Across both halves</span></div>
      <div class="page" style="background-position: 200px 0"><span style="left: 20px">Before the image</span><span style="left: 220px" data-expect="contrast:certain">Where it starts</span></div>
      <div class="page"><div class="veil"><span style="left: 240px">search samba.org:</span><span class="light" style="left: 20px">hack Samba</span></div></div>
      <div class="page"><div class="veil"><span style="left: 20px" data-expect="contrast:certain">contact Samba</span></div></div>`,
    name: "samba.org text bounded by the part of a page image under it",
  },
  {
    html: `
      <style>
        .stage { padding: 20px; background: rgb(8, 8, 8); font: 16px sans-serif; }
        .shell { position: relative; width: 400px; margin-bottom: 20px; }
        .frame { position: absolute; inset: 0; width: 100%; height: 100%; }
        .content { position: relative; padding: 16px; color: rgb(240, 240, 240); }
        .content p { color: rgb(160, 160, 160); }
      </style>
      <section class="stage">
        <div class="shell">
          <svg class="frame" aria-hidden="true" viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M 16 0 H 384 A 16 16 0 0 1 400 16 V 104 A 16 16 0 0 1 384 120 H 16 A 16 16 0 0 1 0 104 V 16 A 16 16 0 0 1 16 0 Z" vector-effect="non-scaling-stroke" style="fill: transparent; stroke: transparent; stroke-width: 0"></path></svg>
          <div class="content"><h3>Free</h3><p>Build and test your first agents.</p></div>
        </div>
        <div class="shell">
          <svg class="frame" aria-hidden="true" viewBox="0 0 400 120" preserveAspectRatio="none"><title>frame</title><g><path d="M 16 0 H 384 A 16 16 0 0 1 400 16 V 104 A 16 16 0 0 1 384 120 H 16 A 16 16 0 0 1 0 104 V 16 A 16 16 0 0 1 16 0 Z" vector-effect="non-scaling-stroke" style="fill: transparent; stroke: transparent; stroke-width: 0"></path></g></svg>
          <div class="content"><h3>Free</h3><p>Build and test your first agents.</p></div>
        </div>
        <div class="shell">
          <svg class="frame" aria-hidden="true" viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M 16 0 H 384 A 16 16 0 0 1 400 16 V 104 A 16 16 0 0 1 384 120 H 16 A 16 16 0 0 1 0 104 V 16 A 16 16 0 0 1 16 0 Z" vector-effect="non-scaling-stroke" style="fill: none; stroke: none; stroke-width: 0"></path></svg>
          <div class="content"><h3>Free</h3><p>Build and test your first agents.</p></div>
        </div>
        <div class="shell">
          <svg class="frame" aria-hidden="true" viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M 16 0 H 384 A 16 16 0 0 1 400 16 V 104 A 16 16 0 0 1 384 120 H 16 A 16 16 0 0 1 0 104 V 16 A 16 16 0 0 1 16 0 Z" vector-effect="non-scaling-stroke" style="fill: rgb(240, 240, 240); stroke: transparent; stroke-width: 0"></path></svg>
          <div class="content"><h3 data-expect="contrast:certain" data-expect-webkit="contrast:review">Free</h3><p data-expect="contrast:certain" data-expect-webkit="contrast:review">Build and test your first agents.</p></div>
        </div>
        <div class="shell">
          <svg class="frame" aria-hidden="true" viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M 16 0 H 384 A 16 16 0 0 1 400 16 V 104 A 16 16 0 0 1 384 120 H 16 A 16 16 0 0 1 0 104 V 16 A 16 16 0 0 1 16 0 Z" vector-effect="non-scaling-stroke" style="fill: transparent; stroke: rgb(240, 240, 240); stroke-width: 40"></path></svg>
          <div class="content"><h3 data-expect="contrast:review">Free</h3><p data-expect="contrast:review">Build and test your first agents.</p></div>
        </div>
        <div class="shell">
          <svg class="frame" aria-hidden="true" viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M 16 0 H 384 A 16 16 0 0 1 400 16 V 104 A 16 16 0 0 1 384 120 H 16 A 16 16 0 0 1 0 104 V 16 A 16 16 0 0 1 16 0 Z" vector-effect="non-scaling-stroke" style="fill: transparent; stroke: transparent; stroke-width: 0"></path><text x="20" y="60" fill="rgb(240, 240, 240)">Free</text></svg>
          <div class="content"><h3 data-expect="contrast:review">Free</h3><p data-expect-webkit="contrast:review">Build and test your first agents.</p></div>
        </div>
      </section>`,
    name: "mastra.ai pricing cards over an svg frame whose path paints nothing",
  },
  {
    html: `
      <main style="overflow: hidden auto; background: rgb(0, 0, 0); font: 16px sans-serif">
        <div style="width: calc(100% + 16px); height: 1px"></div>
        <div style="display: flex">
          <div style="width: 300px"><div style="height: 1200px"></div><div style="height: 200px; margin-right: -200px; background: rgb(240, 240, 240)"></div></div>
          <div style="width: 300px"><div style="position: sticky; top: 0; color: rgb(255, 255, 255)"><h1>shut up warren tee</h1><p>lol lmao</p></div></div>
        </div>
        <div style="height: 3000px"></div>
      </main>`,
    name: "swag.htmx.org sticky column in a scroll box that cannot scroll",
  },
  {
    html: `
      <main style="background: rgb(0, 0, 0); font: 16px sans-serif">
        <div style="width: calc(100% + 16px); height: 1px"></div>
        <div style="display: flex">
          <div style="width: 300px"><div style="height: 1200px"></div><div style="height: 200px; margin-right: -200px; background: rgb(240, 240, 240)"></div></div>
          <div style="width: 300px"><div style="position: sticky; top: 0; color: rgb(255, 255, 255)"><h1>shut up warren tee</h1><p>lol lmao</p></div></div>
        </div>
        <div style="height: 3000px"></div>
      </main>`,
    name: "swag.htmx.org sticky column that slides over a light block on the page",
  },
  {
    html: `
      <main style="height: 600px; overflow: hidden auto; background: rgb(0, 0, 0); font: 16px sans-serif">
        <div style="width: calc(100% + 16px); height: 1px"></div>
        <div style="display: flex">
          <div style="width: 300px"><div style="height: 1200px"></div><div style="height: 200px; margin-right: -200px; background: rgb(240, 240, 240)"></div></div>
          <div style="width: 300px"><div style="position: sticky; top: 0; color: rgb(255, 255, 255)"><h1>shut up warren tee</h1><p>lol lmao</p></div></div>
        </div>
        <div style="height: 3000px"></div>
      </main>`,
    name: "swag.htmx.org sticky column in a scroll box that scrolls",
  },
  {
    html: `
      <style>
        .doc { display: flex; background: rgb(255, 255, 255); font: 14px/20px sans-serif; }
        .doc main { width: 400px; padding-top: 600px; }
        .doc aside { width: 200px; }
        .toc { position: sticky; top: 0; height: 200px; overflow: auto; }
        .toc a { display: block; color: rgb(82, 88, 96); }
        .doc + footer { height: 300px; background: rgb(48, 48, 48); }
      </style>
      <div class="doc">
        <main><div style="position: relative; height: 200px; overflow: hidden; background: rgb(30, 30, 30)"><div style="position: absolute; inset: 0 auto auto 0; width: 16777216px; height: 200px; background: rgb(30, 30, 30)"></div></div><div style="height: 1400px"></div></main>
        <aside><div class="toc"><a href="#a">Authentication</a><div style="height: 700px"></div><a href="#d">Deep link</a></div></aside>
      </div>
      <footer></footer>`,
    name: "mikro-orm.io sticky table of contents beside an editor layer its overflow clips",
  },
  {
    html: `
      <style>
        .doc { display: flex; background: rgb(255, 255, 255); font: 14px/20px sans-serif; }
        .doc main { width: 400px; padding-top: 600px; }
        .doc aside { width: 200px; }
        .toc { position: sticky; top: 0; height: 200px; overflow: auto; }
        .toc a { display: block; color: rgb(82, 88, 96); }
        .doc + footer { height: 300px; background: rgb(48, 48, 48); }
      </style>
      <div class="doc">
        <main><div style="position: relative; height: 200px; overflow: visible; background: rgb(30, 30, 30)"><div style="position: absolute; inset: 0 auto auto 0; width: 16777216px; height: 200px; background: rgb(30, 30, 30)"></div></div><div style="height: 1400px"></div></main>
        <aside><div class="toc"><a href="#a">Authentication</a><div style="height: 700px"></div><a href="#d">Deep link</a></div></aside>
      </div>
      <footer></footer>`,
    name: "mikro-orm.io sticky table of contents beside an editor layer that overflows across it",
  },
  {
    html: `
      <style>
        .doc { display: flex; background: rgb(255, 255, 255); font: 14px/20px sans-serif; }
        .doc main { width: 400px; padding-top: 600px; }
        .doc aside { width: 200px; }
        .toc { position: sticky; top: 0; height: 200px; overflow: auto; }
        .toc a { display: block; color: rgb(82, 88, 96); }
        .doc + footer { height: 300px; background: rgb(48, 48, 48); }
      </style>
      <div class="doc">
        <main><div style="height: 200px; overflow: hidden; background: rgb(30, 30, 30)"><div style="position: absolute; inset: 0 auto auto 0; width: 16777216px; height: 200px; background: rgb(30, 30, 30)"></div></div><div style="height: 1400px"></div></main>
        <aside><div class="toc"><a href="#a" data-expect="contrast:review">Authentication</a><div style="height: 700px"></div><a href="#d" data-expect="contrast:review">Deep link</a></div></aside>
      </div>
      <footer></footer>`,
    name: "mikro-orm.io sticky table of contents beside a layer whose containing block is outside the clip",
  },
  {
    html: `
      <style>
        .doc { display: flex; background: rgb(255, 255, 255); font: 14px/20px sans-serif; }
        .doc main { width: 400px; padding-top: 600px; }
        .doc aside { width: 200px; }
        .toc { position: sticky; top: 0; height: 200px; overflow: auto; }
        .toc a { display: block; color: rgb(82, 88, 96); }
        .doc + footer { height: 300px; background: rgb(48, 48, 48); }
      </style>
      <div class="doc">
        <main><div style="position: relative; width: 600px; height: 40px; background: rgb(30, 30, 30)"></div><div style="height: 1400px"></div></main>
        <aside><div class="toc"><a href="#a">Authentication</a><div style="height: 700px"></div><a href="#d">Deep link</a></div></aside>
      </div>
      <footer></footer>`,
    name: "mikro-orm.io sticky table of contents that slides over a dark band",
  },
  {
    html: `
      <style>
        .docs { display: flex; font: 14px/20px sans-serif; }
        .docs aside { width: 200px; }
        .docs .view { position: sticky; top: 0; height: 240px; }
        .docs nav { height: 200px; overflow: hidden auto; }
        .docs nav a { display: block; color: rgb(28, 30, 33); }
        .docs main { width: 400px; padding-top: 600px; }
        .docs + footer { height: 300px; background: rgb(48, 48, 48); }
      </style>
      <div class="docs">
        <aside><div class="view"><nav><a href="#c">Collection</a><div style="height: 700px"></div><a href="#e">EntityManager</a></nav></div></aside>
        <main><div style="height: 1400px"></div></main>
      </div>
      <footer></footer>`,
    name: "mikro-orm.io sticky sidebar whose inner menu scroller ends above the footer",
  },
  {
    html: `
      <style>
        .docs { display: flex; font: 14px/20px sans-serif; }
        .docs aside { width: 200px; }
        .docs .view { position: sticky; top: 0; height: 240px; }
        .docs nav { height: 200px; overflow: hidden auto; }
        .docs nav a { display: block; color: rgb(28, 30, 33); }
        .docs main { width: 400px; padding-top: 600px; }
        .docs + footer { height: 300px; background: rgb(48, 48, 48); }
      </style>
      <div class="docs">
        <aside><div class="view"><nav><a href="#c">Collection</a><div style="height: 700px"></div><a href="#e">EntityManager</a></nav></div></aside>
        <main><div style="margin-left: -200px; width: 600px; height: 40px; background: rgb(30, 30, 30)"></div><div style="height: 1400px"></div></main>
      </div>
      <footer></footer>`,
    name: "mikro-orm.io sticky sidebar that slides over a dark band",
  },
  {
    html: `
      <style>
        .app { position: relative; z-index: 1; height: 600px; overflow: hidden; }
        .settings { position: absolute; top: 0; left: 0; z-index: 3; height: 600px; }
        .item input { position: absolute; top: 8px; right: 12px; width: 16px; height: 16px; margin: 0; }
        .side { position: absolute; top: 48px; left: 0; z-index: 2; width: 320px; height: 400px; overflow: hidden scroll; background: rgb(249, 249, 249); }
        .head { position: sticky; top: 0; z-index: 1; display: flex; flex-wrap: wrap; justify-content: space-between; margin-right: 1px; padding: 8px 12px 4px; height: 56px; background: linear-gradient(rgb(249, 249, 249), rgb(249, 249, 249) 75%, rgba(249, 249, 249, 0)); color: rgb(102, 102, 102); font: 600 12px / 24px sans-serif; }
        .head span, .head label { display: block; }
        .head input { display: block; width: 100%; height: 28px; margin: 4px 0 0; padding: 0 8px; border: 1px solid rgb(225, 225, 225); background: rgb(255, 255, 255); }
        .item { position: relative; display: block; padding: 4px 12px; height: 24px; overflow: hidden; white-space: nowrap; background: rgb(249, 249, 249); box-shadow: inset -1px 0 rgb(225, 225, 225); color: rgb(51, 51, 51); font: 14px / 24px sans-serif; }
        .item::before { content: ""; float: left; width: 16px; height: 16px; margin: 4px 10px 0 0; background: ${halves(256, 256, "rgb(102, 102, 102)", "rgb(249, 249, 249)")} -48px -32px / 256px 256px; }
        .item span { display: block; overflow: hidden; }
      </style>
      <div class="app">
        <form class="settings">
          <div class="side">
            <div class="list">
              <div class="head"><span>Documentation</span><label>Enable</label><input type="search" aria-label="Filter documentation"></div>
              ${'<label class="item"><input type="checkbox" checked><span>CSS</span></label>'.repeat(40)}
            </div>
          </div>
        </form>
      </div>`,
    name: "devdocs.io settings list head whose fill hides the sprite rows scrolling under it",
  },
  {
    html: `
      <style>
        .app { position: relative; z-index: 1; height: 600px; overflow: hidden; }
        .settings { position: absolute; top: 0; left: 0; z-index: 3; height: 600px; }
        .item input { position: absolute; top: 8px; right: 12px; width: 16px; height: 16px; margin: 0; }
        .side { position: absolute; top: 48px; left: 0; z-index: 2; width: 320px; height: 400px; overflow: hidden scroll; background: rgb(249, 249, 249); }
        .head { position: sticky; top: 0; z-index: 1; display: flex; flex-wrap: wrap; justify-content: space-between; margin-right: 1px; padding: 8px 12px 4px; height: 56px; background: transparent; color: rgb(102, 102, 102); font: 600 12px / 24px sans-serif; }
        .head span, .head label { display: block; }
        .head input { display: block; width: 100%; height: 28px; margin: 4px 0 0; padding: 0 8px; border: 1px solid rgb(225, 225, 225); background: rgb(255, 255, 255); }
        .item { position: relative; display: block; padding: 4px 12px; height: 24px; overflow: hidden; white-space: nowrap; background: rgb(249, 249, 249); box-shadow: inset -1px 0 rgb(225, 225, 225); color: rgb(51, 51, 51); font: 14px / 24px sans-serif; }
        .item::before { content: ""; float: left; width: 16px; height: 16px; margin: 4px 10px 0 0; background: ${halves(256, 256, "rgb(102, 102, 102)", "rgb(249, 249, 249)")} -48px -32px / 256px 256px; }
        .item span { display: block; overflow: hidden; }
      </style>
      <div class="app">
        <form class="settings">
          <div class="side">
            <div class="list">
              <div class="head"><span>Documentation</span><label>Enable</label><input type="search" aria-label="Filter documentation"></div>
              ${'<label class="item"><input type="checkbox" checked><span>CSS</span></label>'.repeat(40)}
            </div>
          </div>
        </form>
      </div>`,
    name: "devdocs.io settings list head with no fill over sprite rows scrolling under it",
  },
  {
    html: `
      <div style="display: flex; flex-direction: column; align-items: center; background: rgb(245, 245, 245)">
        <header style="position: sticky; top: 0; z-index: 50; display: flex; justify-content: flex-end; width: 100%; height: 64px; padding: 22px 120px 0; box-sizing: border-box">
          <a href="#stars" data-expect="contrast:certain" style="color: rgb(113, 113, 122); font: 500 14px / 20px sans-serif">31.4k</a>
        </header>
        <div style="position: relative; width: 100%; height: 1600px">
          <img alt="" src="${PHOTO}" style="position: absolute; top: 300px; right: 0; width: 400px; height: 300px">
        </div>
      </div>`,
    name: "heroui.com sticky header star count that fails where it rests, above a hero image far down its path",
  },
  {
    html: `
      <div style="position: relative; display: flex; flex-direction: column; align-items: center; background: rgb(245, 245, 245)">
        <img alt="" src="${PHOTO}" style="position: absolute; top: 0; right: 0; width: 400px; height: 64px">
        <header style="position: sticky; top: 0; z-index: 50; display: flex; justify-content: flex-end; width: 100%; height: 64px; padding: 22px 120px 0; box-sizing: border-box">
          <a href="#stars" data-expect="contrast:review" style="color: rgb(113, 113, 122); font: 500 14px / 20px sans-serif">31.4k</a>
        </header>
        <div style="height: 1600px"></div>
      </div>`,
    name: "heroui.com sticky header star count over a hero image where it rests",
  },
  {
    html: `
      <div style="height: 400px; overflow: hidden auto">
        <div style="position: relative; background: rgb(255, 255, 255)">
          <header style="position: relative; z-index: 150; height: 160px; background: rgb(255, 255, 255)">
            <div style="position: relative; z-index: 20; padding: 14px 120px">
              <ul style="display: flex; margin: 0; padding: 0; list-style: none"><li style="position: relative"><a href="#en" data-expect="contrast:certain" style="color: rgb(136, 136, 136); font: 14px / 20px sans-serif">English</a></li></ul>
            </div>
          </header>
          <div style="height: 1200px"></div>
          <button type="button" style="position: fixed; z-index: -1; left: 100px; bottom: 0; width: 200px; height: 60px; border: 0; background: rgb(0, 0, 0); color: rgb(255, 255, 255)"><i>top</i></button>
        </div>
      </div>`,
    name: "yna.co.kr header language link above a fixed scroll-top button below its opaque header",
  },
  {
    html: `
      <div style="height: 100vh; overflow: hidden auto">
        <div style="position: relative">
          <header style="position: relative; z-index: 150; height: 160px">
            <div style="position: relative; z-index: 20; padding: 14px 120px">
              <ul style="display: flex; margin: 0; padding: 0; list-style: none"><li style="position: relative"><a href="#en" data-expect="contrast:review" style="color: rgb(136, 136, 136); font: 14px / 20px sans-serif">English</a></li></ul>
            </div>
          </header>
          <div style="height: 1200px"></div>
          <button type="button" style="position: fixed; z-index: -1; left: 100px; bottom: 0; width: 200px; height: 60px; border: 0; background: rgb(0, 0, 0); color: rgb(255, 255, 255)"><i>top</i></button>
        </div>
      </div>`,
    name: "yna.co.kr header language link with no header fill over a fixed black button it scrolls past",
  },
  {
    html: `
      <div style="display: flex; background: rgb(255, 255, 255)">
        <aside style="position: sticky; top: 0; align-self: flex-start; width: 280px; height: 400px; backdrop-filter: blur(24px)">
          <a href="#cache" style="display: block; padding: 16px; color: rgb(14, 13, 12); font: 14px / 20px sans-serif">Cache-aware routing</a>
        </aside>
        <div style="flex: 1; height: 1600px"></div>
      </div>`,
    name: "docs.merge.dev sidebar whose backdrop blur only ever sees the white page",
  },
  {
    html: `
      <div style="position: relative; display: flex; background: rgb(255, 255, 255)">
        <aside style="position: sticky; top: 0; align-self: flex-start; width: 280px; height: 400px; backdrop-filter: blur(24px)">
          <a href="#cache" style="display: block; padding: 16px; color: rgb(14, 13, 12); font: 14px / 20px sans-serif">Cache-aware routing</a>
        </aside>
        <div style="flex: 1; height: 1600px"></div>
        <div style="position: absolute; top: 500px; left: 0; width: 100%; height: 200px; background: rgb(20, 20, 20)"></div>
      </div>`,
    name: "docs.merge.dev sidebar whose backdrop blur slides over a dark band",
  },
  {
    html: `
      <div style="height: 400px; overflow: hidden auto">
        <div style="background: rgb(0, 5, 20)">
          <div style="position: fixed; top: 16px; left: 0; width: 100%; height: 50px">
            <div style="margin-left: 120px; width: 600px; height: 50px; background: rgba(0, 5, 20, 0.8)">
              <div style="display: inline-block; margin: 10px 16px; backdrop-filter: blur(20px)"><div style="padding: 4px 16px; color: rgb(249, 249, 252); font: 15px / 22px sans-serif">Platform</div></div>
            </div>
          </div>
          <div style="height: 300px"></div>
          <div style="height: 400px; background: rgb(255, 255, 255)"></div>
          <div style="height: 600px"></div>
        </div>
      </div>`,
    name: "gitguardian.com fixed menu toggle whose backdrop blur sits on a dark translucent bar over any page",
  },
  {
    html: `
      <div style="height: 400px; overflow: hidden auto">
        <div style="background: rgb(0, 5, 20)">
          <div style="position: fixed; top: 16px; left: 0; width: 100%; height: 50px">
            <div style="margin-left: 120px; width: 600px; height: 50px; background: rgba(0, 5, 20, 0.3)">
              <div style="display: inline-block; margin: 10px 16px; backdrop-filter: blur(20px)"><div style="padding: 4px 16px; color: rgb(249, 249, 252); font: 15px / 22px sans-serif">Platform</div></div>
            </div>
          </div>
          <div style="height: 300px"></div>
          <div style="height: 400px; background: rgb(255, 255, 255)"></div>
          <div style="height: 600px"></div>
        </div>
      </div>`,
    name: "gitguardian.com fixed menu toggle whose backdrop blur sits on a faint bar over a white band",
  },
  {
    html: `
      <div style="padding: 20px; background: linear-gradient(135deg, rgb(255, 240, 200), rgb(200, 220, 255))">
        <pre style="margin: 0; padding: 10px; background: rgb(252, 252, 252); color: rgb(36, 41, 46); font: 14px monospace"><span data-expect="contrast:certain" style="color: rgb(215, 58, 73)">import</span> replicate</pre>
      </div>
      <div style="background: rgba(255, 255, 255, 0.8)"><button style="padding: 8px; border: 0; background: rgb(2, 120, 213); color: rgb(255, 255, 255); font: 14px sans-serif">Manage Preferences</button></div>
      <div style="background: rgb(0, 0, 0)"><div style="opacity: 0.99"><p data-expect="contrast:review" style="margin: 0; background: rgb(2, 120, 213); color: rgb(255, 255, 255); font: 14px sans-serif">Manage Cookies</p></div></div>`,
    name: "replicate.com and split.io colors an opaque fill settles, whatever its ancestors paint under it",
  },
  {
    html: `
      <div style="position: relative; height: 60px; background: rgb(255, 255, 255)"><i style="position: absolute; left: 116px; top: 0; width: 60px; height: 40px; background: rgb(0, 0, 0); filter: blur(8px)"></i>
        <h3 data-expect="contrast:certain" data-expect-webkit="contrast:review" style="position: relative; margin: 0; padding: 10px 0; color: rgb(153, 153, 153); font: 400 16px sans-serif; text-shadow: rgba(0, 0, 0, 0) 0 0 0, rgba(0, 0, 0, 0) 0 0 0">Y más lindo :)</h3>
      </div>`,
    name: "somosinternet.co heading whose text shadows are fully transparent",
  },
  {
    html: `
      <div style="position: relative; height: 80px; background: rgb(255, 255, 255); font: 16px sans-serif">
        <button style="position: relative; height: 66px; border: 0; border-radius: 32px 32px 0 0; font: 16px sans-serif; z-index: 6; width: 200px; background: rgb(255, 255, 255); color: rgb(32, 37, 40); box-shadow: rgba(12, 121, 168, 0.1) 8px -8px 14px">Guides</button><button data-expect="contrast:certain" data-expect-webkit="contrast:review" style="position: relative; height: 66px; border: 0; border-radius: 32px 32px 0 0; font: 16px sans-serif; z-index: 3; margin-left: -20px; width: 200px; background: rgb(32, 167, 226); color: rgb(255, 255, 255); box-shadow: rgba(3, 39, 55, 0.4) 8px 8px 24px">Tools<img alt="" src="${PHOTO_GRAY}" style="position: absolute; z-index: -1; left: 40px; top: 13px; width: 120px; height: 40px"></button><button style="position: relative; height: 66px; border: 0; border-radius: 32px 32px 0 0; font: 16px sans-serif; z-index: 2; margin-left: -20px; width: 200px; background: rgb(3, 39, 55); color: rgb(255, 255, 255); box-shadow: rgba(3, 39, 55, 0.4) 8px 8px 24px">Reviews</button>
      </div>`,
    name: "smartasset.com tab whose neighbor overlaps its edge and leaves the label clear",
  },
  {
    html: `
      <style>body::before { content: ""; position: fixed; top: 0; bottom: 0; left: 50%; right: -100px; width: 380px; transform: translateX(-50%); box-sizing: border-box; border: 0 solid rgb(217, 217, 213); border-width: 0 1px; pointer-events: none; z-index: 25; }</style>
      <div style="position: relative; z-index: 0; height: 140px; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <img alt="" src="${halves(4, 4, "rgb(255, 255, 255)", "rgb(255, 255, 255)").slice(5, -2)}" style="position: absolute; left: 0; top: 0; width: 100%; height: 140px">
        <p data-expect-webkit="contrast:review" style="position: absolute; top: 40px; left: 120px; margin: 0; color: rgb(20, 20, 20)">Parse</p>
        <p data-expect="contrast:certain" data-expect-webkit="contrast:review" style="position: absolute; top: 70px; left: 120px; margin: 0; color: rgb(200, 200, 200)">Parse</p>
        <p data-expect="contrast:review" style="position: absolute; top: 100px; left: calc(50% - 196px); margin: 0; color: rgb(20, 20, 20)">Rail</p>
      </div>`,
    name: "llamaindex.ai text between the two side lines a fixed pseudo-element draws down the whole page",
  },
  {
    html: `
      <div style="background: oklch(0.985 0 0); padding: 20px; font: 14px sans-serif">
        <p style="margin: 0; color: oklch(0.556 0 0)">Neutral 500 on neutral 50</p>
        <p data-expect="contrast:certain" style="margin: 0; color: oklch(0.56 0 0)">One gray lighter</p>
      </div>`,
    name: "ui.shadcn.com neutral text whose oklch colors land on whole bytes",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255); padding: 20px">
        <div style="padding: 32px; border-radius: 12px; background: rgba(241, 245, 249, 0.5)">
          <p style="margin: 0; color: rgb(100, 116, 139); font: 14px / 20px sans-serif">Recibe pedidos de manera rápida</p>
          <p data-expect="contrast:review" style="margin: 0; color: rgb(101, 117, 140); font: 14px / 20px sans-serif">Recibe pedidos desde todos los canales</p>
        </div>
      </div>`,
    name: "getjusto.com slate text on a half slate-50 card, one clear of the blend rounding and one inside it",
  },
  {
    html: `
      <style>
        .elevate { position: relative; display: grid; margin: 20px; width: 245px; height: 56px; }
        .elevate::before { content: ""; position: relative; z-index: 10; grid-area: 1 / 1; inset: 0; border-radius: 12px; box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.08); }
        .elevate.photo::before { background: url("${PHOTO}") 0 0 / cover; }
        .elevate.speckle::before { background: url("${SPECKLE}") 0 0 / cover; }
        .card { position: relative; grid-area: 1 / 1; padding: 16px 40px; border-radius: 12px; background: rgb(255, 255, 255); }
        .card a { position: relative; z-index: 20; color: rgb(85, 180, 140); font: 16px / 24px sans-serif; }
        .photo .card a, .speckle .card a { z-index: 5; }
      </style>
      <div style="background: rgb(255, 255, 255); padding: 8px">
        <div class="elevate"><div class="card"><a href="#mac" data-expect="contrast:certain">MacOS</a></div></div>
        <div class="elevate photo"><div class="card"><a href="#win" data-expect="contrast:certain">Windows</a></div></div>
        <div class="elevate speckle"><div class="card"><a href="#linux" data-expect="contrast:review">Linux</a></div></div>
      </div>`,
    name: "docs.unsloth.ai link cards whose relative ring pseudo sits below the link, or paints a flat or a mottled image above it",
  },
  {
    html: `
      <div style="position: relative; background: rgb(255, 255, 255)">
        <div style="position: absolute; top: 0; left: 0; z-index: 1; width: 100%; height: 400px; background: rgb(255, 255, 255)"></div>
        <div style="position: relative; z-index: 2; padding: 60px 120px">
          <p data-expect="contrast:certain" style="margin: 0; color: rgb(255, 128, 0); font: 14px / 18px sans-serif">Y COMBINATOR</p>
        </div>
      </div>
      <div style="position: relative; background: rgb(255, 255, 255)">
        <div style="position: absolute; top: 0; left: 0; z-index: 1; width: 100%; height: 400px; background: rgb(0, 0, 0)"></div>
        <div style="position: relative; z-index: 2; padding: 60px 120px">
          <p data-expect-webkit="contrast:review" style="margin: 0; color: rgb(255, 128, 0); font: 14px / 18px sans-serif">Y COMBINATOR</p>
        </div>
      </div>`,
    name: "fuseai.com orange label over a full-page layer that is white like the page, or black",
  },
  {
    html: `
      <div style="position: relative; background: rgb(255, 255, 255)">
        <div style="position: absolute; top: 0; left: 0; z-index: 1; width: 100%; height: 400px; opacity: 0.63">
          <div style="height: 400px; background: rgb(255, 255, 255)"></div>
        </div>
        <div style="position: relative; z-index: 2; padding: 60px 120px">
          <p data-expect="contrast:certain" style="margin: 0; color: rgb(255, 128, 0); font: 14px / 18px sans-serif">Y COMBINATOR</p>
        </div>
      </div>`,
    name: "fuseai.com orange label over a white layer inside a faded wrapper",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255); padding: 20px">
        <div style="padding: 32px; border-radius: 12px; background: oklch(0.968 0.007 247.896 / 0.5)">
          <p style="margin: 0; color: rgb(100, 116, 139); font: 14px / 20px sans-serif">Recibe pedidos de manera rápida</p>
          <p data-expect="contrast:review" style="margin: 0; color: rgb(101, 117, 140); font: 14px / 20px sans-serif">Recibe pedidos desde todos los canales</p>
        </div>
      </div>`,
    name: "getjusto.com slate text on a half slate-100 card written in oklch, one clear of the blend rounding and one inside it",
  },
  ...KREA,
  {
    html: `
      <div style="height: 300px; overflow: auto; background: rgb(255, 255, 255)">
        <header style="position: relative; z-index: 100; height: 60px; background: rgb(70, 60, 180)"><nav style="display: flex; padding-top: 10px; overflow: auto"><a href="#guides" style="padding: 8px 12px; margin-left: 40px; background: rgba(255, 255, 255, 0.1); color: rgb(255, 255, 255); font: 14px sans-serif">Guides</a></nav></header>
        <main style="display: flex">
          <nav style="position: sticky; top: 0; z-index: 1; width: 280px; height: 300px; overflow: auto"><div style="padding: 24px 16px; height: 400px"><h2 style="margin: 0; color: rgb(102, 107, 121); font: 600 14px sans-serif">Quick start</h2></div></nav>
          <div style="height: 900px"></div>
        </main>
      </div>`,
    name: "docs.leonardo.ai sidebar sticky inside a scroller under the header row it never reaches",
  },
  {
    html: `
      <div style="height: 300px; overflow: auto; background: rgb(255, 255, 255)">
        <header style="position: relative; z-index: 100; height: 60px; background: rgb(70, 60, 180)"><nav style="display: flex; padding-top: 10px; overflow: auto"><a href="#guides" style="padding: 8px 12px; margin-left: 40px; background: rgba(255, 255, 255, 0.1); color: rgb(255, 255, 255); font: 14px sans-serif">Guides</a></nav></header>
        <main style="position: relative; display: flex">
          <nav style="position: sticky; top: 0; z-index: 1; width: 280px; height: 300px; overflow: auto"><div style="padding: 24px 16px; height: 400px"><h2 style="margin: 0; color: rgb(102, 107, 121); font: 600 14px sans-serif">Quick start</h2></div></nav>
          <div style="height: 900px"></div>
          <div style="position: absolute; top: 500px; left: 0; z-index: 0; width: 300px; height: 80px; background: rgb(120, 120, 120)"></div>
        </main>
      </div>`,
    name: "docs.leonardo.ai sidebar sticky inside a scroller that slides over a gray banner lower down",
  },
  {
    html: `
      <style>
        .deck { height: 120px; overflow: hidden; mask-image: linear-gradient(rgba(0, 0, 0, 0) 0%, rgb(0, 0, 0) 20%, rgb(0, 0, 0) 80%, rgba(0, 0, 0, 0) 100%); }
        .deck ul { margin: 0; padding: 0; list-style: none; transform: translateY(-3px); }
        .deck .card { width: 300px; height: 400px; margin-left: 60px; border-radius: 20px; background: ${PAGE} 0 0 / cover; }
        .deck .card::after { content: ""; position: absolute; inset: 0; border: 1px solid rgb(23, 23, 23); border-radius: 20px; }
        .deck .card.loose { position: static; }
      </style>
      <div style="position: relative; background: rgb(249, 243, 233)">
        <div class="deck"><ul><li><div class="card" style="position: relative"></div></li></ul></div>
        <div style="position: relative; z-index: 1; padding: 40px 80px"><p style="margin: 0; color: rgb(23, 23, 23); font: 14px sans-serif">EDUCACIÓN</p></div>
      </div>
      <div style="position: relative; background: rgb(249, 243, 233)">
        <div class="deck"><ul style="transform: none"><li><div class="card loose"></div></li></ul></div>
        <div style="position: relative; z-index: 1; padding: 40px 80px"><p data-expect="contrast:review" style="margin: 0; color: rgb(23, 23, 23); font: 14px sans-serif">EDUCACIÓN</p></div>
      </div>`,
    name: "coderhouse.com label below a clipped Framer card whose border pseudo the clip cuts, or escapes",
  },
  {
    html: `
      <div style="position: relative; overflow: hidden; background: rgb(255, 255, 255)">
        <svg viewBox="0 0 1113 440" aria-hidden="true" style="position: absolute; left: 50%; top: 0; width: 600px; fill: transparent; filter: blur(26px)"><path d="M0 439s-9-300 434-300S882 20 882 20V0h230v439H0Z"></path></svg>
        <nav style="position: relative; z-index: 50; padding: 24px 0 24px 60%"><a href="#pricing" style="color: rgb(0, 0, 0); font: 500 16px sans-serif">Pricing</a></nav>
      </div>
      <div style="position: relative; overflow: hidden; background: rgb(255, 255, 255)">
        <svg viewBox="0 0 1113 440" aria-hidden="true" style="position: absolute; left: 50%; top: 0; width: 600px; fill: rgb(20, 20, 20); filter: blur(26px)"><path d="M0 439s-9-300 434-300S882 20 882 20V0h230v439H0Z"></path></svg>
        <nav style="position: relative; z-index: 50; padding: 24px 0 24px 60%"><a href="#pricing" data-expect-webkit="contrast:review" style="color: rgb(0, 0, 0); font: 500 16px sans-serif">Pricing</a></nav>
      </div>
      <div style="position: relative; overflow: hidden; width: 1000px; background: rgb(255, 255, 255)">
        <svg viewBox="0 0 1113 440" aria-hidden="true" style="position: absolute; left: 50%; top: 0; width: 600px; fill: rgb(20, 20, 20); filter: blur(26px)"><path d="M0 439s-9-300 434-300S882 20 882 20V0h230v439H0Z"></path></svg>
        <nav style="position: relative; z-index: 50; padding: 24px 0 24px 920px"><a href="#pricing" data-expect="contrast:review" style="color: rgb(0, 0, 0); font: 500 16px sans-serif">Pricing</a></nav>
      </div>`,
    name: "terrakotta.ai nav link beside a blurred decorative svg whose path fill is transparent, or dark and too far to reach the link, passes, and a link the dark blur reaches is asked about",
  },
  {
    html: `
      <div style="height: 300px"></div>
      <div style="height: 260px; background: ${PAGE.replaceAll('"', "'")} no-repeat fixed center 0; transform: translateZ(0)">
        <p style="margin: 0; padding-top: 10px; text-align: center"><a href="#guide" data-expect="contrast:review" style="color: rgb(0, 0, 238); font: 16px sans-serif">User Guide</a></p>
      </div>`,
    name: "lynx.invisible-island.net link under a fixed image whose owner is transformed, so the image scrolls with it",
  },
  {
    html: `
      <div style="height: 300px"></div>
      <div style="height: 260px; background: ${PAGE.replaceAll('"', "'")} no-repeat fixed center 0; rotate: 0deg">
        <p style="margin: 0; padding-top: 10px; text-align: center"><a href="#guide" data-expect="contrast:review" style="color: rgb(0, 0, 238); font: 16px sans-serif">User Guide</a></p>
      </div>`,
    name: "lynx.invisible-island.net link under a fixed image whose owner sets the rotate property",
  },
  {
    html: `
      <style>
        .toc-page { display: flex; gap: 20px; background: rgb(255, 255, 255); }
        .toc-page article { width: 300px; }
        .toc-page .next { position: relative; overflow: hidden; margin-top: 600px; height: 120px; border: 1px solid rgb(143, 203, 255); }
        .toc-page .next::before { content: ""; position: absolute; top: 0; right: -200px; width: 300px; height: 300px; background: ${PAGE} 0 0 / cover; }
        .toc-page .next.open { overflow: visible; }
        .toc-page aside { width: 200px; }
        .toc-page aside div { position: sticky; top: 0; padding: 8px 0; }
      </style>
      <div class="toc-page">
        <article><div class="next"></div></article>
        <aside><div><a href="#keys" style="color: rgb(82, 88, 96); font: 13px sans-serif">Verified key servers</a></div></aside>
      </div>
      <div class="toc-page">
        <article><div class="next open"></div></article>
        <aside><div><a href="#keys" style="color: rgb(82, 88, 96); font: 13px sans-serif">Verified key servers</a></div></aside>
      </div>
      <div style="height: 2000px"></div>`,
    name: "docs.sui.io sticky toc link that sweeps beside a card whose own overflow clips its decorative pseudo, or not",
  },
];

const shadowed = (under: string, attrs: string, shadow: string): string =>
  `<div style="position: relative; height: 60px; background: rgb(55, 23, 26)">
    <div style="position: absolute; inset: 0; background: ${under}"></div>
    <p ${attrs} style="position: relative; margin: 0; font: 16px/26px sans-serif; color: rgb(255, 255, 255); text-shadow: ${shadow}">Join our remote-first team</p>
  </div>`;

describe("contrast on rows taken from real pages", () => {
  let engine: Engine | null = null;

  afterEach(async () => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    await fetch("/__pomitka/reset/coval-");
  });

  it.each(CASES)("$name", async ({ html }) => {
    document.body.innerHTML = `<section>${html}</section>`;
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

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("bigspaceship.com words a scroll script fades in from inline opacity", async () => {
    document.body.innerHTML = `<section>
      <div style="padding: 20px; background: rgb(6, 3, 27); color: rgb(255, 255, 255)">
        <h1 style="margin: 0; font: 300 60px/66px sans-serif; opacity: 1"><span style="display: inline-block; opacity: 0.1;"><span data-expect="contrast:review" style="display: inline-block">W</span><span data-expect="contrast:review" style="display: inline-block">e</span></span> <span style="display: inline-block; opacity: 1"><span style="display: inline-block">are</span></span></h1>
      </div></section>`;

    engine = await audit("aa", [contrast]);

    const running = engine;

    await vi.waitFor(
      async () => {
        expect(running.loading()).toBe(false);
        await running.flushNow();
        expect(mismatches(running, "aa")).toStrictEqual([]);
      },
      { interval: 50, timeout: 4000 }
    );
  });

  it("docs.kinde.com footer link stays certain beside a full-width fixed sidebar under a finished fade-in", async () => {
    document.body.innerHTML = `<section><div class="frame" style="background: rgb(255, 255, 255)">
      <div style="display: flex">
        <div style="position: fixed; top: 0; left: 300px; width: 100vw; height: 100vh; overflow: auto"><div style="width: 80px; height: 160px; margin: 16px; background: rgb(255, 255, 255)"></div></div>
        <div style="isolation: isolate; padding: 40px 0 0 20px"><a href="#e" data-expect="contrast:certain" style="color: rgb(135, 135, 135); font: 14px sans-serif">Edit page</a></div>
      </div>
    </div></section>`;

    const frame = document.querySelector(".frame");

    await frame?.animate([{ opacity: 1e-9 }, { opacity: 1 }], {
      duration: 1,
      fill: "forwards",
    }).finished;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("docs.krea.ai chips below the fold of a page whose html overflow scrolls the viewport", async () => {
    const root = document.documentElement;

    root.style.cssText = "height: 100%; overflow: auto";

    document.body.innerHTML = `<section>
      <div style="height: 150vh"></div>
      ${KREA.map((item) => item.html).join("")}
    </section>`;

    try {
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    } finally {
      root.style.cssText = "";
    }
  });

  it("base-ui.com/llms.txt plain text the browser shows on its own dark canvas", async () => {
    document.body.innerHTML = `<section><style>:root { color-scheme: dark; background: none; } body { background: none; }</style>
      <pre style="margin: 0; font: 13px/20px monospace"># Base UI</pre>
      <p data-expect="contrast:certain" style="margin: 8px 0 0; color: rgb(68, 68, 68); font: 16px sans-serif">Overview</p>
      <div style="position: relative; height: 40px; margin: 8px 0 0">
        <div style="position: absolute; left: 0; top: 0; width: 60px; height: 40px; background: rgb(40, 40, 40)"></div>
        <p data-expect="contrast:certain" style="position: absolute; left: 20px; top: 10px; margin: 0; color: rgb(90, 90, 90); font: 16px sans-serif">Releases</p>
      </div>
      <div style="position: relative; height: 40px; margin: 8px 0 0">
        <div style="position: absolute; left: 0; top: 0; width: 60px; height: 40px; background: rgb(40, 40, 40); filter: blur(4px)"></div>
        <p style="position: absolute; left: 20px; top: 10px; margin: 0; color: rgb(200, 200, 200); font: 16px sans-serif">Handbook</p>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    const running = engine;

    await vi.waitFor(
      async () => {
        expect(running.loading()).toBe(false);
        await running.flushNow();
        expect(mismatches(running, "aa")).toStrictEqual([]);
      },
      { interval: 50, timeout: 6000 }
    );
  });

  it("keeps a dark frame in review when the page around it is dark by its meta tag", async () => {
    const around = window.parent.document;
    const meta = around.createElement("meta");

    meta.name = "color-scheme";
    meta.content = "dark";

    document.body.innerHTML = `<section><style>:root { color-scheme: dark; background: none; } body { background: none; }</style>
      <p data-expect="contrast:review" style="margin: 0; color: rgb(68, 68, 68); font: 16px sans-serif">Overview</p>
    </section>`;

    around.head.append(meta);

    try {
      expect(window.frameElement).not.toBeNull();

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    } finally {
      meta.remove();
    }
  });

  it("lynx.invisible-island.net links above a fixed body image that no scroll brings under them", async () => {
    document.body.innerHTML = `<section><style>html { background: none; } body { background: ${PAGE} no-repeat fixed center 200px; }</style>
      <p style="margin: 0; padding: 8px 20px; height: 40px"><a href="#home" style="color: rgb(0, 0, 238); font: 16px sans-serif">https://lynx.invisible-island.net/</a></p>
      <p style="margin: 160px 0 0; text-align: center"><a href="#guide" data-expect="contrast:review" style="color: rgb(0, 0, 238); font: 16px sans-serif">User Guide</a></p>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("docs.near.org text below the fold under a dark box while html scrolls with overflow auto", async () => {
    document.body.innerHTML = `<section><style>html { overflow: auto; height: 100%; }</style>
      <div style="position: relative; height: 3000px; background: rgb(255, 255, 255)">
        <p style="position: absolute; top: 2400px; left: 20px; margin: 0; color: rgb(118, 118, 118); font: 16px sans-serif">Wallets</p>
        <div style="position: absolute; top: 2595px; left: 0; width: 60px; height: 40px; background: rgb(20, 20, 20)"></div>
        <p style="position: absolute; top: 2600px; left: 20px; margin: 0; color: rgb(118, 118, 118); font: 16px sans-serif" data-expect="contrast:${REPLAYS ? "certain" : "review"}">Smart contracts</p>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("counts a positioned child that paints over its parent's own text as cover", async () => {
    document.body.innerHTML = `<section style="font: 16px sans-serif">
      <div data-expect="contrast:review" style="position: relative; background: rgb(255, 255, 255); color: rgb(51, 51, 51)">Start free<div style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.7)"></div></div>
      <div data-expect="contrast:review" style="position: relative; background: rgb(255, 255, 255); color: rgb(51, 51, 51)"><div style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.7)"></div>Read the docs</div>
      <div data-expect="contrast:review" style="position: relative; background: rgb(255, 255, 255); color: rgb(89, 89, 89)">Pricing<div style="position: absolute; inset: 0"><div style="height: 100%; background: rgba(255, 255, 255, 0.5)"></div></div></div>
      <div data-expect="contrast:review" style="background: rgb(255, 255, 255); color: rgb(51, 51, 51)">Changelog<span style="position: relative; display: inline-block; width: 0"><span style="position: absolute; left: -90px; top: -4px; width: 90px; height: 24px; background: rgba(0, 0, 0, 0.7)"></span></span></div>
      <p style="margin: 0; font: 14px/24px sans-serif; background: rgb(255, 255, 255)"><a data-expect="contrast:review" href="#plus" style="position: relative; padding: 0 6px; color: rgb(0, 89, 138)"><span style="position: absolute; inset: 0; border: 1px dashed rgba(116, 212, 255, 0.6); background: rgba(0, 188, 255, 0.1)"></span>Plus</a></p>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps a parent's own text clear of positioned children that leave it readable or paint below it", async () => {
    document.body.innerHTML = `<section style="font: 16px sans-serif; background: rgb(255, 255, 255)">
      <div style="position: relative; background: rgb(255, 255, 255); color: rgb(89, 89, 89)">Light tint<div style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.05)"></div></div>
      <a href="#pro" style="position: relative; padding: 0 6px; color: rgb(0, 89, 138)"><span style="position: absolute; inset: 0; background: rgba(0, 188, 255, 0.1)"></span>Pro</a>
      <button style="position: relative; padding: 8px 16px; border: 0; background: rgb(255, 255, 255); color: rgb(51, 51, 51)">Inbox<span style="position: absolute; top: 2px; right: 2px; width: 6px; height: 6px; border-radius: 50%; background: rgb(220, 38, 38)"></span></button>
      <button style="position: relative; padding: 8px 40px 8px 16px; border: 0; background: rgb(255, 255, 255); color: rgb(51, 51, 51)">Next<svg style="position: absolute; right: 8px; top: 8px" width="16" height="16"><rect width="16" height="16" fill="rgb(0, 0, 0)"></rect></svg></button>
      <button style="position: relative; padding: 8px 16px; border: 0; background: rgb(255, 255, 255); color: rgb(51, 51, 51)">Save<span style="position: absolute; inset: 0; border: 1px solid rgb(204, 204, 204); border-radius: 6px"></span></button>
      <button style="position: relative; padding: 8px 16px; border: 0; background: rgb(255, 255, 255); color: rgb(51, 51, 51)">Cancel<span style="position: absolute; inset: 0; border-radius: 6px; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.1)"></span></button>
      <button style="position: relative; padding: 8px 16px; border: 0; background: rgb(255, 255, 255); color: rgb(51, 51, 51)">Hover<span style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.5); opacity: 0"></span></button>
      <p style="margin: 0; color: rgb(51, 51, 51)">Run <code style="position: relative; padding: 0 4px; background: rgb(238, 238, 238)">npm i</code> first</p>
      <div style="position: relative; z-index: 0; background: rgb(255, 255, 255); color: rgb(51, 51, 51)">Glass glide<span style="position: absolute; inset: 0; z-index: -10; background: rgba(0, 0, 0, 0.3)"></span></div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("clipboardworks.com sees what lies under text that a shadow already clears on its own background", async () => {
    document.body.innerHTML = `<section>
      ${shadowed("rgb(170, 170, 187)", 'data-expect="contrast:review"', "rgba(0, 0, 0, 0.95) 0 1px 8px, rgba(0, 0, 0, 0.8) 0 2px 16px")}
      ${shadowed("rgb(170, 170, 187)", 'data-expect="contrast:review"', "rgba(0, 0, 0, 0.95) 0 1px 8px")}
      ${shadowed("rgb(40, 40, 60)", "", "rgba(0, 0, 0, 0.95) 0 1px 8px")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("mezmo.com button whose opaque fill hides a pseudo-element turned out of the plane", async () => {
    document.body.innerHTML = `<section><style>.sweep { position: relative; isolation: isolate; padding: 20px; } .sweep::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgb(20, 20, 20); transform: rotateX(20deg); }</style>
      <div class="sweep"><div style="background: rgb(255, 255, 255); padding: 10px; font: 16px sans-serif"><p data-expect="contrast:certain" style="margin: 0; color: rgb(153, 153, 153)">Talk to us</p><p style="margin: 0; color: rgb(40, 40, 40)">Read more</p></div></div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("wundergraph.com card text above layers that the card's opaque fill hides", async () => {
    document.body.innerHTML = `<section style="font: 16px sans-serif"><style>.shot::after { content: ""; position: absolute; inset: 0; background: ${PAGE}; transform: perspective(300px) rotateX(20deg); }</style>
      <div style="position: relative; width: 300px; height: 100px"><div class="shot" style="position: absolute; inset: 0; background: rgb(20, 20, 20)"></div>
        <div style="position: relative; height: 100px; background: rgb(255, 255, 255)"><i style="position: absolute; left: 116px; top: 0; width: 60px; height: 40px; background: rgb(0, 0, 0); filter: blur(8px)"></i><p data-expect="contrast:${REPLAYS ? "certain" : "review"}" style="position: relative; margin: 0; padding: 10px 0; color: rgb(153, 153, 153); font: 16px sans-serif">Read the story</p></div></div>
      <div style="position: relative; width: 300px; height: 100px"><div style="overflow: hidden; width: 200px; height: 30px; mix-blend-mode: difference"><video style="position: absolute; left: 0; top: 0; width: 300px; height: 100px; background: rgb(20, 20, 20)"></video></div>
        <div style="position: absolute; inset: 0; background: rgb(255, 255, 255)"><i style="position: absolute; left: 116px; top: 0; width: 60px; height: 40px; background: rgb(0, 0, 0); filter: blur(8px)"></i><p data-expect="contrast:${REPLAYS ? "certain" : "review"}" style="position: relative; margin: 0; padding: 10px 0; color: rgb(153, 153, 153); font: 16px sans-serif">See the demo</p></div></div>
      <div style="position: relative; width: 300px; height: 100px"><video style="position: absolute; z-index: 1; left: 0; top: 0; width: 300px; height: 100px"></video>
        <div style="position: absolute; inset: 0; background: rgb(255, 255, 255)"><i style="position: absolute; left: 116px; top: 0; width: 60px; height: 40px; background: rgb(0, 0, 0); filter: blur(8px)"></i><p data-expect="contrast:review" style="position: relative; margin: 0; padding: 10px 0; color: rgb(153, 153, 153); font: 16px sans-serif">Behind a video</p></div></div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("baubap.com link in a glass bar that a hairline ring frames", async () => {
    document.body.innerHTML = `<section style="background: rgb(255, 255, 255)"><style>.glass { position: relative; width: 400px; height: 66px; border-radius: 16px; background: rgba(255, 255, 255, 0.64); backdrop-filter: blur(10px); } .glass::after { content: ""; position: absolute; inset: 0; border: 1px solid rgb(242, 242, 248); border-radius: 16px; }</style>
      <div style="position: relative; height: 100px"><img alt="" src="${PHOTO_GRAY}" style="position: absolute; left: 0; top: 0; width: 400px; height: 90px">
        <div class="glass"><div style="position: relative; padding: 20px"><p ${REPLAYS ? "" : 'data-expect="contrast:review"'} style="position: relative; margin: 0; color: rgb(64, 65, 100); font: 16px sans-serif">Inicio</p></div></div></div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about text that scrolls over a dark pseudo-element of a small fixed box", async () => {
    document.body.innerHTML = `<section><style>.dot { position: fixed; top: 0; left: 0; width: 10px; height: 10px; z-index: 0; } .dot::before { content: ""; position: absolute; left: 0; top: 200px; width: 300px; height: 60px; background: rgb(20, 20, 20); }</style>
      <div class="dot"></div><p data-expect="contrast:review" style="position: relative; z-index: 1; margin: 700px 0 0; color: rgb(30, 30, 30); font: 16px sans-serif">Page text</p><div style="height: 3000px"></div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("esprit.com.co menu in a sticky header over a sticky banner pulled up under it", async () => {
    document.body.innerHTML = `<section style="display: flow-root">
      <div style="position: sticky; top: 0; z-index: 2"><p data-expect="contrast:review" style="position: absolute; left: 20px; top: 40px; margin: 0; color: rgb(255, 255, 255); font: 16px sans-serif">New arrivals</p></div>
      <div style="display: flow-root; height: 3000px; margin-top: 125px"><div style="position: sticky; top: 0; z-index: 0; margin-top: -125px"><img alt="" src="${PHOTO_GRAY}" style="display: block; width: 400px; height: 300px"></div></div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "over the dark end of a taller section",
      `<header style="height: 80px; background: rgb(255, 255, 255)">Shop</header><main><section style="height: 400px; background: rgb(17, 17, 17)"></section>NAV<div style="height: 3000px; background: rgb(17, 17, 17)"></div></main>`,
      `data-expect-webkit="contrast:review"`,
    ],
    [
      "in a flex column",
      `<main style="display: flex; flex-direction: column"><section style="flex: none; height: 400px; background: rgb(17, 17, 17)"></section>NAV<div style="flex: none; height: 3000px; background: rgb(17, 17, 17)"></div></main>`,
      `data-expect-webkit="contrast:review"`,
    ],
    [
      "when its margin moves the parent",
      `<div style="height: 100px; background: rgb(255, 255, 255)"></div><div style="height: 60px; background: rgb(17, 17, 17)"></div><main>NAV<div style="height: 3000px; background: rgb(17, 17, 17)"></div></main>`,
      `data-expect-webkit="contrast:review"`,
    ],
    [
      "when its margin moves the parent onto a light block",
      `<div style="height: 100px; background: rgb(17, 17, 17)"></div><div style="height: 60px; background: rgb(255, 255, 255)"></div><main>NAV<div style="height: 3000px; background: rgb(17, 17, 17)"></div></main>`,
      `data-expect="contrast:certain"`,
    ],
  ])(
    "judges a sticky bar pulled up by its margin where it rests, %s",
    async (_name, html, want) => {
      document.body.innerHTML = `<section style="display: flow-root">${html.replace(
        "NAV",
        `<div style="position: sticky; top: 0; z-index: 2; height: 60px; margin-top: -60px"><p ${want} style="margin: 0; padding: 20px; color: rgb(255, 255, 255); font: 16px/20px sans-serif">New arrivals</p></div>`
      )}</section>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    [
      "a flex item",
      `<div style="height: 200px; background: rgb(255, 255, 255)"></div><div style="height: 60px; background: rgb(17, 17, 17)"></div><div style="display: flex; flex-direction: column"><main style="flex: none"><div style="position: sticky; top: 0; z-index: 2; height: 60px; margin-top: -60px"><p data-expect="contrast:review" style="margin: 0; padding: 20px; color: rgb(255, 255, 255); font: 16px/20px sans-serif">New arrivals</p></div><div style="height: 3000px; background: rgb(255, 255, 255)"></div></main></div>`,
    ],
    [
      "a parent with a clearfix",
      `<style>.fix::before { content: ""; display: table }</style><div style="height: 200px; background: rgb(255, 255, 255)"></div><div style="height: 60px; background: rgb(17, 17, 17)"></div><main class="fix"><div style="position: sticky; top: 0; z-index: 2; height: 60px; margin-top: -60px"><p data-expect="contrast:review" style="margin: 0; padding: 20px; color: rgb(255, 255, 255); font: 16px/20px sans-serif">New arrivals</p></div><div style="height: 3000px; background: rgb(255, 255, 255)"></div></main>`,
    ],
    [
      "a container query parent",
      `<style>.fix { container-type: inline-size }</style><div style="height: 200px; background: rgb(255, 255, 255)"></div><div style="height: 60px; background: rgb(17, 17, 17)"></div><main class="fix"><div style="position: sticky; top: 0; z-index: 2; height: 60px; margin-top: -60px"><p data-expect="contrast:review" style="margin: 0; padding: 20px; color: rgb(255, 255, 255); font: 16px/20px sans-serif">New arrivals</p></div><div style="height: 3000px; background: rgb(255, 255, 255)"></div></main>`,
    ],
    [
      "a flex row",
      `<div style="height: 200px; background: rgb(255, 255, 255)"></div><div style="height: 60px; background: rgb(17, 17, 17)"></div><main style="display: flex"><div style="width: 100px; height: 3000px; background: rgb(255, 255, 255)"></div><div style="position: sticky; top: 0; z-index: 2; height: 60px; margin-top: -60px"><p data-expect="contrast:review" style="margin: 0; padding: 20px; color: rgb(255, 255, 255); font: 16px/20px sans-serif">New arrivals</p></div></main>`,
    ],
    [
      "a wrapping flex row",
      `<div style="height: 200px; background: rgb(255, 255, 255)"></div><div style="height: 60px; background: rgb(17, 17, 17)"></div><main style="display: flex; flex-wrap: wrap"><div style="width: 100px; height: 3000px; background: rgb(255, 255, 255)"></div><div style="position: sticky; top: 0; z-index: 2; height: 60px; margin-top: -60px"><p data-expect="contrast:review" style="margin: 0; padding: 20px; color: rgb(255, 255, 255); font: 16px/20px sans-serif">New arrivals</p></div></main>`,
    ],
  ])(
    "never fails a sticky bar pulled up onto a dark block in %s when the page loads scrolled",
    async (_name, html) => {
      document.body.innerHTML = `<section style="display: flow-root">${html}</section>`;
      window.scrollTo(0, 800);

      engine = await audit("aa", [contrast]);

      const shown = mismatches(engine, "aa");

      window.scrollTo(0, 0);

      expect(shown).toStrictEqual([]);
    }
  );

  it("goodreads.com checks text on a page whose Prototype 1.7 replaced Array.from and entries", async () => {
    document.body.innerHTML = `<section><div style="background: rgb(255, 255, 255); padding: 20px"><p data-expect="contrast:certain" style="margin: 0; color: rgb(153, 153, 153); font: 12px sans-serif">By creating an account, you agree to the Terms of Service</p></div></section>`;
    engine = await withPrototype(async () => await audit("aa", [contrast]));

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
