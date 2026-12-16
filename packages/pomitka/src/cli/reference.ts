import type { CommandName } from "./meta";

type FlagGroup = { label: string; flags: readonly string[] };

type ExitGroup = "findings" | "problems" | "signals";

type ExitAbout = { about: string; group: ExitGroup };

type EnvGroup = "browser" | "pages" | "sign-in" | "live" | "output";

type EnvVar = {
  names: readonly string[];
  value?: string;
  default?: string;
  group: EnvGroup;
  help: string;
};

const LEADS: Record<CommandName, string> = {
  check:
    "Opens each URL in headless Chrome and lists every certain issue, each with a `fix:` line. Without URLs it reads `base` and `routes` from `pomitka.config.json`. The report goes to `.pomitka/last.json`.",
  hook: "Runs from the hooks that `init --hook` adds. You don't run it yourself.",
  init: "Finds Next.js, Vite or plain HTML, writes `pomitka.config.json` and the agent skill, installs pomitka as a dev dependency and prints the line to add to your app. It asks first.",
  live: "Runs the local service that open tabs report to, on `127.0.0.1` only. `now` starts it by itself. Run it yourself to watch it, or with `--stop` to end it.",
  login:
    "Opens a Chrome window at the URL, or at `base` from the config. Sign in and close the tab. pomitka keeps the session in your user cache, outside the repo, and `check` and `verify` use it on localhost.",
  logout: "Deletes the session that `login` saved for this project.",
  now: "Reads the findings of the browser tab you have open, where `<Pomitka />` or `start()` runs. After a fix, run the `next:` line it prints to see what changed.",
  verify:
    "Reruns the config's routes and the last check's other URLs, and lists what is fixed, still there, new, unstable, hidden or removed. Run it after a fix instead of `check`.",
};

const OUTPUT_GROUP: FlagGroup = {
  flags: ["--all", "--limit", "--json", "--format"],
  label: "Output",
};

const CHECKS_GROUP: FlagGroup = {
  flags: ["--level", "--wcag", "--scheme"],
  label: "Which checks",
};

const FLAG_GROUPS: Partial<Record<CommandName, readonly FlagGroup[]>> = {
  check: [
    {
      flags: ["--base", "--storage-state", "--insecure-localhost"],
      label: "Which pages",
    },
    CHECKS_GROUP,
    OUTPUT_GROUP,
  ],
  now: [
    { flags: ["--tab", "--after", "--timeout"], label: "Which tab and when" },
    OUTPUT_GROUP,
  ],
  verify: [
    {
      flags: ["--against", "--base", "--storage-state", "--insecure-localhost"],
      label: "Which pages",
    },
    CHECKS_GROUP,
    OUTPUT_GROUP,
  ],
};

const EXIT_ABOUT: Record<number, ExitAbout> = {
  0: {
    about: "No certain issues, and nothing hidden instead of fixed.",
    group: "findings",
  },
  1: {
    about:
      "Certain issues, a finding hidden instead of fixed, or in `now` a review finding the user confirmed as a bug.",
    group: "findings",
  },
  2: {
    about:
      "pomitka can't run as asked. Wrong arguments or no URLs (`usage`). A broken config, storage state or `.pomitka` folder (`config`). A step only you can take: `init` without `--yes` where it can't ask, a sign-in window it can't open, or `now` with no tab that answers or no new check in time (`action_required`). A page that needs a sign-in (`auth_required`) or sends the browser to another page (`redirected`). A local server that runs another project (`wrong_server`) or has an untrusted certificate (`untrusted_cert`). A tab that was closed or lost its connection (`tab_gone`).",
    group: "problems",
  },
  3: {
    about:
      "A page failed or nothing answered at the URL (`page_error`), Chrome failed (`browser_error`), or the install or the page script failed (`install_error`). The other URLs are still checked.",
    group: "problems",
  },
  4: {
    about:
      "No usable Chrome, or a `CHROME_PATH` that points nowhere (`no_browser`). The `next:` line installs the Chrome headless shell into pomitka's cache.",
    group: "problems",
  },
  5: {
    about:
      "A page did not settle or pomitka failed on it, or `now --after` couldn't prove a fix because findings went away with their element or the tab moved to another page.",
    group: "problems",
  },
  130: { about: "Interrupted.", group: "signals" },
  143: { about: "Terminated.", group: "signals" },
};

const EXIT_ORDER: readonly number[] = [4, 3, 2, 1, 5];

const ENV: readonly EnvVar[] = [
  {
    group: "browser",
    help: "the Chrome or Chromium binary to use",
    names: ["CHROME_PATH"],
    value: "path",
  },
  {
    group: "browser",
    help: "where to look for Playwright's Chromium",
    names: ["PLAYWRIGHT_BROWSERS_PATH"],
    value: "path",
  },
  {
    group: "browser",
    help: "where pomitka keeps sessions, pairing keys, signed-in hosts, the headless shell and the key that tells this project's dev server apart; set it to the same folder for the dev server",
    names: ["POMITKA_CACHE_DIR"],
    value: "path",
  },
  {
    group: "pages",
    help: "replaces `base` from the config for one run; `--base` wins over it",
    names: ["POMITKA_BASE"],
    value: "url",
  },
  {
    group: "pages",
    help: "accepts untrusted certificates on loopback hosts, like `--insecure-localhost`",
    names: ["POMITKA_INSECURE_LOCALHOST"],
    value: "1",
  },
  {
    group: "sign-in",
    help: "extra request headers for signed-in checks, as a JSON object",
    names: ["POMITKA_HEADERS"],
    value: "json",
  },
  {
    group: "sign-in",
    help: "more hosts that may receive a session and headers",
    names: ["POMITKA_AUTH_ORIGINS"],
    value: "urls",
  },
  {
    group: "sign-in",
    help: "becomes Vercel's bypass header on `*.vercel.app` hosts",
    names: ["VERCEL_AUTOMATION_BYPASS_SECRET"],
    value: "secret",
  },
  {
    default: "120",
    group: "sign-in",
    help: "how long `--storage-state -` waits for input",
    names: ["POMITKA_STDIN_SECONDS"],
    value: "s",
  },
  {
    group: "sign-in",
    help: "lets a signed-in check run without Chrome's sandbox",
    names: ["POMITKA_NO_SANDBOX"],
    value: "1",
  },
  {
    default: "7457",
    group: "live",
    help: "the port of the local service",
    names: ["POMITKA_LIVE_PORT"],
    value: "port",
  },
  {
    group: "live",
    help: "where the local service keeps its socket, and with it its own pairing keys",
    names: ["POMITKA_LIVE_DIR"],
    value: "path",
  },
  {
    group: "output",
    help: "plain output that never asks questions",
    names: ["CI"],
  },
  {
    group: "output",
    help: "`true` turns on GitHub annotations (`--format github`)",
    names: ["GITHUB_ACTIONS"],
  },
  {
    group: "output",
    help: "a coding agent runs pomitka: plain output that never asks questions",
    names: [
      "CLAUDECODE",
      "CLAUDE_CODE",
      "CURSOR_AGENT",
      "CODEX_SANDBOX",
      "CODEX_THREAD_ID",
      "GEMINI_CLI",
      "COPILOT_AGENT",
      "COPILOT_CLI",
      "AI_AGENT",
    ],
  },
  {
    group: "output",
    help: "any value but an empty one turns color off",
    names: ["NO_COLOR"],
  },
  {
    group: "output",
    help: "`0` or `false` turns color off, any other value turns it on",
    names: ["FORCE_COLOR"],
  },
  { group: "output", help: "`dumb` turns color off", names: ["TERM"] },
];

const ENV_GROUPS: readonly (readonly [EnvGroup, string])[] = [
  ["browser", "Browser"],
  ["pages", "Which pages"],
  ["sign-in", "Sign-in"],
  ["live", "The tab you have open"],
  ["output", "Output"],
];

export type { EnvGroup, EnvVar, ExitAbout, ExitGroup, FlagGroup };
export { ENV, ENV_GROUPS, EXIT_ABOUT, EXIT_ORDER, FLAG_GROUPS, LEADS };
