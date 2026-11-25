import { describe } from "vitest";

import { invarianceCoverage } from "./invariance-suite";

describe("invariance of certain findings", () => {
  invarianceCoverage();
});
