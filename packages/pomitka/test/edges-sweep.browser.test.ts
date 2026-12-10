import { describe } from "vitest";

import { edgeSuite } from "./edges";
import { SUITES } from "./edges/sweep";

describe("sweep edges", () => {
  edgeSuite("sweep", SUITES.sweep);
});
