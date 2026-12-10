import { describe } from "vitest";

import { edgeSuite } from "./edges";
import { SUITES } from "./edges/review-2";

describe("phase 2 review rules", () => {
  edgeSuite("review-2", SUITES["review-2"]);
});
