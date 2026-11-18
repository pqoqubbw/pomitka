type Env = Record<string, string | undefined>;

type Format = "text" | "json" | "github";

type Agent = { name: string; vars: readonly string[]; source: string };

type ModeInput = {
  env: Env;
  platform: string;
  tty: { stdin: boolean; stdout: boolean; stderr: boolean };
  flags: { json: boolean; format?: Format; noColor: boolean; debug: boolean };
};

type Mode = {
  interactive: boolean;
  animate: boolean;
  format: Format;
  color: { stdout: boolean; stderr: boolean };
  pretty: boolean;
  ascii: boolean;
  agent: string | null;
  runner: string;
  debug: boolean;
};

const STD_ENV = "std-env 4.3.0, src/agents.ts (github.com/unjs/std-env)";

const AGENTS: readonly Agent[] = [
  { name: "claude code", source: STD_ENV, vars: ["CLAUDECODE", "CLAUDE_CODE"] },
  { name: "cursor", source: STD_ENV, vars: ["CURSOR_AGENT"] },
  {
    name: "codex",
    source: STD_ENV,
    vars: ["CODEX_SANDBOX", "CODEX_THREAD_ID"],
  },
  { name: "gemini cli", source: STD_ENV, vars: ["GEMINI_CLI"] },
  { name: "copilot", source: STD_ENV, vars: ["COPILOT_AGENT", "COPILOT_CLI"] },
  {
    name: "aider",
    source: "no documented variable, caught by AI_AGENT or a non-tty stdin",
    vars: [],
  },
  {
    name: "windsurf",
    source: "no documented variable, caught by AI_AGENT or a non-tty stdin",
    vars: [],
  },
  {
    name: "agent",
    source:
      "AI_AGENT, the generic marker read by std-env and @vercel/detect-agent",
    vars: ["AI_AGENT"],
  },
];

const RUNNERS: readonly [string, string][] = [
  ["pnpm/", "pnpm dlx"],
  ["yarn/", "yarn dlx"],
  ["bun/", "bunx"],
];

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

const runnerOf = (env: Env): string => {
  const agent = env.npm_config_user_agent ?? "";

  return RUNNERS.find(([prefix]) => agent.startsWith(prefix))?.[1] ?? "npx";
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
  const interactive =
    format === "text" &&
    !isCi(env) &&
    agent === null &&
    tty.stdin &&
    tty.stderr;

  return {
    agent,
    animate: interactive && env.TERM !== "dumb",
    ascii: asciiOf(env, input.platform),
    color: {
      stderr: colorOf(env, flags.noColor, tty.stderr),
      stdout: colorOf(env, flags.noColor, tty.stdout),
    },
    debug: flags.debug,
    format,
    interactive,
    pretty: tty.stdout,
    runner: runnerOf(env),
  };
};

export type { Env, Format, Mode, ModeInput };
export { AGENTS, modeOf };
