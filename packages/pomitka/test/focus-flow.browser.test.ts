import { afterEach, describe, expect, it } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

import { CALM_MS } from "../src/live/action";
import { nextFrame, wait } from "../src/live/keyboard";
import { RESTORE_MS, focusEscape } from "../src/rules/focus-escape";
import { focusLost } from "../src/rules/focus-lost";
import { MINOR_WAIT_MS as QUIET_MS } from "../src/watch/engine";
import type { Engine } from "../src/watch/engine";
import { audit, pressTab } from "./helpers";

const POLL = { interval: 50, timeout: 4000 };

const LONG_TASK_SPINS = 30_000_000;

const TAB_GAP_MS = 10;

const SLOW_TRAP_MS = 50;

const TAB = server.browser === "webkit" ? "Alt+Tab" : "Tab";

type Step = readonly ["press", string] | readonly ["wait", number];

const keys = async (steps: readonly Step[]): Promise<void> => {
  await (
    commands as unknown as {
      pointer: (steps: readonly Step[]) => Promise<void>;
    }
  ).pointer(steps);
};

const findings = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.rule}:${issue.tier}`)
    .toSorted();

const withSc = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(
      (issue) =>
        `${issue.el.id}:${issue.rule}:${issue.tier}:${issue.wcag ?? engine.ruleOf(issue.rule)?.meta.wcag}`
    )
    .toSorted();

const tabThrough = async (presses: number): Promise<void> => {
  for (let press = 0; press < presses; press += 1) {
    await pressTab();
    await wait(QUIET_MS);
  }
};

const element = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return el;
};

const DIALOG = `<div id="dialog" role="dialog" aria-modal="true" aria-label="settings" style="display: block">
  <button id="first" style="display: block">first</button>
  <button id="last" style="display: block">last</button>
</div>
<button id="page" style="display: block">page</button>`;

describe("live focus flow checks", () => {
  let engine: Engine | null = null;

  const run = async (html: string): Promise<Engine> => {
    document.body.innerHTML = `<span id="start" tabindex="-1"></span>${html}`;
    engine = await audit("aa", [focusEscape, focusLost]);
    element("#start").focus();

    return engine;
  };

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags tab leaving an aria-modal dialog", async () => {
    const current = await run(DIALOG);

    await tabThrough(3);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["dialog:focus-escape:certain"]);
  });

  it("clears the finding when the dialog closes", async () => {
    const current = await run(DIALOG);

    await tabThrough(3);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["dialog:focus-escape:certain"]);

    element("#dialog").remove();

    await expect.poll(() => findings(current), POLL).toStrictEqual([]);
  });

  it("clears the finding when the dialog is hidden in place", async () => {
    const current = await run(DIALOG);

    await tabThrough(3);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["dialog:focus-escape:certain"]);

    element("#dialog").style.display = "none";

    await expect.poll(() => findings(current), POLL).toStrictEqual([]);
  });

  it("reviews an escape while a floating popup is open", async () => {
    const current = await run(
      `${DIALOG}<div role="listbox" aria-label="options" style="display: block"><div role="option" aria-selected="false">one</div></div>`
    );

    await tabThrough(3);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["dialog:focus-escape:review"]);
  });

  it("accepts tab onto a focus guard outside the dialog", async () => {
    const current = await run(
      DIALOG.replace(
        '<button id="page"',
        '<span id="guard" data-radix-focus-guard tabindex="0" style="position: fixed; outline: none; opacity: 0; pointer-events: none"></span><button id="page"'
      )
    );

    await tabThrough(3);

    expect(document.activeElement?.id).toBe("guard");
    expect(findings(current)).toStrictEqual([]);
  });

  it.each([
    ['role="Dialog" aria-modal="true"', "a capitalised role"],
    ['role="x dialog" aria-modal="true"', "a fallback role list"],
    ['role="dialog" aria-modal="TRUE"', "an upper-case aria-modal"],
  ])("flags tab leaving a dialog with %s (%s)", async (attributes) => {
    const current = await run(
      DIALOG.replace('role="dialog" aria-modal="true"', attributes)
    );

    await tabThrough(3);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["dialog:focus-escape:certain"]);
  });

  it("accepts tab onto a headless ui focus guard outside the dialog", async () => {
    const current = await run(
      DIALOG.replace(
        '<button id="page"',
        '<button id="guard" data-headlessui-focus-guard style="position: fixed; top: 1px; left: 1px; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border-width: 0">guard</button><button id="page"'
      )
    );

    await tabThrough(3);

    expect(document.activeElement?.id).toBe("guard");
    expect(findings(current)).toStrictEqual([]);
  });

  it("accepts tab from the last dialog button out of the page", async () => {
    const current = await run(DIALOG.replace(/<button id="page"[^]*$/u, ""));

    await tabThrough(3);

    expect(findings(current)).toStrictEqual([]);
  });

  it("accepts enter on a dialog button that moves focus to the page", async () => {
    const current = await run(
      DIALOG.replace(
        '<button id="last"',
        '<button id="find" style="display: block" onclick="document.getElementById(\'page\').focus()">find on page</button><button id="last"'
      )
    );

    element("#find").focus();
    await userEvent.keyboard("{Enter}");
    await wait(0);
    await nextFrame();
    await wait(0);
    await wait(RESTORE_MS);
    await current.flushNow();

    expect(document.activeElement?.id).toBe("page");
    expect(findings(current)).toStrictEqual([]);
  });

  it("accepts a trap that pulls focus back after a tab pressed during a long task", async () => {
    const current = await run(DIALOG);

    element("#first").addEventListener(
      "keydown",
      () => {
        setTimeout(() => {
          let total = 0;

          for (let spin = 0; spin < LONG_TASK_SPINS; spin += 1) {
            total += Math.sqrt(spin);
          }

          element("#dialog").dataset.total = String(total);
        }, 0);
      },
      { once: true }
    );

    element("#page").addEventListener("focus", () => {
      setTimeout(() => {
        element("#first").focus();
      }, 0);
    });

    element("#first").focus();

    await keys([
      ["press", TAB],
      ["wait", TAB_GAP_MS],
      ["press", TAB],
    ]);

    await expect.poll(() => document.activeElement?.id, POLL).toBe("first");
    await wait(0);
    await nextFrame();
    await wait(0);
    await wait(RESTORE_MS);
    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });

  it("flags two tabs back to back that leave the dialog", async () => {
    const current = await run(
      `${DIALOG}<button id="after" style="display: block">after</button>`
    );

    element("#last").focus();

    await keys([
      ["press", TAB],
      ["press", TAB],
    ]);

    await expect.poll(() => document.activeElement?.id, POLL).toBe("after");

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["dialog:focus-escape:certain"]);
  });

  it.each([
    [
      "three frames",
      (back: () => void): void => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            requestAnimationFrame(back);
          });
        });
      },
    ],
    [
      "a 50 ms timer",
      (back: () => void): void => {
        setTimeout(back, SLOW_TRAP_MS);
      },
    ],
  ])(
    "accepts a trap that pulls focus back after %s",
    async (_name, schedule) => {
      const current = await run(DIALOG);

      element("#page").addEventListener("focus", () => {
        schedule(() => {
          element("#first").focus();
        });
      });

      element("#last").focus();
      await pressTab();

      await expect.poll(() => document.activeElement?.id, POLL).toBe("first");
      await wait(RESTORE_MS);
      await current.flushNow();

      expect(findings(current)).toStrictEqual([]);
    }
  );

  it("withdraws the finding when the page pulls focus back later", async () => {
    const current = await run(DIALOG);

    element("#page").addEventListener("focus", () => {
      setTimeout(() => {
        element("#first").focus();
      }, RESTORE_MS * 4);
    });

    element("#last").focus();
    await pressTab();

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["dialog:focus-escape:certain"]);

    await expect.poll(() => document.activeElement?.id, POLL).toBe("first");
    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });

  it("keeps the finding when the user clicks back into the dialog", async () => {
    const current = await run(
      DIALOG.replace(
        '<button id="first" style="display: block">first</button>',
        '<input id="name" aria-label="name" style="display: block">'
      )
    );

    element("#last").focus();
    await pressTab();

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["dialog:focus-escape:certain"]);

    await userEvent.click(element("#name"));
    await current.flushNow();

    expect(document.activeElement?.id).toBe("name");
    expect(findings(current)).toStrictEqual(["dialog:focus-escape:certain"]);
  });

  it("accepts a focus trap written by the page", async () => {
    const current = await run(DIALOG);
    const dialog = element("#dialog");

    dialog.addEventListener("keydown", (event) => {
      if (event.key !== "Tab") {
        return;
      }

      const edge = event.shiftKey ? "#first" : "#last";
      const wrap = event.shiftKey ? "#last" : "#first";

      if (document.activeElement === element(edge)) {
        event.preventDefault();
        element(wrap).focus();
      }
    });

    await tabThrough(5);

    expect(findings(current)).toStrictEqual([]);
  });

  it("accepts a native modal dialog", async () => {
    const current = await run(
      `<dialog id="dialog"><button id="first">first</button><button id="last">last</button></dialog><button id="page">page</button>`
    );

    const dialog = element("#dialog");

    if (dialog instanceof HTMLDialogElement) {
      dialog.showModal();
    }

    element("#start").focus();

    await tabThrough(4);

    expect(findings(current)).toStrictEqual([]);
  });

  it("flags a button that blurs itself on focus", async () => {
    const current = await run(
      '<button id="drop" style="display: block">drop</button>'
    );

    element("#drop").addEventListener("focus", (event) => {
      if (event.target instanceof HTMLElement) {
        event.target.blur();
      }
    });

    await tabThrough(1);

    await expect
      .poll(() => withSc(current), POLL)
      .toStrictEqual(["drop:focus-lost:certain:2.1.1"]);
  });

  it("asks about a button that removes itself on focus", async () => {
    const current = await run(
      '<div id="list"><button id="gone" style="display: block">gone</button></div>'
    );

    element("#gone").addEventListener("focus", (event) => {
      if (event.target instanceof HTMLElement) {
        event.target.remove();
      }
    });

    await tabThrough(1);

    await expect
      .poll(() => withSc(current), POLL)
      .toStrictEqual(["list:focus-lost:review:2.4.3"]);
  });

  it("asks about a button that disables itself when pressed", async () => {
    const current = await run('<button id="save">save</button>');

    element("#save").addEventListener("click", (event) => {
      if (event.currentTarget instanceof HTMLButtonElement) {
        event.currentTarget.disabled = true;
      }
    });

    await tabThrough(1);
    await userEvent.keyboard("{Enter}");

    await expect
      .poll(() => withSc(current), POLL)
      .toStrictEqual(
        server.browser === "firefox" ? [] : ["save:focus-lost:review:2.4.3"]
      );
  });

  it("accepts a pressed button that hands focus on", async () => {
    const current = await run(
      '<button id="wait">wait</button><button id="next">next</button>'
    );

    element("#wait").addEventListener("click", (event) => {
      if (event.currentTarget instanceof HTMLButtonElement) {
        event.currentTarget.disabled = true;
        element("#next").focus();
      }
    });

    await tabThrough(1);
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => document.activeElement?.id, POLL).toBe("next");
    await wait(CALM_MS * 2);
    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });

  it("accepts focus moving between buttons", async () => {
    const current = await run(
      '<button id="a" style="display: block">a</button><button id="b" style="display: block">b</button>'
    );

    await tabThrough(2);

    expect(findings(current)).toStrictEqual([]);
  });
});
