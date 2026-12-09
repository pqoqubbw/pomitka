type TableCase = {
  name: string;
  html: string;
  expect: Record<string, string>;
  why: string;
  level?: string;
  setup?: (root: HTMLElement) => void;
};

const SETUPS_SEEN = { count: 0 };

const OUTCOMES = new Set(["any", "certain", "none", "review", "safe"]);

const shapeOf = (ruleId: string, edge: TableCase): string[] => {
  const problems: string[] = [];
  const where = `${ruleId} "${edge.name}"`;

  if (edge.name.trim() === "") {
    problems.push(`${ruleId}: a case without a name`);
  }

  if (edge.why.trim() === "") {
    problems.push(`${where}: no why`);
  }

  if (edge.html.trim() === "") {
    problems.push(`${where}: no html`);
  }

  const outcomes = Object.entries(edge.expect);

  if (outcomes.length === 0) {
    problems.push(`${where}: no expectations`);
  }

  for (const [selector, outcome] of outcomes) {
    if (!OUTCOMES.has(outcome)) {
      problems.push(`${where}: unknown outcome ${outcome} for ${selector}`);
    }
  }

  return problems;
};

const SETUPS = new WeakMap<(root: HTMLElement) => void, number>();

const setupId = (setup: TableCase["setup"]): number => {
  if (setup === undefined) {
    return 0;
  }

  const known = SETUPS.get(setup);

  if (known !== undefined) {
    return known;
  }

  const id = SETUPS_SEEN.count + 1;

  SETUPS_SEEN.count = id;
  SETUPS.set(setup, id);

  return id;
};

const inputOf = (ruleId: string, edge: TableCase): string =>
  JSON.stringify([
    ruleId,
    edge.html.replaceAll(/\s+/gu, " ").trim(),
    edge.level ?? "aa",
    setupId(edge.setup),
  ]);

const tableProblems = (
  table: Readonly<Record<string, readonly TableCase[]>>
): string[] => {
  const problems: string[] = [];
  const seen = new Map<string, string>();
  const names = new Set<string>();

  for (const [ruleId, edges] of Object.entries(table)) {
    for (const edge of edges) {
      problems.push(...shapeOf(ruleId, edge));

      const name = `${ruleId} ${edge.name}`;

      if (names.has(name)) {
        problems.push(`${ruleId} "${edge.name}": the name is used twice`);
      }

      names.add(name);

      const input = inputOf(ruleId, edge);
      const first = seen.get(input);

      if (first === undefined) {
        seen.set(input, edge.name);
      } else {
        problems.push(`${ruleId} "${edge.name}": the same input as "${first}"`);
      }
    }
  }

  return problems;
};

export type { TableCase };
export { tableProblems };
