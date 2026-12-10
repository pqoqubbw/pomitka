import { describe } from "vitest";

import { edgeSuite } from "./edges";
import { SUITES } from "./edges/quiet";

describe("quiet on common markup", () => {
  edgeSuite("quiet", SUITES.quiet);
});
