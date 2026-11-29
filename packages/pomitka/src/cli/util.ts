import type { Report } from "../report/json";
import { SCHEMA } from "../version";

const DIR_MODE = 0o700;

const LAST_FILE = ".pomitka/last.json";

const NOTHING = (): void => undefined;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value: unknown, key: string): string => {
  const field = isRecord(value) ? value[key] : undefined;

  return typeof field === "string" ? field : "";
};

const parseJson = (text: string): unknown => {
  try {
    const value: unknown = JSON.parse(text);

    return value;
  } catch {
    return null;
  }
};

const sleep = async (ms: number): Promise<void> => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

const emptyReport = (
  url: string,
  like: Partial<Omit<Report, "schema" | "url">> = {}
): Report => ({
  at: "",
  colorScheme: "light",
  counts: { certain: 0, improve: 0, review: 0 },
  issues: [],
  level: "aa",
  stats: { checked: 0, checking: false, ms: 0, passes: 0 },
  unchecked: 0,
  version: "",
  viewport: { height: 0, width: 0 },
  ...like,
  schema: SCHEMA,
  url,
});

export {
  DIR_MODE,
  LAST_FILE,
  NOTHING,
  emptyReport,
  isRecord,
  parseJson,
  sleep,
  textOf,
};
