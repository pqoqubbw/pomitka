import { describe } from "vitest";

import { edgeSuite } from "./edges";
import { SUITES } from "./edges/non-text";

describe("non-text contrast edges", () => {
  edgeSuite("non-text", SUITES["non-text"]);
});
