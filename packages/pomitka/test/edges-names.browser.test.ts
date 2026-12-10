import { afterAll, beforeAll, describe } from "vitest";

import { edgeSuite } from "./edges";
import {
  BODY_VALUES,
  HTML_VALUES,
  SUITES,
  bodyCase,
  edge,
} from "./edges/names";

describe("names edges", () => {
  edgeSuite("names", SUITES.names);
});

describe.each(BODY_VALUES)("body hidden %s", (slug, value, outcome, why) => {
  beforeAll(() => {
    document.body.setAttribute("aria-hidden", value);
  });

  afterAll(() => {
    document.body.removeAttribute("aria-hidden");
  });

  edgeSuite(`names-body-${slug}`, {
    "body-hidden": [bodyCase(value, outcome, why)],
  });
});

describe.each(HTML_VALUES)("html hidden %s", (slug, value, outcome, why) => {
  beforeAll(() => {
    document.documentElement.setAttribute("aria-hidden", value);
  });

  afterAll(() => {
    document.documentElement.removeAttribute("aria-hidden");
  });

  edgeSuite(`names-html-${slug}`, {
    "body-hidden": [
      edge(
        `html aria-hidden=${value}`,
        '<main id="a">x</main>',
        { "#a": "none", body: outcome },
        why
      ),
    ],
  });
});
