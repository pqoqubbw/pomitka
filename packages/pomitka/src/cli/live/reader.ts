import { spawn } from "node:child_process";
import { connect } from "node:net";
import { fileURLToPath } from "node:url";

import { LIVE_WAIT_MS, SERVICE_PROTOCOL } from "../../live/wire";
import { isRecord, parseJson, sleep } from "../util";
import type { Answer, Invite } from "./hub";
import { liveDir, socketPathOf } from "./keys";
import type { Scope } from "./project";

type Command = {
  cmd: "now" | "wait" | "stop" | "pair";
  origins?: readonly string[];
  project?: Scope;
  fallback?: boolean;
  home?: readonly string[];
  tab?: string;
  after?: number;
  timeout?: number;
};

const START_WAIT_MS = 4000;
const START_STEP_MS = 100;
const ANSWER_SLACK_MS = 5000;

const CLI_PATH = fileURLToPath(new URL("cli.js", import.meta.url));

const isAnswer = (value: unknown): value is Answer =>
  isRecord(value) && typeof value.ok === "boolean";

const answerOf = (text: string): Answer | { ok: true } | null => {
  const value = parseJson(text);

  return isAnswer(value) ? value : null;
};

const invitesOf = (answer: unknown): Invite[] =>
  isRecord(answer) && Array.isArray(answer.invites)
    ? answer.invites.filter(
        (item): item is Invite =>
          isRecord(item) &&
          typeof item.origin === "string" &&
          typeof item.kid === "string" &&
          typeof item.key === "string" &&
          typeof item.asked === "boolean" &&
          (item.path === undefined || typeof item.path === "string")
      )
    : [];

const pairedOf = (answer: unknown): string[] =>
  isRecord(answer) && Array.isArray(answer.paired)
    ? answer.paired.filter((item): item is string => typeof item === "string")
    : [];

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
      (command.timeout ?? LIVE_WAIT_MS) + ANSWER_SLACK_MS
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

const NO_ORIGIN = "-";

const current = async (socketPath: string): Promise<boolean> => {
  const answer: unknown = await ask(socketPath, {
    cmd: "pair",
    origins: [NO_ORIGIN],
  });
  const protocol: unknown = isRecord(answer) ? answer.protocol : undefined;

  return typeof protocol === "number" && protocol >= SERVICE_PROTOCOL;
};

const retire = async (socketPath: string): Promise<boolean> => {
  await ask(socketPath, { cmd: "stop" });

  for (let waited = 0; waited < START_WAIT_MS; waited += START_STEP_MS) {
    if (!(await reachable(socketPath))) {
      return true;
    }

    await sleep(START_STEP_MS);
  }

  return false;
};

const ensureService = async (
  env: Readonly<Record<string, string | undefined>>
): Promise<string> => {
  const socketPath = socketPathOf(liveDir());

  if (await reachable(socketPath)) {
    if (await current(socketPath)) {
      return socketPath;
    }

    if (!(await retire(socketPath))) {
      return "";
    }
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

export { ask, ensureService, invitesOf, pairedOf, reachable };
