import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";
import { settle } from "./settle";

const PAGE = `
  <main style="height: 2700px; background: #fff">
    <p style="margin: 0; font: 16px/24px Arial; color: #333" data-expect="">Installation</p>
    <pre style="margin: 0; height: 300px; background: #1e1e1e"></pre>
    <img alt="" style="display: block; width: 100%; height: 900px" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Cpath d='M0 0h40v20H0z' fill='%23fff'/%3E%3Cpath d='M0 20h40v20H0z'/%3E%3C/svg%3E" />
  </main>`;

const VEIL = `<div data-expect="contrast:review" style="position: fixed; inset: 0; z-index: 8; background: rgba(0, 0, 0, 0.45)"></div>`;

const row = (left: number, expects: string): string =>
  `<a href="#a" data-expect="${expects}" style="display: block; padding-left: ${left}px; font: 14px/33px Arial; color: #52525b">Color swatch</a>`;

const LIST = row(24, "").repeat(30);

const BESIDE_CORNER =
  row(0, "").repeat(25) + row(0, "contrast:review").repeat(5);

const drawer = (body: string): string => `
  <div style="position: fixed; inset: 64px 0 0; z-index: 9; display: flex; flex-direction: column; background: #fff; border-radius: 8px 8px 0 0">
    <nav style="flex: 1; min-height: 0; overflow: auto">${body}</nav>
  </div>`;

const modal = (more: string): string => `
  <div style="position: fixed; inset: 0; z-index: 9; display: grid; place-items: center; overflow: auto">
    <div role="dialog" aria-label="Contributors" style="position: relative; box-sizing: border-box; width: 300px; padding: 20px 24px; background: #fff; border-radius: 8px; ${more}">
      <div style="max-height: 300px; overflow: auto">${row(0, "").repeat(30)}</div>
    </div>
  </div>`;

const photo = (): string => {
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");

  canvas.width = 40;
  canvas.height = 40;

  if (pen !== null) {
    pen.fillStyle = "#ccffee";
    pen.fillRect(0, 0, 40, 40);
  }

  return canvas.toDataURL();
};

const pictured = (): string => `
  <div style="position: relative">
    <img alt="" src="${photo()}" style="position: absolute; left: 30px; top: 10px; width: 20px; height: 700px" />
    ${LIST.replaceAll("display: block;", "position: relative; display: block;")}
  </div>`;

const popover = (): string => `
  <p style="margin: 0; padding: 20px"><select data-expect="" style="width: 200px; height: 160px"><option>Date</option></select></p>
  <div style="position: absolute; left: 0; top: 0; z-index: 9; width: 300px; height: 260px; background: #fff; border-radius: 10px; filter: drop-shadow(0 8px 20px rgba(0, 0, 0, 0.12))">
    <p style="margin: 60px; font: 16px/24px Arial; color: #555" data-expect="">December</p>
    <p style="margin: 60px; font: 16px/24px Arial; color: #999" data-expect="contrast:certain">2026</p>
  </div>`;

describe("a list that scrolls inside a rounded dialog", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  const verdicts = async (html: string): Promise<string[]> => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    return mismatches(engine, "aa");
  };

  it.each([
    {
      html: PAGE + drawer(LIST),
      name: "passes in a drawer over a photo",
    },
    {
      html: PAGE + VEIL + drawer(LIST),
      name: "passes in a drawer over a dimmed page (chakra-ui.com)",
    },
    {
      html: PAGE + VEIL + modal("background-clip: padding-box"),
      name: "passes in a dialog that paints up to its padding (ant.design)",
    },
    {
      html:
        PAGE +
        VEIL +
        modal(
          "background-clip: padding-box; border: 6px solid rgba(9, 9, 9, 0.2)"
        ),
      name: "passes in a dialog with a see-through border",
    },
    {
      html:
        PAGE +
        VEIL +
        modal("filter: drop-shadow(0 8px 20px rgba(0, 0, 0, 0.12))"),
      name: "passes in a dialog with a drop shadow",
    },
  ])("$name", async ({ html }) => {
    await expect(verdicts(html)).resolves.toStrictEqual([]);
  });

  it.runIf(REPLAYS)(
    "passes over a narrow picture inside the drawer",
    async () => {
      await expect(
        verdicts(PAGE + VEIL + drawer(pictured()))
      ).resolves.toStrictEqual([]);
    }
  );

  it.runIf(REPLAYS)(
    "checks a popover with a drop shadow over a select (react-aria.adobe.com)",
    async () => {
      await expect(verdicts(popover())).resolves.toStrictEqual([]);
    }
  );

  it("asks when the list scrolls through the cut corner", async () => {
    await expect(
      verdicts(
        PAGE +
          VEIL +
          drawer(BESIDE_CORNER).replace(
            "border-radius: 8px 8px 0 0",
            "border-radius: 60px 60px 0 0"
          )
      )
    ).resolves.toStrictEqual([]);
  });
});
