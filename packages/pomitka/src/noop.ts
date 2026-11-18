import type { Pomitka } from "./lens";
import { SCHEMA, VERSION } from "./version";

const noop: Pomitka = {
  guard: () => [],
  issues: () => [],
  level: () => "aa",
  markdown: () => "",
  report: () => ({
    at: "",
    colorScheme: "light",
    counts: { certain: 0, review: 0 },
    issues: [],
    level: "aa",
    schema: SCHEMA,
    stats: { checked: 0, checking: false, ms: 0, passes: 0 },
    unchecked: 0,
    url: "",
    version: VERSION,
    viewport: { height: 0, width: 0 },
  }),
  rescan: () => {},
  setLevel: () => {},
  settled: async () => await Promise.resolve(true),
  stats: () => ({ checked: 0, checking: false, ms: 0, passes: 0 }),
  stop: () => {},
};

export { noop };
