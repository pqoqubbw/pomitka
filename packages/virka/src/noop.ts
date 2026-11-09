import type { Virka } from "./lens";

const noop: Virka = {
  issues: () => [],
  level: () => "aa",
  markdown: () => "",
  rescan: () => {},
  setLevel: () => {},
  stop: () => {},
};

export { noop };
