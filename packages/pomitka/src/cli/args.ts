import type { Level } from "./config";
import type { Failure } from "./failure";
import { commandOf, flagOf, FORMATS, GLOBAL_FLAGS } from "./meta";
import type { CommandName } from "./meta";
import type { Format } from "./mode";

type Scheme = "light" | "dark";

type Shared = {
  level?: Level;
  json: boolean;
  format?: Format;
  all: boolean;
  limit: number;
  scheme?: Scheme;
  storageState?: string;
};

type Parsed =
  | { kind: "help"; command?: CommandName }
  | { kind: "version" }
  | { kind: "error"; failure: Failure }
  | ({ kind: "check"; urls: string[] } & Shared)
  | ({ kind: "verify"; against?: string } & Shared)
  | { kind: "init"; yes: boolean; install: boolean; level?: Level }
  | { kind: "login"; url?: string }
  | { kind: "logout" };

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
  } else if (name === "--scheme" && (value === "light" || value === "dark")) {
    options.scheme = value;
  } else if (name === "--format" && isFormat(value)) {
    options.format = value;
  } else if (name === "--storage-state") {
    options.storageState = value;
  } else if (name === "--limit") {
    if (!WHOLE.test(value)) {
      return `can't use --limit ${value}: use a whole number, 0 for all.`;
    }

    options.limit = Number(value);
  } else {
    options.against = value;
  }

  return null;
};

const setBoolean = (name: string, options: Options): void => {
  if (name === "--json") {
    options.json = true;
  } else if (name === "--all") {
    options.all = true;
  } else if (name === "--yes") {
    options.yes = true;
  } else if (name === "--no-install") {
    options.install = false;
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
    install: true,
    json: false,
    limit: 0,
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
  json: options.json,
  limit: options.limit,
  ...(options.level === undefined ? {} : { level: options.level }),
  ...(options.format === undefined ? {} : { format: options.format }),
  ...(options.scheme === undefined ? {} : { scheme: options.scheme }),
  ...(options.storageState === undefined
    ? {}
    : { storageState: options.storageState }),
});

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
          install: options.install,
          kind: "init",
          yes: options.yes,
          ...(options.level === undefined ? {} : { level: options.level }),
        };
  }

  if (command.name === "login") {
    const [url, ...extra] = options.urls;

    return extra.length > 0
      ? usage("can't sign in to more than one url.", `${runner} pomitka login`)
      : { kind: "login", ...(url === undefined ? {} : { url }) };
  }

  if (command.name === "logout") {
    return options.urls.length > 0
      ? usage("can't pass urls to logout.", `${runner} pomitka logout`)
      : { kind: "logout" };
  }

  if (command.name === "verify") {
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

export type { Globals, Parsed, Scheme, Shared };
export { globalsOf, parseArgs };
