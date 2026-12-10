import { describe } from "vitest";

import { edgeSuite } from "./edges";
import { SUITES } from "./edges/shadow";

describe("shadow and modal edges", () => {
  edgeSuite("shadow", SUITES.shadow);
  edgeSuite("modal", SUITES.modal);
});
