type Target = "aa" | "aaa";

type Summary = {
  type: "summary";
  certain: number;
  review: number;
  checking: boolean;
  top: boolean;
  foreignFrames: number;
  pageCopy: string | null;
};

type FramesChanged = { type: "frames" };

type FromPage = Summary | FramesChanged;

type ToPage = { type: "stop" } | { type: "level"; level: Target };

const PORT_NAME = "pomitka";
const LEVEL_KEY = "level";

const isTarget = (value: unknown): value is Target =>
  value === "aa" || value === "aaa";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isFromPage = (value: unknown): value is FromPage =>
  isRecord(value) && (value.type === "summary" || value.type === "frames");

const isToPage = (value: unknown): value is ToPage =>
  isRecord(value) &&
  (value.type === "stop" || (value.type === "level" && isTarget(value.level)));

export type { FromPage, Summary, Target, ToPage };
export { LEVEL_KEY, PORT_NAME, isFromPage, isRecord, isTarget, isToPage };
