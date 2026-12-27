import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const REVIEW = 'data-expect="contrast:review"';

const QUIET = 'data-expect=""';

const FAILS = 'data-expect="contrast:certain"';

const words = (
  text: string,
  { attrs = "", expects = REVIEW, style = "", tag = "span" }
): string =>
  text
    .split(" ")
    .map(
      (word, at) =>
        `<${tag} style="${style}" ${attrs} ${at > 0 && expects === REVIEW ? QUIET : expects}>${word}</${tag}>`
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
            (word, row) =>
              `<span>${word
                .split("")
                .map(
                  (letter, at) =>
                    `<span style="opacity:0.2;transition:opacity 0.3s" ${row + at > 0 ? QUIET : REVIEW}>${letter}</span>`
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
          .map((letter, at) =>
            letter === " "
              ? "<span> </span>"
              : `<span style="opacity:0.2" ${at > 0 ? QUIET : REVIEW}>${letter}</span>`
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

  it("asks once about a sentence and moves the question on as its words light up (indigo.ai)", async () => {
    document.body.innerHTML = page(
      `<div>${words("Una piattaforma progettata per aziende", { attrs: 'class="word"', style: "display:inline-block;opacity:0.18", tag: "div" })}</div>
       <div>${words("Impara dalle interazioni", { style: "display:inline-block;opacity:0.18", tag: "div" })}</div>`
    );

    engine = await audit("aa", [contrast]);

    const asked = (): string[] =>
      [...(engine?.issues.values() ?? [])].map(
        ({ el, tier }) => `${el.textContent}:${tier}`
      );

    expect(asked().toSorted()).toStrictEqual(["Impara:review", "Una:review"]);

    const lit = [...document.querySelectorAll<HTMLElement>(".word")];

    for (const [at, next] of [
      [0, "piattaforma"],
      [1, "progettata"],
    ] as const) {
      lit[at]?.style.setProperty("opacity", "1");

      await expect
        .poll(() => asked().toSorted())
        .toStrictEqual(["Impara:review", `${next}:review`]);
    }

    lit[2]?.remove();

    await expect
      .poll(() => asked().toSorted())
      .toStrictEqual(["Impara:review", "per:review"]);
  });

  it.each([
    [
      "hides",
      (el: HTMLElement) => {
        el.style.setProperty("visibility", "hidden");
      },
    ],
    [
      "drops",
      (el: HTMLElement) => {
        el.style.setProperty("display", "none");
      },
    ],
    [
      "marks as ignored",
      (el: HTMLElement) => {
        el.dataset.pomitkaIgnore = "";
      },
    ],
  ] as const)(
    "moves the question on when the page %s its word",
    async (_, act) => {
      document.body.innerHTML = page(
        `<p>${words("One idea at a time", { style: "display:inline-block;opacity:0.18" })}</p>`
      );

      engine = await audit("aa", [contrast]);

      const asked = (): string[] =>
        [...(engine?.issues.values() ?? [])].map(({ el }) => el.textContent);

      expect(asked()).toStrictEqual(["One"]);

      const first = document.querySelector<HTMLElement>("p span");

      if (first) {
        act(first);
      }

      await expect.poll(asked).toStrictEqual(["idea"]);
    }
  );

  it("asks about each color in a sentence and each item of a row on its own", async () => {
    document.body.innerHTML = page(
      `<p>${["#111", "#111", "#444", "#444"]
        .map(
          (color, at) =>
            `<span style="display:inline-block;opacity:0.18;color:${color}" ${at % 2 === 0 ? REVIEW : QUIET}>word</span>`
        )
        .join(" ")}</p>
       <nav>${words("Docs Blog Pricing", { expects: REVIEW, style: "display:inline-block;opacity:0.18" }).replaceAll(QUIET, REVIEW)}</nav>
       <div style="display:flex;gap:20px">${words("10k 99% 24/7", { style: "opacity:0.18" }).replaceAll(QUIET, REVIEW)}</div>`
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
