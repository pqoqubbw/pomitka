import { afterAll, beforeAll, describe } from "vitest";

import { edgeSuite } from "./edges";
import { OPAQUE_ORIGIN, SUITES } from "./edges/non-text";

describe("non-text contrast edges", () => {
  edgeSuite("non-text", SUITES["non-text"]);
});

describe("non-text contrast in a document with an opaque origin", () => {
  const own = Object.getOwnPropertyDescriptor(window, "origin");

  beforeAll(() => {
    Object.defineProperty(window, "origin", {
      configurable: true,
      get: () => "null",
    });
  });

  afterAll(() => {
    Reflect.deleteProperty(window, "origin");

    if (own) {
      Object.defineProperty(window, "origin", own);
    }
  });

  edgeSuite("non-text-opaque", OPAQUE_ORIGIN);
});
