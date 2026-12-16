type Target = "aa" | "aaa";

type Summary = {
  type: "summary";
  certain: number;
  review: number;
  checking: boolean;
  ready: boolean;
  top: boolean;
  foreignFrames: number;
  pageCopy: string | null;
};

type FramesChanged = { type: "frames" };

type HookOpen = { type: "open" };

type LevelPicked = { type: "level"; level: Target };

type FromPage = Summary | FramesChanged | HookOpen | LevelPicked;

type ToPage = { type: "stop" } | { type: "level"; level: Target };

const PORT_NAME = "pomitka";
const LEVEL_KEY = "level";
const RELEASE_EVENT = "pomitka:extension-stop";

const isTarget = (value: unknown): value is Target =>
  value === "aa" || value === "aaa";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isFromPage = (value: unknown): value is FromPage =>
  isRecord(value) &&
  (value.type === "summary" ||
    value.type === "frames" ||
    value.type === "open" ||
    (value.type === "level" && isTarget(value.level)));

const tallyOf = ({
  certain,
  review,
}: {
  certain: number;
  review: number;
}): Pick<Summary, "certain" | "review"> => ({ certain, review });

const isToPage = (value: unknown): value is ToPage =>
  isRecord(value) &&
  (value.type === "stop" || (value.type === "level" && isTarget(value.level)));

export type { FromPage, Summary, Target, ToPage };
export {
  LEVEL_KEY,
  PORT_NAME,
  RELEASE_EVENT,
  isFromPage,
  isRecord,
  isTarget,
  isToPage,
  tallyOf,
};
