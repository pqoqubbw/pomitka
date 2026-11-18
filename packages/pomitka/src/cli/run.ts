import { readFileSync } from "node:fs";

import type { Hiding, Probe as GuardProbe } from "../report/guard";
import { hash } from "../report/json";
import type { Report } from "../report/json";
import type { Scheme } from "./args";
import { isRecord } from "./cdp";
import type { CdpClient } from "./cdp";
import type { Level } from "./config";
import { failWith, failureOf, messageOf } from "./failure";
import type { Failure } from "./failure";

type Session = { cdp: CdpClient; sessionId: string; label: string };

type Probe = { kind: string; text: string };

type Phase = "loading" | "waiting" | "scrolling" | "done";

type Run = {
  url: string;
  report: Report;
  complete: boolean;
  seconds: number;
  hidden?: Hiding[];
  error?: Failure;
};

type AuditOptions = {
  level: Level;
  scheme: Scheme;
  label: (url: string) => string;
  probes?: ReadonlyMap<string, GuardProbe[]>;
  phase?: (phase: Phase, url: string) => void;
};

const IIFE_URL = new URL("pomitka.iife.js", import.meta.url);

const RETRY_MS = 60_000;
const RETRY_STEP_MS = 500;
const LOAD_TIMEOUT_MS = 30_000;
const HTTP_ERROR_STATUS = 400;
const OVERLAY_DELAY_MS = 400;
const MAX_FRAMES = 20;
const SCAN_BUDGET_MS = 45_000;
const VIEWPORT = { height: 800, width: 1280 };

const REFUSED = /ERR_CONNECTION_REFUSED/u;
const NET_ERROR = /^net::ERR_/u;
const TIMED_OUT = /timed out after/u;
const CLOSED = /connection closed/u;
const MS_PER_SECOND = 1000;
const LIBRARY_FRAME = /^\s*at .*(?:node_modules|node:internal|<anonymous>)/u;
const OVERLAY_LINES = 40;

const overlayText = (text: string): string => {
  const lines = text
    .trim()
    .split("\n")
    .filter((line) => !LIBRARY_FRAME.test(line));

  return lines.length > OVERLAY_LINES
    ? [...lines.slice(0, OVERLAY_LINES), "…"].join("\n")
    : lines.join("\n");
};

const PROBE = `(() => {
  const vite = document.querySelector("vite-error-overlay");

  if (vite) {
    const root = vite.shadowRoot ? vite.shadowRoot.querySelector(".window") || vite.shadowRoot.host : vite;
    const text = root.innerText || root.textContent || vite.shadowRoot?.textContent || "";

    return { kind: "vite", text };
  }

  const next = document.querySelector("nextjs-portal");
  const dialog = next && next.shadowRoot
    ? next.shadowRoot.querySelector("[data-nextjs-dialog], [data-nextjs-dialog-overlay]")
    : null;

  if (dialog && (dialog.textContent || "").trim() !== "") {
    return { kind: "next", text: dialog.innerText || dialog.textContent };
  }

  return null;
})()`;

const scanScript = (frame: boolean): string => `(async () => {
  const lens = globalThis[Symbol.for("pomitka.cli")]?.instance;

  if (!lens) {
    return null;
  }

  if (${frame ? "true" : "false"} && (innerWidth < 2 || innerHeight < 2 || location.href === "about:blank")) {
    return null;
  }

  const MAX = 20;
  const BUDGET = ${SCAN_BUDGET_MS};
  const STEP = 10000;
  const started = performance.now();
  const left = () => Math.max(0, BUDGET - (performance.now() - started));
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  const total = () => Math.max(
    document.documentElement.scrollHeight,
    document.body ? document.body.scrollHeight : 0
  );

  for (let step = 0; step < MAX && left() > 0; step += 1) {
    await lens.settled(Math.min(STEP, left()));

    const next = (step + 1) * innerHeight;

    if (next >= total() || step === MAX - 1) {
      break;
    }

    scrollTo(0, next);
    await pause(60);
  }

  scrollTo(0, 0);
  await pause(60);

  const settled = await lens.settled(Math.max(1000, Math.min(STEP, left())));
  const flush = globalThis[Symbol.for("pomitka.cli")]?.flush;

  if (!settled && flush) {
    await flush();
  }

  return { settled, report: lens.report() };
})()`;

const SCAN = scanScript(false);
const FRAME_SCAN = scanScript(true);

const guardScript = (probes: readonly GuardProbe[]): string =>
  `(() => { const cli = globalThis[Symbol.for("pomitka.cli")]; return cli ? cli.guard(${JSON.stringify(probes)}) : []; })()`;

const isHiding = (value: unknown): value is Hiding =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.how === "string";

const ignore = (error: unknown): unknown => error;

const sleep = async (ms: number): Promise<void> => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

const isReport = (value: unknown): value is Report =>
  isRecord(value) &&
  value.schema === "pomitka/1" &&
  typeof value.url === "string" &&
  Array.isArray(value.issues) &&
  isRecord(value.counts);

const isProbe = (value: unknown): value is Probe =>
  isRecord(value) &&
  typeof value.kind === "string" &&
  typeof value.text === "string";

const scriptOf = (level: Level): string => {
  let source = "";

  try {
    source = readFileSync(IIFE_URL, "utf-8");
  } catch {
    throw failWith({
      details: [
        "dist/pomitka.iife.js is missing",
        "reinstall pomitka, or run the build in a checkout",
      ],
      headline: "failed to load the pomitka page script.",
      reason: "install_error",
    });
  }

  return `globalThis.__POMITKA__ = ${JSON.stringify({ cli: true, force: true, level, overlay: false })};\n${source}`;
};

const thrownText = (details: Record<string, unknown>): string => {
  const { exception, text } = details;
  const description =
    isRecord(exception) && typeof exception.description === "string"
      ? exception.description
      : "";

  return (
    (description || (typeof text === "string" ? text : "")).split("\n")[0] ?? ""
  );
};

const evaluate = async (
  { cdp, label, sessionId }: Session,
  expression: string,
  contextId?: number
): Promise<unknown> => {
  const response = await cdp.send(
    "Runtime.evaluate",
    {
      awaitPromise: true,
      expression,
      returnByValue: true,
      ...(contextId === undefined ? {} : { contextId }),
    },
    sessionId
  );

  if (!isRecord(response)) {
    return undefined;
  }

  if (isRecord(response.exceptionDetails)) {
    const thrown = thrownText(response.exceptionDetails);

    throw failWith({
      debug: JSON.stringify(response.exceptionDetails),
      details: thrown === "" ? [] : [thrown],
      headline: `couldn't check ${label}: the page threw an error`,
      reason: "page_error",
    });
  }

  return isRecord(response.result) ? response.result.value : undefined;
};

type DocResponse = { frameId: string; status: number };

const mainStatusOf = (
  responses: readonly DocResponse[],
  frameId: string
): number | undefined =>
  responses.findLast((entry) => entry.frameId === frameId)?.status;

const waitUpTo = async (promise: Promise<void>, ms: number): Promise<void> => {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    await Promise.race([
      promise,
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
};

const watchNavigation = (cdp: CdpClient, sessionId: string) => {
  const responses: DocResponse[] = [];
  const gate: { release: (() => void) | null } = { release: null };

  const stopLoad = cdp.on("Page.loadEventFired", (_params, from) => {
    if (from === sessionId) {
      gate.release?.();
    }
  });

  const stopResponse = cdp.on("Network.responseReceived", (params, from) => {
    if (from !== sessionId || !isRecord(params) || params.type !== "Document") {
      return;
    }

    const { frameId, response } = params;

    if (
      typeof frameId === "string" &&
      isRecord(response) &&
      typeof response.status === "number"
    ) {
      responses.push({ frameId, status: response.status });
    }
  });

  return {
    arm: async (): Promise<void> => {
      responses.length = 0;

      await new Promise<void>((resolve) => {
        gate.release = resolve;
      });
    },
    responses,
    stop: (): void => {
      stopLoad();
      stopResponse();
    },
  };
};

const netText = (errorText: string): string =>
  errorText.startsWith("net::ERR_")
    ? errorText.replace(NET_ERROR, "").replaceAll("_", " ").toLowerCase()
    : errorText;

const loadFailure = (label: string, errorText: string): Error =>
  failWith({
    debug: errorText,
    details: REFUSED.test(errorText)
      ? [
          `nothing answered for ${RETRY_MS / MS_PER_SECOND} s`,
          "start the dev server, then check again",
        ]
      : [],
    headline: `couldn't load ${label}: ${netText(errorText)}`,
    reason: "page_error",
  });

const navigate = async (
  session: Session,
  url: string,
  onWait: () => void
): Promise<number | undefined> => {
  const { cdp, sessionId } = session;
  const deadline = Date.now() + RETRY_MS;
  const watch = watchNavigation(cdp, sessionId);
  let waiting = false;

  try {
    for (;;) {
      const loaded = watch.arm();
      const response = await cdp.send("Page.navigate", { url }, sessionId);
      const errorText =
        isRecord(response) && typeof response.errorText === "string"
          ? response.errorText
          : "";

      if (errorText === "") {
        const frameId =
          isRecord(response) && typeof response.frameId === "string"
            ? response.frameId
            : "";

        await waitUpTo(loaded, LOAD_TIMEOUT_MS);

        return mainStatusOf(watch.responses, frameId);
      }

      if (REFUSED.test(errorText) && Date.now() < deadline) {
        if (!waiting) {
          waiting = true;
          onWait();
        }

        await sleep(RETRY_STEP_MS);
      } else {
        throw loadFailure(session.label, errorText);
      }
    }
  } finally {
    watch.stop();
  }
};

type FrameContext = { sessionId: string; contextId: number; frameId: string };

type Frames = {
  contexts: () => FrameContext[];
  stop: () => void;
};

const mediaOf = (scheme: Scheme): Record<string, unknown> => ({
  features: [{ name: "prefers-color-scheme", value: scheme }],
});

const frameTracker = (
  cdp: CdpClient,
  sessionId: string,
  script: string,
  scheme: Scheme
): Frames => {
  const sessions = new Set([sessionId]);
  const contexts = new Map<string, FrameContext>();

  const prepare = async (child: string): Promise<void> => {
    await cdp.send("Page.enable", {}, child).catch(ignore);

    await cdp
      .send("Emulation.setEmulatedMedia", mediaOf(scheme), child)
      .catch(ignore);

    await cdp
      .send("Page.addScriptToEvaluateOnNewDocument", { source: script }, child)
      .catch(ignore);

    await cdp.send("Runtime.enable", {}, child).catch(ignore);

    await cdp
      .send(
        "Target.setAutoAttach",
        { autoAttach: true, flatten: true, waitForDebuggerOnStart: true },
        child
      )
      .catch(ignore);

    await cdp.send("Runtime.runIfWaitingForDebugger", {}, child).catch(ignore);
  };

  const offs = [
    cdp.on("Runtime.executionContextCreated", (params, from) => {
      if (from === undefined || !sessions.has(from) || !isRecord(params)) {
        return;
      }

      const { context } = params;

      if (
        isRecord(context) &&
        typeof context.id === "number" &&
        isRecord(context.auxData) &&
        context.auxData.isDefault === true &&
        typeof context.auxData.frameId === "string"
      ) {
        contexts.set(`${from}:${context.id}`, {
          contextId: context.id,
          frameId: context.auxData.frameId,
          sessionId: from,
        });
      }
    }),
    cdp.on("Runtime.executionContextDestroyed", (params, from) => {
      if (isRecord(params)) {
        contexts.delete(`${from ?? ""}:${String(params.executionContextId)}`);
      }
    }),
    cdp.on("Runtime.executionContextsCleared", (_params, from) => {
      for (const [key, entry] of contexts) {
        if (entry.sessionId === from) {
          contexts.delete(key);
        }
      }
    }),
    cdp.on("Target.attachedToTarget", (params, from) => {
      if (
        from === undefined ||
        !sessions.has(from) ||
        !isRecord(params) ||
        typeof params.sessionId !== "string" ||
        !isRecord(params.targetInfo)
      ) {
        return;
      }

      const child = params.sessionId;

      if (params.targetInfo.type === "iframe") {
        sessions.add(child);
        void prepare(child);
      } else {
        void cdp
          .send("Runtime.runIfWaitingForDebugger", {}, child)
          .catch(ignore);
      }
    }),
  ];

  return {
    contexts: () => [...contexts.values()],
    stop: () => {
      for (const off of offs) {
        off();
      }
    },
  };
};

const mainFrameOf = async (session: Session): Promise<string> => {
  const tree = await session.cdp.send(
    "Page.getFrameTree",
    {},
    session.sessionId
  );

  return isRecord(tree) &&
    isRecord(tree.frameTree) &&
    isRecord(tree.frameTree.frame) &&
    typeof tree.frameTree.frame.id === "string"
    ? tree.frameTree.frame.id
    : "";
};

type FrameScan = { key: string; report: Report; settled: boolean };

const treeOrder = async (session: Session): Promise<string[]> => {
  const tree = await session.cdp
    .send("Page.getFrameTree", {}, session.sessionId)
    .catch(ignore);
  const order: string[] = [];

  const visit = (node: unknown): void => {
    if (!isRecord(node)) {
      return;
    }

    if (isRecord(node.frame) && typeof node.frame.id === "string") {
      order.push(node.frame.id);
    }

    if (Array.isArray(node.childFrames)) {
      for (const child of node.childFrames) {
        visit(child);
      }
    }
  };

  visit(isRecord(tree) ? tree.frameTree : null);

  return order;
};

const frameKeyOf = (url: string): string => {
  try {
    const parsed = new URL(url);

    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return url;
  }
};

const scanFrames = async (
  session: Session,
  frames: readonly FrameContext[]
): Promise<FrameScan[]> => {
  const order = await treeOrder(session);

  const rank = (frame: FrameContext): number => {
    const index = order.indexOf(frame.frameId);

    return index === -1 ? order.length : index;
  };

  const sorted = frames.toSorted((a, b) => rank(a) - rank(b));
  const results = await Promise.all(
    sorted.map(async (frame) => {
      try {
        return await evaluate(
          { ...session, sessionId: frame.sessionId },
          FRAME_SCAN,
          frame.contextId
        );
      } catch {
        return null;
      }
    })
  );
  const seen = new Map<string, number>();

  return results
    .flatMap((value) =>
      isRecord(value) && isReport(value.report)
        ? [{ report: value.report, settled: value.settled === true }]
        : []
    )
    .slice(0, MAX_FRAMES)
    .map((scan) => {
      const base = frameKeyOf(scan.report.url);
      const count = (seen.get(base) ?? 0) + 1;

      seen.set(base, count);

      return { ...scan, key: count === 1 ? base : `${base}#${count}` };
    });
};

const mergeFrames = (main: Report, frames: readonly FrameScan[]): Report => {
  const extra = frames.flatMap(({ key, report }) =>
    report.issues.map((issue) => ({
      ...issue,
      frame: report.url,
      id: hash(`${key}|${issue.id}`),
    }))
  );

  if (extra.length === 0) {
    return main;
  }

  const issues = [...main.issues, ...extra];

  return {
    ...main,
    counts: {
      certain: issues.filter((issue) => issue.tier === "certain").length,
      review: issues.filter((issue) => issue.tier === "review").length,
    },
    issues,
    unchecked:
      main.unchecked +
      frames.reduce((sum, frame) => sum + frame.report.unchecked, 0),
  };
};

const openSession = async (
  cdp: CdpClient,
  label: string
): Promise<Session & { id: string }> => {
  const created = await cdp.send("Target.createTarget", { url: "about:blank" });
  const id =
    isRecord(created) && typeof created.targetId === "string"
      ? created.targetId
      : "";
  const attached = await cdp.send("Target.attachToTarget", {
    flatten: true,
    targetId: id,
  });
  const sessionId =
    isRecord(attached) && typeof attached.sessionId === "string"
      ? attached.sessionId
      : "";

  if (id === "" || sessionId === "") {
    throw failWith({
      headline: `couldn't open a chrome tab for ${label}`,
      reason: "browser_error",
    });
  }

  return { cdp, id, label, sessionId };
};

const shellOf = (url: string, level: Level, scheme: Scheme): Report => ({
  at: new Date().toISOString(),
  colorScheme: scheme,
  counts: { certain: 0, review: 0 },
  issues: [],
  level,
  schema: "pomitka/1",
  stats: { checked: 0, checking: false, ms: 0, passes: 0 },
  unchecked: 0,
  url,
  version: "",
  viewport: VIEWPORT,
});

const failureFor = (label: string, error: unknown): Failure => {
  const known = failureOf(error);

  if (known !== null) {
    return known;
  }

  const message = messageOf(error);

  if (TIMED_OUT.test(message)) {
    return {
      debug: message,
      headline: `couldn't check ${label}: chrome stopped answering`,
      reason: "page_error",
    };
  }

  return {
    debug: message,
    headline: CLOSED.test(message)
      ? `couldn't check ${label}: chrome closed the connection`
      : `couldn't check ${label}`,
    reason: CLOSED.test(message) ? "browser_error" : "page_error",
  };
};

const prepareTab = async (
  session: Session,
  script: string,
  scheme: Scheme
): Promise<void> => {
  const { cdp, sessionId } = session;

  await cdp.send("Page.enable", {}, sessionId);
  await cdp.send("Network.enable", {}, sessionId);
  await cdp.send("Runtime.enable", {}, sessionId);

  await cdp.send(
    "Target.setAutoAttach",
    { autoAttach: true, flatten: true, waitForDebuggerOnStart: true },
    sessionId
  );

  await cdp.send(
    "Emulation.setDeviceMetricsOverride",
    { deviceScaleFactor: 1, mobile: false, ...VIEWPORT },
    sessionId
  );

  await cdp.send("Emulation.setEmulatedMedia", mediaOf(scheme), sessionId);

  await cdp.send(
    "Page.addScriptToEvaluateOnNewDocument",
    { source: script },
    sessionId
  );
};

const auditUrl = async (
  cdp: CdpClient,
  url: string,
  script: string,
  options: AuditOptions
): Promise<Run> => {
  const label = options.label(url);
  const phase = options.phase ?? ignore;
  const probes = options.probes?.get(url) ?? [];
  const session = await openSession(cdp, label);
  const { sessionId } = session;

  const off = cdp.on("Page.javascriptDialogOpening", (_params, from) => {
    if (from === sessionId) {
      cdp
        .send("Page.handleJavaScriptDialog", { accept: true }, sessionId)
        .catch(ignore);
    }
  });

  const frames = frameTracker(cdp, sessionId, script, options.scheme);

  try {
    await prepareTab(session, script, options.scheme);

    const status = await navigate(session, url, () => {
      phase("waiting", url);
    });

    await sleep(OVERLAY_DELAY_MS);

    const probe = await evaluate(session, PROBE);

    if (isProbe(probe)) {
      throw failWith({
        details: overlayText(probe.text).split("\n"),
        headline: `couldn't check ${label}: the page shows a ${probe.kind === "vite" ? "vite" : "next.js"} error overlay`,
        reason: "page_error",
      });
    }

    if (status !== undefined && status >= HTTP_ERROR_STATUS) {
      throw failWith({
        headline: `couldn't load ${label}: http ${status}`,
        reason: "page_error",
      });
    }

    phase("scrolling", url);

    const started = performance.now();
    const scanned = await evaluate(session, SCAN);
    const seconds = Math.round((performance.now() - started) / MS_PER_SECOND);

    if (!isRecord(scanned) || !isReport(scanned.report)) {
      throw failWith({
        debug: "the cli registry was missing after load",
        details: [
          "the page may block inline scripts, or chrome may lack popover support",
        ],
        headline: `couldn't start pomitka on ${label}`,
        reason: "page_error",
      });
    }

    const hidden =
      probes.length === 0 ? [] : await evaluate(session, guardScript(probes));
    const main = await mainFrameOf(session);
    const children = await scanFrames(
      session,
      frames.contexts().filter((frame) => frame.frameId !== main)
    );

    return {
      complete:
        scanned.settled === true && children.every((child) => child.settled),
      hidden: Array.isArray(hidden)
        ? hidden.filter((item) => isHiding(item))
        : [],
      report: mergeFrames(scanned.report, children),
      seconds,
      url,
    };
  } finally {
    off();
    frames.stop();

    await cdp
      .send("Target.closeTarget", { targetId: session.id })
      .catch(ignore);
  }
};

const auditAll = async (
  cdp: CdpClient,
  urls: readonly string[],
  options: AuditOptions
): Promise<Run[]> => {
  const script = scriptOf(options.level);
  const runs: Run[] = [];

  for (const url of urls) {
    options.phase?.("loading", url);

    try {
      runs.push(await auditUrl(cdp, url, script, options));
    } catch (error) {
      runs.push({
        complete: false,
        error: failureFor(options.label(url), error),
        report: shellOf(url, options.level, options.scheme),
        seconds: 0,
        url,
      });
    }

    options.phase?.("done", url);
  }

  return runs;
};

export type { AuditOptions, Phase, Run };
export { auditAll, isReport, overlayText };
