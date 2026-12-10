import { describe } from "vitest";

import { edgeSuite } from "./edges";
import { SUITES } from "./edges/review-3";

describe("phase 2 review rules, batch 3", () => {
  edgeSuite("review-3", SUITES["review-3"]);
});
