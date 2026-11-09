import type { Virka } from "./lens";

const noop: Virka = {
  issues: () => [],
  level: () => "aa",
  markdown: () => "",
  rescan: () => {},
  setLevel: () => {},
  stats: () => ({ checked: 0, checking: false, ms: 0, passes: 0 }),
  stop: () => {},
};

export { noop };
