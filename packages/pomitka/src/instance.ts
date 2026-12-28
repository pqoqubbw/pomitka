import { DOC } from "./core/doc";
import { tagOf } from "./core/dom";
import { holdsReleased } from "./core/later";
import { ownOf } from "./core/own";
import { anonymousId, claim, release } from "./core/registry";
import type { Entry } from "./core/registry";
import { createChains } from "./core/source";
import type { SourceResolver } from "./core/source";
import type { WcagVersion } from "./core/wcag";
import { OFF, detachNothing } from "./noop";
import { createAnswers, memoryAnswers } from "./report/answers";
import type { AnswerEntry, AnswerStorage } from "./report/answers";
import { markdownOf } from "./report/describe";
import { issuesJson, reportOf } from "./report/json";
import type { IssueJson, Report } from "./report/json";
import { RULES } from "./rules";
import type {
  Answer,
  Change,
  Counts,
  Issue,
  Rule,
  Stats,
  Target,
  TargetSize,
} from "./types";
import { VERSION } from "./version";
import { createEngine } from "./watch/engine";

type PomitkaOptions = {
  id?: string;
  root?: Element;
  level?: Target;
  wcag?: WcagVersion;
  targetSize?: TargetSize;
  answers?: AnswerStorage;
  rules?: readonly Rule[];
  ignore?: readonly string[];
  isOwn?: (el: Element) => boolean;
  sources?: readonly SourceResolver[];
  shadowRootOf?: (el: Element) => ShadowRoot | null;
};

type PomitkaEvent =
  | {
      type: "snapshot";
      seq: number;
      issues: readonly Issue[];
      level: Target;
      stats: Stats;
    }
  | { type: "checking"; seq: number }
  | { type: "change"; seq: number; change: Change; counts: Counts }
  | { type: "pass"; seq: number; stats: Stats; counts: Counts }
  | { type: "settled"; seq: number; stats: Stats; counts: Counts }
  | { type: "level"; seq: number; level: Target }
  | {
      type: "error";
      seq: number;
      message: string;
      error: unknown;
      rule?: string;
    }
  | { type: "destroy"; seq: number };

type Listener = (event: PomitkaEvent) => void;

type Hooks = { onError?: (message: string, error: unknown) => void };

type Instance = {
  readonly id: string;
  readonly version: string;
  readonly root: Element;
  destroy: () => void;
  subscribe: (listener: Listener, options?: { replay?: boolean }) => () => void;
  issues: () => readonly Issue[];
  report: () => Report;
  json: (issues?: readonly Issue[]) => IssueJson[];
  markdown: (issues?: readonly Issue[]) => string;
  level: () => Target;
  setLevel: (level: Target) => void;
  wcag: () => WcagVersion;
  targetSize: () => TargetSize;
  answer: (findingId: string, value: Answer | null) => boolean;
  answers: () => AnswerEntry[];
  rescan: () => void;
  stats: () => Stats;
  settled: (timeout?: number) => Promise<boolean>;
  ruleOf: (id: string) => Rule | undefined;
  destroyed: () => boolean;
};

const OWN_PREFIX = "pomitka";
const SETTLE_PATIENCE_MS = 8000;

const PATIENT_PART = 0.8;

const SETTLE_POLL_MS = 50;
const SETTLE_TIMEOUT_MS = 10_000;

const FLUSHES = new WeakMap<Instance, () => Promise<void>>();

const flushOf = (instance: Instance): (() => Promise<void>) | undefined =>
  FLUSHES.get(instance);

const isOwnElement = (el: Element): boolean => tagOf(el).startsWith(OWN_PREFIX);

const validSelectors = (list: readonly string[]): string[] =>
  list.filter((selector) => {
    try {
      DOC.createDocumentFragment(document).querySelector(selector);

      return true;
    } catch {
      return false;
    }
  });

const NO_BODY = "pomitka: no body to check here; pass a root";

const bodyless = (id: string, level: Target): Instance => {
  const error = new TypeError(NO_BODY);
  const entry: Entry = { destroy: detachNothing, id, version: VERSION };

  claim(entry);
  release(entry);

  return {
    ...OFF,
    id,
    level: () => level,
    get root(): Element {
      throw error;
    },
    subscribe: (listener, subscription = {}) => {
      if (subscription.replay === true) {
        try {
          listener({
            issues: [],
            level,
            seq: 1,
            stats: OFF.stats(),
            type: "snapshot",
          });

          listener({ error, message: NO_BODY, seq: 1, type: "error" });
        } catch (error_) {
          console.error("pomitka: a listener failed", error_);
        }
      }

      return detachNothing;
    },
  };
};

const mayOwe = (patient: boolean, stirred: boolean): boolean =>
  patient && stirred;

const createInstance = (
  given: PomitkaOptions,
  defaults: readonly Rule[],
  hooks: Hooks = {}
): Instance => {
  const options = ownOf(given);
  const root: Element | null = options.root ?? DOC.body(document);

  if (root === null) {
    return bodyless(options.id ?? anonymousId(), options.level ?? "aa");
  }

  if (root.ownerDocument !== document) {
    throw new TypeError(
      "pomitka: the root must be in the document this copy runs in; run pomitka inside the frame instead"
    );
  }

  const id = options.id ?? anonymousId();
  const listeners = new Set<Listener>();
  const chains = createChains(options.sources);
  let level: Target = options.level ?? "aa";
  const wcag: WcagVersion = options.wcag === "2.1" ? "2.1" : "2.2";
  const targetSize: TargetSize =
    options.targetSize === 44 || options.targetSize === 48
      ? options.targetSize
      : 24;
  const rules = options.rules ?? defaults;

  const catalog = new Map(rules.map((rule) => [rule.meta.id, rule]));
  const answers = createAnswers(options.answers ?? memoryAnswers(), (rule) =>
    catalog.get(rule)
  );

  let seq = 0;
  let destroyed = false;
  let settledSent = false;
  let watching = false;

  const notify = (listener: Listener, event: PomitkaEvent): void => {
    try {
      listener(event);
    } catch (error) {
      console.error("pomitka: a listener failed", error);
    }
  };

  const emit = (event: PomitkaEvent): void => {
    for (const listener of listeners) {
      notify(listener, event);
    }
  };

  const bump = (): number => {
    seq += 1;

    return seq;
  };

  const engine = createEngine({
    annotate: answers.annotate,
    follow: options.root === undefined,
    ...(options.shadowRootOf ? { shadowRootOf: options.shadowRootOf } : {}),
    ignore: validSelectors(options.ignore ?? []),
    isOwn: options.isOwn ?? isOwnElement,
    onCheck: () => {
      settledSent = false;
      emit({ seq: bump(), type: "checking" });
    },
    onError: (message, error, rule) => {
      if (hooks.onError) {
        hooks.onError(message, error);
      } else if (listeners.size === 0) {
        console.error(message, error);
      }

      emit({
        error,
        message,
        seq: bump(),
        type: "error",
        ...(rule === undefined ? {} : { rule }),
      });
    },
    root,
    rules,
    target: level,
    targetSize,
    wcag,
  });

  const calm = (): boolean => {
    if (destroyed || engine.stats.passes === 0) {
      return false;
    }

    engine.drain();

    return engine.idle();
  };

  const restBy = (deadline: number): Promise<void> | null => {
    const left = deadline - performance.now();

    return destroyed || left <= 0
      ? null
      : engine.rest(Math.min(SETTLE_POLL_MS, left));
  };

  const mustWait = (spare: boolean, patient: boolean): boolean =>
    !patient && spare && engine.pending();

  const calmBy = async (
    deadline: number,
    patience: number,
    after: number,
    spare: boolean,
    released: number
  ): Promise<boolean> => {
    const patient = performance.now() < patience;

    if (engine.loading()) {
      const rest = restBy(deadline);

      if (rest === null) {
        return false;
      }

      await rest;

      return await calmBy(
        deadline,
        patience,
        patient ? engine.stats.passes + 1 : after,
        patient || spare,
        released
      );
    }

    if (calm()) {
      return true;
    }

    const now = holdsReleased();
    const owed = mayOwe(patient, spare || now !== released);
    const last = mustWait(spare, patient);
    const done = !last && engine.stats.passes >= after;

    if (done && !(owed && engine.pending())) {
      return true;
    }

    if (
      done &&
      !(await engine.lookNow()) &&
      !engine.loading() &&
      !(holdsReleased() !== now && engine.pending())
    ) {
      return true;
    }

    const rest = restBy(deadline);

    if (rest === null) {
      return false;
    }

    await rest;

    return await calmBy(
      deadline,
      patience,
      done || last ? engine.stats.passes + 1 : after,
      owed && !done,
      now
    );
  };

  const settled = async (timeout = SETTLE_TIMEOUT_MS): Promise<boolean> => {
    const deadline = performance.now() + timeout;
    const patience =
      performance.now() + Math.min(SETTLE_PATIENCE_MS, timeout * PATIENT_PART);
    const released = holdsReleased();

    engine.drain();

    const after = engine.stats.passes + (engine.stats.checking ? 2 : 1);

    await engine.rest(Math.min(SETTLE_POLL_MS, timeout));

    return await calmBy(deadline, patience, after, true, released);
  };

  const watchSettled = async (): Promise<void> => {
    if (watching) {
      return;
    }

    watching = true;

    const quiet = await settled();

    watching = false;

    if (destroyed || settledSent) {
      return;
    }

    if (quiet) {
      settledSent = true;

      emit({
        counts: engine.counts(),
        seq: bump(),
        stats: { ...engine.stats },
        type: "settled",
      });
    } else {
      await watchSettled();
    }
  };

  const issues = (): readonly Issue[] => [...engine.issues.values()];

  const json = (list: readonly Issue[] = issues()): IssueJson[] =>
    issuesJson(list, engine.ruleOf, chains.chainOf);

  const markdown = (list: readonly Issue[] = issues()): string =>
    list
      .flatMap((issue) => {
        const rule = engine.ruleOf(issue.rule);

        return rule ? [markdownOf(issue, rule, chains.chainOf)] : [];
      })
      .join("\n\n");

  const subscribe = (
    listener: Listener,
    subscription: { replay?: boolean } = {}
  ): (() => void) => {
    if (subscription.replay === true) {
      notify(listener, {
        issues: issues(),
        level,
        seq,
        stats: { ...engine.stats },
        type: "snapshot",
      });
    }

    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  };

  const setLevel = (target: Target): void => {
    if (destroyed || target === level) {
      return;
    }

    level = target;
    engine.setTarget(target);
    emit({ level, seq: bump(), type: "level" });
  };

  const entry: Entry = { destroy: detachNothing, id, version: VERSION };

  const destroy = (): void => {
    if (destroyed) {
      return;
    }

    destroyed = true;
    engine.stop();

    release(entry);
    emit({ seq: bump(), type: "destroy" });
    listeners.clear();
  };

  entry.destroy = destroy;

  engine.subscribe((changed, partial) => {
    const change = engine.last();
    const counts = engine.counts();

    if (changed && change) {
      emit({ change, counts, seq: bump(), type: "change" });
    }

    if (partial === true) {
      return;
    }

    emit({ counts, seq: bump(), stats: { ...engine.stats }, type: "pass" });

    void watchSettled();
  });

  claim(entry);
  engine.start();

  const report = (): Report =>
    reportOf(issues(), engine.ruleOf, {
      chainOf: chains.chainOf,
      level,
      stats: { ...engine.stats },
      unchecked: 0,
      wcag,
    });

  const answer = (findingId: string, value: Answer | null): boolean => {
    if (destroyed || !answers.answer(findingId, value, issues())) {
      return false;
    }

    engine.refresh();

    return true;
  };

  const instance: Instance = {
    answer,
    answers: answers.list,
    destroy,
    destroyed: () => destroyed,
    id,
    issues,
    json,
    level: () => level,
    markdown,
    report,
    rescan: () => {
      chains.clear();
      engine.rescan();
    },
    get root() {
      return engine.root();
    },
    ruleOf: engine.ruleOf,
    setLevel,
    settled,
    stats: () => ({ ...engine.stats }),
    subscribe,
    targetSize: () => targetSize,
    version: VERSION,
    wcag: () => wcag,
  };

  FLUSHES.set(instance, engine.flushNow);

  return instance;
};

const createPomitka = (given: PomitkaOptions = {}): Instance =>
  createInstance(given, RULES);

export type { Instance, Listener, PomitkaEvent, PomitkaOptions };
export { createInstance, createPomitka, flushOf, isOwnElement };
