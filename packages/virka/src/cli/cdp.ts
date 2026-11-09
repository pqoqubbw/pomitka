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

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const textOfData = (data: unknown): string => {
  if (typeof data === "string") {
    return data;
  }

  return data instanceof ArrayBuffer ? new TextDecoder().decode(data) : "";
};

const connect = async (url: string): Promise<CdpClient> => {
  const socket = new WebSocket(url);
  const pending = new Map<number, Pending>();
  const handlers = new Map<string, Set<Handler>>();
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

  const send: CdpClient["send"] = async (method, params, sessionId) => {
    nextId += 1;

    const id = nextId;
    const body = JSON.stringify({
      id,
      method,
      params: params ?? {},
      ...(sessionId === undefined ? {} : { sessionId }),
    });

    return await new Promise<unknown>((resolve, reject) => {
      pending.set(id, { reject, resolve });
      socket.send(body);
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

export type { CdpClient, Params };
export { connect, isRecord };
