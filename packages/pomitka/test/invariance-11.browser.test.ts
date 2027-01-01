import { describe } from "vitest";

import { invarianceSlice } from "./invariance-suite";

describe("invariance of certain findings", () => {
  invarianceSlice(11);
});
