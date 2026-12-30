import { afterEach, describe, expect, it } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

import { wait } from "../src/live/keyboard";
import {
  CONFIRM_MS,
  DISMISS_MS,
  DWELL_MS,
  hoverContent,
  TICK_MS,
} from "../src/rules/hover-content";
import type { Engine } from "../src/watch/engine";
import { audit, parkPointer, pressTab } from "./helpers";

const POLL = { interval: 50, timeout: 4000 };

const NOTICED_MS = TICK_MS * 3;

type TouchStep = readonly ["start", number, number] | readonly ["end"];

const touch = async (steps: readonly TouchStep[]): Promise<void> => {
  await (
    commands as unknown as {
      touch: (steps: readonly TouchStep[]) => Promise<void>;
    }
  ).touch(steps);
};

const TOUCH = server.browser === "chromium";

const TOAST_MS = 300;

const AFTER_DISMISS_MS = DISMISS_MS + TICK_MS;

const findings = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(
      (issue) =>
        `${issue.el.id}:${issue.rule}:${issue.tier}:${issue.data?.kinds}`
    )
    .toSorted();

const element = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return el;
};

const PAGE = `<p id="text" style="position: absolute; left: 0; top: 80px; width: 400px; margin: 0; font: 16px/20px sans-serif">${"words under the tip ".repeat(8)}</p>`;

const LANDING =
  '<span id="landing" style="position: absolute; left: 60px; top: 84px; width: 20px; height: 12px; z-index: 1"></span>';

const TIP_STYLE =
  "position: absolute; left: 20px; top: 70px; width: 200px; height: 40px; background: #222; color: #fff";

const tooltipFor = (
  trigger: HTMLElement,
  options: {
    hoverable?: boolean;
    escape?: boolean;
    role?: string;
    autoHide?: number;
    fade?: number;
  }
): void => {
  let tip: HTMLElement | null = null;
  let timer = 0;

  const close = (): void => {
    const closing = tip;

    tip = null;

    if (closing && options.fade !== undefined) {
      closing.style.transition = `opacity ${options.fade}ms`;
      closing.style.opacity = "0";

      setTimeout(() => {
        closing.remove();
      }, options.fade);

      return;
    }

    closing?.remove();
  };

  const open = (): void => {
    if (tip) {
      return;
    }

    tip = document.createElement("div");
    tip.id = "tip";
    tip.textContent = "more about this";
    tip.style.cssText = TIP_STYLE;

    if (options.role === "hidden") {
      const label = document.createElement("span");

      label.setAttribute("role", "tooltip");
      label.textContent = "more about this";

      label.style.cssText =
        "position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0)";

      tip.append(label);
    } else if (options.role !== "") {
      tip.setAttribute("role", options.role ?? "tooltip");
    }

    if (options.hoverable === true) {
      tip.addEventListener("pointerleave", (event) => {
        if (!trigger.contains(event.relatedTarget as Node)) {
          close();
        }
      });
    }

    document.body.append(tip);

    if (options.autoHide !== undefined) {
      timer = window.setTimeout(close, options.autoHide);
    }
  };

  trigger.addEventListener("pointerenter", open);
  trigger.addEventListener("focus", open);
  trigger.addEventListener("blur", close);

  trigger.addEventListener("pointerleave", (event) => {
    window.clearTimeout(timer);

    if (
      options.hoverable === true &&
      tip?.contains(event.relatedTarget as Node) === true
    ) {
      return;
    }

    close();
  });

  trigger.addEventListener("pointerdown", close);

  if (options.escape !== false) {
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        close();
      }
    });
  }
};

const TRIGGER =
  '<button id="trigger" style="position: absolute; left: 20px; top: 20px; width: 120px; height: 40px">info</button>';

describe("live hover content check", () => {
  let engine: Engine | null = null;

  const run = async (html: string): Promise<Engine> => {
    await parkPointer();
    document.body.innerHTML = html;
    engine = await audit("aa", [hoverContent]);

    return engine;
  };

  afterEach(async () => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    await parkPointer();
  });

  it("flags a tooltip that closes before the pointer reaches it", async () => {
    const current = await run(`${PAGE}${TRIGGER}${LANDING}`);

    tooltipFor(element("#trigger"), {});
    await userEvent.hover(element("#trigger"));
    await wait(NOTICED_MS);

    await userEvent.hover(element("#landing"));

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["trigger:hover-content:certain:hoverable"]);
  });

  it("flags a tooltip that fades out while the pointer moves onto it", async () => {
    const current = await run(`${PAGE}${TRIGGER}${LANDING}`);

    tooltipFor(element("#trigger"), { fade: 250 });
    await userEvent.hover(element("#trigger"));
    await wait(NOTICED_MS);
    await userEvent.hover(element("#landing"));

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["trigger:hover-content:certain:hoverable"]);
  });

  it("flags a radix-style tooltip whose role sits on a hidden label", async () => {
    const current = await run(`${PAGE}${TRIGGER}${LANDING}`);

    tooltipFor(element("#trigger"), { role: "hidden" });
    await userEvent.hover(element("#trigger"));
    await wait(NOTICED_MS);
    await userEvent.hover(element("#landing"));

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["trigger:hover-content:certain:hoverable"]);
  });

  it("accepts a tooltip that is rendered again while hovered", async () => {
    const current = await run(`${PAGE}${TRIGGER}`);
    const trigger = element("#trigger");

    tooltipFor(trigger, { hoverable: true });

    trigger.addEventListener("pointerenter", () => {
      setTimeout(() => {
        const old = document.querySelector("#tip");

        old?.replaceWith(old.cloneNode(true));
      }, NOTICED_MS);
    });

    await userEvent.hover(trigger);

    const first = element("#tip");

    await wait(NOTICED_MS * 2 + CONFIRM_MS + TICK_MS);
    await current.flushNow();

    expect(element("#tip")).not.toBe(first);
    expect(findings(current)).toStrictEqual([]);
  });

  it.runIf(TOUCH)("ignores a tooltip that a tap leaves open", async () => {
    const current = await run(`${PAGE}${TRIGGER}`);

    const trigger = element("#trigger");

    trigger.addEventListener("pointerenter", () => {
      const tip = document.createElement("div");

      tip.id = "tip";
      tip.setAttribute("role", "tooltip");
      tip.textContent = "more about this";
      tip.style.cssText = TIP_STYLE;
      document.body.append(tip);
    });

    await touch([["start", 80, 40], ["end"]]);
    await wait(NOTICED_MS);
    await userEvent.keyboard("{Escape}");
    await wait(AFTER_DISMISS_MS);
    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });

  it("does not take the page itself as the trigger", async () => {
    const current = await run(`${PAGE}${TRIGGER}`);
    const tip = document.createElement("div");

    tip.id = "tip";
    tip.setAttribute("role", "tooltip");
    tip.textContent = "saved";
    tip.style.cssText = TIP_STYLE;
    document.body.append(tip);
    await wait(NOTICED_MS);
    tip.remove();
    await wait(CONFIRM_MS + TICK_MS);
    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });

  it("accepts a tooltip the pointer can move onto", async () => {
    const current = await run(`${PAGE}${TRIGGER}`);

    tooltipFor(element("#trigger"), { hoverable: true });
    await userEvent.hover(element("#trigger"));
    await wait(NOTICED_MS);
    await userEvent.hover(element("#tip"));
    await wait(DWELL_MS);
    await parkPointer();
    await wait(DWELL_MS);

    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });

  it("asks about a hover card that closes before the pointer reaches it", async () => {
    const current = await run(`${PAGE}${TRIGGER}${LANDING}`);

    tooltipFor(element("#trigger"), { role: "" });
    await userEvent.hover(element("#trigger"));
    await wait(NOTICED_MS);

    await userEvent.hover(element("#landing"));

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["trigger:hover-content:review:hoverable"]);
  });

  it.each([
    [
      "a wrapper around a disabled button",
      '<span id="trigger" style="position: absolute; left: 20px; top: 20px; width: 120px; height: 40px"><button disabled style="pointer-events: none">Save</button></span>',
    ],
    [
      "a hidden question mark",
      '<span id="trigger" aria-hidden="true" style="position: absolute; left: 20px; top: 20px; width: 120px; height: 40px">?</span>',
    ],
  ])("flags a tooltip on %s", async (_name, trigger) => {
    const current = await run(`${PAGE}${trigger}${LANDING}`);

    tooltipFor(element("#trigger"), {});
    await userEvent.hover(element("#trigger"));
    await wait(NOTICED_MS);
    await userEvent.hover(element("#landing"));

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["trigger:hover-content:certain:hoverable"]);
  });

  it("asks about a lone picture that closes before the pointer reaches it", async () => {
    const current = await run(`${PAGE}${TRIGGER}${LANDING}`);
    const trigger = element("#trigger");
    const preview = new Image();

    preview.alt = "Preview of the page";
    preview.style.cssText = TIP_STYLE;

    trigger.addEventListener("pointerenter", () => {
      document.body.append(preview);
    });

    trigger.addEventListener("pointerleave", () => {
      preview.remove();
    });

    await userEvent.hover(trigger);
    await wait(NOTICED_MS);
    await userEvent.hover(element("#landing"));

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["trigger:hover-content:review:hoverable"]);
  });

  it("names the button, not a line of its icon, as what opens the card (ui.nuxt.com)", async () => {
    const icon =
      '<svg width="40" height="40" viewBox="0 0 40 40"><path id="line" tabindex="-1" d="M0 0h40v40H0z"/></svg>';
    const current = await run(
      `${PAGE}${TRIGGER.replace("info", icon)}${LANDING}`
    );

    tooltipFor(element("#trigger"), { role: "" });
    await userEvent.hover(element("#line"));
    await wait(NOTICED_MS);

    await userEvent.hover(element("#landing"));

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["trigger:hover-content:review:hoverable"]);
  });

  it("flags a tooltip that hides itself while hovered", async () => {
    const current = await run(`${PAGE}${TRIGGER}`);

    tooltipFor(element("#trigger"), { autoHide: 400, hoverable: true });
    await userEvent.hover(element("#trigger"));

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["trigger:hover-content:certain:persistent"]);
  });

  it("still flags a self-hiding tooltip after a synthetic scroll", async () => {
    const current = await run(`${PAGE}${TRIGGER}`);

    tooltipFor(element("#trigger"), { autoHide: 400, hoverable: true });
    await userEvent.hover(element("#trigger"));
    await wait(TICK_MS * 2);
    window.dispatchEvent(new Event("scroll"));

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["trigger:hover-content:certain:persistent"]);
  });

  it("accepts a tooltip that closes when the trigger is clicked", async () => {
    const current = await run(`${PAGE}${TRIGGER}`);

    tooltipFor(element("#trigger"), { hoverable: true });
    await userEvent.hover(element("#trigger"));
    await wait(NOTICED_MS);
    await userEvent.click(element("#trigger"));
    await wait(AFTER_DISMISS_MS);

    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });

  it("asks about a tooltip escape doesn't close", async () => {
    const current = await run(`${PAGE}${TRIGGER}`);

    tooltipFor(element("#trigger"), { escape: false, hoverable: true });
    await userEvent.hover(element("#trigger"));
    await wait(NOTICED_MS);
    await userEvent.keyboard("{Escape}");

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["trigger:hover-content:review:dismissible"]);
  });

  it("waits for the next escape when the first one closes a menu (mui.com)", async () => {
    const current = await run(
      `${PAGE}${TRIGGER}<ul id="menu" role="menu" style="position: absolute; left: 300px; top: 0; width: 80px"><li role="menuitem">Edit</li></ul>`
    );

    tooltipFor(element("#trigger"), { escape: false, hoverable: true });

    document.addEventListener(
      "keydown",
      () => {
        element("#menu").remove();
      },
      { once: true }
    );

    await userEvent.hover(element("#trigger"));
    await wait(NOTICED_MS);
    await userEvent.keyboard("{Escape}");
    await wait(AFTER_DISMISS_MS);
    await current.flushNow();

    expect(document.querySelector("#menu")).toBeNull();
    expect(findings(current)).toStrictEqual([]);

    await userEvent.keyboard("{Escape}");

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["trigger:hover-content:review:dismissible"]);
  });

  it.each([
    {
      content: "<span></span>",
      name: "a ripple without words (material.angular.dev)",
    },
    {
      content: '<label for="trigger">more about this</label>',
      name: "a floating label (vuetifyjs.com)",
    },
    {
      content:
        '<img alt="Banner" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">',
      frame:
        '<div id="frame" style="position: absolute; left: 20px; top: 62px; width: 60px; height: 40px"></div>',
      name: "a picture that finishes loading (vuetifyjs.com)",
      place: "inset: 0; width: 100%; height: 100%",
    },
    {
      content:
        '<img alt="Banner" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">',
      frame:
        '<div id="frame" style="position: absolute; left: 20px; top: 62px; width: 60px; height: 40px; border: 3px solid"></div>',
      name: "a zoomed picture that finishes loading in a card with a border",
      place: "inset: 0; width: 100%; height: 100%; transform: scale(1.2)",
    },
    {
      content: "<div>more about this</div>",
      name: "a row that arrives far away (rsuitejs.com)",
      place: "left: 300px; top: 300px; width: 90px; height: 40px",
    },
    {
      content: "<div>more about this</div>",
      name: "words that arrive over a hidden backdrop (gluestack.io)",
      trigger:
        '<div id="trigger" aria-hidden="true" tabindex="-1" style="position: absolute; left: 0; top: 0; width: 90px; height: 24px"></div>',
    },
    {
      content: "<div>more about this</div>",
      name: "words that arrive while the pointer is on a wrapper (mantine.dev)",
      trigger:
        '<div id="trigger" style="position: absolute; left: 0; top: 0; width: 300px; height: 24px"><button style="margin-left: 200px">Copy</button></div>',
    },
    {
      content: "<div>more about this</div>",
      name: "a menu that a press opens (rsuitejs.com)",
      opens: "pointerdown",
    },
  ])(
    "does not count $name as hover content",
    async ({
      content,
      frame = "",
      opens = "pointerenter",
      place = TIP_STYLE,
      trigger = TRIGGER,
    }) => {
      const current = await run(
        `${PAGE}${trigger}${frame}<p style="position: absolute; left: 300px; top: 300px; margin: 0">far words</p>`
      );

      element("#trigger").addEventListener(
        opens,
        () => {
          const host = document.createElement("div");

          host.innerHTML = content;

          const shown = host.firstElementChild;

          if (shown !== null) {
            shown.id = "shown";
            shown.setAttribute("style", `position: absolute; ${place}`);
            (document.querySelector("#frame") ?? document.body).append(shown);
          }
        },
        { once: true }
      );

      await userEvent.hover(element("#trigger"), {
        position: { x: 10, y: 10 },
      });

      if (opens === "pointerdown") {
        await userEvent.click(element("#trigger"));
      }

      await wait(NOTICED_MS);
      await userEvent.keyboard("{Escape}");
      await wait(AFTER_DISMISS_MS);
      await current.flushNow();

      expect(element("#shown").isConnected).toBe(true);
      expect(findings(current)).toStrictEqual([]);
    }
  );

  it("does not take the main content as the trigger when the header slides back in (mui.com)", async () => {
    const current = await run(
      `<div id="main" tabindex="-1" style="height: 400px"><h1>Base concepts</h1>${PAGE}</div>`
    );

    tooltipFor(element("#main"), {
      escape: false,
      hoverable: true,
      role: "banner",
    });

    await userEvent.hover(element("#main"));
    await wait(NOTICED_MS);
    await userEvent.keyboard("{Escape}");
    await wait(AFTER_DISMISS_MS);
    await current.flushNow();

    expect(element("#tip").isConnected).toBe(true);
    expect(findings(current)).toStrictEqual([]);
  });

  it("ignores an escape key that a page script dispatches", async () => {
    const current = await run(`${PAGE}${TRIGGER}`);

    tooltipFor(element("#trigger"), { escape: false, hoverable: true });
    await userEvent.hover(element("#trigger"));
    await wait(NOTICED_MS);

    document.dispatchEvent(
      new KeyboardEvent("keydown", { bubbles: true, key: "Escape" })
    );

    await wait(AFTER_DISMISS_MS);
    await current.flushNow();

    expect(element("#tip").isConnected).toBe(true);
    expect(findings(current)).toStrictEqual([]);
  });

  it("accepts a tooltip escape closes", async () => {
    const current = await run(`${PAGE}${TRIGGER}`);

    tooltipFor(element("#trigger"), { hoverable: true });
    await userEvent.hover(element("#trigger"));
    await wait(NOTICED_MS);
    await userEvent.keyboard("{Escape}");
    await wait(AFTER_DISMISS_MS);

    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });

  it.each([
    ["accepts it when escape hides the words", true, []],
    [
      "asks when escape leaves the words",
      false,
      ["trigger:hover-content:review:dismissible"],
    ],
  ])(
    "judges a tooltip whose empty wrapper always stays by the words in it, and %s (react.carbondesignsystem.com)",
    async (_name, closes, expected) => {
      const current = await run(
        `${PAGE}<style>[role=tooltip] span { display: none } .open [role=tooltip] span { display: block }</style><div id="host">${TRIGGER}<span role="tooltip" aria-hidden="true" style="position: absolute; left: 20px; top: 20px; width: 120px; height: 40px; pointer-events: none"><span style="position: absolute; left: 0; top: 50px; width: 200px; height: 40px; background: #222; color: #fff">more about this</span></span></div>`
      );
      const host = element("#host");

      element("#trigger").addEventListener("pointerenter", () => {
        host.className = "open";
      });

      document.addEventListener(
        "keydown",
        () => {
          host.className = closes ? "" : "open";
        },
        { once: true }
      );

      await userEvent.hover(element("#trigger"));
      await wait(NOTICED_MS);
      await userEvent.keyboard("{Escape}");
      await wait(AFTER_DISMISS_MS);
      await current.flushNow();

      expect(findings(current)).toStrictEqual(expected);
    }
  );

  it("flags a tooltip whose words sit in a box that display contents leaves without one", async () => {
    const current = await run(
      `${PAGE}<style>[role=tooltip] { display: none } .open [role=tooltip] { display: contents }</style><div id="host">${TRIGGER}<span role="tooltip"><span style="${TIP_STYLE}">more about this</span></span></div>${LANDING}`
    );
    const host = element("#host");
    const trigger = element("#trigger");

    trigger.addEventListener("pointerenter", () => {
      host.className = "open";
    });

    trigger.addEventListener("pointerleave", () => {
      host.className = "";
    });

    await userEvent.hover(trigger);
    await wait(NOTICED_MS);
    await userEvent.hover(element("#landing"));

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["trigger:hover-content:certain:hoverable"]);
  });

  it("asks about a tooltip whose words come into its slot as plain text", async () => {
    const current = await run(
      `${PAGE}<div id="host">more about this</div>${LANDING}`
    );
    const host = element("#host");
    const root = host.attachShadow({ mode: "open" });

    root.innerHTML = `<style>#tip { display: none } .open #tip { display: block }</style><div id="box">${TRIGGER}<div id="tip" role="tooltip" style="position: absolute; left: 20px; top: 80px; width: 200px"><slot></slot></div></div>`;

    const box = root.querySelector("#box");
    const trigger = root.querySelector("#trigger");

    trigger?.addEventListener("pointerenter", () => {
      box?.setAttribute("class", "open");
    });

    trigger?.addEventListener("pointerleave", () => {
      box?.removeAttribute("class");
    });

    await userEvent.hover(
      element("#host").shadowRoot?.querySelector("#trigger") ?? host
    );

    await wait(NOTICED_MS);
    await userEvent.hover(element("#landing"));

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["trigger:hover-content:review:hoverable"]);
  });

  it("accepts a tooltip that covers nothing and ignores escape", async () => {
    const current = await run(TRIGGER);

    tooltipFor(element("#trigger"), { escape: false, hoverable: true });
    await userEvent.hover(element("#trigger"));
    await wait(NOTICED_MS);
    await userEvent.keyboard("{Escape}");
    await wait(AFTER_DISMISS_MS);

    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });

  it("accepts an error message on an invalid field that ignores escape", async () => {
    const current = await run(
      `${PAGE}<input id="trigger" aria-invalid="true" aria-label="email" style="position: absolute; left: 20px; top: 20px">`
    );

    tooltipFor(element("#trigger"), { escape: false, role: "" });
    await userEvent.hover(element("#trigger"));
    await wait(NOTICED_MS);
    await userEvent.keyboard("{Escape}");
    await wait(AFTER_DISMISS_MS);

    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });

  it("flags a tooltip on keyboard focus that hides itself", async () => {
    const current = await run(
      `<button id="start" style="position: absolute; left: 300px; top: 0">start</button>${PAGE}${TRIGGER}`
    );

    tooltipFor(element("#trigger"), { autoHide: 400 });
    element("#start").focus();
    await pressTab();

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["trigger:hover-content:certain:persistent"]);
  });

  it("accepts a css tooltip inside a hovered wrapper", async () => {
    const style = document.createElement("style");

    style.textContent =
      ".wrap [role=tooltip] { visibility: hidden } .wrap:hover [role=tooltip] { visibility: visible }";

    document.head.append(style);

    const current = await run(
      `${PAGE}<span class="wrap" style="position: absolute; left: 20px; top: 20px; width: 220px; height: 100px"><button id="trigger" aria-describedby="css-tip">info</button><span id="css-tip" role="tooltip" style="${TIP_STYLE}; left: 0; top: 40px">more</span></span>`
    );

    for (let round = 0; round < 2; round += 1) {
      await userEvent.hover(element("#trigger"));
      await wait(NOTICED_MS);
      await userEvent.hover(element("#css-tip"));
      await wait(DWELL_MS);
      await parkPointer();
      await wait(NOTICED_MS);
    }

    style.remove();

    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });

  it("ignores a toast that shows up during hover", async () => {
    const current = await run(`${PAGE}${TRIGGER}`);

    element("#trigger").addEventListener("pointerenter", () => {
      const toast = document.createElement("div");

      toast.setAttribute("role", "status");
      toast.style.cssText = TIP_STYLE;
      toast.textContent = "saved";
      document.body.append(toast);

      setTimeout(() => {
        toast.remove();
      }, TOAST_MS);
    });

    await userEvent.hover(element("#trigger"));

    await expect
      .poll(() => document.querySelector('[role="status"]'), POLL)
      .toBeNull();

    await wait(AFTER_DISMISS_MS);

    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });
});
