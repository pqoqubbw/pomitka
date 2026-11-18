import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src/instance";
import { name } from "../src/rules/name";

describe("subtrees without a box", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("never render a modal dialog or a popover under a display none ancestor", () => {
    document.body.innerHTML = `
      <div id="none" style="display:none">
        <dialog id="modal"><button>in modal</button></dialog>
        <div id="pop" popover="manual"><button>in popover</button></div>
        <div id="cv" style="content-visibility:visible"><button>plain</button></div>
      </div>
    `;

    const modal = document.querySelector<HTMLDialogElement>("#modal");
    const pop = document.querySelector<HTMLElement>("#pop");

    try {
      modal?.showModal();
    } catch {
      modal?.setAttribute("open", "");
    }

    pop?.showPopover();

    const rendered = [...document.querySelectorAll("#none *")].filter(
      (el) => el.checkVisibility() || el.getBoundingClientRect().width > 0
    );

    expect(rendered.map((el) => el.id || el.localName)).toStrictEqual([]);

    modal?.close();
    pop?.hidePopover?.();
  });

  it("drops findings inside a subtree that loses its box and finds them again", async () => {
    document.body.innerHTML = `
      <main>
        <div id="wrap">
          <section><button id="a"></button><x-host id="host"></x-host></section>
        </div>
        <button id="b"></button>
      </main>
    `;

    const host = document.querySelector("#host");

    host
      ?.attachShadow({ mode: "open" })
      .append(document.createElement("button"));

    const instance = createPomitka({ rules: [name] });
    const found = (): string[] =>
      instance
        .issues()
        .map((issue) => issue.el.id || issue.el.localName)
        .toSorted();

    try {
      await instance.settled();

      expect(found()).toStrictEqual(["a", "b", "button"]);

      document
        .querySelector<HTMLElement>("#wrap")
        ?.style.setProperty("display", "none");

      await new Promise((resolve) => {
        setTimeout(resolve, 50);
      });

      await instance.settled();

      expect(found()).toStrictEqual(["b"]);

      instance.rescan();

      await new Promise((resolve) => {
        setTimeout(resolve, 50);
      });

      await instance.settled();

      expect(found()).toStrictEqual(["b"]);

      document
        .querySelector<HTMLElement>("#wrap")
        ?.style.removeProperty("display");

      await new Promise((resolve) => {
        setTimeout(resolve, 50);
      });

      await instance.settled();

      expect(found()).toStrictEqual(["a", "b", "button"]);
    } finally {
      instance.destroy();
    }
  });
});
