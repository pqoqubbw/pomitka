import { DOC } from "../core/doc";
import { tagOf } from "../core/dom";
import { microtask } from "../core/native";
import type { Instance } from "../instance";
import { headlineOf, valueOf } from "../report/describe";
import type { Change, Issue } from "../types";
import { precedes } from "../watch/store";
import { createOverlay } from "./overlay";
import type { Shown } from "./overlay";
import { REPLAY_BLOCK } from "./replay";

const OWN_PREFIX = "pomitka";
const FRESH_MS = 1400;
const RAISE_CAP = 20;
const RAISE_WINDOW_MS = 1000;
const REMOUNT_CAP = 3;
const FULL_SHARE = 16;

type Group = Shown & { worst: Issue };

const byKey = (a: Issue, b: Issue): number => (a.key < b.key ? -1 : 1);

const byPosition = (a: Group, b: Group): number =>
  precedes(a.worst, b.worst) ? -1 : 1;

const HOST_STYLE =
  "position:fixed !important;inset:0 !important;width:100vw !important;height:100vh !important;max-width:none !important;max-height:none !important;margin:0 !important;padding:0 !important;border:0 !important;background:transparent !important;overflow:visible !important;pointer-events:none !important;color-scheme:light dark !important;";

const isOwnTarget = (target: EventTarget | null): boolean =>
  target instanceof Element && tagOf(target).startsWith(OWN_PREFIX);

const mountHost = (
  mark: string,
  mode: ShadowRootMode
): { host: HTMLElement; shadow: ShadowRoot } => {
  const host = DOC.createElement(document, "pomitka-root");

  host.className = REPLAY_BLOCK;
  host.dataset.pomitka = mark;
  host.setAttribute("popover", "manual");
  host.style.cssText = HOST_STYLE;

  const shadow = host.attachShadow({ mode });

  DOC.documentElement(document).append(host);
  host.showPopover();

  return { host, shadow };
};

type AttachOptions = { closed?: boolean };

const attachOverlay = (
  instance: Instance,
  options: AttachOptions = {}
): (() => void) => {
  const { host, shadow } = mountHost(
    `${instance.id}@${instance.version}`,
    options.closed === true ? "closed" : "open"
  );
  let remounts: number[] = [];
  const overlay = createOverlay(shadow);
  const fresh = new Set<string>();
  let freshTimer = 0;
  let lastChange: Change | null = null;
  let raises: number[] = [];

  const members = new Map<Element, Map<string, Issue>>();
  const owners = new Map<string, Element>();
  const touched = new Set<Element>();
  let applied = 0;
  let primed = false;

  const put = (issue: Issue): void => {
    const { el, key } = issue;

    if (el === DOC.documentElement(document)) {
      return;
    }

    const list = members.get(el);

    if (list) {
      list.set(key, issue);
    } else {
      members.set(el, new Map([[key, issue]]));
    }

    owners.set(key, el);
    touched.add(el);
  };

  const drop = (key: string): void => {
    const el = owners.get(key);

    if (!el) {
      return;
    }

    owners.delete(key);
    touched.add(el);

    const list = members.get(el);

    list?.delete(key);

    if (list?.size === 0) {
      members.delete(el);
    }
  };

  const absorb = (change: Change): void => {
    if (change.id <= applied) {
      return;
    }

    applied = change.id;

    for (const issue of change.resolved) {
      drop(issue.key);
    }

    for (const issue of change.added) {
      put(issue);
    }

    for (const issue of change.changed) {
      put(issue);
    }
  };

  const groupOf = (el: Element, list: Iterable<Issue>): Group | null => {
    let group: Group | null = null;

    for (const issue of list) {
      if (group) {
        group.issues.push(issue);
        group.fresh ||= fresh.has(issue.key);

        if (issue.tier === "certain" && group.worst.tier !== "certain") {
          group.tier = "certain";
          group.worst = issue;
        }
      } else {
        group = {
          active: false,
          el,
          fresh: fresh.has(issue.key),
          issues: [issue],
          text: "",
          tier: issue.tier,
          worst: issue,
        };
      }
    }

    if (group) {
      const { worst } = group;
      const rule = instance.ruleOf(worst.rule);
      const extra =
        group.issues.filter((issue) => issue.tier === group.tier).length - 1;
      const label = rule ? valueOf(worst, rule) : worst.rule;

      group.text = extra > 0 ? `${label} +${extra}` : label;
    }

    return group;
  };

  const rebuild = (): void => {
    const lists = new Map<Element, Issue[]>();

    members.clear();
    owners.clear();

    for (const issue of instance.issues()) {
      put(issue);

      if (issue.el !== DOC.documentElement(document) && issue.el.isConnected) {
        const list = lists.get(issue.el);

        if (list) {
          list.push(issue);
        } else {
          lists.set(issue.el, [issue]);
        }
      }
    }

    const groups: Shown[] = [];

    for (const [el, list] of lists) {
      const group = groupOf(el, list);

      if (group) {
        groups.push(group);
      }
    }

    touched.clear();
    primed = true;
    overlay.setShown(groups);
  };

  const sync = (): void => {
    if (!primed || touched.size * FULL_SHARE > owners.size) {
      rebuild();

      return;
    }

    const groups: Group[] = [];
    const removed: Element[] = [];

    for (const el of touched) {
      const list = members.get(el);
      const group =
        list && el.isConnected
          ? groupOf(el, [...list.values()].toSorted(byKey))
          : null;

      if (group) {
        groups.push(group);
      } else {
        removed.push(el);
      }
    }

    touched.clear();
    overlay.applyShown(groups.toSorted(byPosition), removed);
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
    DOC.documentElement(document).append(host);
    host.showPopover();
  };

  const touchFresh = (): void => {
    for (const key of fresh) {
      const el = owners.get(key);

      if (el) {
        touched.add(el);
      }
    }
  };

  const onPass = (passes: number): void => {
    remount();

    if (lastChange && passes > 1) {
      touchFresh();
      fresh.clear();

      for (const issue of lastChange.added) {
        fresh.add(issue.key);
      }

      touchFresh();
      window.clearTimeout(freshTimer);

      freshTimer = window.setTimeout(() => {
        touchFresh();
        fresh.clear();
        sync();
      }, FRESH_MS);
    }

    lastChange = null;
    sync();
  };

  const onPick = (event: MouseEvent): void => {
    if (!event.isTrusted || !event.altKey) {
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
    microtask(() => {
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
    DOC.removeEventListener(document, "toggle", raise, true);
    DOC.removeEventListener(document, "fullscreenchange", onFullscreen);
    DOC.removeEventListener(document, "click", onPick, true);
    host.remove();
  };

  unsubscribe = instance.subscribe((event) => {
    if (event.type === "change") {
      lastChange = event.change;
      absorb(event.change);
    } else if (event.type === "pass") {
      onPass(event.stats.passes);
    } else if (event.type === "destroy") {
      detach();
    }
  });

  DOC.addEventListener(document, "toggle", raise, true);
  DOC.addEventListener(document, "fullscreenchange", onFullscreen);
  DOC.addEventListener(document, "click", onPick, true);
  sync();

  return detach;
};

export type { AttachOptions };
export { attachOverlay };
