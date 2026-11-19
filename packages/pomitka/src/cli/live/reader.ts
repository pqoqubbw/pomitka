import { spawn } from "node:child_process";
import { connect } from "node:net";
import { fileURLToPath } from "node:url";

import type { Answer } from "./hub";
import { isRecord, liveDir, socketPathOf } from "./keys";

type Command = {
  cmd: "now" | "wait" | "stop";
  origins?: readonly string[];
  tab?: string;
  after?: number;
  timeout?: number;
};

const START_WAIT_MS = 4000;
const START_STEP_MS = 100;
const ANSWER_SLACK_MS = 5000;

const CLI_PATH = fileURLToPath(new URL("cli.js", import.meta.url));

const sleep = async (ms: number): Promise<void> => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

const isAnswer = (value: unknown): value is Answer =>
  isRecord(value) && typeof value.ok === "boolean";

const answerOf = (text: string): Answer | { ok: true } | null => {
  try {
    const value: unknown = JSON.parse(text);

    return isAnswer(value) ? value : null;
  } catch {
    return null;
  }
};

const ask = async (
  socketPath: string,
  command: Command
): Promise<Answer | { ok: true } | null> =>
  await new Promise((resolve) => {
    const socket = connect(socketPath);
    let text = "";
    const limit = setTimeout(
      () => {
        socket.destroy();
        resolve(null);
      },
      (command.timeout ?? 8000) + ANSWER_SLACK_MS
    );

    socket.setEncoding("utf-8");

    socket.on("connect", () => {
      socket.write(`${JSON.stringify(command)}\n`);
    });

    socket.on("data", (chunk: string) => {
      text += chunk;
    });

    socket.on("end", () => {
      clearTimeout(limit);

      resolve(answerOf(text));
    });

    socket.on("error", () => {
      clearTimeout(limit);
      resolve(null);
    });
  });

const reachable = async (socketPath: string): Promise<boolean> =>
  await new Promise((resolve) => {
    const socket = connect(socketPath);

    socket.on("connect", () => {
      socket.destroy();
      resolve(true);
    });

    socket.on("error", () => {
      resolve(false);
    });
  });

const SERVICE_ENV = [
  "PATH",
  "HOME",
  "USERPROFILE",
  "TMPDIR",
  "TEMP",
  "TMP",
  "LOCALAPPDATA",
  "XDG_CACHE_HOME",
  "POMITKA_CACHE_DIR",
  "POMITKA_LIVE_DIR",
  "POMITKA_LIVE_PORT",
];

const serviceEnv = (
  env: Readonly<Record<string, string | undefined>>
): Record<string, string> =>
  Object.fromEntries(
    SERVICE_ENV.flatMap((name) => {
      const value = env[name];

      return value === undefined ? [] : [[name, value]];
    })
  );

const ensureService = async (
  env: Readonly<Record<string, string | undefined>>
): Promise<string> => {
  const socketPath = socketPathOf(liveDir());

  if (await reachable(socketPath)) {
    return socketPath;
  }

  const child = spawn(process.execPath, [CLI_PATH, "live"], {
    detached: true,
    env: serviceEnv(env),
    stdio: "ignore",
  });

  child.unref();

  for (let waited = 0; waited < START_WAIT_MS; waited += START_STEP_MS) {
    await sleep(START_STEP_MS);

    if (await reachable(socketPath)) {
      return socketPath;
    }
  }

  return "";
};

export type { Command };
export { ask, ensureService, reachable };
