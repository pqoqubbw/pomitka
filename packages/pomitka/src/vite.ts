import { connect } from "node:net";
import type { Socket } from "node:net";

import { ensureService, reachable } from "./cli/live/reader";

type Client = {
  socket?: unknown;
  send: (event: string, payload?: unknown) => void;
};

type RawSocket = { on: (event: "close", listener: () => void) => void };

type ViteServer = {
  ws: {
    on: {
      (
        event: "connection",
        listener: (
          socket: RawSocket,
          request: { headers: { origin?: string } }
        ) => void
      ): void;
      (event: string, listener: (data: unknown, client: Client) => void): void;
    };
    send: (event: string, payload?: unknown) => void;
  };
  httpServer: {
    once: (event: "listening", listener: () => void) => void;
  } | null;
  config: { server: { port?: number } };
  resolvedUrls?: { local: string[] } | null;
};

type Plugin = {
  name: string;
  apply: "serve";
  configureServer: (server: ViteServer) => void;
};

const LOOPBACK =
  /^https?:\/\/(?:localhost|[\w-]+(?:\.[\w-]+)*\.localhost|127(?:\.\d{1,3}){3}|\[::1\])(?::\d+)?$/u;
const RETRY_MS = 5000;

const NOTHING = (): void => undefined;
const MAX_TABS = 64;
const MAX_ID = 64;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const parseLine = (line: string): unknown => {
  try {
    const value: unknown = JSON.parse(line);

    return value;
  } catch {
    return null;
  }
};

const portOf = (origin: string): string => {
  try {
    const url = new URL(origin);

    if (url.port !== "") {
      return url.port;
    }

    return url.protocol === "https:" ? "443" : "80";
  } catch {
    return "";
  }
};

const pomitka = (): Plugin => ({
  apply: "serve",
  configureServer: (server) => {
    const origins = new WeakMap<object, string>();
    const tabsOf = new WeakMap<object, Set<string>>();
    const links = new Map<string, Socket>();
    let port = "";

    server.httpServer?.once("listening", () => {
      const local = server.resolvedUrls?.local[0];

      port =
        local === undefined
          ? String(server.config.server.port ?? "")
          : portOf(local);
    });

    const allowed = (origin: string | undefined): origin is string =>
      origin !== undefined &&
      LOOPBACK.test(origin) &&
      (port === "" || portOf(origin) === port);

    const deliver = (line: string): void => {
      const value = parseLine(line);

      if (isRecord(value) && typeof value.tabId === "string") {
        server.ws.send("pomitka:service", value);
      }
    };

    const relink: { fresh: (origin: string, socketPath: string) => void } = {
      fresh: NOTHING,
    };

    const link = (origin: string, socketPath: string): Socket => {
      const socket = connect(socketPath);
      let text = "";

      socket.setEncoding("utf-8");
      socket.write(`${JSON.stringify({ cmd: "relay", origin })}\n`);

      socket.on("data", (chunk: string) => {
        text += chunk;

        for (
          let end = text.indexOf("\n");
          end !== -1;
          end = text.indexOf("\n")
        ) {
          deliver(text.slice(0, end));
          text = text.slice(end + 1);
        }
      });

      const retry = (): void => {
        setTimeout(() => {
          void (async () => {
            if (links.has(origin)) {
              return;
            }

            if (await reachable(socketPath)) {
              relink.fresh(origin, socketPath);
            } else {
              retry();
            }
          })();
        }, RETRY_MS).unref();
      };

      const lost = (): void => {
        if (links.get(origin) === socket) {
          links.delete(origin);
          retry();
        }
      };

      socket.on("close", lost);
      socket.on("error", lost);

      return socket;
    };

    const fresh = (origin: string, socketPath: string): Socket => {
      const socket = link(origin, socketPath);

      links.set(origin, socket);

      server.ws.send("pomitka:service", {
        message: { t: "again" },
        tabId: "*",
      });

      return socket;
    };

    relink.fresh = (origin, socketPath) => {
      fresh(origin, socketPath);
    };

    const linkFor = async (origin: string): Promise<Socket | null> => {
      const current = links.get(origin);

      if (current !== undefined && !current.destroyed) {
        return current;
      }

      const socketPath = await ensureService(process.env);

      if (socketPath === "") {
        return null;
      }

      return links.get(origin) ?? fresh(origin, socketPath);
    };

    server.ws.on("connection", (socket, request) => {
      const { origin } = request.headers;

      if (origin !== undefined) {
        origins.set(socket, origin);
      }

      socket.on("close", () => {
        const tabs = tabsOf.get(socket);
        const owner = origins.get(socket);

        if (tabs === undefined || owner === undefined) {
          return;
        }

        for (const tabId of tabs) {
          links
            .get(owner)
            ?.write(`${JSON.stringify({ message: { t: "gone" }, tabId })}\n`);
        }
      });
    });

    server.ws.on("pomitka:hello", (_data, client) => {
      if (isRecord(client.socket) && allowed(origins.get(client.socket))) {
        client.send("pomitka:ready", {});
      }
    });

    server.ws.on("pomitka:tab", (data, client) => {
      const raw = client.socket;
      const origin = isRecord(raw) ? origins.get(raw) : undefined;

      if (
        !isRecord(raw) ||
        !allowed(origin) ||
        !isRecord(data) ||
        typeof data.tabId !== "string" ||
        data.tabId.length > MAX_ID ||
        !isRecord(data.message)
      ) {
        return;
      }

      const tabs = tabsOf.get(raw) ?? new Set<string>();

      if (!tabs.has(data.tabId) && tabs.size >= MAX_TABS) {
        return;
      }

      tabs.add(data.tabId);
      tabsOf.set(raw, tabs);

      const line = `${JSON.stringify({ message: data.message, tabId: data.tabId })}\n`;

      void (async () => {
        const socket = await linkFor(origin);

        socket?.write(line);
      })();
    });
  },
  name: "pomitka",
});

export type { Plugin as PomitkaVitePlugin };
export { pomitka };
