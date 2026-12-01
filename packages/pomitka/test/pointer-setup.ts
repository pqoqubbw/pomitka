import { beforeEach } from "vitest";

import { parkPointer } from "./helpers";

beforeEach(async () => {
  await parkPointer();
});
