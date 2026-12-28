import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import { emptyHeading } from "../src/rules/empty-heading";
import { labelInName } from "../src/rules/label-in-name";
import { name } from "../src/rules/name";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

type Swap = (this: unknown, find: unknown, by: unknown) => unknown;

const TEXTS = String.prototype;

const listsOnly: Swap = function listsOnly(find, by) {
  const text = String(this);

  return new Object(
    typeof find === "string" && typeof by === "string"
      ? text.split(find).join(by)
      : text
  );
};

const withReplaceAll = async <T>(
  value: Swap,
  work: () => Promise<T>
): Promise<T> => {
  const native = Object.getOwnPropertyDescriptor(TEXTS, "replaceAll");

  Object.defineProperty(TEXTS, "replaceAll", {
    configurable: true,
    value,
    writable: true,
  });

  try {
    return await work();
  } finally {
    Object.defineProperty(TEXTS, "replaceAll", native ?? {});
  }
};

describe("pages whose old scripts replace String#replaceAll", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("reads the same names and colors when the replacement knows no patterns (autojournal.cz)", async () => {
    document.body.innerHTML = `
      <h1><a href="/">Autojournal</a></h1>
      <h2 data-expect="empty-heading:certain"> </h2>
      <a href="/tests">Všechny testy</a>
      <button type="button" aria-label="Hledat auto">Hledat</button>
      <button type="button" aria-label="Zavřít" data-expect="label-in-name:certain">Hledat</button>
      <button type="button" data-expect="name:certain"></button>
      <p style="color: rgb(17, 17, 17); background: linear-gradient(rgb(255, 255, 255), rgb(240, 240, 240))">Readable</p>
      <p data-expect="contrast:certain" style="color: rgb(187, 187, 187); background: rgb(255, 255, 255)">Faint</p>`;

    engine = await withReplaceAll(
      listsOnly,
      async () => await audit("aa", [contrast, emptyHeading, labelInName, name])
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
