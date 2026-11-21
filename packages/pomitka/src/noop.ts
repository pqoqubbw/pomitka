import type { Instance } from "./instance";
import { SCHEMA, VERSION } from "./version";

const STATS = { checked: 0, checking: false, ms: 0, passes: 0 };

const detachNothing = (): void => {};

const noop: Instance = {
  answer: () => false,
  answers: () => [],
  coverage: () => ({
    criteria: [],
    level: "aa",
    totals: { checked: 0, partly: 0, person: 0 },
    wcag: "2.2",
  }),
  destroy: () => {},
  destroyed: () => true,
  id: "noop",
  issues: () => [],
  json: () => [],
  level: () => "aa",
  markdown: () => "",
  report: () => ({
    at: "",
    colorScheme: "light",
    counts: { certain: 0, review: 0 },
    issues: [],
    level: "aa",
    schema: SCHEMA,
    stats: { ...STATS },
    unchecked: 0,
    url: "",
    version: VERSION,
    viewport: { height: 0, width: 0 },
  }),
  rescan: () => {},
  get root(): Element {
    throw new TypeError("pomitka is off, so it has no root");
  },
  ruleOf: () => {},
  setLevel: () => {},
  settled: async () => await Promise.resolve(true),
  stats: () => ({ ...STATS }),
  subscribe: () => () => {},
  targetSize: () => 24,
  version: VERSION,
  wcag: () => "2.2",
};

export { detachNothing, noop };
