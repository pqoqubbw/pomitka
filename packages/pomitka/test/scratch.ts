import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll } from "vitest";

const DIRS: string[] = [];

const scratch = (prefix: string): string => {
  const dir = mkdtempSync(path.join(tmpdir(), prefix));

  DIRS.push(dir);

  return dir;
};

afterAll(() => {
  for (const dir of DIRS.splice(0)) {
    rmSync(dir, { force: true, maxRetries: 5, recursive: true });
  }
});

export { scratch };
