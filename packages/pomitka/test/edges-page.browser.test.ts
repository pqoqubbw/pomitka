import { afterAll, beforeAll, describe } from "vitest";
import { page } from "vitest/browser";

import { edgeSuite } from "./edges";
import { LANG_STATES, NARROW, PORTRAIT, SUITES, TITLE } from "./edges/page";

describe("page edges", () => {
  beforeAll(async () => {
    await page.viewport(PORTRAIT.width, PORTRAIT.height);
  });

  edgeSuite("page", SUITES.page);
});

describe("reflow edges at 320 px", () => {
  beforeAll(async () => {
    await page.viewport(NARROW.width, NARROW.height);
  });

  afterAll(async () => {
    await page.viewport(PORTRAIT.width, PORTRAIT.height);
  });

  edgeSuite("page-reflow", SUITES["page-reflow"]);
});

describe("title edges", () => {
  const saved = document.head.querySelector("title");

  beforeAll(() => {
    saved?.remove();
  });

  afterAll(() => {
    if (saved) {
      document.head.append(saved);
    }
  });

  edgeSuite("page-title", TITLE);
});

describe.each(LANG_STATES)("page lang $slug", (state) => {
  const original = document.documentElement.getAttribute("lang");

  beforeAll(() => {
    if (state.value === null) {
      document.documentElement.removeAttribute("lang");
    } else {
      document.documentElement.setAttribute("lang", state.value);
    }

    if (state.xml !== undefined) {
      document.documentElement.setAttribute("xml:lang", state.xml);
    }
  });

  afterAll(() => {
    document.documentElement.removeAttribute("xml:lang");

    if (original === null) {
      document.documentElement.removeAttribute("lang");
    } else {
      document.documentElement.setAttribute("lang", original);
    }
  });

  edgeSuite(`page-lang-${state.slug}`, {
    lang: [
      {
        expect: { html: state.outcome },
        html: "<p>text</p>",
        name: `html lang ${state.slug}`,
        why: state.why,
      },
    ],
  });
});
