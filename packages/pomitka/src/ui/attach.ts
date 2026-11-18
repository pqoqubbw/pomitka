import type { Instance } from "../instance";
import { headlineOf, valueOf } from "../report/describe";
import type { Change, Issue } from "../types";
import { createOverlay } from "./overlay";
import type { Shown } from "./overlay";

const OWN_PREFIX = "pomitka";
const FRESH_MS = 1400;
const RAISE_CAP = 20;
const RAISE_WINDOW_MS = 1000;
const REMOUNT_CAP = 3;

const HOST_STYLE =
  "position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;overflow:visible;pointer-events:none;color-scheme:light dark;";

const isOwnTarget = (target: EventTarget | null): boolean =>
  target instanceof Element && target.localName.startsWith(OWN_PREFIX);

const mountHost = (mark: string): { host: HTMLElement; shadow: ShadowRoot } => {
  const host = document.createElement("pomitka-root");

  host.dataset.pomitka = mark;
  host.setAttribute("popover", "manual");
  host.style.cssText = HOST_STYLE;

  const shadow = host.attachShadow({ mode: "open" });

  document.documentElement.append(host);
  host.showPopover();

  return { host, shadow };
};

const attachOverlay = (instance: Instance): (() => void) => {
  const { host, shadow } = mountHost(`${instance.id}@${instance.version}`);
  let remounts: number[] = [];
  const overlay = createOverlay(shadow);
  const fresh = new Set<string>();
  let freshTimer = 0;
  let lastChange: Change | null = null;
  let raises: number[] = [];

  const sync = (): void => {
    const groups = new Map<Element, Shown & { worst: Issue }>();

    for (const issue of instance.issues()) {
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
      const rule = instance.ruleOf(group.worst.rule);
      const extra =
        group.issues.filter((issue) => issue.tier === group.tier).length - 1;
      const label = rule ? valueOf(group.worst, rule) : group.worst.rule;

      group.text = extra > 0 ? `${label} +${extra}` : label;
    }

    overlay.setShown([...groups.values()]);
  };

  const remount = (): void => {
    if (host.isConnected) {
      return;
    }

    const now = performance.now();

    remounts = remounts.filter((at) => now - at < RAISE_WINDOW_MS);

    if (remounts.length >= REMOUNT_CAP) {
      return;
    }

    remounts.push(now);
    document.documentElement.append(host);
    host.showPopover();
  };

  const onPass = (passes: number): void => {
    remount();

    if (lastChange && passes > 1) {
      fresh.clear();

      for (const issue of lastChange.added) {
        fresh.add(issue.key);
      }

      window.clearTimeout(freshTimer);

      freshTimer = window.setTimeout(() => {
        fresh.clear();
        sync();
      }, FRESH_MS);
    }

    lastChange = null;
    sync();
  };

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

    const list = instance.issues().filter((issue) => issue.el === el);
    const [first] = list;
    const rule = first ? instance.ruleOf(first.rule) : undefined;

    if (first && rule) {
      console.groupCollapsed(`pomitka: ${headlineOf(first, rule)}`);
      console.info(instance.markdown(list));
      console.info(el);
      console.groupEnd();
    }
  };

  const canRaise = (): boolean => {
    const now = performance.now();

    raises = raises.filter((at) => now - at < RAISE_WINDOW_MS);

    if (raises.length >= RAISE_CAP) {
      return false;
    }

    raises.push(now);

    return true;
  };

  const lift = (): void => {
    queueMicrotask(() => {
      if (host.isConnected) {
        host.hidePopover();
        host.showPopover();
      }
    });
  };

  const onFullscreen = (): void => {
    if (canRaise()) {
      lift();
    }
  };

  const raise = (event: Event): void => {
    if (
      isOwnTarget(event.target) ||
      !(event instanceof ToggleEvent) ||
      event.newState !== "open" ||
      !canRaise()
    ) {
      return;
    }

    lift();
  };

  let unsubscribe: (() => void) | null = null;

  const detach = (): void => {
    unsubscribe?.();
    unsubscribe = null;
    overlay.destroy();
    window.clearTimeout(freshTimer);
    document.removeEventListener("toggle", raise, true);
    document.removeEventListener("fullscreenchange", onFullscreen);
    document.removeEventListener("click", onPick, true);
    host.remove();
  };

  unsubscribe = instance.subscribe((event) => {
    if (event.type === "change") {
      lastChange = event.change;
    } else if (event.type === "pass") {
      onPass(event.stats.passes);
    } else if (event.type === "destroy") {
      detach();
    }
  });

  document.addEventListener("toggle", raise, true);
  document.addEventListener("fullscreenchange", onFullscreen);
  document.addEventListener("click", onPick, true);
  sync();

  return detach;
};

export { attachOverlay };
