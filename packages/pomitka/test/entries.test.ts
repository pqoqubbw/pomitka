import { describe, expect, it } from "vitest";

import * as REACT from "../src/adapters/react/index";
import * as REACT_NOOP from "../src/adapters/react/noop";
import * as EMBED from "../src/embed";
import * as MAIN from "../src/index";
import * as PRODUCTION from "../src/production";

describe("entries", () => {
  it("load on a server without touching browser globals", () => {
    const entries = [MAIN, REACT, PRODUCTION, EMBED, REACT_NOOP];

    expect(entries.map((entry) => Object.keys(entry).length > 0)).toStrictEqual(
      [true, true, true, true, true]
    );
  });
});
