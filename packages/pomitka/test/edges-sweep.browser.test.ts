import { describe } from "vitest";

import { edgeSuite } from "./edges";
import type { EdgeCase, Outcome } from "./edges";

const edge = (
  name: string,
  html: string,
  expect: Record<string, Outcome>,
  why: string
): EdgeCase => ({ expect, html, name, why });

const NESTED: EdgeCase[] = [
  edge(
    "sweep spotify: button inside a link",
    '<ul><li><a id="a" href="https://example.com/offer"><button type="button">Try 3 months for $0</button></a></li></ul>',
    { "#a": "review" },
    "ARIA 1.2 link has no presentational children; only the HTML content model forbids it"
  ),
  {
    expect: { "#a": "review", "#b": "none" },
    html: '<ul><li id="tile"></li></ul>',
    name: "sweep google: link inside a link built by script",
    setup: (root) => {
      const outer = document.createElement("a");
      const inner = document.createElement("a");

      outer.id = "a";
      outer.href = "/search?q=story";
      outer.innerHTML = "<span><h2>Story headline</h2></span>";
      inner.id = "b";
      inner.href = "https://example.com/article";
      inner.textContent = "Read article";
      outer.append(inner);
      root.querySelector("#tile")?.append(outer);
    },
    why: "outer role link; ARIA 1.2 link children are not presentational, so only the HTML content model is broken",
  },
  edge(
    "sweep bing: button role link wrapping a focusable a",
    '<button id="a" role="link" tabindex="-1"><a aria-label="More options" tabindex="0">More options</a></button>',
    { "#a": "review" },
    "outer role is link, ARIA 1.2 link children are not presentational"
  ),
  edge(
    "tabindex 0 inside a link",
    '<a id="a" href="/">go <span tabindex="0">x</span></a>',
    { "#a": "review" },
    "outer role link"
  ),
  edge(
    "link role button with a button inside",
    '<a id="a" href="/" role="button">go <button>x</button></a>',
    { "#a": "certain" },
    "ARIA 1.2 button has presentational children, ACT 307n5z"
  ),
  edge(
    "button with a link inside",
    '<button id="a">go <a href="/b">x</a></button>',
    { "#a": "certain" },
    "ARIA 1.2 button has presentational children, ACT 307n5z"
  ),
  edge(
    "role tab with a link inside",
    '<div role="tablist"><div id="a" role="tab" tabindex="0">go <a href="/b">x</a></div></div>',
    { "#a": "certain" },
    "ARIA 1.2 tab has presentational children"
  ),
  edge(
    "role checkbox with a link inside",
    '<p id="a" role="checkbox" aria-checked="false" tabindex="0">agree to <a href="/terms">terms</a></p>',
    { "#a": "certain" },
    "ARIA 1.2 checkbox has presentational children"
  ),
  edge(
    "role menuitem with a button inside",
    '<div role="menu"><a id="a" href="/" role="menuitem">go <button>x</button></a></div>',
    { "#a": "review" },
    "ARIA 1.2 menuitem has no presentational children"
  ),
  edge(
    "button role menuitem with a link inside",
    '<div role="menu"><button id="a" role="menuitem">go <a href="/b">x</a></button></div>',
    { "#a": "review" },
    "outer role is menuitem, not one with presentational children"
  ),
  edge(
    "button role switch with a link inside",
    '<button id="a" role="switch" aria-checked="false">go <a href="/b">x</a></button>',
    { "#a": "certain" },
    "ARIA 1.2 switch has presentational children"
  ),
];

describe("sweep edges", () => {
  edgeSuite("sweep", {
    nested: NESTED,
  });
});
