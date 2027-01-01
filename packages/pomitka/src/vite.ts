import { connect } from "node:net";
import type { Socket } from "node:net";

import { samePeer } from "./cli/live/peer";
import { projectOf } from "./cli/live/project";
import { ensureService, reachable } from "./cli/live/reader";
import { PROJECT_PATH, projectOfRoot } from "./cli/project";
import type { Project } from "./cli/project";
import { NOTHING, isRecord, parseJson } from "./cli/util";
import { hasPrefix } from "./core/native";
import { isLoopbackOrigin, MAX_ID, MAX_LINE, MAX_TABS } from "./live/wire";

type Client = {
  socket?: unknown;
  send: (event: string, payload?: unknown) => void;
};

type RawSocket = { on: (event: "close", listener: () => void) => void };

type Asked = {
  url?: string;
  method?: string;
  headers: { origin?: string; "sec-fetch-site"?: string };
  socket: { remoteAddress?: string; remotePort?: number; localPort?: number };
};

type Answer = {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  removeHeader: (name: string) => void;
  end: (body?: string) => void;
};

type ViteServer = {
  ws: {
    on: {
      (
        event: "connection",
        listener: (
          socket: RawSocket,
          request: {
            headers: { origin?: string };
            socket?: {
              remoteAddress?: string;
              remotePort?: number;
              localPort?: number;
            };
          }
        ) => void
      ): void;
      (event: string, listener: (data: unknown, client: Client) => void): void;
    };
    send: (event: string, payload?: unknown) => void;
  };
  httpServer: {
    once: (event: "listening", listener: () => void) => void;
  } | null;
  config: { root?: string; server: { port?: number } };
  middlewares: {
    use: (
      handler: (request: Asked, response: Answer, next: () => void) => void
    ) => void;
  };
  resolvedUrls?: { local: string[] } | null;
};

type Plugin = {
  name: string;
  apply: "serve";
  configureServer: (server: ViteServer) => void;
};

const RETRY_MS = 5000;
const PROJECT_TTL_MS = 1000;
const CORS_HEADERS = [
  "access-control-allow-origin",
  "access-control-allow-credentials",
  "access-control-expose-headers",
];
const START_BACKOFF_MS = 30_000;
const LOOPBACK_ADDRESS = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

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
    const vetted = new WeakMap<object, Promise<boolean>>();
    const tabsOf = new WeakMap<object, Set<string>>();
    const links = new Map<string, Socket>();
    const scope = projectOf(server.config.root ?? process.cwd());
    let port = "";
    const root = server.config.root ?? process.cwd();
    const known: { at: number; project: Project | null } = {
      at: 0,
      project: null,
    };

    const projectNow = (): Project | null => {
      if (Date.now() - known.at > PROJECT_TTL_MS) {
        known.project = projectOfRoot(root, process.env);
        known.at = Date.now();
      }

      return known.project;
    };

    server.middlewares.use((request, response, next) => {
      if (
        request.method !== "GET" ||
        (request.url ?? "").split("?")[0] !== PROJECT_PATH
      ) {
        next();

        return;
      }

      void (async () => {
        const { localPort, remoteAddress, remotePort } = request.socket;
        const site = request.headers["sec-fetch-site"];
        const own =
          request.headers.origin === undefined &&
          (site === undefined || site === "none") &&
          LOOPBACK_ADDRESS.has(remoteAddress ?? "") &&
          (await samePeer(remotePort, remoteAddress, localPort));
        const project = own ? projectNow() : null;

        for (const name of CORS_HEADERS) {
          response.removeHeader(name);
        }

        response.setHeader("cache-control", "no-store");

        if (project === null) {
          response.statusCode = 404;
          response.end();

          return;
        }

        response.setHeader("content-type", "application/json");
        response.end(JSON.stringify(project));
      })();
    });

    server.httpServer?.once("listening", () => {
      const local = server.resolvedUrls?.local[0];

      port =
        local === undefined
          ? String(server.config.server.port ?? "")
          : portOf(local);
    });

    const allowed = (origin: string | undefined): origin is string =>
      origin !== undefined &&
      isLoopbackOrigin(origin) &&
      (port === "" || portOf(origin) === port);

    const owners = new Map<string, { raw: object; client: Client }>();

    const sendTo = (origin: string, tabId: string, value: unknown): void => {
      if (tabId === "*") {
        const clients = new Set(
          [...owners.entries()]
            .filter(([slot]) => hasPrefix(slot, `${origin} `))
            .map(([, owner]) => owner.client)
        );

        for (const client of clients) {
          client.send("pomitka:service", value);
        }

        return;
      }

      owners.get(`${origin} ${tabId}`)?.client.send("pomitka:service", value);
    };

    const deliver = (origin: string, line: string): void => {
      const value = parseJson(line);

      if (isRecord(value) && typeof value.tabId === "string") {
        sendTo(origin, value.tabId, value);
      }
    };

    const relink: { fresh: (origin: string, socketPath: string) => void } = {
      fresh: NOTHING,
    };

    const link = (origin: string, socketPath: string): Socket => {
      const socket = connect(socketPath);
      let text = "";

      socket.setEncoding("utf-8");

      socket.write(
        `${JSON.stringify({ cmd: "relay", origin, project: scope })}\n`
      );

      socket.on("data", (chunk: string) => {
        text += chunk;

        for (
          let end = text.indexOf("\n");
          end !== -1;
          end = text.indexOf("\n")
        ) {
          deliver(origin, text.slice(0, end));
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

      sendTo(origin, "*", { message: { t: "again" }, tabId: "*" });

      return socket;
    };

    relink.fresh = (origin, socketPath) => {
      fresh(origin, socketPath);
    };

    const start: { pending: Promise<string> | null; after: number } = {
      after: 0,
      pending: null,
    };

    const linkFor = async (origin: string): Promise<Socket | null> => {
      const current = links.get(origin);

      if (current !== undefined && !current.destroyed) {
        return current;
      }

      if (Date.now() < start.after) {
        return null;
      }

      start.pending ??= ensureService(process.env);

      const socketPath = await start.pending;

      start.pending = null;

      if (socketPath === "") {
        start.after = Date.now() + START_BACKOFF_MS;

        return null;
      }

      return links.get(origin) ?? fresh(origin, socketPath);
    };

    server.ws.on("connection", (socket, request) => {
      const { origin } = request.headers;
      const address = request.socket?.remoteAddress ?? "";

      if (origin !== undefined) {
        origins.set(socket, origin);
      }

      vetted.set(
        socket,
        LOOPBACK_ADDRESS.has(address)
          ? samePeer(
              request.socket?.remotePort,
              request.socket?.remoteAddress,
              request.socket?.localPort
            )
          : Promise.resolve(false)
      );

      socket.on("close", () => {
        const tabs = tabsOf.get(socket);
        const owner = origins.get(socket);

        if (tabs === undefined || owner === undefined) {
          return;
        }

        for (const tabId of tabs) {
          owners.delete(`${owner} ${tabId}`);

          links
            .get(owner)
            ?.write(`${JSON.stringify({ message: { t: "gone" }, tabId })}\n`);
        }
      });
    });

    const trusted = async (raw: unknown): Promise<boolean> =>
      isRecord(raw) &&
      allowed(origins.get(raw)) &&
      (await (vetted.get(raw) ?? Promise.resolve(false)));

    server.ws.on("pomitka:hello", (_data, client) => {
      void (async () => {
        if (await trusted(client.socket)) {
          client.send("pomitka:ready", {});
        }
      })();
    });

    server.ws.on("pomitka:tab", (data, client) => {
      void (async () => {
        const raw = client.socket;

        if (
          !isRecord(raw) ||
          !(await trusted(raw)) ||
          !isRecord(data) ||
          typeof data.tabId !== "string" ||
          data.tabId.length > MAX_ID ||
          data.tabId === "*" ||
          !isRecord(data.message)
        ) {
          return;
        }

        const origin = origins.get(raw) ?? "";
        const slot = `${origin} ${data.tabId}`;
        const owner = owners.get(slot);

        if (owner !== undefined && owner.raw !== raw) {
          return;
        }

        const tabs = tabsOf.get(raw) ?? new Set<string>();

        if (!tabs.has(data.tabId) && tabs.size >= MAX_TABS) {
          return;
        }

        tabs.add(data.tabId);
        tabsOf.set(raw, tabs);
        owners.set(slot, { client, raw });

        const line = JSON.stringify({
          message: data.message,
          tabId: data.tabId,
        });

        if (line.length > MAX_LINE) {
          return;
        }

        const socket = await linkFor(origin);

        socket?.write(`${line}\n`);
      })();
    });
  },
  name: "pomitka",
});

export type { Plugin as PomitkaVitePlugin };
export { pomitka };
