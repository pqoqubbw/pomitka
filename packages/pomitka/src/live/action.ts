import { DOC } from "../core/doc";
import { attrOf, closestOf, parentOf } from "../core/el";
import { NATIVE_PROMISE } from "../core/native";

type ActionCause = {
  type: string;
  key: string;
  pointer: string;
  target: Element | null;
  modified: boolean;
  repeat: boolean;
};

type ActionStart = {
  id: number;
  cause: ActionCause;
  started: number;
  focusBefore: Element | null;
};

type Action = ActionStart & {
  events: readonly string[];
  times: readonly number[];
  changes: readonly number[];
  focusAfter: Element | null;
  added: readonly Element[];
  attributes: ReadonlyMap<Element, ReadonlyMap<string, string | null>>;
  texts: readonly Element[];
  removed: ReadonlyMap<Element, Element>;
  routed: boolean;
  noisy: boolean;
};

type ActionWatcher = {
  isOwn: (el: Element) => boolean;
  begin?: (start: ActionStart) => void;
  end: (action: Action) => void;
};

type Open = ActionStart & {
  events: string[];
  times: number[];
  changes: number[];
  records: MutationRecord[];
  href: string;
  routed: boolean;
  noisy: boolean;
  calm: number;
  cap: number;
};

type Found = {
  added: Set<Element>;
  texts: Set<Element>;
  removed: Map<Element, Element>;
  attributes: Map<Element, Map<string, string | null>>;
  hot: boolean;
};

type Hub = {
  watchers: Set<ActionWatcher>;
  stop: () => void;
};

const CALM_MS = 400;
const CAP_MS = 2000;
const RECORD_CAP = 20_000;
const STAMP_CAP = 64;

const STARTS = new Set(["pointerdown", "keydown"]);

const EVENTS = [
  "pointerdown",
  "pointerup",
  "click",
  "keydown",
  "keyup",
  "submit",
  "change",
  "input",
];

const OBSERVE: MutationObserverInit = {
  attributeOldValue: true,
  attributes: true,
  characterData: true,
  childList: true,
  subtree: true,
};

const FOREIGN = [
  "grammarly-desktop-integration",
  "grammarly-extension",
  "grammarly-popups",
  "[data-grammarly-shadow-root]",
  "[data-lastpass-root]",
  "[data-lastpass-icon-root]",
  "com-1password-button",
  "com-1password-menu",
  "com-1password-notification",
  "[data-dashlanecreated]",
  "[data-bitwarden-watching]",
  "lt-mirror",
  "lt-toolbar",
  "lt-highlighter",
  "deepl-input-controller",
  "nextjs-portal",
  "vite-error-overlay",
  "vite-plugin-checker-error-overlay",
  "astro-dev-toolbar",
  "[data-nextjs-toast]",
  "[data-nextjs-dialog-overlay]",
  "#webpack-dev-server-client-overlay",
  "#react-refresh-overlay",
].join(", ");

const FOREIGN_ATTRIBUTE =
  /^(?:data-(?:gramm|gr-|new-gr-|lt-|lastpass|dashlane|com-onepassword|darkreader|ms-editor|bwautofill|bitwarden)|cz-shortcut-listen)/u;

const HOT = /[?&]t=\d/u;

const HUBS = new WeakMap<Window, Hub>();

const deepActive = (doc: Document): Element | null => {
  let active = DOC.activeElement(doc);

  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }

  return active;
};

const eventTarget = (event: Event): Element | null => {
  for (const node of event.composedPath()) {
    if (node instanceof Element) {
      return node;
    }
  }

  return null;
};

const isHot = (node: Node): boolean =>
  node instanceof HTMLElement &&
  (Object.hasOwn(node.dataset, "viteDevId") ||
    Object.hasOwn(node.dataset, "nHref") ||
    (node.localName === "link" && HOT.test(attrOf(node, "href") ?? "")));

const hotRecord = (record: MutationRecord): boolean =>
  isHot(record.target) ||
  (record.target.parentNode !== null && isHot(record.target.parentNode)) ||
  [...record.addedNodes, ...record.removedNodes].some(isHot);

const collectList = (record: MutationRecord, found: Found): void => {
  for (const node of record.addedNodes) {
    if (node instanceof Element) {
      found.added.add(node);
    } else if (record.target instanceof Element) {
      found.texts.add(record.target);
    }
  }

  if (
    record.target instanceof Element &&
    [...record.removedNodes].some((node) => !(node instanceof Element))
  ) {
    found.texts.add(record.target);
  }

  for (const node of record.removedNodes) {
    if (node instanceof Element && record.target instanceof Element) {
      found.removed.set(node, record.target);
    }
  }
};

const collectAttribute = (record: MutationRecord, found: Found): void => {
  const { target, attributeName } = record;

  if (
    !(target instanceof Element) ||
    attributeName === null ||
    FOREIGN_ATTRIBUTE.test(attributeName)
  ) {
    return;
  }

  const changed =
    found.attributes.get(target) ?? new Map<string, string | null>();

  if (!changed.has(attributeName)) {
    changed.set(attributeName, record.oldValue);
  }

  found.attributes.set(target, changed);
};

const collect = (records: readonly MutationRecord[]): Found => {
  const found: Found = {
    added: new Set(),
    attributes: new Map(),
    hot: false,
    removed: new Map(),
    texts: new Set(),
  };

  for (const record of records) {
    found.hot ||= hotRecord(record);

    if (record.type === "childList") {
      collectList(record, found);
    } else if (record.type === "characterData") {
      const parent = parentOf(record.target);

      if (parent) {
        found.texts.add(parent);
      }
    } else {
      collectAttribute(record, found);
    }
  }

  return found;
};

const insideAny = (el: Element, set: ReadonlySet<Element>): boolean => {
  for (let node = parentOf(el); node; node = parentOf(node)) {
    if (set.has(node)) {
      return true;
    }
  }

  return false;
};

const netAttributes = (
  attributes: ReadonlyMap<Element, ReadonlyMap<string, string | null>>,
  keep: (el: Element) => boolean
): Map<Element, Map<string, string | null>> => {
  const changed = new Map<Element, Map<string, string | null>>();

  for (const [el, names] of attributes) {
    if (!el.isConnected || !keep(el)) {
      continue;
    }

    const kept = new Map(
      [...names].filter(([name, old]) => attrOf(el, name) !== old)
    );

    if (kept.size > 0) {
      changed.set(el, kept);
    }
  }

  return changed;
};

const finishedOf = (doc: Document): Promise<unknown> | null => {
  const transition: unknown = Reflect.get(doc, "activeViewTransition");
  const finished: unknown =
    typeof transition === "object" && transition !== null
      ? Reflect.get(transition, "finished")
      : null;

  return finished instanceof NATIVE_PROMISE ? finished : null;
};

const navigationOf = (win: Window): Navigation | null => {
  const candidate: unknown = Reflect.get(win, "navigation");

  return typeof candidate === "object" &&
    candidate !== null &&
    typeof Reflect.get(candidate, "addEventListener") === "function"
    ? win.navigation
    : null;
};

const createHub = (win: Window): Hub => {
  const doc = win.document;
  const watchers = new Set<ActionWatcher>();
  const state: { current: Open | null; observer: MutationObserver | null } = {
    current: null,
    observer: null,
  };
  let count = 0;

  const isForeign = (el: Element): boolean =>
    closestOf(el, FOREIGN) === null &&
    ![...watchers].some((watcher) => watcher.isOwn(el));

  const net = (open: Open, records: readonly MutationRecord[]): Action => {
    const found = collect(records);

    return {
      added: [...found.added].filter(
        (el) => el.isConnected && isForeign(el) && !insideAny(el, found.added)
      ),
      attributes: netAttributes(found.attributes, isForeign),
      cause: open.cause,
      changes: open.changes,
      events: open.events,
      focusAfter: deepActive(doc),
      focusBefore: open.focusBefore,
      id: open.id,
      noisy: open.noisy || found.hot,
      removed: new Map(
        [...found.removed].filter(
          ([el, from]) => !el.isConnected && isForeign(el) && isForeign(from)
        )
      ),
      routed: open.routed || win.location.href !== open.href,
      started: open.started,
      texts: [...found.texts].filter((el) => el.isConnected && isForeign(el)),
      times: open.times,
    };
  };

  const emit = (action: Action): void => {
    for (const watcher of watchers) {
      watcher.end(action);
    }
  };

  const close = (): void => {
    const open = state.current;

    if (!open) {
      return;
    }

    state.current = null;
    win.clearTimeout(open.calm);
    win.clearTimeout(open.cap);

    const records = [...open.records, ...(state.observer?.takeRecords() ?? [])];

    state.observer?.disconnect();

    const action = net(open, records);
    const finished = finishedOf(doc);

    if (finished) {
      void finished
        .catch(() => null)
        .then(() => {
          emit({ ...action, focusAfter: deepActive(doc) });

          return null;
        });
    } else {
      emit(action);
    }
  };

  const onRecords = (records: MutationRecord[]): void => {
    const open = state.current;

    if (!open) {
      return;
    }

    if (open.changes.length < STAMP_CAP) {
      open.changes.push(performance.now());
    }

    if (open.records.length + records.length > RECORD_CAP) {
      open.noisy = true;
    } else {
      open.records.push(...records);
    }

    win.clearTimeout(open.calm);
    open.calm = win.setTimeout(close, CALM_MS);
  };

  const open = (event: Event): void => {
    count += 1;

    const keyed = event instanceof KeyboardEvent;
    const cause: ActionCause = {
      key: keyed ? event.key : "",
      modified:
        (event instanceof KeyboardEvent || event instanceof MouseEvent) &&
        (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey),
      pointer: event instanceof PointerEvent ? event.pointerType : "",
      repeat: keyed && (event.repeat || event.isComposing),
      target: eventTarget(event),
      type: event.type,
    };
    const start: ActionStart = {
      cause,
      focusBefore: deepActive(doc),
      id: count,
      started: performance.now(),
    };

    state.current = {
      ...start,
      calm: win.setTimeout(close, CALM_MS),
      cap: win.setTimeout(close, CAP_MS),
      changes: [],
      events: [event.type],
      href: win.location.href,
      noisy: false,
      records: [],
      routed: false,
      times: [start.started],
    };

    state.observer ??= new MutationObserver(onRecords);
    state.observer.observe(doc, OBSERVE);

    for (const watcher of watchers) {
      watcher.begin?.(start);
    }
  };

  const onEvent = (event: Event): void => {
    if (!event.isTrusted || DOC.readyState(doc) !== "complete") {
      return;
    }

    const target = eventTarget(event);

    if (target && !isForeign(target)) {
      return;
    }

    const { current } = state;

    if (current && !STARTS.has(event.type)) {
      current.events.push(event.type);

      if (current.times.length < STAMP_CAP) {
        current.times.push(performance.now());
      }

      win.clearTimeout(current.calm);
      current.calm = win.setTimeout(close, CALM_MS);

      return;
    }

    close();
    open(event);
  };

  const onNavigate = (): void => {
    if (state.current) {
      state.current.routed = true;
    }
  };

  const navigation = navigationOf(win);

  for (const type of EVENTS) {
    win.addEventListener(type, onEvent, { capture: true, passive: true });
  }

  navigation?.addEventListener("navigate", onNavigate);

  return {
    stop: () => {
      for (const type of EVENTS) {
        win.removeEventListener(type, onEvent, { capture: true });
      }

      navigation?.removeEventListener("navigate", onNavigate);

      if (state.current) {
        win.clearTimeout(state.current.calm);
        win.clearTimeout(state.current.cap);
        state.current = null;
      }

      state.observer?.disconnect();
    },
    watchers,
  };
};

const fetchedSince = (since: number): boolean =>
  performance
    .getEntriesByType("resource")
    .some((entry) => entry.startTime >= since);

const outsideOf = (el: Element, isOwn: (el: Element) => boolean): boolean =>
  closestOf(el, FOREIGN) === null && !isOwn(el);

const stillFor = async (
  win: Window,
  ms: number,
  isOwn: (el: Element) => boolean,
  since: number
): Promise<boolean> =>
  await new NATIVE_PROMISE<boolean>((resolve) => {
    const records: MutationRecord[] = [];
    const observer = new MutationObserver((batch) => {
      records.push(...batch.slice(0, RECORD_CAP - records.length));
    });

    observer.observe(win.document, OBSERVE);

    win.setTimeout(() => {
      records.push(...observer.takeRecords());
      observer.disconnect();

      const found = collect(records);
      const live = [...found.added, ...found.texts];

      resolve(
        !found.hot &&
          !live.some((el) => el.isConnected && outsideOf(el, isOwn)) &&
          ![...found.removed.keys()].some(
            (el) => !el.isConnected && outsideOf(el, isOwn)
          ) &&
          netAttributes(found.attributes, (el) => outsideOf(el, isOwn)).size ===
            0 &&
          !fetchedSince(since)
      );
    }, ms);
  });

const onAction = (win: Window, watcher: ActionWatcher): (() => void) => {
  let hub = HUBS.get(win);

  if (!hub) {
    hub = createHub(win);
    HUBS.set(win, hub);
  }

  const owner = hub;

  owner.watchers.add(watcher);

  return () => {
    owner.watchers.delete(watcher);

    if (owner.watchers.size === 0 && HUBS.get(win) === owner) {
      owner.stop();
      HUBS.delete(win);
    }
  };
};

export type { Action, ActionCause, ActionStart, ActionWatcher };
export { deepActive, navigationOf, onAction, stillFor };
