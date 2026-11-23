import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";

const LSOF_TIMEOUT_MS = 2000;
const HEX = 16;

const IPV4_LOOPBACK = /^[0-9A-F]{6}7F$/u;
const IPV6_LOOPBACK = "00000000000000000000000001000000";
const MAPPED_LOOPBACK = /^0{16}FFFF0000[0-9A-F]{6}7F$/u;

const loopbackHex = (address: string): boolean =>
  IPV4_LOOPBACK.test(address) ||
  address === IPV6_LOOPBACK ||
  MAPPED_LOOPBACK.test(address);

const endOf = (field: string): { address: string; port: number } => {
  const [address = "", port = ""] = field.split(":");

  return { address: address.toUpperCase(), port: Number.parseInt(port, HEX) };
};

const uidOfProc = (
  text: string,
  port: number,
  serverPort: number
): number | null => {
  for (const line of text.split("\n").slice(1)) {
    const fields = line.trim().split(/\s+/u);
    const local = endOf(fields.at(1) ?? "");
    const remote = endOf(fields.at(2) ?? "");
    const uid = fields.at(7);

    if (
      uid !== undefined &&
      local.port === port &&
      loopbackHex(local.address) &&
      remote.port === serverPort &&
      loopbackHex(remote.address)
    ) {
      return Number(uid);
    }
  }

  return null;
};

const fromProc = async (
  port: number,
  serverPort: number
): Promise<number | null> => {
  for (const file of ["/proc/net/tcp", "/proc/net/tcp6"]) {
    const text = await readFile(file, "utf-8").catch(() => "");
    const uid = uidOfProc(text, port, serverPort);

    if (uid !== null) {
      return uid;
    }
  }

  return null;
};

const uidOfClient = (
  text: string,
  port: number,
  host: string,
  serverPort: number
): number | null => {
  let uid: number | null = null;

  for (const line of text.split("\n")) {
    if (line.startsWith("u")) {
      uid = Number(line.slice(1));
    } else if (
      line.startsWith("n") &&
      line.slice(1).startsWith(`${host}:${port}->`) &&
      line.endsWith(`:${serverPort}`)
    ) {
      return uid;
    }
  }

  return null;
};

const fromLsof = async (
  port: number,
  host: string,
  serverPort: number
): Promise<number | null> =>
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

        resolve(uidOfClient(stdout, port, host, serverPort));
      }
    );
  });

const peerUid = async (
  port: number,
  host: string,
  serverPort: number
): Promise<number | null> => {
  if (process.platform === "linux") {
    return await fromProc(port, serverPort);
  }

  if (process.platform === "darwin") {
    return await fromLsof(port, host, serverPort);
  }

  return null;
};

const hostOf = (address: string | undefined): string =>
  address === "::1" ? "[::1]" : "127.0.0.1";

const samePeer = async (
  port: number | undefined,
  address: string | undefined,
  serverPort: number | undefined
): Promise<boolean> => {
  if (port === undefined || serverPort === undefined) {
    return false;
  }

  if (typeof process.getuid !== "function") {
    return true;
  }

  if (process.platform !== "darwin" && process.platform !== "linux") {
    return true;
  }

  const uid = await peerUid(port, hostOf(address), serverPort);

  return uid !== null && uid === process.getuid();
};

export { samePeer, uidOfClient, uidOfProc };
