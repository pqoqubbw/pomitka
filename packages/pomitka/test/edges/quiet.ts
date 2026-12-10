import type { EdgeCase } from "../edges";

const QUIET: Record<string, readonly EdgeCase[]> = {};

const SUITES = {
  quiet: QUIET,
} satisfies Readonly<
  Record<string, Readonly<Record<string, readonly EdgeCase[]>>>
>;

export { SUITES };
