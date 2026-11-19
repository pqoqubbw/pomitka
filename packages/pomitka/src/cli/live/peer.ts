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

const uidOfClient = (
  text: string,
  port: number,
  host: string
): number | null => {
  let uid: number | null = null;

  for (const line of text.split("\n")) {
    if (line.startsWith("u")) {
      uid = Number(line.slice(1));
    } else if (
      line.startsWith("n") &&
      line.slice(1).startsWith(`${host}:${port}->`)
    ) {
      return uid;
    }
  }

  return null;
};

const fromLsof = async (port: number, host: string): Promise<number | null> =>
  await new Promise((resolve) => {
    execFile(
      "lsof",
      ["-nP", `-iTCP@${host}:${port}`, "-sTCP:ESTABLISHED", "-Fun"],
      { timeout: LSOF_TIMEOUT_MS },
      (error, stdout) => {
        if (error !== null && stdout === "") {
          resolve(null);

          return;
        }

        resolve(uidOfClient(stdout, port, host));
      }
    );
  });

const peerUid = async (port: number, host: string): Promise<number | null> => {
  if (process.platform === "linux") {
    return await fromProc(port);
  }

  if (process.platform === "darwin") {
    return await fromLsof(port, host);
  }

  return null;
};

const hostOf = (address: string | undefined): string =>
  address === "::1" ? "[::1]" : "127.0.0.1";

const samePeer = async (
  port: number | undefined,
  address?: string
): Promise<boolean> => {
  if (port === undefined || typeof process.getuid !== "function") {
    return true;
  }

  if (process.platform !== "darwin" && process.platform !== "linux") {
    return true;
  }

  const uid = await peerUid(port, hostOf(address));

  return uid !== null && uid === process.getuid();
};

export { samePeer };
