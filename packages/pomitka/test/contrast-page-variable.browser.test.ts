import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

const trail = (style = ""): string => `
  <ol style="width: 330px; margin: 0; padding: 0; list-style: none; font: 20px/14px Arial; color: #111; ${style}">
    <li><a href="#top">Top</a></li>
    <li><a href="#bags">Bags and accessories</a></li>
    <li><span>A small leather tote bag with a long name that wraps</span></li>
  </ol>`;

const page = (style = ""): string => `
  <style>li { display: inline } li > * { font-size: 9px } li + li::before { content: ""; display: inline-block; width: 5px; height: 7px; margin-right: 5px; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='6' height='8'%3E%3Cpath d='M1 1L4 4L1 7' stroke='black'/%3E%3C/svg%3E") }</style>
  <div style="height: 3000px"></div>${trail(style)}<div style="height: 1500px"></div>`;

describe("contrast on a page that sets a CSS variable on its root", () => {
  let engine: Engine | null = null;

  const issuesOf = async (html: string): Promise<unknown[]> => {
    document.documentElement.style.setProperty("--header-height", "79px");
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    return [...engine.issues.values()];
  };

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.documentElement.style.removeProperty("--header-height");
    document.body.replaceChildren();
  });

  it("passes wrapped breadcrumbs that set the variable themselves", async () => {
    await expect(issuesOf(page("--header-height: 1px"))).resolves.toStrictEqual(
      []
    );
  });

  it("keeps the verdict when the variable changes on scroll (shop.kind.co.jp)", async () => {
    await expect(issuesOf(page())).resolves.toStrictEqual([]);

    document.documentElement.style.setProperty("--header-height", "69px");
    await engine?.flushNow();

    if (engine !== null) {
      await settle(engine);
    }

    expect([...(engine?.issues.values() ?? [])]).toStrictEqual([]);
  });
});
