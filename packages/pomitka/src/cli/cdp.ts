type Params = Record<string, unknown>;

type Pending = {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
};

type Handler = (params: unknown, sessionId: string | undefined) => void;

type CdpClient = {
  send: (
    method: string,
    params?: Params,
    sessionId?: string
  ) => Promise<unknown>;
  on: (method: string, handler: Handler) => () => void;
  close: () => void;
};

const OPEN_TIMEOUT_MS = 10_000;
const CALL_TIMEOUT_MS = 30_000;
const LONG_CALL_TIMEOUT_MS = 60_000;
const OPEN_STATE = 1;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const textOfData = (data: unknown): string => {
  if (typeof data === "string") {
    return data;
  }

  return data instanceof ArrayBuffer ? new TextDecoder().decode(data) : "";
};

type Socket = {
  readonly readyState: number;
  send: (data: string) => void;
  close: () => void;
  addEventListener: (
    type: "message" | "close" | "open" | "error",
    listener: (event: { data: unknown }) => void,
    options?: { once?: boolean }
  ) => void;
};

type ClientOptions = { timeoutMs?: number; longTimeoutMs?: number };

const createClient = (
  socket: Socket,
  options: ClientOptions = {}
): CdpClient => {
  const pending = new Map<number, Pending>();
  const handlers = new Map<string, Set<Handler>>();
  const timeoutMs = options.timeoutMs ?? CALL_TIMEOUT_MS;
  const longTimeoutMs = options.longTimeoutMs ?? LONG_CALL_TIMEOUT_MS;
  let nextId = 0;

  const failAll = (message: string): void => {
    for (const entry of pending.values()) {
      entry.reject(new Error(message));
    }

    pending.clear();
  };

  socket.addEventListener("message", (event) => {
    const message: unknown = JSON.parse(textOfData(event.data));

    if (!isRecord(message)) {
      return;
    }

    const { error, id, method, params, result, sessionId } = message;

    if (typeof id === "number") {
      const entry = pending.get(id);

      pending.delete(id);

      if (isRecord(error)) {
        entry?.reject(new Error(String(error.message)));
      } else {
        entry?.resolve(result);
      }

      return;
    }

    if (typeof method === "string") {
      for (const handler of handlers.get(method) ?? []) {
        handler(params, typeof sessionId === "string" ? sessionId : undefined);
      }
    }
  });

  socket.addEventListener("close", () => {
    failAll("the browser connection closed");
  });

  const send: CdpClient["send"] = async (method, params, sessionId) => {
    if (socket.readyState !== OPEN_STATE) {
      throw new Error("the browser connection closed");
    }

    nextId += 1;

    const id = nextId;
    const limit = params?.awaitPromise === true ? longTimeoutMs : timeoutMs;
    const body = JSON.stringify({
      id,
      method,
      params: params ?? {},
      ...(sessionId === undefined ? {} : { sessionId }),
    });

    return await new Promise<unknown>((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`${method} timed out after ${limit / 1000} s`));
      }, limit);

      pending.set(id, {
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
        resolve: (value) => {
          clearTimeout(timer);
          resolve(value);
        },
      });

      try {
        socket.send(body);
      } catch (error) {
        clearTimeout(timer);
        pending.delete(id);
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
  };

  const on: CdpClient["on"] = (method, handler) => {
    const set = handlers.get(method) ?? new Set<Handler>();

    set.add(handler);
    handlers.set(method, set);

    return () => {
      set.delete(handler);
    };
  };

  const close = (): void => {
    failAll("the browser connection closed");
    socket.close();
  };

  return { close, on, send };
};

const connect = async (url: string): Promise<CdpClient> => {
  const socket = new WebSocket(url);

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("timed out connecting to the browser"));
    }, OPEN_TIMEOUT_MS);

    socket.addEventListener(
      "open",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );

    socket.addEventListener(
      "error",
      () => {
        clearTimeout(timer);
        reject(new Error("could not connect to the browser"));
      },
      { once: true }
    );
  });

  return createClient(socket);
};

export type { CdpClient, Params, Socket };
export { connect, createClient, isRecord };
