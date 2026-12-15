import { chmodSync, rmSync } from "node:fs";
import type { IncomingMessage, Server } from "node:http";
import { createServer as createNetServer } from "node:net";
import type { Server as NetServer, Socket } from "node:net";
import nodePath from "node:path";

import {
  LIVE_WAIT_MS,
  MAX_ID,
  MAX_TABS,
  SERVICE_PROTOCOL,
  isLoopbackOrigin,
} from "../../live/wire";
import { NOTHING, isRecord, parseJson } from "../util";
import {
  CLOSE,
  MAX_PAYLOAD,
  PING,
  PONG,
  TEXT,
  acceptOf,
  encode,
  parseFrames,
  textFrame,
} from "./frames";
import { createHub } from "./hub";
import type { Hub, Query } from "./hub";
import { ensureDir, readKeys, saveKeys, socketPathOf } from "./keys";
import { samePeer } from "./peer";
import { scopeOf } from "./project";

type ServiceOptions = {
  port: number;
  dir: string;
  keysPath: string;
  idleMs?: number;
};

type Service = {
  close: () => Promise<void>;
  closed: Promise<void>;
  socketPath: string;
};

const IDLE_MS = 30 * 60 * 1000;
const SWEEP_MS = 30_000;
const READ_LIMIT = 65_536;
const MAX_WAIT_MS = 120_000;
const FRAME_SLACK = 16;

const upgradeOk = (
  request: IncomingMessage,
  port: number,
  sockets: number
): boolean =>
  request.headers.host === `127.0.0.1:${port}` &&
  isLoopbackOrigin(request.headers.origin ?? "") &&
  typeof request.headers["sec-websocket-key"] === "string" &&
  request.headers["sec-websocket-version"] === "13" &&
  sockets < MAX_TABS;

const attachTab = (hub: Hub, socket: Socket, origin: string): void => {
  const send = (message: unknown): void => {
    if (!socket.destroyed) {
      socket.write(textFrame(JSON.stringify(message)));
    }
  };

  const session = hub.open(origin, send);
  let buffer = Buffer.alloc(0);

  const fail = (): void => {
    if (!socket.destroyed) {
      socket.write(encode(CLOSE, Buffer.alloc(0)));
      socket.destroy();
    }
  };

  socket.on("data", (chunk: Buffer) => {
    buffer = Buffer.concat([buffer, chunk]);

    if (buffer.length > MAX_PAYLOAD + FRAME_SLACK) {
      fail();

      return;
    }

    const parsed = parseFrames(buffer);

    if (parsed.error !== null) {
      fail();

      return;
    }

    buffer = Buffer.from(parsed.rest);

    for (const frame of parsed.frames) {
      if (frame.opcode === CLOSE) {
        fail();

        return;
      }

      if (frame.opcode === PING) {
        socket.write(encode(PONG, frame.payload));
      } else if (
        frame.opcode !== TEXT ||
        !hub.message(session, parseJson(frame.payload.toString("utf-8")))
      ) {
        fail();

        return;
      }
    }
  });

  const closed = (): void => {
    hub.closed(session);
  };

  socket.on("close", closed);
  socket.on("error", closed);
};

const queryOf = (command: Record<string, unknown>): Query => {
  const project = scopeOf(command.project);

  return {
    origins: Array.isArray(command.origins)
      ? command.origins.filter(
          (value): value is string => typeof value === "string"
        )
      : [],
    ...(project === undefined ? {} : { project }),
    timeout:
      typeof command.timeout === "number"
        ? Math.min(Math.max(command.timeout, 0), MAX_WAIT_MS)
        : LIVE_WAIT_MS,
    ...(typeof command.tab === "string" ? { tab: command.tab } : {}),
    ...(typeof command.after === "number" ? { after: command.after } : {}),
  };
};

const listenTcp = async (server: Server, port: number): Promise<void> => {
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);

    server.listen(port, "127.0.0.1", () => {
      server.off("error", reject);
      resolve();
    });
  });
};

const listenPath = async (server: NetServer, path: string): Promise<void> => {
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);

    server.listen(path, () => {
      server.off("error", reject);
      resolve();
    });
  });
};

const closeServer = async (server: Server | NetServer): Promise<void> => {
  await new Promise<void>((resolve) => {
    server.close(() => {
      resolve();
    });
  });
};

const handshake = (key: string): string =>
  [
    "HTTP/1.1 101 Switching Protocols",
    "Upgrade: websocket",
    "Connection: Upgrade",
    `Sec-WebSocket-Accept: ${acceptOf(key)}`,
    "",
    "",
  ].join("\r\n");

const BAD_REQUEST = `${JSON.stringify({ ok: false, reason: "bad_request", tabs: [] })}\n`;

const isRelay = (line: string): boolean => {
  const command = parseJson(line);

  return (
    isRecord(command) &&
    command.cmd === "relay" &&
    typeof command.origin === "string" &&
    isLoopbackOrigin(command.origin)
  );
};

const openRelay = (
  hub: Hub,
  socket: Socket,
  first: string
): ((line: string) => void) => {
  const command = parseJson(first);
  const origin =
    isRecord(command) && typeof command.origin === "string"
      ? command.origin
      : "";
  const project =
    isRecord(command) &&
    typeof command.project === "string" &&
    command.project !== ""
      ? command.project
      : undefined;
  const sessions = new Map<string, ReturnType<Hub["relay"]>>();

  socket.on("close", () => {
    for (const session of sessions.values()) {
      hub.closed(session);
    }
  });

  return (line) => {
    const value = parseJson(line);

    if (
      !isRecord(value) ||
      typeof value.tabId !== "string" ||
      value.tabId.length > MAX_ID ||
      !isRecord(value.message)
    ) {
      return;
    }

    const { tabId } = value;
    let session = sessions.get(tabId);

    if (value.message.t === "gone") {
      if (session !== undefined) {
        hub.closed(session);
        sessions.delete(tabId);
      }

      return;
    }

    if (session === undefined) {
      if (sessions.size >= MAX_TABS) {
        return;
      }

      session = hub.relay(
        origin,
        (message) => {
          if (!socket.destroyed) {
            socket.write(`${JSON.stringify({ message, tabId })}\n`);
          }
        },
        project
      );

      sessions.set(tabId, session);
    }

    hub.message(session, { ...value.message, tabId });
  };
};

const startService = async (options: ServiceOptions): Promise<Service> => {
  const { dir, port } = options;
  const { createServer } = await import("node:http");

  ensureDir(dir);
  ensureDir(nodePath.dirname(options.keysPath));

  const { keysPath } = options;
  const keys = readKeys(keysPath);
  const hub = createHub(keys, () => {
    saveKeys(keysPath, keys);
  });
  const sockets = new Set<Socket>();
  const readers = new Set<Socket>();
  const socketPath = socketPathOf(dir);
  const life = { closing: null as Promise<void> | null, last: Date.now() };
  const ended: { finish: () => void } = { finish: NOTHING };
  const closed = new Promise<void>((resolve) => {
    ended.finish = resolve;
  });
  const http = createServer((_request, response) => {
    response.writeHead(404).end();
  });
  const servers: { reader: NetServer | null; sweep: NodeJS.Timeout | null } = {
    reader: null,
    sweep: null,
  };

  const close = async (): Promise<void> => {
    life.closing ??= (async () => {
      if (servers.sweep !== null) {
        clearInterval(servers.sweep);
      }

      hub.wake();

      for (const socket of [...sockets, ...readers]) {
        socket.destroy();
      }

      await Promise.all([
        closeServer(http),
        ...(servers.reader === null ? [] : [closeServer(servers.reader)]),
      ]);

      if (process.platform !== "win32") {
        rmSync(socketPath, { force: true });
      }

      ended.finish();
    })();

    await life.closing;
  };

  const upgrade = async (
    request: IncomingMessage,
    socket: Socket
  ): Promise<void> => {
    if (
      !upgradeOk(request, port, sockets.size) ||
      !(await samePeer(
        socket.remotePort,
        socket.remoteAddress,
        socket.localPort
      ))
    ) {
      socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");

      return;
    }

    socket.write(handshake(String(request.headers["sec-websocket-key"])));
    sockets.add(socket);

    socket.on("close", () => {
      sockets.delete(socket);
    });

    life.last = Date.now();
    attachTab(hub, socket, request.headers.origin ?? "");
  };

  http.on("upgrade", (request: IncomingMessage, socket: Socket) => {
    socket.on("error", () => {
      socket.destroy();
    });

    void upgrade(request, socket);
  });

  const answer = (socket: Socket, line: string): void => {
    life.last = Date.now();

    const command = parseJson(line);

    if (!isRecord(command) || typeof command.cmd !== "string") {
      socket.end(BAD_REQUEST);

      return;
    }

    if (command.cmd === "stop") {
      socket.end(`${JSON.stringify({ ok: true })}\n`);
      void close();

      return;
    }

    if (command.cmd === "pair") {
      const { origins, project } = queryOf(command);
      const home = Array.isArray(command.home)
        ? command.home.filter(
            (value): value is string => typeof value === "string"
          )
        : undefined;
      const invites = hub.invite(origins, {
        fallback: command.fallback === true,
        ...(home === undefined ? {} : { home }),
        ...(project === undefined ? {} : { project }),
      });

      socket.end(
        `${JSON.stringify({ invites, ok: true, paired: hub.paired(home ?? origins), protocol: SERVICE_PROTOCOL })}\n`
      );

      return;
    }

    void (async () => {
      const found = await hub.query(queryOf(command));

      life.last = Date.now();
      socket.end(`${JSON.stringify(found)}\n`);
    })();
  };

  const reader = createNetServer((socket) => {
    readers.add(socket);

    socket.on("close", () => {
      readers.delete(socket);
    });

    let text = "";
    let relay: ((line: string) => void) | null = null;
    let answered = false;

    socket.setEncoding("utf-8");

    socket.on("error", () => {
      socket.destroy();
    });

    socket.on("data", (chunk: string) => {
      if (answered) {
        return;
      }

      text += chunk;

      for (let end = text.indexOf("\n"); end !== -1; end = text.indexOf("\n")) {
        const line = text.slice(0, end);

        text = text.slice(end + 1);

        if (line.length > (relay === null ? READ_LIMIT : MAX_PAYLOAD)) {
          socket.destroy();

          return;
        }

        if (relay !== null) {
          life.last = Date.now();
          relay(line);
        } else if (isRelay(line)) {
          relay = openRelay(hub, socket, line);
          life.last = Date.now();
        } else {
          answered = true;
          answer(socket, line);

          return;
        }
      }

      if (text.length > (relay === null ? READ_LIMIT : MAX_PAYLOAD)) {
        socket.destroy();
      }
    });
  });

  servers.reader = reader;

  await listenTcp(http, port);

  if (process.platform !== "win32") {
    rmSync(socketPath, { force: true });
  }

  await listenPath(reader, socketPath).catch(async (error: unknown) => {
    await closeServer(http);
    throw error;
  });

  if (process.platform !== "win32") {
    chmodSync(socketPath, 0o600);
  }

  servers.sweep = setInterval(() => {
    const now = Date.now();

    hub.sweep(now);

    if (!hub.connected() && now - life.last > (options.idleMs ?? IDLE_MS)) {
      void close();
    }
  }, SWEEP_MS);

  servers.sweep.unref();

  return { close, closed, socketPath };
};

export { startService };
