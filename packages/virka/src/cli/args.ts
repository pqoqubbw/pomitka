import type { Level } from "./config";

type Parsed =
  | { kind: "help" }
  | { kind: "version" }
  | { kind: "error"; message: string }
  | {
      kind: "check";
      urls: string[];
      level?: Level;
      json: boolean;
      all: boolean;
      limit?: number;
    }
  | { kind: "verify"; against?: string };

const COMMANDS = new Set(["check", "verify"]);

const LEVELS = new Set(["aa", "aaa"]);

const isLevel = (value: string): value is Level => LEVELS.has(value);

const failure = (message: string): Parsed => ({ kind: "error", message });

const splitFlag = (arg: string): [string, string | undefined] => {
  const at = arg.indexOf("=");

  return at === -1 ? [arg, undefined] : [arg.slice(0, at), arg.slice(at + 1)];
};

type Options = {
  urls: string[];
  level?: Level;
  json: boolean;
  all: boolean;
  limit?: number;
  against?: string;
};

const BOOLEANS = new Set(["--json", "--all"]);

const VALUES: Record<string, string> = {
  check: "--level --limit",
  verify: "--against",
};

const applyValue = (
  name: string,
  value: string,
  options: Options
): string | null => {
  if (name === "--level") {
    if (!isLevel(value)) {
      return "--level must be aa or aaa";
    }

    options.level = value;

    return null;
  }

  if (name === "--limit") {
    const count = Number(value);

    if (!Number.isInteger(count) || count < 1) {
      return "--limit must be a positive integer";
    }

    options.limit = count;

    return null;
  }

  options.against = value;

  return null;
};

const readOptions = (
  command: string,
  rest: string[]
): Options | Extract<Parsed, { kind: "error" | "help" }> => {
  const options: Options = { all: false, json: false, urls: [] };
  const queue = [...rest];
  const valued = (VALUES[command] ?? "").split(" ");

  while (queue.length > 0) {
    const arg = queue.shift() ?? "";
    const [name, inline] = splitFlag(arg);

    if (name === "--help" || name === "-h") {
      return { kind: "help" };
    }

    if (!name.startsWith("--")) {
      options.urls.push(arg);
    } else if (command === "check" && BOOLEANS.has(name)) {
      options[name === "--json" ? "json" : "all"] = true;
    } else if (valued.includes(name)) {
      const value = inline ?? queue.shift();

      if (value === undefined || value === "") {
        return { kind: "error", message: `${name} needs a value` };
      }

      const problem = applyValue(name, value, options);

      if (problem !== null) {
        return { kind: "error", message: problem };
      }
    } else {
      return {
        kind: "error",
        message: `unknown option for ${command}: ${name}`,
      };
    }
  }

  return options;
};

const parseArgs = (argv: string[]): Parsed => {
  const [first, ...rest] = argv;

  if (first === undefined || first === "--help" || first === "-h") {
    return { kind: "help" };
  }

  if (first === "--version" || first === "-v") {
    return { kind: "version" };
  }

  if (!COMMANDS.has(first)) {
    return failure(`unknown command: ${first}`);
  }

  const options = readOptions(first, rest);

  if ("kind" in options) {
    return options;
  }

  if (first === "verify") {
    return options.urls.length > 0
      ? failure("verify takes no urls, it reuses the ones in the last run")
      : {
          kind: "verify",
          ...(options.against === undefined
            ? {}
            : { against: options.against }),
        };
  }

  return {
    all: options.all,
    json: options.json,
    kind: "check",
    urls: options.urls,
    ...(options.level === undefined ? {} : { level: options.level }),
    ...(options.limit === undefined ? {} : { limit: options.limit }),
  };
};

export type { Parsed };
export { parseArgs };
