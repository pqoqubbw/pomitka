import type { WcagVersion } from "../core/wcag";
import type { Level } from "./config";
import type { Failure } from "./failure";
import { commandOf, flagOf, FORMATS, GLOBAL_FLAGS } from "./meta";
import type { CommandName } from "./meta";
import type { Format } from "./mode";

type Scheme = "light" | "dark";

type Schemes = Scheme | "both";

type Listing = { all: boolean; limit: number };

type Shared = Listing & {
  level?: Level;
  wcag?: WcagVersion;
  scheme?: Schemes;
  storageState?: string;
  base?: string;
  insecure?: boolean;
};

type Parsed =
  | { kind: "help"; command?: CommandName }
  | { kind: "version" }
  | { kind: "error"; failure: Failure }
  | ({ kind: "check"; urls: string[] } & Shared)
  | ({ kind: "verify"; against?: string } & Shared)
  | {
      kind: "init";
      yes: boolean;
      install: boolean;
      hook: boolean;
      level?: Level;
    }
  | { kind: "hook" }
  | { kind: "login"; url?: string }
  | { kind: "logout" }
  | ({ kind: "now"; after?: number; timeout?: number; tab?: string } & Listing)
  | { kind: "live"; stop: boolean };

type Globals = {
  json: boolean;
  format?: Format;
  noColor: boolean;
  debug: boolean;
};

type Options = Shared & {
  urls: string[];
  against?: string;
  yes: boolean;
  install: boolean;
  after?: number;
  timeout?: number;
  tab?: string;
  stop: boolean;
  hook: boolean;
};

const HELP_FLAGS = new Set(["--help", "-h"]);

const VERSION_FLAGS = new Set(["--version", "-v"]);

const WHOLE = /^\d+$/u;

const isFormat = (value: string): value is Format =>
  FORMATS.some((format) => format === value);

const splitFlag = (arg: string): [string, string | undefined] => {
  const at = arg.indexOf("=");

  return arg.startsWith("--") && at !== -1
    ? [arg.slice(0, at), arg.slice(at + 1)]
    : [arg, undefined];
};

const usage = (headline: string, next?: string): Parsed => ({
  failure: {
    headline,
    reason: "usage",
    ...(next === undefined ? {} : { next }),
  },
  kind: "error",
});

const globalsOf = (argv: readonly string[]): Globals => {
  const globals: Globals = { debug: false, json: false, noColor: false };

  for (const [index, arg] of argv.entries()) {
    const [name, inline] = splitFlag(arg);
    const value = name === "--format" ? (inline ?? argv[index + 1]) : "";

    if (name === "--json") {
      globals.json = true;
    } else if (name === "--no-color") {
      globals.noColor = true;
    } else if (name === "--debug") {
      globals.debug = true;
    } else if (value !== undefined && isFormat(value)) {
      globals.format = value;
    }
  }

  return globals;
};

const LIVE_VALUES = new Set(["--after", "--timeout", "--tab"]);

const TEXT_VALUES = new Map<string, "against" | "base" | "storageState">([
  ["--against", "against"],
  ["--base", "base"],
  ["--storage-state", "storageState"],
]);

const setLive = (
  name: string,
  value: string,
  options: Options
): string | null => {
  if (name === "--tab") {
    options.tab = value;

    return null;
  }

  if (!WHOLE.test(value)) {
    return `can't use ${name} ${value}: use a whole number.`;
  }

  options[name === "--after" ? "after" : "timeout"] = Number(value);

  return null;
};

const setValue = (
  name: string,
  value: string,
  options: Options
): string | null => {
  const flag = flagOf(name);
  const choices = flag?.choices;

  if (choices !== undefined && !choices.includes(value)) {
    const listed =
      choices.length === 2
        ? choices.join(" or ")
        : `${choices.slice(0, -1).join(", ")} or ${choices.at(-1) ?? ""}`;

    return `can't use ${name} ${value}: use ${listed}.`;
  }

  if (name === "--level" && (value === "aa" || value === "aaa")) {
    options.level = value;
  } else if (name === "--wcag") {
    options.wcag = value === "2.1" ? "2.1" : "2.2";
  } else if (
    name === "--scheme" &&
    (value === "light" || value === "dark" || value === "both")
  ) {
    options.scheme = value;
  } else if (LIVE_VALUES.has(name)) {
    return setLive(name, value, options);
  } else if (TEXT_VALUES.has(name)) {
    options[TEXT_VALUES.get(name) ?? "base"] = value;
  } else if (name === "--limit") {
    if (!WHOLE.test(value)) {
      return `can't use --limit ${value}: use a whole number, 0 for all.`;
    }

    options.limit = Number(value);
  }

  return null;
};

const setBoolean = (name: string, options: Options): void => {
  if (name === "--all") {
    options.all = true;
  } else if (name === "--yes") {
    options.yes = true;
  } else if (name === "--no-install") {
    options.install = false;
  } else if (name === "--stop") {
    options.stop = true;
  } else if (name === "--hook") {
    options.hook = true;
  } else if (name === "--insecure-localhost") {
    options.insecure = true;
  }
};

const readOptions = (
  command: CommandName,
  rest: readonly string[],
  runner: string
): Options | Parsed => {
  const allowed = new Set([
    ...(commandOf(command)?.flags ?? []),
    ...GLOBAL_FLAGS,
  ]);
  const options: Options = {
    all: false,
    hook: false,
    install: true,
    limit: 0,
    stop: false,
    urls: [],
    yes: false,
  };
  const queue = [...rest];
  const help = `${runner} pomitka ${command} --help`;

  while (queue.length > 0) {
    const arg = queue.shift() ?? "";
    const [name, inline] = splitFlag(arg);

    if (!name.startsWith("-") || name === "-") {
      options.urls.push(arg);

      continue;
    }

    const flag = flagOf(name);

    if (flag === undefined || !allowed.has(flag.name)) {
      return usage(`can't use ${name} with ${command}: no such flag.`, help);
    }

    if (flag.value === undefined) {
      setBoolean(flag.name, options);

      continue;
    }

    const value = inline ?? queue.shift();

    if (value === undefined || value === "") {
      return usage(`can't use ${flag.name} without a value.`, help);
    }

    const problem = setValue(flag.name, value, options);

    if (problem !== null) {
      return usage(problem, help);
    }
  }

  return options;
};

const sharedOf = (options: Options): Shared => ({
  all: options.all,
  limit: options.limit,
  ...(options.level === undefined ? {} : { level: options.level }),
  ...(options.wcag === undefined ? {} : { wcag: options.wcag }),
  ...(options.scheme === undefined ? {} : { scheme: options.scheme }),
  ...(options.storageState === undefined
    ? {}
    : { storageState: options.storageState }),
  ...(options.base === undefined ? {} : { base: options.base }),
  ...(options.insecure === true ? { insecure: true } : {}),
});

const commandResult = (
  name: CommandName,
  options: Options,
  runner: string
): Parsed => {
  if (name === "hook") {
    return { kind: "hook" };
  }

  if (name === "now" || name === "live") {
    if (options.urls.length > 0) {
      return usage(
        `can't pass urls to ${name}: it reads the tab you have open.`,
        `${runner} pomitka ${name}`
      );
    }

    return name === "live"
      ? { kind: "live", stop: options.stop }
      : {
          all: options.all,
          kind: "now",
          limit: options.limit,
          ...(options.after === undefined ? {} : { after: options.after }),
          ...(options.timeout === undefined
            ? {}
            : { timeout: options.timeout }),
          ...(options.tab === undefined ? {} : { tab: options.tab }),
        };
  }

  if (name === "login") {
    const [url, ...extra] = options.urls;

    return extra.length > 0
      ? usage("can't sign in to more than one url.", `${runner} pomitka login`)
      : { kind: "login", ...(url === undefined ? {} : { url }) };
  }

  if (name === "logout") {
    return options.urls.length > 0
      ? usage("can't pass urls to logout.", `${runner} pomitka logout`)
      : { kind: "logout" };
  }

  if (name === "verify") {
    return options.urls.length > 0
      ? usage(
          "can't pass urls to verify: it reruns the urls of the last check.",
          `${runner} pomitka verify`
        )
      : {
          kind: "verify",
          ...sharedOf(options),
          ...(options.against === undefined
            ? {}
            : { against: options.against }),
        };
  }

  return { kind: "check", urls: options.urls, ...sharedOf(options) };
};

const parseArgs = (argv: readonly string[], runner = "npx"): Parsed => {
  const [first, ...rest] = argv;
  const command = commandOf(first);

  if (first === undefined || argv.some((arg) => HELP_FLAGS.has(arg))) {
    return command === undefined
      ? { kind: "help" }
      : { command: command.name, kind: "help" };
  }

  if (argv.some((arg) => VERSION_FLAGS.has(arg))) {
    return { kind: "version" };
  }

  if (command === undefined) {
    return usage(
      first.startsWith("-")
        ? `can't use ${first} without a command.`
        : `can't run ${first}: no such command.`,
      `${runner} pomitka --help`
    );
  }

  const options = readOptions(command.name, rest, runner);

  if ("kind" in options) {
    return options;
  }

  if (command.name === "init") {
    return options.urls.length > 0
      ? usage(
          "can't pass urls to init: it reads the project in this folder.",
          `${runner} pomitka init`
        )
      : {
          hook: options.hook,
          install: options.install,
          kind: "init",
          yes: options.yes,
          ...(options.level === undefined ? {} : { level: options.level }),
        };
  }

  return commandResult(command.name, options, runner);
};

export type { Parsed, Scheme, Schemes };
export { globalsOf, parseArgs };
