import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";

const LSOF_TIMEOUT_MS = 2000;
const HEX = 16;

const fromProc = async (port: number): Promise<number | null> => {
  for (const file of ["/proc/net/tcp", "/proc/net/tcp6"]) {
    const text = await readFile(file, "utf-8").catch(() => "");

    for (const line of text.split("\n").slice(1)) {
      const fields = line.trim().split(/\s+/u);
      const local = fields.at(1) ?? "";
      const uid = fields.at(7);

      if (
        uid !== undefined &&
        Number.parseInt(local.split(":")[1] ?? "", HEX) === port
      ) {
        return Number(uid);
      }
    }
  }

  return null;
};

const uidOfClient = (text: string, port: number): number | null => {
  let uid: number | null = null;

  for (const line of text.split("\n")) {
    if (line.startsWith("u")) {
      uid = Number(line.slice(1));
    } else if (
      line.startsWith("n") &&
      line.slice(1).startsWith(`127.0.0.1:${port}->`)
    ) {
      return uid;
    }
  }

  return null;
};

const fromLsof = async (port: number): Promise<number | null> =>
  await new Promise((resolve) => {
    execFile(
      "lsof",
      ["-nP", `-iTCP@127.0.0.1:${port}`, "-sTCP:ESTABLISHED", "-Fun"],
      { timeout: LSOF_TIMEOUT_MS },
      (error, stdout) => {
        if (error !== null && stdout === "") {
          resolve(null);

          return;
        }

        resolve(uidOfClient(stdout, port));
      }
    );
  });

const peerUid = async (port: number): Promise<number | null> => {
  if (process.platform === "linux") {
    return await fromProc(port);
  }

  if (process.platform === "darwin") {
    return await fromLsof(port);
  }

  return null;
};

const samePeer = async (port: number | undefined): Promise<boolean> => {
  if (port === undefined || typeof process.getuid !== "function") {
    return true;
  }

  const uid = await peerUid(port);

  return uid === null || uid === process.getuid();
};

export { samePeer };
