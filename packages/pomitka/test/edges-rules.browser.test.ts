import { describe } from "vitest";

import { edgeSuite } from "./edges";
import { SUITES } from "./edges/rules";

describe("ibm traps", () => {
  edgeSuite("ibm-traps", SUITES["ibm-traps"]);
});

describe("new rule edges", () => {
  edgeSuite("rules", SUITES.rules);
});

describe("review rule edges", () => {
  edgeSuite("review-rules", SUITES["review-rules"]);
});
