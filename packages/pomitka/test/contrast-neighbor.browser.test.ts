import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

const CAST = "rgba(0, 0, 0, 0.2) 0 2px 0";

const box = (back: string, extra = ""): string =>
  `<div style="position: absolute; inset: 0; background: ${back}; ${extra}"></div>`;

const page = (boxes: string, shadow = "none"): string => `
  <main style="padding: 20px; background: #f6e50e">
    <div style="position: relative; height: 40px">${boxes}
      <p style="position: absolute; left: 14px; top: 10px; margin: 0; font: 13px/16px Arial; color: #fff; text-shadow: ${shadow}">Per month</p>
    </div>
  </main>`;

const MEASURED: readonly [string, string, string, number][] = [
  ["the box it lies on", page(box("#e84c3c")), "rgb(232 76 60)", 3.79],
  [
    "the upper one of two boxes",
    page(box("#f0a090") + box("#e84c3c")),
    "rgb(232 76 60)",
    3.79,
  ],
  [
    "the box and the shadow of the text",
    page(box("#f0a090"), CAST),
    "rgb(240 160 144)",
    3.19,
  ],
];

const dialog = (color: string): string => `
  <main style="background: #fff; padding: 20px; font: 16px/20px Arial"><p>Page text here</p></main>
  <div style="position: fixed; inset: 0; backdrop-filter: blur(8px)"></div>
  <div style="position: fixed; left: 90px; top: 90px; width: 300px; background: #fff; padding: 20px; font: 16px/20px Arial"><p style="margin: 0; color: ${color}">Leave this page?</p></div>`;

describe("contrast on a box that is not an ancestor of the text", () => {
  let engine: Engine | null = null;

  const issueOf = async (html: string): Promise<unknown> => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    return [...engine.issues.values()][0];
  };

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(MEASURED)(
    "measures failing text against %s",
    async (_name, html, bg, ratio) => {
      const issue = await issueOf(html);

      expect(issue).toMatchObject({ data: { bg, ratio }, tier: "certain" });
    }
  );

  it("fails pale text of a dialog over a blurred page", async () => {
    const issue = await issueOf(dialog("#bbb"));

    expect(issue).toMatchObject({ data: { ratio: 1.91 }, tier: "certain" });
  });

  it("passes dark text of a dialog over a blurred page", async () => {
    const issue = await issueOf(dialog("#222"));

    expect(issue).toBeUndefined();
  });

  it("asks when the shadow of the text could be enough on that box", async () => {
    const issue = await issueOf(page(box("#e84c3c"), CAST));

    expect(issue).toMatchObject({
      reason: "the text has a shadow",
      tier: "review",
    });
  });
});
