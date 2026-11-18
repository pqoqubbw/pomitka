import { readFileSync } from "node:fs";

import type { Hiding, Probe as GuardProbe } from "../report/guard";
import type { Report } from "../report/json";
import { connect, isRecord } from "./cdp";
import type { CdpClient } from "./cdp";
import type { Level } from "./config";
import type { Run } from "./format";

type Session = { cdp: CdpClient; sessionId: string };

type Probe = { kind: string; text: string };

const IIFE_URL = new URL("pomitka.iife.js", import.meta.url);

const RETRY_MS = 60_000;
const RETRY_STEP_MS = 500;
const LOAD_TIMEOUT_MS = 30_000;
const HTTP_ERROR_STATUS = 400;
const OVERLAY_DELAY_MS = 400;
const VIEWPORT = { height: 800, width: 1280 };

const REFUSED = /ERR_CONNECTION_REFUSED/u;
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

const SCAN = `(async () => {
  const lens = globalThis[Symbol.for("pomitka.cli")]?.instance;

  if (!lens) {
    return null;
  }

  const MAX = 20;
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  const total = () => Math.max(
    document.documentElement.scrollHeight,
    document.body ? document.body.scrollHeight : 0
  );

  for (let step = 0; step < MAX; step += 1) {
    await lens.settled();

    const next = (step + 1) * innerHeight;

    if (next >= total() || step === MAX - 1) {
      break;
    }

    scrollTo(0, next);
    await pause(60);
  }

  scrollTo(0, 0);
  await pause(60);

  const settled = await lens.settled();

  return { settled, report: lens.report() };
})()`;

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
    throw new Error(`${IIFE_URL.pathname} is missing, run the build first`);
  }

  return `globalThis.__POMITKA__ = ${JSON.stringify({ cli: true, force: true, level, overlay: false })};\n${source}`;
};

const evaluate = async (
  { cdp, sessionId }: Session,
  expression: string
): Promise<unknown> => {
  const response = await cdp.send(
    "Runtime.evaluate",
    { awaitPromise: true, expression, returnByValue: true },
    sessionId
  );

  if (!isRecord(response)) {
    return undefined;
  }

  if (isRecord(response.exceptionDetails)) {
    throw new Error(
      `the page threw while checking: ${JSON.stringify(response.exceptionDetails)}`
    );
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

const navigate = async (
  session: Session,
  url: string
): Promise<number | undefined> => {
  const { cdp, sessionId } = session;
  const deadline = Date.now() + RETRY_MS;
  const watch = watchNavigation(cdp, sessionId);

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
        await sleep(RETRY_STEP_MS);
      } else {
        throw new Error(`${url} could not be loaded: ${errorText}`);
      }
    }
  } finally {
    watch.stop();
  }
};

const openSession = async (
  cdp: CdpClient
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
    throw new Error("could not open a browser tab");
  }

  return { cdp, id, sessionId };
};

const auditUrl = async (
  cdp: CdpClient,
  url: string,
  level: Level,
  script: string,
  probes: readonly GuardProbe[]
): Promise<Run> => {
  const session = await openSession(cdp);
  const { sessionId } = session;

  const off = cdp.on("Page.javascriptDialogOpening", (_params, from) => {
    if (from === sessionId) {
      cdp
        .send("Page.handleJavaScriptDialog", { accept: true }, sessionId)
        .catch(ignore);
    }
  });

  try {
    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Network.enable", {}, sessionId);

    await cdp.send(
      "Emulation.setDeviceMetricsOverride",
      { deviceScaleFactor: 1, mobile: false, ...VIEWPORT },
      sessionId
    );

    await cdp.send(
      "Page.addScriptToEvaluateOnNewDocument",
      { source: script },
      sessionId
    );

    const status = await navigate(session, url);

    await sleep(OVERLAY_DELAY_MS);

    const probe = await evaluate(session, PROBE);

    if (isProbe(probe)) {
      const source = probe.kind === "vite" ? "vite" : "next.js";

      throw new Error(
        `${url} shows a ${source} error overlay:\n${overlayText(probe.text)}`
      );
    }

    if (status !== undefined && status >= HTTP_ERROR_STATUS) {
      throw new Error(`${url} responded with HTTP ${status}`);
    }

    const scanned = await evaluate(session, SCAN);

    if (!isRecord(scanned) || !isReport(scanned.report)) {
      throw new Error(
        `pomitka did not start on ${url} (is dist/pomitka.iife.js current, does the browser support popover?)`
      );
    }

    const hidden =
      probes.length === 0 ? [] : await evaluate(session, guardScript(probes));

    return {
      complete: scanned.settled === true,
      hidden: Array.isArray(hidden)
        ? hidden.filter((item) => isHiding(item))
        : [],
      report: scanned.report,
    };
  } finally {
    off();

    await cdp
      .send("Target.closeTarget", { targetId: session.id })
      .catch(ignore);
  }
};

const wsUrlOf = async (port: number): Promise<string> => {
  const response = await fetch(`http://127.0.0.1:${port}/json/version`);
  const body: unknown = await response.json();

  if (!isRecord(body) || typeof body.webSocketDebuggerUrl !== "string") {
    throw new Error("the browser did not expose a debugging socket");
  }

  return body.webSocketDebuggerUrl;
};

const auditAll = async (
  port: number,
  urls: readonly string[],
  level: Level,
  probes: ReadonlyMap<string, GuardProbe[]> = new Map()
): Promise<Run[]> => {
  const script = scriptOf(level);
  const cdp = await connect(await wsUrlOf(port));
  const runs: Run[] = [];

  try {
    for (const url of urls) {
      runs.push(await auditUrl(cdp, url, level, script, probes.get(url) ?? []));
    }
  } finally {
    cdp.close();
  }

  return runs;
};

export { auditAll, isReport, overlayText };
