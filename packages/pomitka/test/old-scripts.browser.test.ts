import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import { emptyHeading } from "../src/rules/empty-heading";
import { labelInName } from "../src/rules/label-in-name";
import { linkInText } from "../src/rules/link-in-text";
import { name } from "../src/rules/name";
import { placeholderContrast } from "../src/rules/placeholder";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

type Method = "endsWith" | "replaceAll" | "startsWith";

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

const startsAsPattern: Swap = function startsAsPattern(find) {
  return new RegExp(`^${String(find)}`, "u").test(String(this));
};

const endsAsPattern: Swap = function endsAsPattern(find) {
  return new RegExp(`${String(find)}$`, "u").test(String(this));
};

const withSwapped = async <T>(
  swaps: readonly (readonly [Method, Swap])[],
  work: () => Promise<T>
): Promise<T> => {
  const native = swaps.map(
    ([method]) =>
      [method, Object.getOwnPropertyDescriptor(TEXTS, method)] as const
  );

  for (const [method, value] of swaps) {
    Object.defineProperty(TEXTS, method, {
      configurable: true,
      value,
      writable: true,
    });
  }

  try {
    return await work();
  } finally {
    for (const [method, descriptor] of native) {
      Object.defineProperty(TEXTS, method, descriptor ?? {});
    }
  }
};

describe("pages whose old scripts replace string methods", () => {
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

    engine = await withSwapped(
      [["replaceAll", listsOnly]],
      async () => await audit("aa", [contrast, emptyHeading, labelInName, name])
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps every rule on when startsWith reads its prefix as a pattern (sevilla.org)", async () => {
    document.body.innerHTML = `
      <style>
        #strip { position: relative; background: linear-gradient(90deg, rgb(255, 255, 255) calc(50% - 10px), rgb(250, 250, 250)) }
        #strip::before { content: ""; position: absolute; inset: calc(100% - 2px) 0 0; background: rgb(0, 0, 0) }
      </style>
      <p>Utilizamos cookies, lea la <a href="#politica" data-expect="link-in-text:certain" style="color: rgb(60, 60, 60); text-decoration: none">política de cookies</a> del portal.</p>
      <p id="strip"><span data-expect="contrast:certain" style="color: rgb(187, 187, 187)">Sede electrónica</span></p>
      <input aria-label="Buscar" placeholder="Buscar" data-expect="placeholder-contrast:certain" class="pale" style="background: rgb(255, 255, 255)">
      <style>.pale::placeholder { color: rgb(200, 200, 200) }</style>`;

    engine = await withSwapped(
      [
        ["startsWith", startsAsPattern],
        ["endsWith", endsAsPattern],
      ],
      async () => await audit("aa", [contrast, linkInText, placeholderContrast])
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
