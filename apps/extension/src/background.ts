import { LEVEL_KEY, PORT_NAME, isFromPage, isTarget } from "./protocol";
import type { Summary, Target, ToPage } from "./protocol";

type Frames = Map<chrome.runtime.Port, Summary>;

const TABS = new Map<number, Frames>();
const GENERATIONS = new Map<number, number>();
const CLICKS = new Map<number, Promise<void>>();

const generationOf = (tabId: number): number => GENERATIONS.get(tabId) ?? 0;

const bump = (tabId: number): void => {
  GENERATIONS.set(tabId, generationOf(tabId) + 1);
};

const CERTAIN_COLOR = "#B23232";
const QUIET_COLOR = "#5C5C5C";
const BADGE_MAX = 999;
const LEVEL_MENU = { aa: "level-aa", aaa: "level-aaa" } as const;
const IDLE_TITLE = "Check this page with pomitka";
const ON_ICON = { 16: "icons/16.png", 32: "icons/32.png" };
const OFF_ICON = { 16: "icons/off-16.png", 32: "icons/off-32.png" };
const STORE_HOSTS = new Set(["chromewebstore.google.com", "chrome.google.com"]);

const sessionKey = (tabId: number): string => `tab:${tabId}`;

const framesOf = (tabId: number): Frames => {
  const existing = TABS.get(tabId);

  if (existing) {
    return existing;
  }

  const created: Frames = new Map();

  TABS.set(tabId, created);

  return created;
};

const isOn = async (tabId: number): Promise<boolean> => {
  const items = await chrome.storage.session.get(sessionKey(tabId));

  return items[sessionKey(tabId)] === true;
};

const setOn = async (tabId: number, on: boolean): Promise<void> => {
  await (on
    ? chrome.storage.session.set({ [sessionKey(tabId)]: true })
    : chrome.storage.session.remove(sessionKey(tabId)));
};

const countText = (count: number): string =>
  count > BADGE_MAX ? `${BADGE_MAX}+` : String(count);

const plural = (count: number, word: string): string =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

const totalsOf = (
  frames: readonly Summary[]
): { certain: number; review: number; checking: boolean } => ({
  certain: frames.reduce((sum, frame) => sum + frame.certain, 0),
  checking: frames.length === 0 || frames.some((frame) => frame.checking),
  review: frames.reduce((sum, frame) => sum + frame.review, 0),
});

const titleOf = (frames: readonly Summary[], level: Target): string => {
  const { certain, review, checking } = totalsOf(frames);
  const copy = frames.find((frame) => frame.pageCopy !== null)?.pageCopy;
  const foreign = frames.find((frame) => frame.top)?.foreignFrames ?? 0;
  const lines = [
    `pomitka, WCAG 2.2 ${level.toUpperCase()}: ${plural(certain, "problem")}, ${review} to review${checking ? ", still checking" : ""}`,
  ];

  if (copy !== undefined && copy !== null) {
    lines.push(`This page runs ${copy}, so its own copy is shown.`);
  }

  if (foreign > 0) {
    lines.push(
      `${plural(foreign, "frame")} from other sites can't be checked from here.`
    );
  }

  lines.push("Click to turn off.");

  return lines.join("\n");
};

const storedLevel = async (): Promise<Target> => {
  const items = await chrome.storage.local.get(LEVEL_KEY);
  const value: unknown = items[LEVEL_KEY];

  return isTarget(value) ? value : "aa";
};

const render = async (tabId: number): Promise<void> => {
  const generation = generationOf(tabId);

  if (!(await isOn(tabId))) {
    return;
  }

  const level = await storedLevel();

  if (generation !== generationOf(tabId)) {
    return;
  }

  const frames = [...framesOf(tabId).values()];
  const { certain, review, checking } = totalsOf(frames);
  let text = "0";

  if (certain > 0) {
    text = countText(certain);
  } else if (review > 0) {
    text = countText(review);
  } else if (checking) {
    text = "…";
  }

  try {
    await Promise.all([
      chrome.action.setBadgeText({ tabId, text }),
      chrome.action.setBadgeBackgroundColor({
        color: certain > 0 ? CERTAIN_COLOR : QUIET_COLOR,
        tabId,
      }),
      chrome.action.setBadgeTextColor({ color: "#FFFFFF", tabId }),
      chrome.action.setTitle({
        tabId,
        title: titleOf(frames, level),
      }),
    ]);
  } catch {
    TABS.delete(tabId);
  }
};

const showOff = async (tabId: number, title = IDLE_TITLE): Promise<void> => {
  try {
    await Promise.all([
      chrome.action.setBadgeText({ tabId, text: "" }),
      chrome.action.setIcon({ path: OFF_ICON, tabId }),
      chrome.action.setTitle({ tabId, title }),
    ]);
  } catch {
    TABS.delete(tabId);
  }
};

const showOn = async (tabId: number): Promise<void> => {
  await Promise.all([
    chrome.action.setIcon({ path: ON_ICON, tabId }),
    chrome.action.setBadgeText({ tabId, text: "…" }),
    chrome.action.setBadgeBackgroundColor({ color: QUIET_COLOR, tabId }),
  ]);
};

const send = (tabId: number, message: ToPage): void => {
  for (const port of framesOf(tabId).keys()) {
    try {
      port.postMessage(message);
    } catch {
      framesOf(tabId).delete(port);
    }
  }
};

const unscriptable = (url: string | undefined): string | null => {
  if (url === undefined || url === "") {
    return "pomitka can't check this page.";
  }

  const parsed = new URL(url);

  if (parsed.protocol === "file:") {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return "pomitka can't check browser pages.";
  }

  return STORE_HOSTS.has(parsed.hostname)
    ? "Chrome doesn't let extensions check the Web Store."
    : null;
};

const inject = async (tabId: number): Promise<boolean> => {
  try {
    await chrome.scripting.executeScript({
      files: ["content.js"],
      target: { allFrames: true, tabId },
    });

    return true;
  } catch {
    return false;
  }
};

const injectOpen = async (port: chrome.runtime.Port): Promise<boolean> => {
  const tabId = port.sender?.tab?.id;
  const documentId = port.sender?.documentId;

  if (tabId === undefined || documentId === undefined || !(await isOn(tabId))) {
    return false;
  }

  try {
    await chrome.scripting.executeScript({
      files: ["open.js"],
      target: { documentIds: [documentId], tabId },
      world: "MAIN",
    });

    return true;
  } catch {
    return false;
  }
};

const turnOff = async (tabId: number, title?: string): Promise<void> => {
  bump(tabId);
  send(tabId, { type: "stop" });
  TABS.delete(tabId);
  await setOn(tabId, false);
  await showOff(tabId, title);
};

const turnOn = async (tab: chrome.tabs.Tab): Promise<void> => {
  const tabId = tab.id;

  if (tabId === undefined) {
    return;
  }

  const blocked = unscriptable(tab.url);

  if (blocked !== null) {
    await showOff(tabId, blocked);

    return;
  }

  if (
    tab.url?.startsWith("file:") === true &&
    !(await chrome.extension.isAllowedFileSchemeAccess())
  ) {
    await showOff(
      tabId,
      'To check local files, turn on "Allow access to file URLs" for pomitka in chrome://extensions.'
    );

    return;
  }

  bump(tabId);
  await setOn(tabId, true);
  await showOn(tabId);

  if (!(await inject(tabId))) {
    await turnOff(
      tabId,
      "pomitka couldn't open this page. Click to try again."
    );
  }
};

const onClicked = async (tab: chrome.tabs.Tab): Promise<void> => {
  if (tab.id === undefined) {
    return;
  }

  await ((await isOn(tab.id)) ? turnOff(tab.id) : turnOn(tab));
};

const greet = async (
  port: chrome.runtime.Port,
  tabId: number
): Promise<void> => {
  if (await isOn(tabId)) {
    await chrome.action.setIcon({ path: ON_ICON, tabId });
  } else {
    port.postMessage({ type: "stop" } satisfies ToPage);
  }
};

const MAX_COUNT = 99_999;
const PAGE_COPY = /^(?:pomitka \d{1,4}\.\d{1,4}\.\d{1,6}|an older pomitka)$/u;

const countOf = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(MAX_COUNT, Math.max(0, Math.floor(value)))
    : 0;

const summaryOf = (message: Summary, top: boolean): Summary => ({
  certain: countOf(message.certain),
  checking: message.checking,
  foreignFrames: countOf(message.foreignFrames),
  pageCopy:
    typeof message.pageCopy === "string" && PAGE_COPY.test(message.pageCopy)
      ? message.pageCopy
      : null,
  review: countOf(message.review),
  top,
  type: "summary",
});

const onConnect = (port: chrome.runtime.Port): void => {
  const tabId = port.sender?.tab?.id;

  if (
    port.name !== PORT_NAME ||
    tabId === undefined ||
    port.sender?.id !== chrome.runtime.id
  ) {
    return;
  }

  const top = port.sender.frameId === 0;

  const frames = framesOf(tabId);

  port.onMessage.addListener((message: unknown) => {
    if (!isFromPage(message)) {
      return;
    }

    if (message.type === "open") {
      void injectOpen(port);

      return;
    }

    if (message.type === "frames") {
      if (top) {
        void (async () => {
          if (await isOn(tabId)) {
            await inject(tabId);
          }
        })();
      }

      return;
    }

    frames.set(port, summaryOf(message, top));
    void render(tabId);
  });

  port.onDisconnect.addListener(() => {
    frames.delete(port);
    void render(tabId);
  });

  void greet(port, tabId);
};

const onUpdated = async (
  tabId: number,
  info: chrome.tabs.OnUpdatedInfo,
  tab: chrome.tabs.Tab
): Promise<void> => {
  if (info.discarded === true) {
    TABS.delete(tabId);

    return;
  }

  if (info.status !== "complete" || !(await isOn(tabId))) {
    return;
  }

  if (framesOf(tabId).size === 0) {
    await showOn(tabId);
  }

  if (unscriptable(tab.url) !== null || !(await inject(tabId))) {
    await turnOff(
      tabId,
      "pomitka turned off after the page moved to another site. Click to check it."
    );

    return;
  }

  await render(tabId);
};

const forget = (tabId: number): void => {
  TABS.delete(tabId);
  GENERATIONS.delete(tabId);
  CLICKS.delete(tabId);
};

const onReplaced = async (added: number, removed: number): Promise<void> => {
  const on = await isOn(removed);

  forget(removed);
  await setOn(removed, false);

  if (on) {
    await setOn(added, true);
    await showOn(added);
    await inject(added);
  }
};

const onRemoved = async (tabId: number): Promise<void> => {
  forget(tabId);
  await setOn(tabId, false);
};

const createMenus = async (): Promise<void> => {
  const level = await storedLevel();

  await chrome.contextMenus.removeAll();

  for (const target of ["aa", "aaa"] as const) {
    chrome.contextMenus.create({
      checked: level === target,
      contexts: ["action"],
      id: LEVEL_MENU[target],
      title: target === "aa" ? "Check WCAG A and AA" : "Also check AAA",
      type: "radio",
    });
  }
};

const levelOfMenu = (id: string | number): Target | null => {
  if (id === LEVEL_MENU.aa) {
    return "aa";
  }

  return id === LEVEL_MENU.aaa ? "aaa" : null;
};

const onMenu = async (info: chrome.contextMenus.OnClickData): Promise<void> => {
  const level = levelOfMenu(info.menuItemId);

  if (level === null) {
    return;
  }

  await chrome.storage.local.set({ [LEVEL_KEY]: level });

  for (const tabId of TABS.keys()) {
    send(tabId, { level, type: "level" });
    void render(tabId);
  }
};

const queued = async (tab: chrome.tabs.Tab): Promise<void> => {
  try {
    await onClicked(tab);
  } catch (error) {
    console.error("pomitka: the click failed", error);
  }
};

chrome.action.onClicked.addListener((tab) => {
  const tabId = tab.id ?? -1;
  const before = CLICKS.get(tabId) ?? Promise.resolve();
  const next = (async () => {
    await before;
    await queued(tab);
  })();

  CLICKS.set(tabId, next);
});

chrome.runtime.onConnect.addListener(onConnect);

chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  void onUpdated(tabId, info, tab);
});

chrome.tabs.onReplaced.addListener((added, removed) => {
  void onReplaced(added, removed);
});

chrome.tabs.onRemoved.addListener((tabId) => {
  void onRemoved(tabId);
});

chrome.runtime.onInstalled.addListener(() => {
  void createMenus();
});

chrome.contextMenus.onClicked.addListener((info) => {
  void onMenu(info);
});
