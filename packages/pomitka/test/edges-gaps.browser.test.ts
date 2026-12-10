import { describe } from "vitest";

import { edgeSuite } from "./edges";
import { SUITES } from "./edges/gaps";

describe("review rules for criteria without a rule", () => {
  edgeSuite("gaps", SUITES.gaps);
});
