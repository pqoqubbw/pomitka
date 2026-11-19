import type { SignIn } from "./signin";

type Reason =
  | "usage"
  | "auth_required"
  | "config"
  | "action_required"
  | "no_browser"
  | "page_error"
  | "browser_error"
  | "install_error";

type Failure = {
  reason: Reason;
  headline: string;
  details?: readonly string[];
  next?: string;
  debug?: string;
  signIn?: SignIn;
};

const EXIT_CLEAN = 0;
const EXIT_ISSUES = 1;
const EXIT_USAGE = 2;
const EXIT_PAGE = 3;
const EXIT_NO_BROWSER = 4;
const EXIT_INCOMPLETE = 5;
const EXIT_INTERRUPT = 130;
const EXIT_TERMINATE = 143;

const EXIT_OF: Record<Reason, number> = {
  action_required: EXIT_USAGE,
  auth_required: EXIT_USAGE,
  browser_error: EXIT_PAGE,
  config: EXIT_USAGE,
  install_error: EXIT_PAGE,
  no_browser: EXIT_NO_BROWSER,
  page_error: EXIT_PAGE,
  usage: EXIT_USAGE,
};

const FAILURES = new WeakMap<Error, Failure>();

const failWith = (failure: Failure): Error => {
  const error = new Error(failure.headline);

  FAILURES.set(error, failure);

  return error;
};

const failureOf = (error: unknown): Failure | null =>
  error instanceof Error ? (FAILURES.get(error) ?? null) : null;

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export type { Failure, Reason };
export {
  EXIT_CLEAN,
  EXIT_INCOMPLETE,
  EXIT_INTERRUPT,
  EXIT_ISSUES,
  EXIT_NO_BROWSER,
  EXIT_OF,
  EXIT_PAGE,
  EXIT_TERMINATE,
  EXIT_USAGE,
  failWith,
  failureOf,
  messageOf,
};
