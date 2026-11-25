import { afterEach, describe, expect, it } from "vitest";

import { hoverShift } from "../src/rules/hover-shift";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const CSS = `
  body { font-family: sans-serif; font-size: 16px }
  .bold-hover:hover { font-weight: 700 }
  .pill { display: inline-block; padding: 4px 8px }
  .pill:hover { font-weight: bold }
  .row:hover .name { font-weight: 600 }
  @media (hover: hover) { .hover\\:font-semibold:hover { --tw-font-weight: 600; font-weight: 600 } }

  .same:hover { font-weight: 400 }
  .hover\\:text-blue-600:hover { color: rgb(37 99 235) }
  .fixed { display: inline-block; width: 120px }
  .fixed:hover { font-weight: 700 }
  .trick { display: inline-block }
  .trick:hover { font-weight: 700 }
  .trick::after { content: attr(data-text); display: block; height: 0; overflow: hidden; visibility: hidden; font-weight: 700 }
  .mono { font-family: monospace }
  .grade:hover { font-weight: 700; font-variation-settings: "GRAD" 150 }
  .comp:hover { font-weight: 600; letter-spacing: -0.02em }
  .varw:hover { font-weight: var(--w) }
  @media (max-width: 1px) { .tiny:hover { font-weight: 700 } }
  .heavy { font-weight: 700 }
  .heavy:hover { font-weight: bold }
`;

const FIXTURE = `
  <section id="fail">
    <p>Read <a href="#a" class="bold-hover" data-expect="hover-shift:improve">the docs</a> today.</p>
    <p><a href="#b" class="pill" data-expect="hover-shift:improve">Home</a><a href="#c" class="pill">About</a></p>
    <p class="row"><span class="name" data-expect="hover-shift:improve">Ada</span> wrote this</p>
    <p style="text-align: center"><a href="#d" class="bold-hover" data-expect="hover-shift:improve">centred</a></p>
    <p><a href="#e" class="hover:font-semibold" data-expect="hover-shift:improve">tailwind v4</a> link</p>
  </section>
  <section id="pass">
    <p><a href="#f" class="same">same weight</a> next</p>
    <p><a href="#g" class="hover:text-blue-600">colour only</a> next</p>
    <p><a href="#h" class="fixed">fixed width</a> next</p>
    <p><a href="#i" class="trick" data-text="reserved">reserved</a> next</p>
    <p><code class="mono bold-hover">mono</code> next</p>
    <p><a href="#j" class="grade">grade axis</a> next</p>
    <p><a href="#k" class="comp">compensated</a> next</p>
    <p><a href="#l" class="varw">variable</a> next</p>
    <p><a href="#m" class="tiny">narrow only</a> next</p>
    <p><a href="#n" class="heavy">already bold</a> next</p>
    <p><a href="#o" class="bold-hover">alone</a></p>
    <nav style="display: flex; gap: 8px"><a href="#p" class="bold-hover">flex</a><a href="#q" class="bold-hover">items</a></nav>
    <p><a href="#r" class="bold-hover"><span>nested</span></a> next</p>
    <div><a href="#s" class="bold-hover">block sibling</a><div>below</div></div>
  </section>
`;

const RULES = [hoverShift];

describe("hover-shift", () => {
  let engine: Engine | null = null;
  let style: HTMLStyleElement | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    style?.remove();
    style = null;
    document.body.replaceChildren();
  });

  const mount = (): void => {
    style = document.createElement("style");
    style.textContent = CSS;
    document.head.append(style);
    document.body.innerHTML = FIXTURE;
  };

  it("flags hover rules that change the weight of inline text", async () => {
    mount();
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("runs at aaa too", async () => {
    mount();
    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });
});
