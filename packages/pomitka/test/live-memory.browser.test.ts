import { afterEach, describe, expect, it } from "vitest";

import { createMemory } from "../src/live/gone";

const SLOT = "name|";

describe("live memory", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("reads a finding in a dialog that opens again by what the dialog shows now", () => {
    document.body.innerHTML = `<dialog id="pick" open><button id="close"></button></dialog><button id="save"></button>`;

    const dialog = document.querySelector("dialog");
    const close = document.querySelector("#close");
    const save = document.querySelector("#save");

    if (!(dialog instanceof HTMLDialogElement) || !close || !save) {
      throw new Error("the fixture did not render");
    }

    const memory = createMemory();
    const keys = memory.keysOf([
      { el: close, slot: SLOT },
      { el: save, slot: SLOT },
    ]);

    memory.look();
    dialog.close();
    memory.keysOf([{ el: save, slot: SLOT }]);

    const shut = memory.look();

    dialog.show();
    memory.keysOf([{ el: save, slot: SLOT }]);

    const open = memory.look();

    expect({ keys, open, shut }).toStrictEqual({
      keys: ["k1", "k2"],
      open: { closed: [], fixed: ["k1"], removed: [] },
      shut: { closed: ["k1"], fixed: [], removed: ["k1"] },
    });
  });
});
