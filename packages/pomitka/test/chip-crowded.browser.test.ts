import { afterEach, describe, expect, it } from "vitest";

import { createOverlay } from "../src/ui/overlay";
import type { ChipBox, Overlay, Shown } from "../src/ui/overlay";
import { until } from "./ui-kit";

const ROWS = 12;
const VISIBLE = 5;
const IDLE_FRAMES = 240;

const cleanups: (() => void)[] = [];

const mount = (): Overlay => {
  const host = document.createElement("pomitka-root");

  document.documentElement.append(host);

  const overlay = createOverlay(host.attachShadow({ mode: "open" }));

  cleanups.push(() => {
    overlay.destroy();
    host.remove();
  });

  return overlay;
};

const shown = (el: Element): Shown => ({
  active: false,
  chips: [
    {
      group: "targets",
      hollow: false,
      key: null,
      text: "28×28",
      tier: "review",
    },
  ],
  el,
  issues: [],
  tier: "review",
});

const chipOf = (overlay: Overlay, el: Element): ChipBox | null => {
  const r = el.getBoundingClientRect();

  for (let y = r.top - 40; y <= r.bottom + 40; y += 2) {
    for (let x = r.left - 160; x <= r.right + 40; x += 2) {
      const hit = overlay.chipBox(x, y);

      if (hit?.el === el) {
        return hit;
      }
    }
  }

  return null;
};

const meets = (chip: ChipBox, el: Element): boolean => {
  const r = el.getBoundingClientRect();

  return (
    chip.left < r.right &&
    chip.left + chip.w > r.left &&
    chip.top < r.bottom &&
    chip.top + chip.h > r.top
  );
};

const INBOX = `
  <div id="inbox" style="width:560px;height:260px;overflow:auto;padding:6px;margin:80px">
    ${Array.from({ length: ROWS }, (_, index) => `<div style="display:flex;align-items:center;gap:12px;height:44px;padding:0 10px"><span style="width:120px">sender</span><span style="flex:1">notes ${index}</span><button class="star" type="button" style="width:28px;height:28px;border:0;padding:0">*</button></div>`).join("")}
  </div>`;

describe("chips in a crowded scroller", () => {
  afterEach(() => {
    for (const cleanup of cleanups.splice(0)) {
      cleanup();
    }

    document.body.replaceChildren();
    document.body.removeAttribute("style");
  });

  it("gives every ring of a tight column its own chip inside the scroller, off the other rings", async () => {
    document.body.style.margin = "0";
    document.body.innerHTML = INBOX;

    const stars = [...document.querySelectorAll(".star")];
    const overlay = mount();

    overlay.setShown(stars.map((star) => shown(star)));

    if (!(await until(overlay.idle, IDLE_FRAMES))) {
      throw new Error("the overlay never went idle");
    }

    const inbox = document.querySelector("#inbox")?.getBoundingClientRect();
    const seen = stars.slice(0, VISIBLE).map((star) => {
      const chip = chipOf(overlay, star);

      return {
        found: chip !== null,
        inside:
          chip !== null &&
          inbox !== undefined &&
          chip.top >= inbox.top &&
          chip.left >= inbox.left &&
          chip.left + chip.w <= inbox.right,
        onOther:
          chip !== null &&
          stars.some((other) => other !== star && meets(chip, other)),
      };
    });

    expect(seen).toStrictEqual(
      Array.from({ length: VISIBLE }, () => ({
        found: true,
        inside: true,
        onOther: false,
      }))
    );
  });
});
