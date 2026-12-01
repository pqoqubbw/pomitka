import { describe } from "vitest";

import { edgeSuite } from "./edges";
import type { EdgeCase } from "./edges";

const QUIET: Record<string, readonly EdgeCase[]> = {};

describe("quiet on common markup", () => {
  edgeSuite("quiet", QUIET);
});
