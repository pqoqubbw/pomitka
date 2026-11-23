import { describe } from "vitest";

import { edgeSuite } from "./edges";
import type { EdgeCase } from "./edges";

const QUIET: Record<string, readonly EdgeCase[]> = {
  "label-in-name": [
    {
      expect: { "#a": "none" },
      html: `<button id="a" aria-label="Close"><span aria-hidden="true">×</span></button>`,
      name: "close button with a hidden multiplication sign",
      why: "a symbol is not a visible label in words, 2.5.3",
    },
    {
      expect: { "#a": "none" },
      html: `<button id="a" aria-label="Next page">Next <span aria-hidden="true">→</span></button>`,
      name: "hidden arrow after a word",
      why: "the visible words are in the name",
    },
    {
      expect: { "#a": "none" },
      html: `<a id="a" href="#" aria-label="Settings"><svg aria-hidden="true" width="16" height="16"><path d="M0 0h16v16H0z"/></svg></a>`,
      name: "icon link with a hidden svg",
      why: "no visible text",
    },
    {
      expect: { "#a": "none" },
      html: `<button id="a" class="inline-flex items-center gap-2" style="font-family:ui-sans-serif,system-ui,sans-serif,'Apple Color Emoji','Segoe UI Emoji','Segoe UI Symbol'"><svg aria-hidden="true" width="16" height="16"></svg><span>Save</span></button>`,
      name: "tailwind button with an icon and a label",
      why: "name is the visible text",
    },
    {
      expect: { "#a": "none" },
      html: `<button id="a" style="font-family:ui-sans-serif,system-ui,sans-serif,'Segoe UI Symbol'" aria-label="Delete item"><span>Delete</span><span class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)">item</span></button>`,
      name: "tailwind button with an sr-only suffix",
      why: "visible text starts the name",
    },
    {
      expect: { "#a": "none" },
      html: `<button id="a" aria-label="Notifications, 3 unread"><span aria-hidden="true">3</span></button>`,
      name: "badge count hidden, name includes it",
      why: "visible text is in the name",
    },
    {
      expect: { "#a": "none" },
      html: `<button id="a" aria-label="Open menu"><span aria-hidden="true">⋯</span></button>`,
      name: "kebab menu",
      why: "symbol only",
    },
  ],
};

describe("quiet on common markup", () => {
  edgeSuite("quiet", QUIET);
});
