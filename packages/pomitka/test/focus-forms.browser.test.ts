import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { CALM_MS } from "../src/live/action";
import { wait } from "../src/live/keyboard";
import { errorIdentification } from "../src/rules/error-identification";
import { name } from "../src/rules/name";
import { placeholderLabel } from "../src/rules/placeholder-label";
import { redundantEntry } from "../src/rules/redundant-entry";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, parkPointer } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };
const MARGIN_MS = 50;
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

const quiet = async (ms: number): Promise<void> => {
  const seen = { changed: true };
  const observer = new MutationObserver(() => {
    seen.changed = true;
  });

  observer.observe(document, {
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  });

  while (seen.changed) {
    seen.changed = false;
    await wait(ms);
  }

  observer.disconnect();
};

const frame = async (): Promise<void> => {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
};

const acted = async (): Promise<void> => {
  await quiet(CALM_MS + MARGIN_MS);

  await Promise.all(
    document.getAnimations().map(async (animation) => await animation.finished)
  );

  await frame();
  await frame();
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
  color: (form: HTMLFormElement): void => {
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
    HELPERS.color(form);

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
    await acted();
  }
};

const wizard = (root: HTMLElement, steps: readonly string[]): void => {
  let index = 0;

  const show = (): void => {
    root.innerHTML = `${steps[index]}${index < steps.length - 1 ? '<button type="button" class="next">next</button>' : ""}`;

    root.querySelector(".next")?.addEventListener("click", () => {
      index += 1;
      show();
    });
  };

  show();
};

const type = async (selector: string, text: string): Promise<void> => {
  await userEvent.type(element(selector), text);
};

describe("a field that clears its placeholder while it has focus", () => {
  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("keeps one answer through every focus and blur", async () => {
    const started = await run(
      `<input id="find" placeholder="Search" onfocus="this.placeholder=''" onblur="this.placeholder='Search'"><button id="away">Go</button>`,
      [name, placeholderLabel]
    );
    const found = (): string[] =>
      [...started.issues.values()].map(({ rule, tier }) => `${rule}:${tier}`);
    const seen = [found()];

    for (const id of ["#find", "#away", "#find", "#away"]) {
      await userEvent.click(element(id));
      await started.flushNow();
      seen.push(found());
    }

    expect(seen).toStrictEqual(seen.map(() => ["placeholder-label:review"]));
  });
});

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
    "reviews fields marked only by color, an icon or an unlinked message",
    async () => {
      const current = await run(
        `<section>
          ${FORM("a", "color", '<label for="a-email">email</label><input id="a-email" class="field" data-expect="error-identification:review"><input id="a-name" class="field" aria-label="name" value="ada">')}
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
          <div><form id="k" novalidate onsubmit="event.preventDefault(); window.formHelpers.color(this)"><label for="k-email">email</label><input id="k-email" class="field bad"><button id="k-send">send</button></form></div>
          ${FORM("l", "color", '<div aria-hidden="true"><input id="l-email" class="field" tabindex="-1" aria-label="mock email"></div>')}
        </section>`,
        [errorIdentification]
      );

      await send(["d", "e", "f", "g", "h", "i", "j", "k", "l"]);
      await current.flushNow();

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
          ${FORM("l", "color", '<label for="l-email">email</label><input id="l-email" class="field" data-expect="error-identification:review"><label for="l-name">name</label><input id="l-name" class="field" data-expect="error-identification:review">')}
        </section>`,
        [errorIdentification]
      );

      await userEvent.click(element("#l-email"));
      await acted();
      await userEvent.keyboard("{Enter}");
      await acted();

      await expect
        .poll(() => mismatches(current, "aa"), POLL)
        .toStrictEqual([]);
    },
    LONG
  );
});

describe("live redundant entry checks", () => {
  beforeEach(async () => {
    await parkPointer();
  });

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it(
    "reviews steps that ask again for what was typed before",
    async () => {
      document.body.innerHTML = '<section><div id="a"></div></section>';

      wizard(element("#a"), [
        '<label for="a-name">full name</label><input id="a-name" autocomplete="name"><label for="a-email">email</label><input id="a-email" name="email" type="email"><label for="a-street">street address</label><input id="a-street" autocomplete="shipping street-address">',
        '<label for="a-bill">street address</label><input id="a-bill" autocomplete="billing street-address" data-expect="redundant-entry:review"><input name="email" aria-label="email" data-expect="redundant-entry:review"><label for="a-phone">phone</label><input id="a-phone" type="tel">',
      ]);

      engine = await audit("aa", [redundantEntry]);

      await type("#a-name", "ada lovelace");
      await type("#a-email", "ada@example.com");
      await type("#a-street", "12 main st");
      await userEvent.click(element("#a .next"));
      await acted();

      await expect
        .poll(() => engine && mismatches(engine, "aa"), POLL)
        .toStrictEqual([]);
    },
    LONG
  );

  it(
    "stays quiet with same-as options, secrets, prefills, summaries and visible steps",
    async () => {
      document.body.innerHTML = `<section>
        <div id="b"></div><div id="c"></div><div id="d"></div><div id="e"></div>
        <div><div id="f-one"><label for="f-email">email</label><input id="f-email" type="email"></div><div id="f-two"></div><button type="button" id="f-next" onclick="document.getElementById('f-two').innerHTML = '<label for=f-again>email</label><input id=f-again type=email>'">next</button></div>
      </section>`;

      wizard(element("#b"), [
        '<label for="b-street">street address</label><input id="b-street" autocomplete="shipping street-address">',
        '<label><input type="checkbox"> billing address same as shipping</label><label for="b-bill">street address</label><input id="b-bill" autocomplete="billing street-address">',
      ]);

      wizard(element("#c"), [
        '<label for="c-pass">password</label><input id="c-pass" type="password"><label for="c-user">username</label><input id="c-user" autocomplete="username">',
        '<label for="c-confirm">confirm password</label><input id="c-confirm"><label for="c-username">confirm username</label><input id="c-username" autocomplete="username">',
      ]);

      wizard(element("#d"), [
        '<label for="d-email">email</label><input id="d-email" type="email">',
        '<label for="d-again">email</label><input id="d-again" type="email" value="ada@example.com">',
      ]);

      wizard(element("#e"), [
        '<label for="e-street">street address</label><input id="e-street" autocomplete="shipping street-address">',
        '<p>shipping to 12 main st</p><label for="e-bill">street address</label><input id="e-bill" autocomplete="billing street-address">',
      ]);

      engine = await audit("aa", [redundantEntry]);

      await type("#b-street", "12 main st");
      await userEvent.click(element("#b .next"));
      await acted();
      await type("#c-pass", "hunter22");
      await type("#c-user", "ada");
      await userEvent.click(element("#c .next"));
      await acted();
      await type("#d-email", "ada@example.com");
      await userEvent.click(element("#d .next"));
      await acted();
      await type("#e-street", "12 main st");
      await userEvent.click(element("#e .next"));
      await acted();
      await type("#f-email", "ada@example.com");
      await userEvent.click(element("#f-next"));
      await acted();
      await engine.flushNow();

      await expect
        .poll(() => engine && mismatches(engine, "aa"), POLL)
        .toStrictEqual([]);

      expect(engine.issues.size).toBe(0);
    },
    LONG
  );
});
