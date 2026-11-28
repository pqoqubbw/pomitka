import { afterEach, describe, expect, it } from "vitest";

import { name } from "../src/rules/name";
import { h } from "../src/ui/dom";
import { chevronOf } from "../src/ui/kit/chevron";
import { countText } from "../src/ui/kit/count";
import { tileOf } from "../src/ui/kit/tile";
import { placeTip, tipOf } from "../src/ui/kit/tooltip";
import { OLD, mountNext } from "./ui-kit";
import type { Mounted } from "./ui-kit";

const KEYS = ["pomitka:corner", "pomitka:off"];

const mounted: Mounted[] = [];

const sizeOf = (svg: SVGSVGElement): string[] => [
  svg.getAttribute("width") ?? "",
  svg.getAttribute("height") ?? "",
];

const cleanup = (): void => {
  for (const item of mounted.splice(0)) {
    item.detach();
  }

  for (const key of KEYS) {
    localStorage.removeItem(key);
  }

  document.body.innerHTML = "";
};

describe("next ui", () => {
  afterEach(cleanup);

  it("mounts the shell instead of the old panel, in the stored corner", async () => {
    localStorage.setItem("pomitka:corner", "top-left");

    const ui = await mountNext('<button id="fix"></button>', [name]);

    mounted.push(ui);

    expect([
      ui.shadow.querySelector<HTMLElement>(".ui")?.dataset.corner,
      ui.shadow.querySelector(OLD.badge),
      ui.shadow.querySelector('[role="status"]') !== null,
    ]).toStrictEqual(["top-left", null, true]);
  });

  it("reads old improve group ids and writes the new form back", async () => {
    localStorage.setItem("pomitka:off", "improve-media,aria,improve-nope");
    mounted.push(await mountNext("<main></main>", [name]));

    expect(localStorage.getItem("pomitka:off")).toBe("aria,media");
  });
});

describe("kit", () => {
  afterEach(cleanup);

  it("draws a group tile, hollow when ignored", () => {
    const tile = tileOf("contrast", true);

    expect([
      tile.dataset.group,
      tile.dataset.hollow,
      tile.getAttribute("aria-hidden"),
      tile.querySelector("svg")?.getAttribute("height"),
    ]).toStrictEqual(["contrast", "", "true", "12"]);
  });

  it("sizes chevrons by their long side and caps counts", () => {
    expect([
      sizeOf(chevronOf("right")),
      sizeOf(chevronOf("down")),
      countText(999),
      countText(1000),
    ]).toStrictEqual([["4.792", "10"], ["10", "4.792"], "999", "999+"]);
  });

  it("flips a tooltip below its trigger near the top of the screen", () => {
    const trigger = h(
      "span",
      {
        class: "k-tipped",
        style: "position:fixed;left:200px;width:24px;height:24px",
      },
      tipOf("WCAG 1.4.3", { newTab: true })
    );

    document.body.append(trigger);
    trigger.style.top = "4px";
    placeTip(trigger);

    const top = trigger.dataset.below;

    trigger.style.top = "300px";
    placeTip(trigger);

    expect([top, trigger.dataset.below]).toStrictEqual(["", undefined]);
  });
});
