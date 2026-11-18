import { wait } from "./live/keyboard";
import { noop } from "./noop";
import { headlineOf, markdownOf, valueOf } from "./report/describe";
import { guard } from "./report/guard";
import type { Hiding, Probe } from "./report/guard";
import { reportOf } from "./report/json";
import type { Report } from "./report/json";
import { RULES } from "./rules";
import type { Issue, Options, Rule, Stats, Target } from "./types";
import { HEADLESS } from "./ui/headless";
import { createOverlay } from "./ui/overlay";
import type { Shown } from "./ui/overlay";
import { createEngine } from "./watch/engine";

type Pomitka = {
  guard: (probes: readonly Probe[]) => Hiding[];
  issues: () => Issue[];
  level: () => Target;
  markdown: () => string;
  report: () => Report;
  settled: (timeout?: number) => Promise<boolean>;
  rescan: () => void;
  setLevel: (level: Target) => void;
  stats: () => Stats;
  stop: () => void;
};

const OWN_PREFIX = "pomitka";
const SETTLE_POLL_MS = 50;
const SETTLE_TIMEOUT_MS = 10_000;
const QUIET_FRAMES = 2;
const FRESH_MS = 1400;
const LEVEL_KEY = "pomitka:level";

const HOST_STYLE =
  "position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;overflow:visible;pointer-events:none;color-scheme:light dark;";

const SCOPE: typeof globalThis & { pomitka?: Pomitka } = globalThis;

const isOwn = (el: Element): boolean => el.localName.startsWith(OWN_PREFIX);

const validSelectors = (list: readonly string[]): string[] =>
  list.filter((selector) => {
    try {
      document.createDocumentFragment().querySelector(selector);

      return true;
    } catch {
      return false;
    }
  });

const storedLevel = (): Target | null => {
  try {
    const value = localStorage.getItem(LEVEL_KEY);

    return value === "aa" || value === "aaa" ? value : null;
  } catch {
    return null;
  }
};

const storeLevel = (level: Target): boolean => {
  try {
    localStorage.setItem(LEVEL_KEY, level);

    return true;
  } catch {
    return false;
  }
};

const mountHost = (): { host: HTMLElement; shadow: ShadowRoot } => {
  const host = document.createElement("pomitka-root");

  host.setAttribute("popover", "manual");
  host.style.cssText = HOST_STYLE;

  const shadow = host.attachShadow({ mode: "open" });

  document.documentElement.append(host);
  host.showPopover();

  return { host, shadow };
};

const start = (options: Options = {}): Pomitka => {
  if (!("showPopover" in HTMLElement.prototype)) {
    console.warn(
      "pomitka needs the popover api, so it stays off in this browser"
    );

    return noop;
  }

  SCOPE.pomitka?.stop();

  const rules: readonly Rule[] = options.rules ?? RULES;
  const { host, shadow } = mountHost();
  const overlay = options.overlay === false ? HEADLESS : createOverlay(shadow);
  const fresh = new Set<string>();
  let freshTimer = 0;
  let level: Target = options.level ?? storedLevel() ?? "aa";

  const engine = createEngine({
    ignore: validSelectors(options.ignore ?? []),
    isOwn,
    root: options.root ?? document.body,
    rules,
    target: level,
  });

  const ruleFor = (issue: Issue): Rule | undefined => engine.ruleOf(issue.rule);

  const sync = (): void => {
    const groups = new Map<Element, Shown & { worst: Issue }>();

    for (const issue of engine.issues.values()) {
      if (issue.el !== document.documentElement && issue.el.isConnected) {
        const group = groups.get(issue.el);

        if (group) {
          group.issues.push(issue);
          group.fresh ||= fresh.has(issue.key);

          if (issue.tier === "certain" && group.worst.tier !== "certain") {
            group.tier = "certain";
            group.worst = issue;
          }
        } else {
          groups.set(issue.el, {
            active: false,
            el: issue.el,
            fresh: fresh.has(issue.key),
            issues: [issue],
            text: "",
            tier: issue.tier,
            worst: issue,
          });
        }
      }
    }

    for (const group of groups.values()) {
      const rule = ruleFor(group.worst);
      const extra =
        group.issues.filter((issue) => issue.tier === group.tier).length - 1;
      const label = rule ? valueOf(group.worst, rule) : group.worst.rule;

      group.text = extra > 0 ? `${label} +${extra}` : label;
    }

    overlay.setShown([...groups.values()]);
  };

  const onCommit = (): void => {
    const last = engine.timeline.at(-1);

    if (last && engine.stats.passes > 1) {
      fresh.clear();

      for (const issue of last.added) {
        fresh.add(issue.key);
      }

      window.clearTimeout(freshTimer);

      freshTimer = window.setTimeout(() => {
        fresh.clear();
        sync();
      }, FRESH_MS);
    }

    sync();
  };

  const markdownFor = (list: Issue[]): string =>
    list
      .flatMap((issue) => {
        const rule = ruleFor(issue);

        return rule ? [markdownOf(issue, rule)] : [];
      })
      .join("\n\n");

  const onPick = (event: MouseEvent): void => {
    if (!event.altKey) {
      return;
    }

    const el = overlay.pick(event.clientX, event.clientY);

    if (!el) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const list = [...engine.issues.values()].filter((issue) => issue.el === el);
    const [first] = list;
    const rule = first ? ruleFor(first) : undefined;

    if (first && rule) {
      console.groupCollapsed(`pomitka: ${headlineOf(first, rule)}`);
      console.info(markdownFor(list));
      console.info(el);
      console.groupEnd();
    }
  };

  const raise = (event: Event): void => {
    if (
      event.target === host ||
      !(event instanceof ToggleEvent) ||
      event.newState !== "open"
    ) {
      return;
    }

    queueMicrotask(() => {
      if (host.isConnected) {
        host.hidePopover();
        host.showPopover();
      }
    });
  };

  const stop = (): void => {
    engine.stop();
    overlay.destroy();
    window.clearTimeout(freshTimer);
    document.removeEventListener("toggle", raise, true);
    document.removeEventListener("click", onPick, true);
    host.remove();

    if (SCOPE.pomitka?.stop === stop) {
      delete SCOPE.pomitka;
    }
  };

  const setLevel = (next: Target): void => {
    level = next;
    storeLevel(next);
    engine.setTarget(next);
  };

  const settled = async (timeout = SETTLE_TIMEOUT_MS): Promise<boolean> => {
    const deadline = performance.now() + timeout;

    const step = async (quiet: number): Promise<boolean> => {
      if (quiet >= QUIET_FRAMES) {
        return true;
      }

      if (performance.now() > deadline) {
        return false;
      }

      await wait(SETTLE_POLL_MS);

      return await step(
        engine.idle() && engine.stats.passes > 0 ? quiet + 1 : 0
      );
    };

    return await step(0);
  };

  const api: Pomitka = {
    guard,
    issues: () => [...engine.issues.values()],
    level: () => level,
    markdown: () => markdownFor([...engine.issues.values()]),
    report: () =>
      reportOf([...engine.issues.values()], engine.ruleOf, {
        level,
        stats: { ...engine.stats },
        unchecked: engine.unchecked(),
      }),
    rescan: engine.rescan,
    setLevel,
    settled,
    stats: () => ({ ...engine.stats }),
    stop,
  };

  document.addEventListener("toggle", raise, true);
  document.addEventListener("click", onPick, true);
  SCOPE.pomitka = api;
  engine.subscribe(onCommit);
  sync();
  engine.start();

  return api;
};

export type { Pomitka };
export { start };
