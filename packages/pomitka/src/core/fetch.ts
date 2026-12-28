import { NATIVE_PROMISE } from "./native";

type Bytes = Uint8Array<ArrayBuffer>;

type Answer = {
  bytes: () => Promise<Bytes>;
  headers: Headers;
  ok: boolean;
  redirected: boolean;
};

type Parcel = {
  body: ArrayBuffer;
  headers: [string, string][];
  ok: boolean;
  redirected: boolean;
};

type ReadBytes = (this: Response) => Promise<ArrayBuffer>;

type Courier = {
  asked: Map<number, (parcel: Parcel | null) => void>;
  at: string;
  worker: Worker;
};

const NATIVE_CODE = /\{\s*\[native code\]\s*\}\s*$/u;

const isNative = (value: unknown): boolean =>
  typeof value === "function" &&
  NATIVE_CODE.test(Function.prototype.toString.call(value));

const isReader = (value: unknown): value is ReadBytes => isNative(value);

const READER: unknown =
  typeof Response === "function"
    ? Object.getOwnPropertyDescriptor(Response.prototype, "arrayBuffer")?.value
    : null;

const NATIVE_FETCH: typeof fetch | null =
  typeof fetch === "function" && isNative(fetch) ? fetch : null;

const NATIVE_BYTES: ReadBytes | null = isReader(READER) ? READER : null;

const NATIVE_WORKER: typeof Worker | null =
  typeof Worker === "function" && isNative(Worker) ? Worker : null;

const SOURCE =
  "onmessage=async({data:[id,url,init]})=>{try{const r=await fetch(url,init),body=await r.arrayBuffer();postMessage([id,{body,headers:[...r.headers],ok:r.ok,redirected:r.redirected}],[body])}catch{postMessage([id,null])}}";

const IDLE_MS = 5000;

const ANSWER_MS = 15_000;

const STATE: { blocked: boolean; courier: Courier | null; sent: number } = {
  blocked: false,
  courier: null,
  sent: 0,
};

const dismiss = (courier: Courier): void => {
  courier.worker.terminate();
  URL.revokeObjectURL(courier.at);

  if (STATE.courier === courier) {
    STATE.courier = null;
  }

  for (const answer of courier.asked.values()) {
    answer(null);
  }

  courier.asked.clear();
};

const rest = (courier: Courier): void => {
  const { sent } = STATE;

  setTimeout(() => {
    if (STATE.sent === sent && courier.asked.size === 0) {
      dismiss(courier);
    }
  }, IDLE_MS);
};

const workerAt = (Hire: typeof Worker, at: string): Worker => {
  try {
    return new Hire(at);
  } catch (error) {
    URL.revokeObjectURL(at);

    throw error;
  }
};

const hired = (Hire: typeof Worker): Courier => {
  const at = URL.createObjectURL(
    new Blob([SOURCE], { type: "text/javascript" })
  );
  const courier: Courier = {
    asked: new Map(),
    at,
    worker: workerAt(Hire, at),
  };

  courier.worker.addEventListener(
    "message",
    ({ data: [id, parcel] }: MessageEvent<[number, Parcel | null]>) => {
      const answer = courier.asked.get(id);

      courier.asked.delete(id);
      answer?.(parcel);

      if (courier.asked.size === 0) {
        rest(courier);
      }
    }
  );

  courier.worker.addEventListener("error", (event) => {
    event.preventDefault();
    STATE.blocked = true;
    dismiss(courier);
  });

  return courier;
};

const courierOf = (): Courier | null => {
  if (NATIVE_WORKER === null || STATE.blocked) {
    return null;
  }

  try {
    STATE.courier ??= hired(NATIVE_WORKER);
  } catch {
    STATE.blocked = true;
  }

  return STATE.courier;
};

const fetchedBeside = async (
  url: string,
  init: RequestInit
): Promise<Answer | null> => {
  const courier = courierOf();

  if (courier === null) {
    return null;
  }

  STATE.sent += 1;

  const id = STATE.sent;
  const parcel = await new NATIVE_PROMISE<Parcel | null>((resolve) => {
    courier.asked.set(id, resolve);
    courier.worker.postMessage([id, url, init], []);

    setTimeout(() => {
      if (courier.asked.delete(id)) {
        resolve(null);
        rest(courier);
      }
    }, ANSWER_MS);
  });

  return parcel === null
    ? null
    : {
        bytes: async () =>
          await NATIVE_PROMISE.resolve(new Uint8Array(parcel.body)),
        headers: new Headers(parcel.headers),
        ok: parcel.ok,
        redirected: parcel.redirected,
      };
};

const askFor = async (
  url: string,
  init: RequestInit,
  signal: AbortSignal | null = null
): Promise<Answer | null> => {
  if (NATIVE_FETCH === null || NATIVE_BYTES === null) {
    return await fetchedBeside(url, init);
  }

  const response = await NATIVE_FETCH.call(globalThis, url, {
    ...init,
    signal,
  });

  return {
    bytes: async () => new Uint8Array(await NATIVE_BYTES.call(response)),
    headers: response.headers,
    ok: response.ok,
    redirected: response.redirected,
  };
};

export type { Answer };
export { askFor };
