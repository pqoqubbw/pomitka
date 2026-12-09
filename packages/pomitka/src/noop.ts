import type { Instance } from "./instance";
import { SCHEMA, VERSION } from "./version";

const STATS = { checked: 0, checking: false, ms: 0, passes: 0 };

const detachNothing = (): void => {};

const OFF: Omit<Instance, "id" | "root" | "subscribe"> = {
  answer: () => false,
  answers: () => [],
  destroy: () => {},
  destroyed: () => true,
  issues: () => [],
  json: () => [],
  level: () => "aa",
  markdown: () => "",
  report: () => ({
    at: "",
    colorScheme: "light",
    counts: { certain: 0, improve: 0, review: 0 },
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
  ruleOf: () => {},
  setLevel: () => {},
  settled: async () => await Promise.resolve(true),
  stats: () => ({ ...STATS }),
  targetSize: () => 24,
  version: VERSION,
  wcag: () => "2.2",
};

const noop: Instance = {
  ...OFF,
  id: "noop",
  get root(): Element {
    throw new TypeError("pomitka is off, so it has no root");
  },
  subscribe: () => () => {},
};

export { OFF, detachNothing, noop };
