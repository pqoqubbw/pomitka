import { vi } from "vitest";

import { hexOf } from "../src/core/color";
import { capitalize } from "../src/core/text";
import { headlineOf } from "../src/report/describe";
import type {
  Finding,
  Issue,
  Rule,
  SheetRow,
  Target,
  Tier,
} from "../src/types";
import { copyOf } from "../src/ui/card/body";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

type Made = Omit<Finding, "rule" | "tier"> & { readonly tier?: Tier };

type Spot = { readonly rule: Rule; readonly at?: string };

type Planted = Spot & {
  readonly made?: Made;
  readonly issue?: () => Issue;
  readonly level?: Target;
  readonly after?: () => void;
};

type Shown = {
  readonly line: string;
  readonly sheet: readonly string[];
  readonly title: string;
};

const SIGNS = { "": "", "+": "+ ", "-": "− " } as const;

const WAIT = 5000;

const STEP = 50;

const RUN: { engine: Engine | null } = { engine: null };

const rowText = (row: SheetRow): string => {
  if (row.kind === "note") {
    return `// ${row.text}`;
  }

  const swatch = row.swatch === undefined ? "" : `[${hexOf(row.swatch)}] `;
  const ratio = row.ratio === undefined ? "" : ` ${row.ratio}`;

  return `${SIGNS[row.sign]}${swatch}${row.text}${ratio}`;
};

const shownOf = (issue: Issue, rule: Rule): Shown => {
  const copy = copyOf(issue, rule);

  return {
    line: copy.line,
    sheet: copy.sheet.map(rowText),
    title: capitalize(headlineOf(issue, rule)),
  };
};

const elementOf = (item: Spot): Element | null =>
  item.at === undefined
    ? (document.body.firstElementChild ?? document.body)
    : document.querySelector(item.at);

const madeOf = (item: Spot, made: Made): Issue => {
  const el = elementOf(item);

  if (el === null) {
    throw new Error(`no ${item.at}`);
  }

  return {
    ...made,
    el,
    first: 0,
    key: item.rule.meta.id,
    rule: item.rule.meta.id,
    tier: made.tier ?? item.rule.meta.tier ?? "review",
  };
};

const foundIn = (engine: Engine, item: Spot): Issue | undefined => {
  const el = item.at === undefined ? null : document.querySelector(item.at);

  return [...engine.issues.values()].find(
    (issue) =>
      issue.rule === item.rule.meta.id && (el === null || issue.el === el)
  );
};

const waitFor = async (check: () => boolean): Promise<boolean> => {
  try {
    return await vi.waitUntil(check, { interval: STEP, timeout: WAIT });
  } catch {
    return false;
  }
};

const BLANK = "about:blank";

const frameLoaded = (frame: HTMLIFrameElement): boolean => {
  const doc = frame.contentDocument;
  const src = frame.getAttribute("src")?.trim() ?? "";
  const pending = frame.hasAttribute("srcdoc") || (src !== "" && src !== BLANK);

  return (
    doc !== null &&
    doc.readyState === "complete" &&
    !(pending && doc.URL === BLANK)
  );
};

const nextLoad = async (frame: HTMLIFrameElement): Promise<void> => {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`an iframe did not load within ${WAIT} ms`));
    }, WAIT);

    frame.addEventListener(
      "load",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
  });
};

const loaded = async (frame: HTMLIFrameElement): Promise<void> => {
  if (!frameLoaded(frame)) {
    await nextLoad(frame);
    await loaded(frame);
  }
};

const issueOf = async (item: Planted): Promise<Issue | undefined> => {
  await Promise.all([...document.querySelectorAll("iframe")].map(loaded));

  if (item.issue !== undefined) {
    return item.issue();
  }

  if (item.made !== undefined) {
    return madeOf(item, item.made);
  }

  const audited = await audit(item.level ?? "aa", [item.rule]);

  RUN.engine = audited;
  item.after?.();
  await settle(audited);
  await waitFor(() => foundIn(audited, item) !== undefined);

  return foundIn(audited, item);
};

const stopAudit = (): void => {
  RUN.engine?.stop();
  RUN.engine = null;
};

export type { Made, Shown };
export { SIGNS, issueOf, madeOf, rowText, shownOf, stopAudit, waitFor };
