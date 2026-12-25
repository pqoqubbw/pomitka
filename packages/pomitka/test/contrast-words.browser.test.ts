import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const REVIEW = 'data-expect="contrast:review"';

const FAILS = 'data-expect="contrast:certain"';

const words = (
  text: string,
  { attrs = "", expects = REVIEW, style = "", tag = "span" }
): string =>
  text
    .split(" ")
    .map(
      (word) => `<${tag} style="${style}" ${attrs} ${expects}>${word}</${tag}>`
    )
    .join(" ");

const page = (body: string, css = ""): string =>
  `<style>${css}</style><div style="background: #fff; color: #111; font: 40px Arial">${body}</div>`;

describe("text split into words", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    [
      "words with their own color (vera-health.ai, storylane.io)",
      page(
        `<h2>${words("Let buyers see it live", { style: "color: rgba(19, 25, 42, 0.35)" })}</h2>`
      ),
    ],
    [
      "words with their own opacity (getauctor.com)",
      page(
        `<h2>${words("Software is more than code", { style: "display:inline-block;opacity:0.22" })}</h2>`
      ),
    ],
    [
      "words a class lights up (starcloud.com)",
      page(
        `<p>${words("Starcloud builds data centers", { attrs: 'class="word"' })}</p>`,
        ".word { color: #ccc; transition: color 0.18s } .word.active { color: #111 }"
      ),
    ],
    [
      "letters inside words (floworks.ai)",
      page(
        `<p>${["We", "build", "agents"]
          .map(
            (word) =>
              `<span>${word
                .split("")
                .map(
                  (letter) =>
                    `<span style="opacity:0.2;transition:opacity 0.3s" ${REVIEW}>${letter}</span>`
                )
                .join("")}</span>`
          )
          .join(" ")}</p>`
      ),
    ],
    [
      "a dark copy fading in over each word (arva.ai)",
      page(
        `<div style="display:flex;gap:0.3em">${["Our", "agents", "work"]
          .map(
            (word) =>
              `<span style="display:inline-block;position:relative"><span style="color:#ccc" ${REVIEW}>${word}</span><span style="position:absolute;top:0;left:0;color:#111;opacity:0">${word}</span></span>`
          )
          .join("")}</div>`
      ),
    ],
    [
      "words with one phrase between them (serifhealth.com)",
      page(
        `<p>${words("Price files came in very", { style: "color:#ccc" })} <span style="color:#ccc" ${FAILS}>large and slow</span></p>`
      ),
    ],
    [
      "letters and spaces in one row (floworks.ai)",
      page(
        `<p>${"We do it"
          .split("")
          .map((letter) =>
            letter === " "
              ? "<span> </span>"
              : `<span style="opacity:0.2" ${REVIEW}>${letter}</span>`
          )
          .join("")}</p>`
      ),
    ],
    [
      "a pale heading that is one piece",
      page(
        `<h2 style="opacity:0.22;transition:opacity 0.3s" ${FAILS}>Software is more than code</h2>`
      ),
    ],
    [
      "words that never change",
      page(
        `<p>${words("Plans for each team", { attrs: 'class="word"', expects: FAILS })}</p>`,
        ".word { color: #ccc }"
      ),
    ],
    [
      "links in a row",
      page(
        `<p><a href="#a" style="color:#ccc" ${FAILS}>Docs</a> <a href="#b" style="color:#ccc" ${FAILS}>Pricing</a> <a href="#c" style="color:#ccc" ${FAILS}>Blog</a></p>`
      ),
    ],
    [
      "tags with a fill",
      page(
        words("React Vue Svelte", {
          expects: FAILS,
          style: "color:#ccc;background:#fafafa;padding:0 8px",
        })
      ),
    ],
    [
      "code with colored tokens",
      page(
        `<pre><code>${words("const total sum", { expects: FAILS, style: "color:#ccc" })}</code></pre>`
      ),
    ],
    [
      "text that waits at one percent opacity (Shopify themes)",
      page(
        '<div class="wait"><h2 data-expect="">World\'s most comfortable socks</h2></div>',
        ".wait { opacity: 0.01 }"
      ),
    ],
    [
      "text at eight percent opacity",
      page(
        `<div style="opacity: 0.08"><h2 data-expect="contrast:review">World's most comfortable socks</h2></div>`
      ),
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
