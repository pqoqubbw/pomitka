import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";
import { vi } from "vitest";

import { launchBrowser } from "../../../packages/pomitka/src/cli/chrome";
import type { Browser } from "../../../packages/pomitka/src/cli/chrome";
import { isRecord } from "../src/protocol";

const COUNTS =
  /: (?<certain>\d+) problems?, (?<review>\d+) to review(?<checking>, still checking)?/u;

type Pages = Record<string, string>;

type Tab = {
  tabId: string;
  pageId: string;
  session: string;
  mark: string;
  chromeId?: number;
};

type Harness = {
  origin: string;
  other: string;
  open: (path: string) => Promise<Tab>;
  openUrl: (url: string) => Promise<Tab>;
  click: (tab: Tab) => Promise<void>;
  badge: (tab: Tab) => Promise<{ text: string; title: string }>;
  text: (tab: Tab) => Promise<string>;
  title: (tab: Tab) => Promise<string>;
  evaluate: (tab: Tab, expression: string) => Promise<unknown>;
  pressTab: (tab: Tab) => Promise<void>;
  press: (tab: Tab, act: string) => Promise<void>;
  navigate: (tab: Tab, url: string) => Promise<void>;
  restartWorker: () => Promise<void>;
  logs: () => string[];
  screenshot: (tab: Tab) => Promise<string>;
  close: () => Promise<void>;
  healthy: () => Promise<boolean>;
};

const DIST = fileURLToPath(new URL("../dist", import.meta.url));
const IIFE = fileURLToPath(
  new URL("../../../packages/pomitka/dist/pomitka.iife.js", import.meta.url)
);
const STEP_MS = 100;
const CALL_MS = 5000;
const WORKER_MS = 15_000;
const LOADED = `location.protocol !== "about:" && document.readyState === "complete"`;

const limited = async <T>(call: Promise<T>, what: string): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      call,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`${what} got no answer in ${CALL_MS} ms`));
        }, CALL_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
};

const serve = async (pages: Pages): Promise<Server> => {
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://x").pathname;

    if (path === "/pomitka.iife.js") {
      response.writeHead(200, { "content-type": "text/javascript" });
      response.end(readFileSync(IIFE));

      return;
    }

    const page = pages[path];

    if (page !== undefined && path.endsWith(".png")) {
      response.writeHead(200, {
        "content-type": "image/png",
        "last-modified": "Mon, 21 Dec 2020 02:55:50 GMT",
      });

      response.end(Buffer.from(page, "base64"));

      return;
    }

    response.writeHead(page === undefined ? 404 : 200, {
      "content-type": path.endsWith(".svg") ? "image/svg+xml" : "text/html",
    });

    response.end(page ?? "<!doctype html><title>missing</title>");
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      resolve();
    });
  });

  return server;
};

const portOf = (server: Server): number => {
  const address = server.address();

  return isRecord(address) ? (address as AddressInfo).port : 0;
};

const valueOf = (response: unknown): unknown =>
  isRecord(response) && isRecord(response.result)
    ? response.result.value
    : undefined;

const targetsOf = async (
  browser: Browser,
  type: string
): Promise<Record<string, unknown>[]> => {
  const response = await limited(
    browser.cdp.send("Target.getTargets", { filter: [{ type }] }),
    "Target.getTargets"
  );

  return isRecord(response) && Array.isArray(response.targetInfos)
    ? response.targetInfos.filter(isRecord)
    : [];
};

type DomNode = {
  nodeId: number;
  attributes?: string[];
  children?: DomNode[];
  shadowRoots?: DomNode[];
};

const findAct = (node: DomNode, act: string): number | null => {
  const attributes = node.attributes ?? [];

  for (let index = 0; index < attributes.length; index += 2) {
    if (attributes[index] === "data-act" && attributes[index + 1] === act) {
      return node.nodeId;
    }
  }

  for (const child of [...(node.shadowRoots ?? []), ...(node.children ?? [])]) {
    const found = findAct(child, act);

    if (found !== null) {
      return found;
    }
  }

  return null;
};

const marked = (url: string, mark: string): string =>
  `${url}${url.includes("?") ? "&" : "?"}tab=${mark}`;

const startHarness = async (pages: Pages): Promise<Harness> => {
  const [main, second] = await Promise.all([serve(pages), serve(pages)]);
  const origin = `http://localhost:${portOf(main)}`;
  const other = `http://127.0.0.1:${portOf(second)}`;
  const browser = await launchBrowser({
    binary: chromium.executablePath(),
    flags: ["--enable-unsafe-extension-debugging"],
  });
  const cdp = {
    on: browser.cdp.on,
    send: async (
      method: string,
      params?: Record<string, unknown>,
      session?: string
    ): Promise<unknown> =>
      await limited(browser.cdp.send(method, params, session), method),
  };
  const logged: string[] = [];

  cdp.on("Runtime.exceptionThrown", (params) => {
    logged.push(`exception ${JSON.stringify(params).slice(0, 600)}`);
  });

  cdp.on("Runtime.consoleAPICalled", (params) => {
    logged.push(`console ${JSON.stringify(params).slice(0, 600)}`);
  });

  const loaded = await cdp.send("Extensions.loadUnpacked", { path: DIST });
  const id = isRecord(loaded) && typeof loaded.id === "string" ? loaded.id : "";

  const initialTabs = await targetsOf(browser, "tab");
  const known = new Set<unknown>(initialTabs.map((target) => target.targetId));

  let cachedWorker: { session: string; target: unknown } | null = null;

  const workerSession = async (): Promise<string> => {
    const live = await targetsOf(browser, "service_worker");

    if (
      cachedWorker &&
      live.some((target) => target.targetId === cachedWorker?.target)
    ) {
      return cachedWorker.session;
    }

    return await vi.waitFor(
      async () => {
        const workers = await targetsOf(browser, "service_worker");
        const worker = workers.find((target) =>
          String(target.url).includes(id)
        );
        const attached = worker
          ? await cdp.send("Target.attachToTarget", {
              flatten: true,
              targetId: worker.targetId,
            })
          : null;

        if (
          !worker ||
          !isRecord(attached) ||
          typeof attached.sessionId !== "string"
        ) {
          throw new Error("the extension service worker did not start");
        }

        cachedWorker = { session: attached.sessionId, target: worker.targetId };

        return attached.sessionId;
      },
      { interval: STEP_MS, timeout: WORKER_MS }
    );
  };

  const inWorker = async (expression: string): Promise<unknown> => {
    try {
      return valueOf(
        await cdp.send(
          "Runtime.evaluate",
          { awaitPromise: true, expression, returnByValue: true },
          await workerSession()
        )
      );
    } catch (error) {
      cachedWorker = null;
      throw error;
    }
  };

  const healthy = async (): Promise<boolean> => {
    try {
      return (await inWorker("true")) === true;
    } catch {
      return false;
    }
  };

  await workerSession();

  let opened = 0;

  const openUrl = async (url: string): Promise<Tab> => {
    opened += 1;

    const mark = String(opened);
    const created = await cdp.send("Target.createTarget", {
      url: marked(url, mark),
    });
    const pageId =
      isRecord(created) && typeof created.targetId === "string"
        ? created.targetId
        : "";
    const tabs = await targetsOf(browser, "tab");
    const tab = tabs.find((target) => !known.has(target.targetId));

    known.add(tab?.targetId);

    const attached = await cdp.send("Target.attachToTarget", {
      flatten: true,
      targetId: pageId,
    });
    const session =
      isRecord(attached) && typeof attached.sessionId === "string"
        ? attached.sessionId
        : "";

    await cdp.send("Runtime.enable", {}, session);

    const tabId = typeof tab?.targetId === "string" ? tab.targetId : "";

    return { mark, pageId, session, tabId };
  };

  const open = async (path: string): Promise<Tab> =>
    await openUrl(`${origin}${path}`);

  const evaluate = async (tab: Tab, expression: string): Promise<unknown> =>
    valueOf(
      await cdp.send(
        "Runtime.evaluate",
        { awaitPromise: true, expression, returnByValue: true },
        tab.session
      )
    );

  const pressTab = async (tab: Tab): Promise<void> => {
    await cdp.send(
      "Emulation.setFocusEmulationEnabled",
      { enabled: true },
      tab.session
    );

    for (const type of ["rawKeyDown", "keyUp"]) {
      await cdp.send(
        "Input.dispatchKeyEvent",
        { code: "Tab", key: "Tab", type, windowsVirtualKeyCode: 9 },
        tab.session
      );
    }
  };

  const press = async (tab: Tab, act: string): Promise<void> => {
    const center = await vi.waitFor(
      async () => {
        const { root } = (await cdp.send(
          "DOM.getDocument",
          { depth: -1, pierce: true },
          tab.session
        )) as { root: DomNode };
        const nodeId = findAct(root, act);

        if (nodeId === null) {
          throw new Error(`no ${act} on the page`);
        }

        const { model } = (await cdp.send(
          "DOM.getBoxModel",
          { nodeId },
          tab.session
        )) as { model: { content: number[] } };
        const [left = 0, top = 0] = model.content;
        const right = model.content[4] ?? left;
        const bottom = model.content[5] ?? top;

        return { x: (left + right) / 2, y: (top + bottom) / 2 };
      },
      { interval: STEP_MS, timeout: STEP_MS * 50 }
    );

    for (const type of ["mousePressed", "mouseReleased"]) {
      await cdp.send(
        "Input.dispatchMouseEvent",
        { button: "left", clickCount: 1, type, ...center },
        tab.session
      );
    }
  };

  const urlOf = async (tab: Tab): Promise<string> =>
    String(await evaluate(tab, "location.href"));

  const badge = async (tab: Tab): Promise<{ text: string; title: string }> => {
    if (tab.chromeId === undefined) {
      const url = await urlOf(tab);
      const found = await inWorker(`(async () => {
        const [match] = await chrome.tabs.query({ url: ${JSON.stringify(url)} });
        return match ? match.id : null;
      })()`);

      if (typeof found === "number") {
        tab.chromeId = found;
      }
    }

    if (tab.chromeId === undefined) {
      return { text: "", title: "" };
    }

    const value = await inWorker(`(async () => ({
      text: await chrome.action.getBadgeText({ tabId: ${tab.chromeId} }),
      title: await chrome.action.getTitle({ tabId: ${tab.chromeId} }),
    }))()`);

    return isRecord(value)
      ? { text: String(value.text), title: String(value.title) }
      : { text: "", title: "" };
  };

  const text = async (tab: Tab): Promise<string> => {
    const shown = await badge(tab);
    const groups = COUNTS.exec(shown.title)?.groups;

    if (shown.text !== "" || groups === undefined) {
      return shown.text === "" ? "" : `badge:${shown.text}`;
    }

    if (Number(groups.certain) > 0) {
      return groups.certain ?? "";
    }

    if (Number(groups.review) > 0) {
      return groups.review ?? "";
    }

    return groups.checking === undefined ? "0" : "…";
  };

  const title = async (tab: Tab): Promise<string> => {
    const shown = await badge(tab);

    return shown.title;
  };

  const screenshot = async (tab: Tab): Promise<string> => {
    await cdp.send(
      "Emulation.setDeviceMetricsOverride",
      { deviceScaleFactor: 1, height: 900, mobile: false, width: 1280 },
      tab.session
    );

    const shot = await cdp.send(
      "Page.captureScreenshot",
      { format: "png" },
      tab.session
    );

    return isRecord(shot) && typeof shot.data === "string" ? shot.data : "";
  };

  const ready = async (tab: Tab): Promise<void> => {
    await vi.waitFor(
      async () => {
        if ((await evaluate(tab, LOADED)) !== true) {
          throw new Error("the page did not finish loading");
        }
      },
      { interval: STEP_MS, timeout: STEP_MS * 50 }
    );
  };

  const click = async (tab: Tab): Promise<void> => {
    await ready(tab);
    await cdp.send("Target.activateTarget", { targetId: tab.tabId });

    await cdp.send("Extensions.triggerAction", { id, targetId: tab.tabId });
  };

  const navigate = async (tab: Tab, url: string): Promise<void> => {
    await cdp.send(
      "Page.navigate",
      { url: marked(url, tab.mark) },
      tab.session
    );
  };

  const restartWorker = async (): Promise<void> => {
    const workers = await targetsOf(browser, "service_worker");
    const worker = workers.find((target) => String(target.url).includes(id));

    if (worker) {
      await cdp.send("Target.closeTarget", { targetId: worker.targetId });
    }
  };

  const close = async (): Promise<void> => {
    browser.cdp.close();
    browser.kill();

    await Promise.all(
      [main, second].map(async (server) => {
        await new Promise<void>((resolve) => {
          server.close(() => {
            resolve();
          });
        });
      })
    );
  };

  return {
    badge,
    click,
    close,
    evaluate,
    healthy,
    logs: () => [...logged],
    navigate,
    open,
    openUrl,
    origin,
    other,
    press,
    pressTab,
    restartWorker,
    screenshot,
    text,
    title,
  };
};

export type { Harness };
export { startHarness };
