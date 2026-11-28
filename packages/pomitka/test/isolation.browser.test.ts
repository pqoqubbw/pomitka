import { afterEach, describe, expect, it } from "vitest";

import { attachOverlay, createPomitka } from "../src";
import { name } from "../src/rules/name";
import { SEL } from "./ui-kit";

const HOSTILE = `
:root { --text: red; --n12: red; --surface: red; --c9: lime }
* {
  transition: all 3s !important;
  animation: none !important;
  opacity: 0.5 !important;
  filter: blur(3px) !important;
  transform: scale(2) !important;
  text-transform: uppercase !important;
  letter-spacing: 9px !important;
  word-spacing: 20px !important;
  font-family: serif !important;
  visibility: visible !important;
  direction: rtl !important;
}
[popover] { display: none !important; inset: auto !important; margin: 40px !important }
pomitka-root, pomitka-page, pomitka-fixed { display: none !important; position: static !important }
`;

const cleanups: (() => void)[] = [];

const snapshot = (el: Element): string => {
  const style = getComputedStyle(el);

  return JSON.stringify(
    [...style].map((key) => [key, style.getPropertyValue(key)])
  );
};

const until = async (check: () => boolean): Promise<void> => {
  for (let tries = 0; tries < 200 && !check(); tries += 1) {
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  }
};

describe("style isolation", () => {
  afterEach(() => {
    for (const cleanup of cleanups.splice(0)) {
      cleanup();
    }

    document.body.replaceChildren();
    document.head.querySelector("style[data-hostile]")?.remove();
  });

  it("keeps the page's css out of our ui and ours out of the page", async () => {
    const style = document.createElement("style");

    style.dataset.hostile = "";
    style.textContent = HOSTILE;
    document.head.append(style);

    document.body.innerHTML =
      '<main><p id="probe">text</p><button></button></main>';

    const probe = document.querySelector("#probe");

    if (!probe) {
      throw new Error("no probe");
    }

    const before = snapshot(probe);
    const sheets = document.styleSheets.length;
    const instance = createPomitka({ rules: [name] });
    const detach = attachOverlay(instance);

    cleanups.push(() => {
      detach();
      instance.destroy();
    });

    await instance.settled();

    const host = document.querySelector("pomitka-root");
    const root = host?.shadowRoot;

    await until(() => root?.querySelector(SEL.badge) !== null);

    const chip = root?.querySelector(SEL.badge);
    const ui = root?.querySelector(".ui");

    if (!host || !chip || !ui) {
      throw new Error("ui did not mount");
    }

    const hostStyle = getComputedStyle(host);
    const chipStyle = getComputedStyle(chip);
    const uiStyle = getComputedStyle(ui);
    const after = snapshot(probe);

    expect({
      chip: {
        color: chipStyle.color === "rgb(255, 0, 0)",
        letterSpacing: chipStyle.letterSpacing === "9px",
        textTransform: chipStyle.textTransform,
        wordSpacing: chipStyle.wordSpacing,
      },
      host: {
        direction: hostStyle.direction,
        display: hostStyle.display,
        filter: hostStyle.filter,
        opacity: hostStyle.opacity,
        position: hostStyle.position,
        transform: hostStyle.transform,
        transitionDuration: hostStyle.transitionDuration,
      },
      page: {
        adopted: document.adoptedStyleSheets.length,
        same: before === after,
        sheets: document.styleSheets.length === sheets,
      },
      ui: {
        direction: uiStyle.direction,
        fontFamily:
          uiStyle.fontFamily.includes("serif") &&
          !uiStyle.fontFamily.includes("sans"),
      },
    }).toStrictEqual({
      chip: {
        color: false,
        letterSpacing: false,
        textTransform: "none",
        wordSpacing: "0px",
      },
      host: {
        direction: "ltr",
        display: "block",
        filter: "none",
        opacity: "1",
        position: "fixed",
        transform: "none",
        transitionDuration: "0s",
      },
      page: { adopted: 0, same: true, sheets: true },
      ui: { direction: "ltr", fontFamily: false },
    });
  });
});
