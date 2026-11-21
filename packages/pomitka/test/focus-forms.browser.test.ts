import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { errorIdentification } from "../src/rules/error-identification";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, parkPointer } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };
const ACTION_MS = 1300;
const LONG = 60_000;

const CSS = `
  .field { border: 1px solid #d4d4d8; outline: none; padding: 4px; }
  .field.bad { border-color: #ef4444; }
  .field.good { border-color: #16a34a; }
  .shad { border: 1px solid #e4e4e7; }
  .shad[aria-invalid="true"] { border-color: oklch(0.577 0.245 27.325); }
  .native:user-invalid { border: 2px solid #dc2626; }
  .brand:focus { outline: 2px solid #e11d48; }
  .label-bad { color: #b91c1c; }
`;

const pause = async (ms: number): Promise<void> => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

const element = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return el;
};

const empties = (form: HTMLFormElement): HTMLInputElement[] =>
  [
    ...form.querySelectorAll<HTMLInputElement>("input.field, input.shad"),
  ].filter((input) => input.value === "");

const HELPERS = {
  colour: (form: HTMLFormElement): void => {
    for (const input of empties(form)) {
      input.classList.add("bad");
    }
  },
  icon: (form: HTMLFormElement): void => {
    for (const input of empties(form)) {
      input.classList.add("bad");

      input.insertAdjacentHTML(
        "afterend",
        '<svg width="12" height="12" viewBox="0 0 12 12"><circle cx="6" cy="6" r="6" fill="#ef4444"/></svg>'
      );
    }
  },
  label: (form: HTMLFormElement): void => {
    for (const input of empties(form)) {
      input.classList.add("bad");

      const label = input.labels?.[0];

      if (label) {
        label.textContent = "email is required";
        label.classList.add("label-bad");
      }
    }
  },
  live: (form: HTMLFormElement): void => {
    for (const input of empties(form)) {
      input.classList.add("bad");

      input.insertAdjacentHTML(
        "afterend",
        '<div role="alert" style="color: #dc2626">required</div>'
      );
    }
  },
  shadcn: (form: HTMLFormElement): void => {
    for (const input of empties(form)) {
      const id = `${input.id}-message`;

      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", id);

      input.insertAdjacentHTML(
        "afterend",
        `<p id="${id}" style="color: #dc2626">enter your email</p>`
      );
    }
  },
  summary: (form: HTMLFormElement): void => {
    HELPERS.colour(form);

    form.insertAdjacentHTML(
      "afterbegin",
      "<p>please fix the highlighted fields</p>"
    );
  },
  unlinked: (form: HTMLFormElement): void => {
    for (const input of empties(form)) {
      input.classList.add("bad");

      input.insertAdjacentHTML(
        "afterend",
        '<p style="color: #dc2626">enter your email</p>'
      );
    }
  },
  valid: (form: HTMLFormElement): void => {
    for (const input of form.querySelectorAll("input.field")) {
      input.classList.add("good");
    }
  },
};

const FORM = (id: string, helper: string, field: string, extra = ""): string =>
  `<div><form id="${id}" novalidate onsubmit="event.preventDefault(); window.formHelpers.${helper}(this)">${field}<button id="${id}-send">send</button>${extra}</form></div>`;

let engine: Engine | null = null;

const run = async (html: string, rules: readonly Rule[]): Promise<Engine> => {
  document.body.innerHTML = html;
  engine = await audit("aa", rules);

  return engine;
};

const send = async (ids: readonly string[]): Promise<void> => {
  for (const id of ids) {
    await userEvent.click(element(`#${id}-send`));
    await pause(ACTION_MS);
  }
};

describe("live form error checks", () => {
  beforeEach(async () => {
    await parkPointer();
    Reflect.set(window, "formHelpers", HELPERS);

    const style = document.createElement("style");

    style.dataset.test = "";
    style.textContent = CSS;
    document.head.append(style);
  });

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    document.head.querySelector("style[data-test]")?.remove();
    Reflect.deleteProperty(window, "formHelpers");
  });

  it(
    "reviews fields marked only by colour, an icon or an unlinked message",
    async () => {
      const current = await run(
        `<section>
          ${FORM("a", "colour", '<label for="a-email">email</label><input id="a-email" class="field" data-expect="error-identification:review"><input id="a-name" class="field" aria-label="name" value="ada">')}
          ${FORM("b", "icon", '<label for="b-email">email</label><input id="b-email" class="field" data-expect="error-identification:review">')}
          ${FORM("c", "unlinked", '<label for="c-email">email</label><input id="c-email" class="field" data-expect="error-identification:review">')}
        </section>`,
        [errorIdentification]
      );

      await send(["a", "b", "c"]);

      await expect
        .poll(() => mismatches(current, "aa"), POLL)
        .toStrictEqual([]);

      const kinds = [...current.issues.values()]
        .map((issue) => `${issue.el.id}:${issue.wcag}`)
        .toSorted();

      expect(kinds).toStrictEqual([
        "a-email:1.4.1",
        "b-email:3.3.1",
        "c-email:1.3.1",
      ]);
    },
    LONG
  );

  it(
    "stays quiet on wired messages, native validation, summaries and focus rings",
    async () => {
      const current = await run(
        `<section>
          ${FORM("d", "shadcn", '<label for="d-email">email</label><input id="d-email" class="shad">')}
          <div><form id="e" onsubmit="event.preventDefault()"><label for="e-email">email</label><input id="e-email" class="native" required><button id="e-send">send</button></form></div>
          ${FORM("f", "summary", '<label for="f-email">email</label><input id="f-email" class="field">')}
          ${FORM("g", "label", '<label for="g-email">email</label><input id="g-email" class="field">')}
          ${FORM("h", "valid", '<label for="h-email">email</label><input id="h-email" class="field" value="a@b.c">')}
          ${FORM("i", "live", '<label for="i-email">email</label><input id="i-email" class="field">')}
          <div><form id="j" novalidate onsubmit="event.preventDefault(); document.getElementById('j-email').focus()"><label for="j-email">email</label><input id="j-email" class="field brand"><button id="j-send">send</button></form></div>
          <div><form id="k" novalidate onsubmit="event.preventDefault(); window.formHelpers.colour(this)"><label for="k-email">email</label><input id="k-email" class="field bad"><button id="k-send">send</button></form></div>
        </section>`,
        [errorIdentification]
      );

      await send(["d", "e", "f", "g", "h", "i", "j", "k"]);

      await expect
        .poll(() => mismatches(current, "aa"), POLL)
        .toStrictEqual([]);

      expect(current.issues.size).toBe(0);
    },
    LONG
  );

  it(
    "checks forms sent with enter",
    async () => {
      const current = await run(
        `<section>
          ${FORM("l", "colour", '<label for="l-email">email</label><input id="l-email" class="field" data-expect="error-identification:review"><label for="l-name">name</label><input id="l-name" class="field" data-expect="error-identification:review">')}
        </section>`,
        [errorIdentification]
      );

      await userEvent.click(element("#l-email"));
      await pause(ACTION_MS);
      await userEvent.keyboard("{Enter}");
      await pause(ACTION_MS);

      await expect
        .poll(() => mismatches(current, "aa"), POLL)
        .toStrictEqual([]);
    },
    LONG
  );
});
