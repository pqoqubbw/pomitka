import { afterEach, describe, expect, it, vi } from "vitest";

import { pageHost, pageOrigin } from "../src/core/here";

const giveOrigin = (property: PropertyDescriptor): void => {
  Object.defineProperty(globalThis, "origin", {
    ...property,
    configurable: true,
  });
};

const SHOP = "https://shop.example";

describe("where the page lives", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(globalThis, "origin");
  });

  it.each([
    ["a page", `${SHOP}/a`, { get: () => SHOP }],
    ["a srcdoc frame", "about:srcdoc", { get: () => SHOP }],
    ["a blob page", `blob:${SHOP}/1`, { get: () => SHOP }],
    ["a page that replaced origin", `${SHOP}/a`, { value: "Paris" }],
  ])("knows the site of %s", (_name, address, origin) => {
    vi.stubGlobal("location", new URL(address));
    giveOrigin(origin);

    expect([pageOrigin(), pageHost()]).toStrictEqual([SHOP, "shop.example"]);
  });

  it.each([
    ["a sandboxed frame", { get: () => "null" }],
    ["a frame that replaced origin", { value: "https://other.example" }],
    ["a frame that replaced origin with an object", { value: {} }],
  ])("knows no site for %s", (_name, origin) => {
    vi.stubGlobal("location", new URL("about:srcdoc"));
    giveOrigin(origin);

    expect([pageOrigin(), pageHost()]).toStrictEqual(["null", ""]);
  });
});
