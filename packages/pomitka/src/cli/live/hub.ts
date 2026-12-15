import {
  MAX_ID,
  PROTOCOL,
  isTabId,
  isLoopbackOrigin,
  withoutPairing,
} from "../../live/wire";
import { countsOf } from "../../report/json";
import type { Counts } from "../../types";
import { cleanDeep, cleanText } from "../clean";
import { isRecord } from "../util";
import type { Key } from "./keys";
import { within } from "./project";
import type { Scope } from "./project";

type Issue = Record<string, unknown> & { id: string; tier: string };

type Tab = {
  id: string;
  origin: string;
  project: string | undefined;
  url: string;
  loadId: string;
  focused: boolean;
  visible: boolean;
  focusAt: number;
  connected: boolean;
  synced: boolean;
  seq: number;
  rev: number;
  issues: Issue[];
  counts: Counts;
  level: string;
  updatedAt: number;
  history: Entry[];
  outcomes: Map<string, Outcome>;
  outdated: boolean;
  total: number;
  checked: number;
  leaving: boolean;
  droppedAt: number;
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

type Outcome = "fixed" | "removed" | "closed";

type Entry = {
  rev: number;
  ids: Set<string>;
  keys: Map<string, string> | null;
  url: string;
  loadId: string;
  outdated: boolean;
  partial: boolean;
};

type Diff = {
  fixed: string[];
  added: string[];
  still: string[];
  removed: string[];
  closed: string[];
  partial?: boolean;
};

type Found = {
  ok: true;
  rev: number;
  tab: TabInfo;
  level: string;
  counts: Counts;
  issues: Issue[];
  diff?: Diff;
  reloaded?: boolean;
  moved?: { from: string; to: string };
  outdated?: boolean;
  truncated?: { sent: number; total: number };
  others?: TabInfo[];
};

type Missing = {
  ok: false;
  reason: "no_tab" | "timeout" | "gone" | "bad_request";
  tabs: TabInfo[];
  tab?: TabInfo;
  rev?: number;
  busy?: boolean;
  relayed?: string[];
  foreign?: TabInfo[];
};

type Answer = Found | Missing;

type Query = {
  origins: string[];
  project?: Scope;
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
  project?: string;
};

type Invite = {
  origin: string;
  kid: string;
  key: string;
  path?: string;
  asked: boolean;
};

type Wanted = { project?: Scope; fallback?: boolean; home?: string[] };

type Waiting = { at: number; path?: string };

type Hub = {
  open: (origin: string, send: (message: unknown) => void) => Session;
  relay: (
    origin: string,
    send: (message: unknown) => void,
    project?: string
  ) => Session;
  message: (session: Session, message: unknown) => boolean;
  closed: (session: Session) => void;
  query: (query: Query) => Promise<Answer>;
  invite: (origins: readonly string[], wanted?: Wanted) => Invite[];
  paired: (origins: readonly string[]) => string[];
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
const MAX_REVS = 4096;
const MAX_OUTCOMES = 5000;
const GONE_MS = 2000;
const RELOAD_MS = 10_000;
const REUSE_MS = 24 * 60 * 60 * 1000;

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

const HASH_ROUTE = /^#!?\//u;

const routeOf = (value: string): string => {
  try {
    const url = new URL(value);

    const route = HASH_ROUTE.test(url.hash) ? url.hash : "";

    return `${url.origin}${url.pathname.replace(/\/+$/u, "")}${route.replace(/\/+$/u, "")}`;
  } catch {
    return value;
  }
};

const slotOf = (origin: string, id: string): string => `${origin} ${id}`;

const allowedBy = (
  query: Pick<Query, "origins" | "project">
): ((tab: Tab) => boolean) => {
  const origins = new Set(query.origins);
  const { project } = query;

  return (tab) =>
    project !== undefined && tab.project !== undefined
      ? within(tab.project, project)
      : origins.size === 0 || origins.has(tab.origin);
};

const scoreOf = (tab: Tab): number =>
  (tab.connected ? 4 : 0) + (tab.focused ? 2 : 0) + (tab.visible ? 1 : 0);

const pickTab = (
  tabs: ReadonlyMap<string, Tab>,
  owners: ReadonlyMap<number, string>,
  query: Pick<Query, "origins" | "project" | "tab" | "after">
): Tab | null => {
  const list = [...tabs.values()].filter((tab) => tab.rev > 0);

  if (query.tab !== undefined) {
    return list.find((tab) => tab.id === query.tab) ?? null;
  }

  const allowed = allowedBy(query);
  const owner =
    query.after === undefined
      ? undefined
      : tabs.get(owners.get(query.after) ?? "");

  if (owner !== undefined && owner.rev > 0 && allowed(owner)) {
    return owner;
  }

  const pool = list.filter((tab) => allowed(tab));

  return (
    pool.toSorted(
      (a, b) => scoreOf(b) - scoreOf(a) || b.focusAt - a.focusAt
    )[0] ?? null
  );
};

const keyedDiff = (
  before: ReadonlyMap<string, string>,
  now: ReadonlyMap<string, string>,
  outcomes: ReadonlyMap<string, Outcome>,
  cut: { before: boolean; last: boolean }
): Diff => {
  const diff: Diff = {
    added: [],
    closed: [],
    fixed: [],
    removed: [],
    still: [],
  };
  const fresh: string[] = [];

  for (const [key, id] of now) {
    (before.has(key) ? diff.still : fresh).push(id);
  }

  for (const [key, id] of before) {
    if (now.has(key)) {
      continue;
    }

    const outcome = outcomes.get(key);
    const back = outcome === "fixed" ? -1 : fresh.indexOf(id);

    if (back !== -1) {
      fresh.splice(back, 1);
      diff.still.push(id);
    } else if (outcome === undefined && cut.last) {
      diff.still.push(id);
    } else if (outcome === "fixed") {
      diff.fixed.push(id);
    } else {
      diff.removed.push(id);

      if (outcome === "closed") {
        diff.closed.push(id);
      }
    }
  }

  if (cut.before) {
    diff.still.push(...fresh);
    diff.partial = true;
  } else {
    diff.added = fresh;
  }

  return diff;
};

const answerOf = (
  tab: Tab,
  owners: ReadonlyMap<number, string>,
  after?: number
): Found => {
  const base: Found = {
    counts: tab.counts,
    issues: tab.issues,
    level: tab.level,
    ok: true,
    rev: tab.rev,
    tab: infoOf(tab),
    ...(tab.total > tab.issues.length
      ? { truncated: { sent: tab.issues.length, total: tab.total } }
      : {}),
  };

  if (after === undefined) {
    return base;
  }

  const before =
    owners.get(after) === slotOf(tab.origin, tab.id)
      ? tab.history.findLast((entry) => entry.rev <= after)
      : undefined;

  if (before === undefined) {
    return { ...base, reloaded: true };
  }

  const url = tab.history.at(-1)?.url ?? tab.url;

  if (routeOf(before.url) !== routeOf(url)) {
    return { ...base, moved: { from: before.url, to: url } };
  }

  const last = tab.history.at(-1);

  if (
    last !== undefined &&
    before.keys !== null &&
    last.keys !== null &&
    before.loadId === last.loadId
  ) {
    return {
      ...base,
      diff: keyedDiff(before.keys, last.keys, tab.outcomes, {
        before: before.partial,
        last: last.partial,
      }),
    };
  }

  const now = new Set(tab.issues.map((issue) => issue.id));
  const left = [...before.ids].filter((id) => !now.has(id));
  const outdated = last?.outdated === true;

  return {
    ...base,
    diff: {
      added: [...now].filter((id) => !before.ids.has(id)),
      closed: [],
      fixed: outdated ? left : [],
      removed: outdated ? [] : left,
      still: [...now].filter((id) => before.ids.has(id)),
    },
    ...(outdated ? { outdated: true } : {}),
  };
};

const kept = (
  old: Tab | undefined
): Pick<Tab, "checked" | "outcomes" | "outdated" | "total"> =>
  old === undefined
    ? {
        checked: 0,
        outcomes: new Map<string, Outcome>(),
        outdated: false,
        total: 0,
      }
    : {
        checked: old.checked,
        outcomes: old.outcomes,
        outdated: old.outdated,
        total: old.total,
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
    droppedAt: 0,
    leaving: false,
    level: old?.level ?? "aa",
    loadId: message.loadId,
    origin: session.origin,
    project: session.project,
    ...kept(old),
    rev: old?.rev ?? 0,
    send: session.send,
    seq: old?.loadId === message.loadId ? old.seq : -1,
    synced: false,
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

const urlOf = (value: string): string =>
  cleanText(withoutPairing(value), URL_MAX);

const pathOf = (origin: string, value: unknown): string | undefined => {
  if (
    typeof value !== "string" ||
    value.length > URL_MAX ||
    !value.startsWith("/") ||
    value.startsWith("//")
  ) {
    return undefined;
  }

  try {
    const url = new URL(value, origin);

    return url.origin === origin ? cleanText(url.pathname, URL_MAX) : undefined;
  } catch {
    return undefined;
  }
};

const idsOf = (value: unknown): string[] =>
  Array.isArray(value)
    ? value
        .slice(0, MAX_ISSUES)
        .filter(
          (id): id is string => typeof id === "string" && id.length <= MAX_ID
        )
    : [];

const keysOf = (issues: readonly Issue[]): Map<string, string> | null => {
  const keys = new Map<string, string>();

  for (const issue of issues) {
    if (typeof issue.key !== "string" || issue.key.length > MAX_ID) {
      return null;
    }

    keys.set(issue.key, issue.id);
  }

  return keys;
};

const countsIn = (value: unknown): Counts => {
  const counts: Counts = { certain: 0, improve: 0, review: 0 };

  if (isRecord(value)) {
    for (const tier of ["certain", "improve", "review"] as const) {
      const count = value[tier];

      counts[tier] =
        typeof count === "number" && Number.isSafeInteger(count) && count > 0
          ? count
          : 0;
    }
  }

  return counts;
};

const record = (tab: Tab, left: unknown): void => {
  if (!isRecord(left)) {
    return;
  }

  const closed = new Set(idsOf(left.closed));
  const marks: [string, Outcome][] = [
    ...idsOf(left.fixed).map((key): [string, Outcome] => [key, "fixed"]),
    ...idsOf(left.removed).map((key): [string, Outcome] => [
      key,
      closed.has(key) ? "closed" : "removed",
    ]),
  ];

  for (const [key, outcome] of marks) {
    tab.outcomes.delete(key);
    tab.outcomes.set(key, outcome);
  }

  while (tab.outcomes.size > MAX_OUTCOMES) {
    const oldest = tab.outcomes.keys().next().value;

    if (oldest === undefined) {
      break;
    }

    tab.outcomes.delete(oldest);
  }
};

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

  const waiting = new Map<string, Waiting>();
  const relays = new Set<string>();
  const waiters = new Set<() => void>();
  const owners = new Map<number, string>();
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
      const path = pathOf(session.origin, message.path);

      waiting.delete(session.origin);

      waiting.set(session.origin, {
        at: Date.now(),
        ...(path === undefined ? {} : { path }),
      });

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

    if (
      known !== undefined &&
      !known.used &&
      Date.now() - known.at >= REUSE_MS
    ) {
      keys.delete(message.kid);
      saveKeys();
    }

    if (
      known === undefined ||
      known.origin !== session.origin ||
      !keys.has(message.kid)
    ) {
      session.send({ t: "unknown" });

      return false;
    }

    session.key = known.key;

    if (!known.used) {
      keys.set(message.kid, { ...known, used: true });
      saveKeys();
    }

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
      !isTabId(message.tabId) ||
      typeof message.loadId !== "string" ||
      message.loadId.length > MAX_ID ||
      typeof message.url !== "string"
    ) {
      return false;
    }

    const slot = slotOf(session.origin, message.tabId);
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
    wake();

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

  const commit = (
    tab: Tab,
    {
      checked,
      ...entry
    }: Omit<Entry, "rev" | "loadId" | "url"> & {
      checked: boolean;
    }
  ): void => {
    rev += 1;
    tab.rev = rev;

    if (checked) {
      tab.checked = rev;
    }

    tab.counts =
      tab.total > tab.issues.length ? tab.counts : countsOf(tab.issues);

    tab.updatedAt = Date.now();

    tab.history = [
      ...tab.history,
      { ...entry, loadId: tab.loadId, rev, url: tab.url },
    ].slice(-HISTORY);

    owners.set(rev, slotOf(tab.origin, tab.id));

    while (owners.size > MAX_REVS) {
      const oldest = owners.keys().next().value;

      if (oldest === undefined) {
        break;
      }

      owners.delete(oldest);
    }

    wake();
  };

  const state = (tab: Tab, message: Record<string, unknown>): void => {
    if (message.settled !== true || typeof message.seq !== "number") {
      return;
    }

    record(tab, message.left);

    if (message.seq === tab.seq) {
      tab.synced = true;
      wake();

      return;
    }

    const issues = issuesOf(message.issues);
    const total =
      typeof message.total === "number" &&
      Number.isSafeInteger(message.total) &&
      message.total > issues.length
        ? message.total
        : issues.length;

    tab.seq = message.seq;
    tab.synced = true;
    tab.issues = issues;
    tab.total = total;
    tab.counts = total > issues.length ? countsIn(message.counts) : tab.counts;
    tab.level = message.level === "aaa" ? "aaa" : "aa";

    if (typeof message.url === "string") {
      tab.url = urlOf(message.url);
    }

    tab.outdated = !(
      typeof message.protocol === "number" && message.protocol >= PROTOCOL
    );

    commit(tab, {
      checked: true,
      ids: new Set(issues.map((issue) => issue.id)),
      keys: tab.outdated ? null : keysOf(issues),
      outdated: tab.outdated,
      partial: total > issues.length,
    });
  };

  const answers = (tab: Tab, message: Record<string, unknown>): void => {
    const last = tab.history.at(-1);

    if (
      message.seq !== tab.seq ||
      last === undefined ||
      !Array.isArray(message.answers)
    ) {
      return;
    }

    const given = new Map<string, unknown>();

    for (const entry of message.answers.slice(0, MAX_ISSUES)) {
      if (
        isRecord(entry) &&
        typeof entry.id === "string" &&
        typeof entry.rule === "string" &&
        (entry.value === "fine" || entry.value === "bug")
      ) {
        given.set(`${entry.rule} ${entry.id}`, entry.value);
      }
    }

    let changed = false;

    tab.issues = tab.issues.map((issue) => {
      const value = given.get(`${String(issue.rule)} ${issue.id}`);

      if (value === issue.answered) {
        return issue;
      }

      changed = true;

      const { answered: _, ...rest } = issue;

      return value === undefined ? rest : { ...rest, answered: value };
    });

    if (changed) {
      if (tab.total > tab.issues.length) {
        tab.counts = countsIn(message.counts);
      }

      commit(tab, {
        checked: false,
        ids: last.ids,
        keys: last.keys,
        outdated: last.outdated,
        partial: last.partial,
      });
    }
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
    } else if (value.t === "answers") {
      answers(session.tab, value);
    } else if (value.t === "leaving") {
      session.tab.leaving = true;
    }

    return true;
  };

  const closed = (session: Session): void => {
    if (session.tab !== null) {
      session.tab.connected = false;
      session.tab.focused = false;
      session.tab.droppedAt = Date.now();
      wake();
    }
  };

  const query = async (wanted: Query): Promise<Answer> => {
    const othersOf = (picked: Tab): TabInfo[] => {
      if (wanted.tab !== undefined || wanted.after !== undefined) {
        return [];
      }

      const allowed = allowedBy(wanted);

      return [...tabs.values()]
        .filter(
          (tab) =>
            tab !== picked && tab.connected && tab.rev > 0 && allowed(tab)
        )
        .toSorted((a, b) => scoreOf(b) - scoreOf(a) || b.focusAt - a.focusAt)
        .map((tab) => infoOf(tab));
    };

    const ready = (): Found | null => {
      const tab = pickTab(tabs, owners, wanted);

      if (
        tab === null ||
        !tab.connected ||
        !tab.synced ||
        (wanted.after !== undefined && tab.checked <= wanted.after)
      ) {
        return null;
      }

      const others = othersOf(tab);
      const found = answerOf(tab, owners, wanted.after);

      return others.length === 0 ? found : { ...found, others };
    };

    const lost = (): Missing | null => {
      const tab = pickTab(tabs, owners, wanted);

      return tab === null || tab.connected
        ? null
        : {
            ok: false,
            reason: "gone",
            rev: tab.rev,
            tab: infoOf(tab),
            tabs: listTabs(tabs),
          };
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
      const timers: {
        end: NodeJS.Timeout | null;
        grace: NodeJS.Timeout | null;
      } = { end: null, grace: null };

      const finish = (answer: Answer): void => {
        for (const timer of [timers.end, timers.grace]) {
          if (timer !== null) {
            clearTimeout(timer);
          }
        }

        waiters.delete(check);
        resolve(answer);
      };

      const check = (): void => {
        const found = ready();

        if (found !== null) {
          finish(found);

          return;
        }

        const tab = pickTab(tabs, owners, wanted);

        if (timers.grace === null && tab !== null && !tab.connected) {
          const window = tab.leaving ? RELOAD_MS : GONE_MS;

          timers.grace = setTimeout(
            () => {
              timers.grace = null;

              const still = lost();

              if (still !== null) {
                finish(still);
              }
            },
            Math.min(
              Math.max(0, tab.droppedAt + window - Date.now()),
              wanted.timeout
            )
          );
        }
      };

      timers.end = setTimeout(() => {
        timers.end = null;

        const tab = pickTab(tabs, owners, wanted);
        let reason: Missing["reason"] = "timeout";

        if (tab === null) {
          reason = "no_tab";
        } else if (!tab.connected) {
          reason = "gone";
        } else if (wanted.after === undefined) {
          reason = "no_tab";
        }

        const allowed = allowedBy(wanted);
        const busy = [...tabs.values()].some(
          (known) => known.connected && allowed(known)
        );
        const relayed = [...relays].filter(
          (origin) =>
            wanted.origins.length === 0 || wanted.origins.includes(origin)
        );
        const foreign = [...tabs.values()]
          .filter(
            (known) =>
              known.connected &&
              known.rev > 0 &&
              known.project !== undefined &&
              wanted.origins.includes(known.origin) &&
              !allowed(known)
          )
          .map((known) => infoOf(known));

        finish(
          reason === "gone"
            ? (lost() ?? { ok: false, reason, tabs: listTabs(tabs) })
            : {
                ok: false,
                reason,
                tabs: listTabs(tabs),
                ...(busy ? { busy } : {}),
                ...(relayed.length === 0 ? {} : { relayed }),
                ...(foreign.length === 0 ? {} : { foreign }),
              }
        );
      }, wanted.timeout);

      waiters.add(check);
      check();
    });
  };

  const pairedOrigins = (): Set<string> =>
    new Set(
      [...keys.values()]
        .filter((known) => known.used)
        .map((known) => known.origin)
    );

  const mint = (origin: string, now: number): { kid: string; key: string } => {
    const spare = [...keys].find(
      ([, known]) =>
        known.origin === origin && !known.used && now - known.at < REUSE_MS
    );

    if (spare !== undefined) {
      const [kid, known] = spare;

      return { key: known.key, kid };
    }

    for (const [kid, known] of keys) {
      if (known.origin === origin && !known.used) {
        keys.delete(kid);
      }
    }

    while (keys.size >= MAX_KEYS) {
      const oldest = keys.keys().next().value;

      if (oldest === undefined) {
        break;
      }

      keys.delete(oldest);
    }

    const kid = hex(KID_BYTES);
    const key = hex(KEY_BYTES);

    keys.set(kid, { at: now, key, origin, used: false });

    return { key, kid };
  };

  const invite = (
    origins: readonly string[],
    { fallback = false, home, project }: Wanted
  ): Invite[] => {
    const allowed = allowedBy({
      origins: [...origins],
      ...(project === undefined ? {} : { project }),
    });

    if ([...tabs.values()].some((tab) => tab.connected && allowed(tab))) {
      return [];
    }

    const now = Date.now();
    const asked = [...waiting].flatMap(([origin, seen]) =>
      now - seen.at < DROP_MS &&
      isLoopbackOrigin(origin) &&
      (origins.length === 0 || origins.includes(origin))
        ? [{ origin, path: seen.path }]
        : []
    );
    const picked =
      asked.length > 0 || !fallback
        ? asked
        : [...new Set(home ?? origins)]
            .filter(
              (origin) =>
                isLoopbackOrigin(origin) && !pairedOrigins().has(origin)
            )
            .map((origin) => ({ origin, path: undefined }));

    return picked.map(({ origin, path }) => {
      waiting.delete(origin);

      return {
        ...mint(origin, now),
        asked: asked.length > 0,
        origin,
        ...(path === undefined ? {} : { path }),
      };
    });
  };

  const sweep = (now: number): void => {
    for (const [origin, seen] of waiting) {
      if (now - seen.at > DROP_MS) {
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
    invite: (origins, wanted = {}) => {
      const found = invite(origins, wanted);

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
    paired: (origins) => {
      const known = pairedOrigins();

      return origins.filter((origin) => known.has(origin));
    },
    query,
    relay: (origin, send, project) => {
      relays.add(origin);

      return {
        key: "relay",
        nonce: "",
        origin,
        ...(project === undefined ? {} : { project }),
        send,
        tab: null,
        tabNonce: "",
        trusted: true,
      };
    },
    sweep,
    wake,
  };
};

export type { Answer, Found, Hub, Invite, Missing, Query, TabInfo };
export { createHub, macOf };
