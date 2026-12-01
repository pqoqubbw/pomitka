import { MAX_ID, isLoopbackOrigin } from "../../live/wire";
import { countsOf } from "../../report/json";
import type { Counts } from "../../types";
import { cleanDeep, cleanText } from "../clean";
import { isRecord } from "../util";
import type { Key } from "./keys";

type Issue = Record<string, unknown> & { id: string; tier: string };

type Tab = {
  id: string;
  origin: string;
  url: string;
  loadId: string;
  focused: boolean;
  visible: boolean;
  focusAt: number;
  connected: boolean;
  seq: number;
  rev: number;
  issues: Issue[];
  counts: Counts;
  level: string;
  updatedAt: number;
  history: { rev: number; ids: Set<string> }[];
  send: (message: unknown) => void;
};

type TabInfo = {
  id: string;
  url: string;
  origin: string;
  focused: boolean;
  visible: boolean;
  connected: boolean;
  ageMs: number;
};

type Diff = { fixed: string[]; added: string[]; still: string[] };

type Found = {
  ok: true;
  rev: number;
  tab: TabInfo;
  level: string;
  counts: Counts;
  issues: Issue[];
  diff?: Diff;
  reloaded?: boolean;
};

type Missing = {
  ok: false;
  reason: "no_tab" | "timeout" | "bad_request";
  tabs: TabInfo[];
};

type Answer = Found | Missing;

type Query = {
  origins: string[];
  tab?: string;
  after?: number;
  timeout: number;
};

type Session = {
  trusted: boolean;
  origin: string;
  send: (message: unknown) => void;
  nonce: string;
  tabNonce: string;
  key: string | null;
  tab: Tab | null;
};

type Invite = { origin: string; kid: string; key: string };

type Hub = {
  open: (origin: string, send: (message: unknown) => void) => Session;
  relay: (origin: string, send: (message: unknown) => void) => Session;
  message: (session: Session, message: unknown) => boolean;
  closed: (session: Session) => void;
  query: (query: Query) => Promise<Answer>;
  invite: (origins: readonly string[]) => Invite[];
  connected: () => boolean;
  sweep: (now: number) => void;
  wake: () => void;
};

const HISTORY = 20;
const DROP_MS = 10 * 60 * 1000;
const NONCE_BYTES = 16;
const KEY_BYTES = 32;
const KID_BYTES = 8;
const NONCE_MIN = 16;
const URL_MAX = 2000;
const MAX_TABS = 256;
const MAX_TABS_PER_ORIGIN = 32;
const MAX_ISSUES = 5000;
const MAX_KEYS = 256;
const MAX_WAITING = 32;

const hex = (bytes: number): string =>
  process.getBuiltinModule("node:crypto").randomBytes(bytes).toString("hex");

const macOf = (key: string, message: string): string =>
  process
    .getBuiltinModule("node:crypto")
    .createHmac("sha256", Buffer.from(key, "hex"))
    .update(message)
    .digest("hex");

const MAC = /^[0-9a-f]{64}$/u;

const sameMac = (a: unknown, b: string): boolean =>
  typeof a === "string" &&
  MAC.test(a) &&
  a.length === b.length &&
  process
    .getBuiltinModule("node:crypto")
    .timingSafeEqual(Buffer.from(a), Buffer.from(b));

const infoOf = (tab: Tab): TabInfo => ({
  ageMs: Date.now() - tab.updatedAt,
  connected: tab.connected,
  focused: tab.focused,
  id: tab.id,
  origin: tab.origin,
  url: tab.url,
  visible: tab.visible,
});

const listTabs = (tabs: ReadonlyMap<string, Tab>): TabInfo[] =>
  [...tabs.values()].filter((tab) => tab.rev > 0).map((tab) => infoOf(tab));

const scoreOf = (tab: Tab): number =>
  (tab.connected ? 4 : 0) + (tab.focused ? 2 : 0) + (tab.visible ? 1 : 0);

const pickTab = (
  tabs: ReadonlyMap<string, Tab>,
  query: Pick<Query, "origins" | "tab">
): Tab | null => {
  const list = [...tabs.values()].filter((tab) => tab.rev > 0);

  if (query.tab !== undefined) {
    return list.find((tab) => tab.id === query.tab) ?? null;
  }

  const origins = new Set(query.origins);
  const pool =
    origins.size === 0 ? list : list.filter((tab) => origins.has(tab.origin));

  return (
    pool.toSorted(
      (a, b) => scoreOf(b) - scoreOf(a) || b.focusAt - a.focusAt
    )[0] ?? null
  );
};

const answerOf = (tab: Tab, after?: number): Found => {
  const base: Found = {
    counts: tab.counts,
    issues: tab.issues,
    level: tab.level,
    ok: true,
    rev: tab.rev,
    tab: infoOf(tab),
  };

  if (after === undefined) {
    return base;
  }

  const before = tab.history.findLast((entry) => entry.rev <= after);

  if (before === undefined) {
    return { ...base, reloaded: true };
  }

  const now = new Set(tab.issues.map((issue) => issue.id));

  return {
    ...base,
    diff: {
      added: [...now].filter((id) => !before.ids.has(id)),
      fixed: [...before.ids].filter((id) => !now.has(id)),
      still: [...now].filter((id) => before.ids.has(id)),
    },
  };
};

const tabOf = (
  session: Session,
  message: {
    tabId: string;
    loadId: string;
    url: string;
    focused: boolean;
    visible: boolean;
  },
  old: Tab | undefined
): Tab => {
  const { focused } = message;

  return {
    connected: true,
    counts: old?.counts ?? { certain: 0, improve: 0, review: 0 },
    focusAt: focused ? Date.now() : (old?.focusAt ?? 0),
    focused,
    history: old?.history ?? [],
    id: message.tabId,
    issues: old?.issues ?? [],
    level: old?.level ?? "aa",
    loadId: message.loadId,
    origin: session.origin,
    rev: old?.rev ?? 0,
    send: session.send,
    seq: old?.loadId === message.loadId ? old.seq : -1,
    updatedAt: Date.now(),
    url: message.url,
    visible: message.visible,
  };
};

const isIssue = (value: unknown): value is Issue =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.tier === "string";

const issuesOf = (value: unknown): Issue[] => {
  const cleaned = cleanDeep(
    Array.isArray(value) ? value.slice(0, MAX_ISSUES) : []
  );

  return Array.isArray(cleaned) ? cleaned.filter((item) => isIssue(item)) : [];
};

const urlOf = (value: string): string => cleanText(value, URL_MAX);

const createHub = (keys: Map<string, Key>, saveKeys: () => void): Hub => {
  const tabs = new Map<string, Tab>();

  const roomFor = (origin: string): boolean => {
    const list = [...tabs.entries()];
    const own = list.filter(([, tab]) => tab.origin === origin).length;

    if (list.length < MAX_TABS && own < MAX_TABS_PER_ORIGIN) {
      return true;
    }

    const [idle] = list
      .filter(([, tab]) => !tab.connected)
      .toSorted(([, a], [, b]) => a.updatedAt - b.updatedAt);

    if (idle === undefined) {
      return false;
    }

    const [slot] = idle;

    tabs.delete(slot);

    return true;
  };

  const waiting = new Map<string, number>();
  const waiters = new Set<() => void>();
  let rev = 0;

  const wake = (): void => {
    for (const waiter of waiters) {
      waiter();
    }
  };

  const hello = (
    session: Session,
    message: Record<string, unknown>
  ): boolean => {
    if (typeof message.nonce !== "string" || message.nonce.length < NONCE_MIN) {
      return false;
    }

    session.tabNonce = message.nonce;

    if (typeof message.kid !== "string") {
      waiting.delete(session.origin);
      waiting.set(session.origin, Date.now());

      while (waiting.size > MAX_WAITING) {
        const oldest = waiting.keys().next().value;

        if (oldest === undefined) {
          break;
        }

        waiting.delete(oldest);
      }

      session.send({ t: "unpaired" });

      return false;
    }

    const known = keys.get(message.kid);

    if (known === undefined || known.origin !== session.origin) {
      session.send({ t: "unknown" });

      return false;
    }

    session.key = known.key;

    session.send({
      mac: macOf(
        known.key,
        `svc|${session.tabNonce}|${session.nonce}|${session.origin}`
      ),
      nonce: session.nonce,
      t: "proof",
    });

    return true;
  };

  const auth = (
    session: Session,
    message: Record<string, unknown>
  ): boolean => {
    const { key } = session;

    if (
      key === null ||
      (!session.trusted &&
        !sameMac(
          message.mac,
          macOf(key, `tab|${session.nonce}|${session.tabNonce}`)
        )) ||
      typeof message.tabId !== "string" ||
      message.tabId.length > MAX_ID ||
      typeof message.loadId !== "string" ||
      message.loadId.length > MAX_ID ||
      typeof message.url !== "string"
    ) {
      return false;
    }

    const slot = `${session.origin} ${message.tabId}`;
    const old = tabs.get(slot);

    if (old?.connected === true && old.send !== session.send) {
      return false;
    }

    if (old === undefined && !roomFor(session.origin)) {
      return false;
    }

    const tab = tabOf(
      session,
      {
        focused: message.focused === true,
        loadId: message.loadId,
        tabId: message.tabId,
        url: urlOf(message.url),
        visible: message.visible === true,
      },
      old
    );

    tabs.set(slot, tab);
    session.tab = tab;
    session.send({ t: "ready" });

    return true;
  };

  const focus = (tab: Tab, message: Record<string, unknown>): void => {
    tab.focused = message.focused === true;
    tab.visible = message.visible === true;

    if (tab.focused) {
      tab.focusAt = Date.now();
    }

    if (typeof message.url === "string") {
      tab.url = urlOf(message.url);
    }

    wake();
  };

  const state = (tab: Tab, message: Record<string, unknown>): void => {
    if (
      message.settled !== true ||
      typeof message.seq !== "number" ||
      message.seq === tab.seq
    ) {
      return;
    }

    const issues = issuesOf(message.issues);

    rev += 1;
    tab.seq = message.seq;
    tab.rev = rev;
    tab.issues = issues;
    tab.counts = countsOf(issues);
    tab.level = message.level === "aaa" ? "aaa" : "aa";
    tab.updatedAt = Date.now();

    if (typeof message.url === "string") {
      tab.url = urlOf(message.url);
    }

    tab.history = [
      ...tab.history,
      { ids: new Set(issues.map((issue) => issue.id)), rev },
    ].slice(-HISTORY);

    wake();
  };

  const message = (session: Session, value: unknown): boolean => {
    if (!isRecord(value) || typeof value.t !== "string") {
      return false;
    }

    if (session.key === null) {
      return value.t === "hello" && hello(session, value);
    }

    if (session.tab === null) {
      return value.t === "auth" && auth(session, value);
    }

    if (value.t === "focus") {
      focus(session.tab, value);
    } else if (value.t === "state") {
      state(session.tab, value);
    }

    return true;
  };

  const closed = (session: Session): void => {
    if (session.tab !== null) {
      session.tab.connected = false;
      session.tab.focused = false;
      wake();
    }
  };

  const query = async (wanted: Query): Promise<Answer> => {
    const ready = (): Found | null => {
      const tab = pickTab(tabs, wanted);

      if (
        tab === null ||
        (wanted.after !== undefined && tab.rev <= wanted.after)
      ) {
        return null;
      }

      return answerOf(tab, wanted.after);
    };

    const first = ready();

    if (first !== null) {
      return first;
    }

    if (wanted.after === undefined) {
      for (const tab of tabs.values()) {
        tab.send({ t: "refresh" });
      }
    }

    return await new Promise<Answer>((resolve) => {
      let timer: NodeJS.Timeout | null = null;

      const check = (): void => {
        const found = ready();

        if (found !== null) {
          if (timer !== null) {
            clearTimeout(timer);
          }

          waiters.delete(check);
          resolve(found);
        }
      };

      timer = setTimeout(() => {
        waiters.delete(check);

        resolve({
          ok: false,
          reason: wanted.after === undefined ? "no_tab" : "timeout",
          tabs: listTabs(tabs),
        });
      }, wanted.timeout);

      waiters.add(check);
    });
  };

  const invite = (origins: readonly string[]): Invite[] => {
    const now = Date.now();
    const wanted = new Set(
      [...waiting].flatMap(([origin, at]) =>
        now - at < DROP_MS &&
        isLoopbackOrigin(origin) &&
        (origins.length === 0 || origins.includes(origin))
          ? [origin]
          : []
      )
    );

    return [...wanted].map((origin) => {
      while (keys.size >= MAX_KEYS) {
        const oldest = keys.keys().next().value;

        if (oldest === undefined) {
          break;
        }

        keys.delete(oldest);
      }

      const kid = hex(KID_BYTES);
      const key = hex(KEY_BYTES);

      keys.set(kid, { key, origin });
      waiting.delete(origin);

      return { key, kid, origin };
    });
  };

  const sweep = (now: number): void => {
    for (const [origin, at] of waiting) {
      if (now - at > DROP_MS) {
        waiting.delete(origin);
      }
    }

    for (const [id, tab] of tabs) {
      if (!tab.connected && now - tab.updatedAt > DROP_MS) {
        tabs.delete(id);
      }
    }
  };

  return {
    closed,
    connected: () => [...tabs.values()].some((tab) => tab.connected),
    invite: (origins) => {
      const found = invite(origins);

      if (found.length > 0) {
        saveKeys();
      }

      return found;
    },
    message,
    open: (origin, send) => ({
      key: null,
      nonce: hex(NONCE_BYTES),
      origin,
      send,
      tab: null,
      tabNonce: "",
      trusted: false,
    }),
    query,
    relay: (origin, send) => ({
      key: "relay",
      nonce: "",
      origin,
      send,
      tab: null,
      tabNonce: "",
      trusted: true,
    }),
    sweep,
    wake,
  };
};

export type { Answer, Found, Hub, Invite, Query };
export { createHub, macOf };
