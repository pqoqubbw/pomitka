import { DOC } from "../core/doc";
import { hasPrefix } from "../core/native";
import type { Instance } from "../instance";
import { countsOf } from "../report/json";
import { createMemory } from "./gone";
import { hotChannel } from "./hot";
import type { Hot } from "./hot";
import { redact } from "./redact";
import {
  HEADLESS,
  LIVE_PORT,
  PROTOCOL,
  isTabId,
  isLoopbackHost,
  withoutPairing,
} from "./wire";

type BridgeOptions = { port?: number };

type Pairing = { kid: string; key: string };

type Link = { pairing: Pairing | null; nonce: string; authed: boolean };

const STORE_KEY = "pomitka:live";
const STALE_KEY = "pomitka:live-stale";
const HINT_KEY = "pomitka:live-hint";
const POLICY_KEY = "pomitka:live-policy";
const HOST_KEY = "pomitka:live-host";
const PAIR_PARAM = "pomitka-pair";
const PAIR_LINK = /^(?<kid>[\da-f]{16})\.(?<key>[\da-f]{64})$/u;
const TAB_KEY = "pomitka:tab";
const MISS_KEY = "pomitka:live-miss";
const MISS_MS = 30_000;
const HOT_WAIT_MS = 1500;
const AWAY_STEPS_S = [3, 6, 10, 15, 20, 25, 30, 40, 50, 60, 75, 90, 105, 120];
const NONCE_BYTES = 16;
const HEX = 16;
const PAD = 2;
const MAX_SENT = 5000;
const STATE_BYTES = 1_500_000;
const UTF8_MAX = 3;

const randomHex = (bytes: number): string =>
  [...crypto.getRandomValues(new Uint8Array(bytes))]
    .map((byte) => byte.toString(HEX).padStart(PAD, "0"))
    .join("");

const bytesOf = (hex: string): Uint8Array<ArrayBuffer> => {
  const bytes = new Uint8Array(hex.length / PAD);

  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(
      hex.slice(index * PAD, index * PAD + PAD),
      HEX
    );
  }

  return bytes;
};

const hmac = async (key: string, message: string): Promise<string> => {
  const imported = await crypto.subtle.importKey(
    "raw",
    bytesOf(key),
    { hash: "SHA-256", name: "HMAC" },
    false,
    ["sign"]
  );
  const signed = await crypto.subtle.sign(
    "HMAC",
    imported,
    new TextEncoder().encode(message)
  );

  return [...new Uint8Array(signed)]
    .map((byte) => byte.toString(HEX).padStart(PAD, "0"))
    .join("");
};

const read = (storage: Storage, key: string): string | null => {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
};

const write = (
  storage: Storage,
  key: string,
  value: string | null
): boolean => {
  try {
    if (value === null) {
      storage.removeItem(key);
    } else {
      storage.setItem(key, value);
    }

    return true;
  } catch {
    return false;
  }
};

const pairingOf = (): Pairing | null => {
  const raw = read(localStorage, STORE_KEY);

  if (raw === null) {
    return null;
  }

  try {
    const value: unknown = JSON.parse(raw);

    return typeof value === "object" &&
      value !== null &&
      "kid" in value &&
      "key" in value &&
      typeof value.kid === "string" &&
      typeof value.key === "string"
      ? { key: value.key, kid: value.kid }
      : null;
  } catch {
    return null;
  }
};

const takePairing = (): void => {
  const parts = location.hash.slice(1).split("&");
  const found = parts.find((part) => hasPrefix(part, `${PAIR_PARAM}=`));

  if (found === undefined) {
    return;
  }

  const rest = parts.filter((part) => part !== found).join("&");

  try {
    history.replaceState(
      history.state,
      "",
      `${location.pathname}${location.search}${rest === "" ? "" : `#${rest}`}`
    );
  } catch {
    location.hash = rest;
  }

  const groups = PAIR_LINK.exec(found.slice(PAIR_PARAM.length + 1))?.groups;

  if (
    groups?.kid === undefined ||
    groups.key === undefined ||
    (pairingOf() !== null && read(localStorage, STALE_KEY) === null)
  ) {
    return;
  }

  write(
    localStorage,
    STORE_KEY,
    JSON.stringify({ key: groups.key, kid: groups.kid })
  );

  write(localStorage, STALE_KEY, null);
};

const tabIdOf = (): string => {
  const known = read(sessionStorage, TAB_KEY);

  if (known !== null && isTabId(known)) {
    return known;
  }

  const fresh = randomHex(NONCE_BYTES);

  write(sessionStorage, TAB_KEY, fresh);

  return fresh;
};

const NOTHING = (): void => undefined;

const rankOf = (tier: string): number => {
  if (tier === "certain") {
    return 0;
  }

  return tier === "review" ? 1 : 2;
};

const sizeOf = (value: unknown): number =>
  new TextEncoder().encode(JSON.stringify(value)).length;

const fitted = <T extends { tier: string }>(issues: T[]): T[] => {
  if (
    issues.length <= MAX_SENT &&
    JSON.stringify(issues).length * UTF8_MAX <= STATE_BYTES
  ) {
    return issues;
  }

  const order = issues
    .map((issue, index) => ({ index, issue }))
    .toSorted(
      (a, b) => rankOf(a.issue.tier) - rankOf(b.issue.tier) || a.index - b.index
    );
  const kept = new Set<number>();
  let used = 0;

  for (const { index, issue } of order) {
    const size = sizeOf(issue) + 1;

    if (kept.size >= MAX_SENT || used + size > STATE_BYTES) {
      break;
    }

    kept.add(index);
    used += size;
  }

  return issues.filter((_, index) => kept.has(index));
};

type Message = Record<string, unknown> & { t: string };

const isMessage = (value: unknown): value is Message =>
  typeof value === "object" &&
  value !== null &&
  "t" in value &&
  typeof value.t === "string";

const messageOf = (data: unknown): Message | null => {
  if (typeof data !== "string") {
    return null;
  }

  try {
    const value: unknown = JSON.parse(data);

    return isMessage(value) ? value : null;
  } catch {
    return null;
  }
};

const focusOf = (): { focused: boolean; visible: boolean; url: string } => ({
  focused: DOC.hasFocus(document),
  url: withoutPairing(location.href),
  visible: DOC.visibilityState(document) === "visible",
});

const missedRecently = (): boolean => {
  const at = Number(read(sessionStorage, MISS_KEY) ?? "0");

  return Date.now() - at < MISS_MS;
};

const pathOf = (path: string): { path?: string } =>
  redact(path) === path ? { path } : {};

const socketTo = (url: string): WebSocket | null => {
  try {
    return new WebSocket(url);
  } catch {
    return null;
  }
};

const once = (key: string, say: () => void): void => {
  if (read(sessionStorage, key) === null) {
    write(sessionStorage, key, "1");
    say();
  }
};

const connectBridge = (
  instance: Instance,
  options: BridgeOptions = {}
): (() => void) => {
  if (Reflect.get(globalThis, Symbol.for(HEADLESS)) === true) {
    return NOTHING;
  }

  if (!isLoopbackHost(location.hostname)) {
    once(HOST_KEY, () => {
      console.info(
        `pomitka: coding agents can read this tab only on localhost, 127.0.0.1 or a name under .localhost. open it at ${location.protocol}//localhost${location.port === "" ? "" : `:${location.port}`} to connect it.`
      );
    });

    return NOTHING;
  }

  if (
    !globalThis.isSecureContext ||
    crypto.subtle === undefined ||
    typeof WebSocket === "undefined"
  ) {
    return NOTHING;
  }

  takePairing();

  const port = options.port ?? LIVE_PORT;
  const target = `ws://127.0.0.1:${port}`;
  const tabId = tabIdOf();
  const loadId = randomHex(NONCE_BYTES);
  const state: {
    socket: WebSocket | null;
    ready: boolean;
    stopped: boolean;
    refused: boolean;
    settledSeq: number;
    tried: boolean;
    mode: "ws" | "hot" | "probing";
  } = {
    mode: "ws",
    ready: false,
    refused: false,
    settledSeq: -1,
    socket: null,
    stopped: false,
    tried: false,
  };

  const away: { timers: ReturnType<typeof setTimeout>[] } = { timers: [] };

  const stayHome = (): void => {
    for (const timer of away.timers) {
      clearTimeout(timer);
    }

    away.timers = [];
  };

  const hot: Hot | null = hotChannel();

  const goAway = (): void => {
    away.timers = AWAY_STEPS_S.map((seconds) =>
      setTimeout(() => {
        connect(true);
      }, seconds * 1000)
    );
  };

  const send = (message: unknown): void => {
    if (!state.ready) {
      return;
    }

    if (state.mode === "hot") {
      hot?.send("pomitka:tab", { message, tabId });
    } else if (state.socket?.readyState === WebSocket.OPEN) {
      state.socket.send(JSON.stringify(message));
    }
  };

  const memory = createMemory();
  const memo: { answers: string; ids: Set<string> } = {
    answers: "",
    ids: new Set(),
  };

  const answersOf = (): string => JSON.stringify(instance.answers());

  const sendState = (): void => {
    if (state.settledSeq >= 0 && state.ready) {
      memo.answers = answersOf();

      const list = instance
        .issues()
        .filter(
          (issue) =>
            issue.el.isConnected && instance.ruleOf(issue.rule) !== undefined
        );
      const json = instance.json(list);
      const aligned = json.length === list.length;
      const keys = aligned
        ? memory.keysOf(
            list.map((issue) => ({
              el: issue.el,
              slot: `${issue.rule}|${issue.data?.attribute ?? ""}`,
            }))
          )
        : [];
      const issues = fitted(
        json.map((issue, index) => ({ ...issue, key: keys[index] }))
      );

      memo.ids = new Set(json.map((issue) => issue.id));

      send({
        counts: countsOf(json),
        issues,
        ...(aligned ? { left: memory.look() } : {}),
        level: instance.level(),
        protocol: PROTOCOL,
        seq: state.settledSeq,
        settled: true,
        t: "state",
        total: json.length,
        url: withoutPairing(location.href),
      });
    }
  };

  const sendAnswers = (): void => {
    memo.answers = answersOf();

    const list = instance
      .issues()
      .filter(
        (issue) =>
          issue.el.isConnected && instance.ruleOf(issue.rule) !== undefined
      );

    send({
      answers: instance
        .answers()
        .filter((entry) => memo.ids.has(entry.id))
        .slice(0, MAX_SENT),
      counts: countsOf(instance.json(list)),
      seq: state.settledSeq,
      t: "answers",
    });
  };

  const sendFocus = (): void => {
    send({ t: "focus", ...focusOf() });
  };

  const refuse = (socket: WebSocket, warning: string): void => {
    state.refused = true;
    console.warn(warning);
    socket.close();
  };

  const authFrame = async (
    pairing: Pairing,
    serviceNonce: string,
    nonce: string
  ): Promise<string> =>
    JSON.stringify({
      loadId,
      mac: await hmac(pairing.key, `tab|${serviceNonce}|${nonce}`),
      t: "auth",
      tabId,
      ...focusOf(),
    });

  const onProof = async (
    socket: WebSocket,
    message: Message,
    link: Link
  ): Promise<void> => {
    if (link.pairing === null || typeof message.nonce !== "string") {
      socket.close();

      return;
    }

    const expected = await hmac(
      link.pairing.key,
      `svc|${link.nonce}|${message.nonce}|${location.origin}`
    );

    if (message.mac !== expected) {
      refuse(
        socket,
        `pomitka: another program answers on port ${port}, so pomitka sent it nothing.`
      );

      return;
    }

    socket.send(await authFrame(link.pairing, message.nonce, link.nonce));
    link.authed = true;
  };

  const onMessage = async (
    socket: WebSocket,
    message: Message,
    link: Link
  ): Promise<void> => {
    if (message.t === "proof") {
      await onProof(socket, message, link);
    } else if (message.t === "unpaired") {
      state.refused = true;
      socket.close();

      if (read(sessionStorage, HINT_KEY) === null) {
        write(sessionStorage, HINT_KEY, "1");

        console.info(
          "pomitka: to let coding agents read this tab, run pomitka now and open the link it prints."
        );
      }
    } else if (message.t === "unknown") {
      write(localStorage, STALE_KEY, "1");

      refuse(
        socket,
        "pomitka: the live service doesn't know this tab's key. run pomitka now and open the link it prints to connect it again."
      );
    } else if (message.t === "ready") {
      if (!link.authed) {
        socket.close();

        return;
      }

      state.ready = true;
      stayHome();
      sendFocus();
      sendState();
    } else if (message.t === "refresh") {
      sendState();
    }
  };

  const connect = (force = false): void => {
    if (
      state.mode !== "ws" ||
      state.stopped ||
      state.refused ||
      state.socket !== null ||
      (state.settledSeq < 0 && pairingOf() === null) ||
      (!force && missedRecently())
    ) {
      return;
    }

    const socket = socketTo(`${target}/`);

    if (socket === null) {
      write(sessionStorage, MISS_KEY, String(Date.now()));

      return;
    }

    const link: Link = {
      authed: false,
      nonce: randomHex(NONCE_BYTES),
      pairing: pairingOf(),
    };
    let opened = false;

    state.socket = socket;

    socket.addEventListener("open", () => {
      opened = true;

      socket.send(
        JSON.stringify({
          nonce: link.nonce,
          t: "hello",
          v: 1,
          ...(link.pairing === null
            ? pathOf(location.pathname)
            : { kid: link.pairing.kid }),
        })
      );
    });

    socket.addEventListener("message", (event: MessageEvent<unknown>) => {
      const message = messageOf(event.data);

      if (message === null) {
        socket.close();

        return;
      }

      onMessage(socket, message, link).catch(() => {
        socket.close();
      });
    });

    socket.addEventListener("close", () => {
      if (!opened) {
        write(sessionStorage, MISS_KEY, String(Date.now()));
      }

      state.socket = null;
      state.ready = false;

      if (
        !state.stopped &&
        !state.refused &&
        away.timers.length === 0 &&
        pairingOf() !== null &&
        DOC.visibilityState(document) === "visible"
      ) {
        goAway();
      }
    });
  };

  const hotAuth = (channel: Hot): void => {
    channel.send("pomitka:tab", {
      message: { loadId, t: "auth", tabId, ...focusOf() },
      tabId,
    });
  };

  const onService = (channel: Hot, data: unknown): void => {
    if (
      state.mode !== "hot" ||
      typeof data !== "object" ||
      data === null ||
      !("tabId" in data) ||
      !("message" in data) ||
      (data.tabId !== tabId && data.tabId !== "*")
    ) {
      return;
    }

    const message = isMessage(data.message) ? data.message : null;

    if (message?.t === "ready") {
      state.ready = true;
      sendFocus();
      sendState();
    } else if (message?.t === "refresh") {
      sendState();
    } else if (message?.t === "again") {
      state.ready = false;
      hotAuth(channel);
    }
  };

  const startHot = (channel: Hot): void => {
    state.mode = "probing";

    channel.on("pomitka:ready", () => {
      if (state.mode === "probing" && !state.stopped) {
        state.mode = "hot";
        hotAuth(channel);
      }
    });

    channel.on("pomitka:service", (data) => {
      onService(channel, data);
    });

    channel.send("pomitka:hello", {});

    setTimeout(() => {
      if (state.mode === "probing") {
        state.mode = "ws";

        if ((state.settledSeq >= 0 || pairingOf() !== null) && !state.tried) {
          state.tried = true;
          connect();
        }
      }
    }, HOT_WAIT_MS);
  };

  const onFocus = (): void => {
    if (DOC.visibilityState(document) === "visible" && DOC.hasFocus(document)) {
      stayHome();
    }

    if (state.socket === null) {
      connect();
    } else {
      sendFocus();
    }
  };

  const onBlur = (): void => {
    sendFocus();
    stayHome();

    if (state.socket !== null || pairingOf() === null) {
      return;
    }

    goAway();
  };

  const onLeave = (): void => {
    send({ t: "leaving" });
  };

  const onPolicy = (event: Event): void => {
    if (
      "blockedURI" in event &&
      typeof event.blockedURI === "string" &&
      hasPrefix(event.blockedURI, target)
    ) {
      once(POLICY_KEY, () => {
        console.warn(
          `pomitka: this page's content security policy blocks ${target}, so coding agents can't read this tab. add it to connect-src while you develop, or in a vite app use pomitka() from pomitka/vite.`
        );
      });
    }
  };

  const onHash = (): void => {
    takePairing();

    if (pairingOf() !== null && state.socket === null) {
      state.refused = false;
      connect(true);
    }
  };

  const listeners: { off: () => void } = { off: NOTHING };

  const stop = (): void => {
    state.stopped = true;
    listeners.off();
    globalThis.removeEventListener("focus", onFocus);
    globalThis.removeEventListener("blur", onBlur);
    globalThis.removeEventListener("hashchange", onHash);
    globalThis.removeEventListener("pagehide", onLeave);
    DOC.removeEventListener(document, "visibilitychange", onFocus);
    DOC.removeEventListener(document, "securitypolicyviolation", onPolicy);
    stayHome();
    state.socket?.close();
  };

  listeners.off = instance.subscribe((event) => {
    if (event.type === "settled") {
      state.settledSeq = event.seq;

      if (state.socket !== null || state.mode === "hot") {
        sendState();
      } else if (state.mode === "ws" && !state.tried) {
        state.tried = true;
        connect();
      }
    } else if (event.type === "destroy") {
      stop();
    } else if (
      state.settledSeq >= 0 &&
      state.ready &&
      answersOf() !== memo.answers
    ) {
      sendAnswers();
    }
  });

  globalThis.addEventListener("focus", onFocus);
  globalThis.addEventListener("blur", onBlur);
  globalThis.addEventListener("hashchange", onHash);
  globalThis.addEventListener("pagehide", onLeave);
  DOC.addEventListener(document, "visibilitychange", onFocus);
  DOC.addEventListener(document, "securitypolicyviolation", onPolicy);

  if (hot === null) {
    connect();
  } else {
    startHot(hot);
  }

  return stop;
};

export type { BridgeOptions };
export { connectBridge };
