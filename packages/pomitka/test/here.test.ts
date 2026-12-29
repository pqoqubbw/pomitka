import { afterEach, describe, expect, it, vi } from "vitest";

import { pageHost, pageOrigin } from "../src/core/here";

describe("where the page lives", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ["a page", "https://shop.example/a", "https://shop.example"],
    ["a srcdoc frame", "about:srcdoc", "https://shop.example"],
    ["a blob page", "blob:https://shop.example/1", "https://shop.example"],
    ["a page that replaced origin", "https://shop.example/a", "Paris"],
  ])("knows the site of %s", (_name, address, origin) => {
    vi.stubGlobal("location", new URL(address));
    vi.stubGlobal("origin", origin);

    expect([pageOrigin(), pageHost()]).toStrictEqual([
      "https://shop.example",
      "shop.example",
    ]);
  });

  it.each([
    ["a sandboxed frame", "null"],
    ["a frame that replaced origin", "Paris"],
    ["a frame that replaced origin with an object", {}],
  ])("knows no site for %s", (_name, origin) => {
    vi.stubGlobal("location", new URL("about:srcdoc"));
    vi.stubGlobal("origin", origin);

    expect([pageOrigin(), pageHost()]).toStrictEqual(["null", ""]);
  });
});
