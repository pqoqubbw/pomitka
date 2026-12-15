import nodePath from "node:path";

type Env = Record<string, string | undefined>;

type Format = "text" | "json" | "github";

type Agent = { name: string; vars: readonly string[] };

type ModeInput = {
  env: Env;
  platform: string;
  tty: { stdin: boolean; stdout: boolean; stderr: boolean };
  flags: { json: boolean; format?: Format; noColor: boolean; debug: boolean };
  installed?: boolean;
};

type Mode = {
  ci: boolean;
  piped: boolean;
  interactive: boolean;
  animate: boolean;
  format: Format;
  color: { stdout: boolean; stderr: boolean };
  pretty: boolean;
  ascii: boolean;
  agent: string | null;
  runner: string;
  dlx: string;
  debug: boolean;
};

const AGENTS: readonly Agent[] = [
  { name: "claude code", vars: ["CLAUDECODE", "CLAUDE_CODE"] },
  { name: "cursor", vars: ["CURSOR_AGENT"] },
  { name: "codex", vars: ["CODEX_SANDBOX", "CODEX_THREAD_ID"] },
  { name: "gemini cli", vars: ["GEMINI_CLI"] },
  { name: "copilot", vars: ["COPILOT_AGENT", "COPILOT_CLI"] },
  { name: "agent", vars: ["AI_AGENT"] },
];

const RUNNERS: readonly [string, string][] = [
  ["pnpm/", "pnpm dlx"],
  ["yarn/", "yarn dlx"],
  ["bun/", "bunx"],
];

const LOCAL_RUNNER = "npx --no-install";

const FALSE_VALUES = new Set(["", "0", "false"]);

const isSet = (value: string | undefined): boolean =>
  value !== undefined && !FALSE_VALUES.has(value.toLowerCase());

const agentOf = (env: Env): string | null =>
  AGENTS.find((agent) => agent.vars.some((name) => isSet(env[name])))?.name ??
  null;

const isCi = (env: Env): boolean =>
  isSet(env.CI) || env.GITHUB_ACTIONS === "true";

const colorOf = (env: Env, noColor: boolean, tty: boolean): boolean => {
  if (noColor || (env.NO_COLOR ?? "") !== "") {
    return false;
  }

  const force = env.FORCE_COLOR;

  if (force !== undefined && force !== "") {
    return isSet(force);
  }

  return env.TERM !== "dumb" && tty;
};

const dlxOf = (env: Env): string => {
  const agent = env.npm_config_user_agent ?? "";

  return RUNNERS.find(([prefix]) => agent.startsWith(prefix))?.[1] ?? "npx";
};

const BINS = ["pomitka", "pomitka.cmd"];

const installedAt = (
  cwd: string,
  exists: (path: string) => boolean
): boolean => {
  for (let dir = nodePath.resolve(cwd); ; dir = nodePath.dirname(dir)) {
    if (exists(nodePath.join(dir, "package.json"))) {
      return BINS.some((bin) =>
        exists(nodePath.join(dir, "node_modules", ".bin", bin))
      );
    }

    if (nodePath.dirname(dir) === dir) {
      return false;
    }
  }
};

const formatOf = ({ env, flags }: ModeInput): Format => {
  if (flags.json) {
    return "json";
  }

  if (flags.format !== undefined) {
    return flags.format;
  }

  return env.GITHUB_ACTIONS === "true" ? "github" : "text";
};

const asciiOf = (env: Env, platform: string): boolean =>
  platform === "win32" &&
  env.WT_SESSION === undefined &&
  env.TERM_PROGRAM === undefined;

const modeOf = (input: ModeInput): Mode => {
  const { env, flags, tty } = input;
  const format = formatOf(input);
  const agent = agentOf(env);
  const ci = isCi(env);
  const interactive =
    format === "text" && !ci && agent === null && tty.stdin && tty.stderr;
  const dlx = dlxOf(env);

  return {
    agent,
    animate: interactive && env.TERM !== "dumb",
    ascii: asciiOf(env, input.platform),
    ci,
    color: {
      stderr: colorOf(env, flags.noColor, tty.stderr),
      stdout: colorOf(env, flags.noColor, tty.stdout),
    },
    debug: flags.debug,
    dlx,
    format,
    interactive,
    piped: !tty.stdin,
    pretty: tty.stdout,
    runner: input.installed === true ? LOCAL_RUNNER : dlx,
  };
};

export type { Format, Mode, ModeInput };
export { LOCAL_RUNNER, installedAt, modeOf };
