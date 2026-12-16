type CommandName =
  | "check"
  | "verify"
  | "now"
  | "live"
  | "init"
  | "login"
  | "logout"
  | "hook";

type Flag = {
  name: string;
  short?: string;
  value?: string;
  choices?: readonly string[];
  help: string;
  default?: string;
  defaults?: Partial<Record<CommandName, string>>;
};

type Command = {
  name: CommandName;
  args: string;
  summary: string;
  about: readonly string[];
  flags: readonly string[];
  examples: readonly string[];
};

type ExitCode = {
  code: number;
  help: string;
};

const LEVELS = ["aa", "aaa"] as const;

const WCAG_VERSIONS = ["2.2", "2.1"] as const;

const SCHEMES = ["light", "dark", "both"] as const;

const FORMATS = ["text", "json", "github"] as const;

const FLAGS: readonly Flag[] = [
  {
    choices: LEVELS,
    default: "config, else aa",
    defaults: { init: "aa", verify: "last check's" },
    help: "wcag level",
    name: "--level",
    value: "aa|aaa",
  },
  {
    choices: WCAG_VERSIONS,
    default: "2.2",
    defaults: { verify: "last check's, else 2.2" },
    help: "wcag version",
    name: "--wcag",
    value: "2.2|2.1",
  },
  { help: "print one json document", name: "--json" },
  {
    choices: FORMATS,
    default: "text, github in actions",
    help: "text, json or github",
    name: "--format",
    value: "name",
  },
  { help: "also list the issues to review and to improve", name: "--all" },
  {
    default: "0",
    help: "findings per url, 0 for all",
    name: "--limit",
    value: "n",
  },
  {
    choices: SCHEMES,
    default: "config, else light",
    defaults: { verify: "config + last check's" },
    help: "color scheme to check",
    name: "--scheme",
    value: "light|dark|both",
  },
  { help: "compare with this report file", name: "--against", value: "file" },
  {
    help: "base url for paths and routes instead of the config's",
    name: "--base",
    value: "url",
  },
  {
    help: "accept untrusted certificates on loopback hosts",
    name: "--insecure-localhost",
  },
  {
    help: "sign in with a playwright storage state, - reads stdin",
    name: "--storage-state",
    value: "file",
  },
  {
    help: "wait for a check newer than this rev",
    name: "--after",
    value: "rev",
  },
  {
    default: "15, 20 with --after",
    help: "seconds to wait, up to 120",
    name: "--timeout",
    value: "s",
  },
  {
    help: "read this tab instead of picking one",
    name: "--tab",
    value: "id",
  },
  { help: "stop the live service", name: "--stop" },
  { help: "apply without asking", name: "--yes" },
  { help: "write files, skip the install", name: "--no-install" },
  {
    help: "add agent hooks for claude code and cursor",
    name: "--hook",
  },
  { help: "print help", name: "--help", short: "-h" },
  { help: "print the version", name: "--version", short: "-v" },
  { help: "turn color off", name: "--no-color" },
  { help: "print browser internals to stderr", name: "--debug" },
];

const GLOBAL_FLAGS: readonly string[] = [
  "--help",
  "--version",
  "--no-color",
  "--debug",
];

const COMMANDS: readonly Command[] = [
  {
    about: [
      "opens each url in headless chrome, waits until 2 s after load, and",
      "lists every certain issue as: rule  headline  element-or-component",
      "selector, with an indented fix: line under it. urls come from the",
      "arguments, else from pomitka.config.json (base and routes). a path",
      "like /pricing joins the configured base. when nothing answers, it",
      "waits up to 10 s for the server. the report is written to",
      ".pomitka/last.json. --all adds what to review, with a why: line, and",
      "what to improve; improve findings never change the exit code.",
      "a url that lands on a sign-in or shows a sign-in form fails with",
      "auth_required. a redirect into the url's own path is checked and",
      "reported under the url, with the landed page named. any other",
      "redirect fails with redirected, signed in or not. the same page:",
      "trailing slash, case, //, index.html or .html, https, www., #/,",
      "an added locale prefix, and a removed one that matches <html lang>.",
      "a page that may show a sign-in instead of its content is checked",
      "and warned about.",
      "before a local url built from the config base, it asks the server",
      "which project it runs (pomitka/vite, next's .next/dev/lock). another",
      "project's server fails with wrong_server, and next: names this",
      "project's server with --base when it finds one nearby. --base or",
      "POMITKA_BASE replace the config base for one run and skip that check,",
      "like full urls do. a local self-signed certificate fails with",
      "untrusted_cert until you pass --insecure-localhost.",
    ],
    args: "[url...]",
    examples: [
      "pomitka check http://localhost:3000",
      "pomitka check /pricing --level aaa",
      "pomitka check --json --limit 20",
      "pomitka check --all --scheme both",
      "pomitka check --base http://localhost:5174",
    ],
    flags: [
      "--base",
      "--level",
      "--wcag",
      "--all",
      "--limit",
      "--scheme",
      "--storage-state",
      "--insecure-localhost",
      "--json",
      "--format",
    ],
    name: "check",
    summary: "check pages and list the issues",
  },
  {
    about: [
      "reruns the config routes and the other urls of the last check twice,",
      "in the config scheme and the last check's scheme, and lists what is",
      "fixed, still there, new or unstable. a finding that went away because its",
      "element was hidden does not count as fixed and keeps check and",
      "verify failing until the hiding is undone (.pomitka/hidden.json).",
      "reruns the requested url; if it opens another page than before, it",
      "fails with redirected.",
      "pass the same --storage-state as the check; the next: line has it.",
      "like check, it refuses a local server that runs another project.",
      "with --base, it moves the last check's local urls onto that base.",
    ],
    args: "",
    examples: ["pomitka verify", "pomitka verify --json"],
    flags: [
      "--against",
      "--base",
      "--storage-state",
      "--insecure-localhost",
      "--level",
      "--wcag",
      "--all",
      "--limit",
      "--scheme",
      "--json",
      "--format",
    ],
    name: "verify",
    summary: "rerun the routes and the last check, and compare",
  },
  {
    about: [
      "reads the findings from the browser tab you have open, where <Pomitka />",
      "or start() runs, through a local service it starts when needed. a",
      "connected tab wins, then the focused one, a visible one, and the one",
      "you focused last; with --after, the tab that made that rev, and with",
      "--tab, that tab only. a closed tab is never read: it exits 2 with",
      "tab_gone. after a fix, run the next: line, now --tab",
      "<id> --after <rev>, to wait for that tab to check again and see what",
      "was fixed, removed, new and still there. it exits 5 when findings went",
      "away with their element or the tab moved to another page, so nothing",
      "proves a fix; then next: is a fresh now. answers come from the page:",
      "findings the user confirmed count like certain ones, and ones marked",
      "fine leave the counts. tabs from pomitka/vite count by project folder,",
      "other tabs by the config's addresses; when several are open, it names",
      "the others. with no tab, it says why when it can tell (dev server down,",
      "a content security policy, a host other than localhost) and prints a",
      "link to open once in the app's tab.",
    ],
    args: "",
    examples: [
      "pomitka now",
      "pomitka now --tab 3f9c --after 41",
      "pomitka now --json",
    ],
    flags: [
      "--after",
      "--timeout",
      "--tab",
      "--all",
      "--limit",
      "--json",
      "--format",
    ],
    name: "now",
    summary: "read the findings of the tab you have open",
  },
  {
    about: [
      "runs the local service that tabs report to, on 127.0.0.1 only.",
      "pomitka now starts it by itself; run it here to watch it, or with",
      "--stop to end it.",
    ],
    args: "",
    examples: ["pomitka live", "pomitka live --stop"],
    flags: ["--stop"],
    name: "live",
    summary: "run the local service for open tabs",
  },
  {
    about: [
      "finds next, vite or plain html in this folder, writes",
      "pomitka.config.json (with the static next or tanstack routes, and",
      '"scheme": "both" when the styles have a dark mode) and the agent',
      "skill, installs pomitka as a dev dependency and prints the line to",
      "add to your layout or entry. it asks first, or applies at once with",
      "--yes. run it again to update a skill it wrote; a skill you edited",
      "stays. in a monorepo, run it in the app folder: the skill, agents.md,",
      "claude.md and hooks go to the repository root. --hook needs pomitka",
      "installed or about to be.",
    ],
    args: "",
    examples: ["pomitka init", "pomitka init --yes --no-install --level aaa"],
    flags: ["--yes", "--no-install", "--hook", "--level"],
    name: "init",
    summary: "set up pomitka in this project",
  },
  {
    about: [
      "opens a chrome window at the url (default: base from the config).",
      "sign in there, then close the tab. pomitka keeps the session for this",
      "project in your user cache, outside the repo, and check and verify use",
      "it on localhost. for sso and 2fa; agents and ci pass --storage-state.",
    ],
    args: "[url]",
    examples: ["pomitka login", "pomitka login http://localhost:3000/sign-in"],
    flags: [],
    name: "login",
    summary: "sign in once by hand and keep the session",
  },
  {
    about: [
      "runs from the hooks that init --hook adds. at session start it notes",
      "the certain issues already there. at stop it looks only at a check",
      "from this session and asks the agent once to fix new certain or",
      "hidden issues (all of them without that note), to run verify when ui",
      "files changed after that check, or to run check when a changed page",
      "was not checked. it stays quiet when .pomitka is committed. it prints",
      "counts and routes only, never text from the page.",
    ],
    args: "",
    examples: ["pomitka hook"],
    flags: [],
    name: "hook",
    summary: "used by the agent hooks",
  },
  {
    about: ["deletes the session that pomitka login saved for this project."],
    args: "",
    examples: ["pomitka logout"],
    flags: [],
    name: "logout",
    summary: "forget the saved session",
  },
];

const EXIT_CODES: readonly ExitCode[] = [
  { code: 0, help: "no certain issues" },
  {
    code: 1,
    help: "certain issues, hidden ones, or review ones the user confirmed",
  },
  {
    code: 2,
    help: "usage, config, input, sign-in, redirect, server, cert or closed tab",
  },
  { code: 3, help: "page, build or install error" },
  { code: 4, help: "no browser (run the next: command, or set CHROME_PATH)" },
  {
    code: 5,
    help: "incomplete run, a page did not settle or pomitka failed on it",
  },
  { code: 130, help: "interrupted" },
  { code: 143, help: "terminated" },
];

const CONFIG_TEXT: readonly string[] = [
  '{ "base": "http://localhost:3000", "routes": ["/", "/pricing"],',
  '  "level": "aa", "all": false, "scheme": "light|dark|both" }',
];

const FLAG_WIDTH = 22;

const flagOf = (name: string): Flag | undefined =>
  FLAGS.find((flag) => flag.name === name || flag.short === name);

const commandOf = (name: string | undefined): Command | undefined =>
  COMMANDS.find((command) => command.name === name);

const defaultOf = (flag: Flag, command?: CommandName): string | undefined =>
  (command === undefined ? undefined : flag.defaults?.[command]) ??
  flag.default;

const flagLine = (flag: Flag, command?: CommandName): string => {
  const fallback = defaultOf(flag, command);
  const help =
    fallback === undefined ? flag.help : `${flag.help} (default ${fallback})`;
  const head = [
    flag.short === undefined ? flag.name : `${flag.name}, ${flag.short}`,
    flag.value ?? "",
  ]
    .filter((part) => part !== "")
    .join(" ");

  return `  ${head.padEnd(FLAG_WIDTH)}${head.length >= FLAG_WIDTH ? " " : ""}${help}`;
};

const exitLines = (): string[] =>
  EXIT_CODES.map(({ code, help }) => `  ${String(code).padEnd(5)}${help}`);

const withRunner = (example: string, runner: string): string =>
  `    ${runner} ${example}`;

const section = (title: string, lines: readonly string[]): string =>
  [title, ...lines].join("\n");

const flagsOf = (names: readonly string[]): Flag[] =>
  names.flatMap((name) => {
    const flag = flagOf(name);

    return flag === undefined ? [] : [flag];
  });

const renderHelp = (name: string | undefined, runner: string): string => {
  const command = commandOf(name);

  if (command === undefined) {
    const width = Math.max(
      ...COMMANDS.map((entry) => `${entry.name} ${entry.args}`.trim().length)
    );

    return `${[
      "pomitka, an accessibility checker for agents",
      section(
        "usage",
        COMMANDS.map(
          (entry) =>
            `  pomitka ${`${entry.name} ${entry.args}`.trim().padEnd(width)}  ${entry.summary}`
        )
      ),
      section(
        "flags",
        flagsOf(GLOBAL_FLAGS).map((flag) => flagLine(flag))
      ),
      section(
        "examples",
        COMMANDS.map((entry) => withRunner(entry.examples[0] ?? "", runner))
      ),
      section(
        "config (pomitka.config.json, found upward from here)",
        CONFIG_TEXT.map((line) => `  ${line}`)
      ),
      section("exit codes", exitLines()),
      "run pomitka <command> --help for its flags.",
    ].join("\n\n")}\n`;
  }

  return `${[
    `pomitka ${command.name} ${command.args}`.trim(),
    command.about.join("\n"),
    section(
      "flags",
      flagsOf([...command.flags, ...GLOBAL_FLAGS]).map((flag) =>
        flagLine(flag, command.name)
      )
    ),
    section(
      "examples",
      command.examples.map((example) => withRunner(example, runner))
    ),
    section("exit codes", exitLines()),
  ].join("\n\n")}\n`;
};

export type { Command, CommandName, ExitCode, Flag };
export {
  COMMANDS,
  CONFIG_TEXT,
  EXIT_CODES,
  FLAGS,
  FORMATS,
  GLOBAL_FLAGS,
  commandOf,
  defaultOf,
  flagOf,
  renderHelp,
};
