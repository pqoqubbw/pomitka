import { describe } from "vitest";

import { edgeSuite } from "./edges";
import { SUITES } from "./edges/contrast";

describe("contrast edges", () => {
  edgeSuite("contrast", SUITES.contrast);
  edgeSuite("contrast-aaa", SUITES["contrast-aaa"]);
  edgeSuite("contrast-gradients", SUITES["contrast-gradients"]);
  edgeSuite("contrast-media", SUITES["contrast-media"]);
});
