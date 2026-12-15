import type { SignIn } from "./signin";

type Reason =
  | "usage"
  | "auth_required"
  | "redirected"
  | "wrong_server"
  | "untrusted_cert"
  | "config"
  | "action_required"
  | "tab_gone"
  | "no_browser"
  | "page_error"
  | "browser_error"
  | "install_error";

type Failure = {
  reason: Reason;
  headline: string;
  details?: readonly string[];
  next?: string;
  hint?: string;
  ask?: string;
  cause?: "unpaired" | "no_tab" | "host" | "server_down" | "csp";
  debug?: string;
  signIn?: SignIn;
  landed?: string;
  server?: string;
  rerun?: false;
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
  tab_gone: EXIT_USAGE,
  redirected: EXIT_USAGE,
  untrusted_cert: EXIT_USAGE,
  usage: EXIT_USAGE,
  wrong_server: EXIT_USAGE,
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

export type { Failure };
export {
  EXIT_CLEAN,
  EXIT_INCOMPLETE,
  EXIT_INTERRUPT,
  EXIT_ISSUES,
  EXIT_OF,
  EXIT_PAGE,
  EXIT_TERMINATE,
  EXIT_USAGE,
  failWith,
  failureOf,
  messageOf,
};
