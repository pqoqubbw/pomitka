import { describe } from "vitest";

import { edgeInvarianceSlice } from "./invariance-suite";

describe("invariance of certain findings over every edge case", () => {
  edgeInvarianceSlice(4);
});
