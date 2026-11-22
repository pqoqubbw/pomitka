import { DOC } from "../core/doc";
import { tagOf } from "../core/dom";
import { microtask } from "../core/native";
import type { Instance } from "../instance";
import type { Change, Issue } from "../types";
import { precedes } from "../watch/store";
import { activeOf, isFine, shownOf } from "./answered";
import { CATEGORIES, byTier, categoryOf, chipOf } from "./category";
import type { Category } from "./category";
import { h, sealed } from "./dom";
import { loadFonts } from "./fonts";
import { createOverlay } from "./overlay";
import type { ChipSpec, Shown } from "./overlay";
import type { Theme } from "./palette";
import { createPanel } from "./panel";
import type { View } from "./panel";
import { REPLAY_BLOCK } from "./replay";
import { cssText } from "./styles";

const OWN_PREFIX = "pomitka";
const RAISE_CAP = 20;
const RAISE_WINDOW_MS = 1000;
const REMOUNT_CAP = 3;
const FULL_SHARE = 16;

type Group = Shown & { worst: Issue };

const byKey = (a: Issue, b: Issue): number => (a.key < b.key ? -1 : 1);

const byPosition = (a: Group, b: Group): number =>
  precedes(a.worst, b.worst) ? -1 : 1;

const HOST_STYLE = sealed(
  "display:block;position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;overflow:visible;pointer-events:none;color-scheme:light dark;"
);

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

type AttachOptions = { closed?: boolean; levelLocked?: boolean };

const THEME_KEY = "pomitka:theme";
const STORAGE = { broken: false };
const NOTHING = (): void => undefined;
const RINGS_KEY = "pomitka:rings";
const OFF_KEY = "pomitka:off";

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    STORAGE.broken = true;
  }
};

const storedTheme = (): Theme => {
  const value = read(THEME_KEY);

  if (value === "light" || value === "dark") {
    return value;
  }

  try {
    return matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
};

const storedOff = (): Set<Category> => {
  const saved = new Set((read(OFF_KEY) ?? "").split(","));

  return new Set(CATEGORIES.filter((category) => saved.has(category)));
};

const adopt = (shadow: ShadowRoot): void => {
  const text = cssText();

  try {
    const sheet = new CSSStyleSheet();

    sheet.replaceSync(text);
    shadow.adoptedStyleSheets = [sheet];
  } catch {
    shadow.append(h("style", {}, text));
  }
};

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
  let view: View = {
    card: null,
    hovered: [],
    off: storedOff(),
    picked: null,
    rings: read(RINGS_KEY) !== "off",
    theme: storedTheme(),
  };
  let pointerHover: Element | null = null;

  adopt(shadow);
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

    for (const issue of [...change.added, ...change.changed]) {
      if (isFine(issue)) {
        drop(issue.key);
      } else {
        put(shownOf(issue));
      }
    }
  };

  const groupOf = (el: Element, list: Iterable<Issue>): Group | null => {
    let group: Group | null = null;

    for (const issue of list) {
      if (group) {
        group.issues.push(issue);

        if (issue.tier === "certain" && group.worst.tier !== "certain") {
          group.tier = "certain";
          group.worst = issue;
        }
      } else {
        group = {
          active: false,
          chips: [],
          el,
          issues: [issue],
          tier: issue.tier,
          worst: issue,
        };
      }
    }

    if (group) {
      const ordered = group.issues.toSorted(byTier);
      const chips: ChipSpec[] = [];

      for (const issue of ordered) {
        if (!view.off.has(categoryOf(instance.ruleOf(issue.rule)))) {
          chips.push(chipOf(issue, instance.ruleOf(issue.rule)));
        }
      }

      if (chips.length === 0) {
        return null;
      }

      group.tier = chips.some((chip) => chip.tier === "certain")
        ? "certain"
        : "review";

      group.active = view.picked === el;
      group.chips = view.card === el ? [] : chips;
    }

    return group;
  };

  const rebuild = (): void => {
    const lists = new Map<Element, Issue[]>();

    members.clear();
    owners.clear();

    for (const issue of activeOf(instance.issues())) {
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

  const onPass = (): void => {
    remount();
    sync();
  };

  const looks = (): void => {
    overlay.setLook({
      rings: view.rings,
      theme: view.theme,
    });

    overlay.setHover(view.hovered, pointerHover);
  };

  const later = { detach: NOTHING };
  const panelRoot = h("div");

  shadow.append(panelRoot);

  const panel = createPanel({
    boxOf: overlay.boxOf,
    dock: overlay.dock,
    instance,
    levelLocked: options.levelLocked === true,
    onHide: () => {
      later.detach();
    },
    onView: (next, previous) => {
      if (next.theme !== previous.theme) {
        write(THEME_KEY, next.theme);
      }

      if (next.rings !== previous.rings) {
        write(RINGS_KEY, next.rings ? "on" : "off");
      }

      view = next;
      looks();

      if (next.off !== previous.off) {
        write(OFF_KEY, [...next.off].join(","));
        rebuild();

        return;
      }

      const marked = [previous.picked, previous.card, next.picked, next.card];
      let moved = false;

      for (const el of marked) {
        if (el !== null && members.has(el)) {
          touched.add(el);
          moved = true;
        }
      }

      if (moved) {
        sync();
      }
    },
    root: panelRoot,
    view,
  });

  const onPick = (event: MouseEvent): void => {
    if (!event.isTrusted || isOwnTarget(event.target)) {
      return;
    }

    const chip = view.rings
      ? overlay.chipAt(event.clientX, event.clientY)
      : null;
    const el =
      chip ??
      (event.altKey ? overlay.pick(event.clientX, event.clientY) : null);

    if (!el) {
      panel.closeCard();

      return;
    }

    event.preventDefault();
    event.stopPropagation();
    panel.openCard(el);
  };

  const onPress = (event: MouseEvent): void => {
    if (
      event.isTrusted &&
      !isOwnTarget(event.target) &&
      view.rings &&
      overlay.chipAt(event.clientX, event.clientY)
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  let hoverFrame = 0;
  let hoverAt = { x: 0, y: 0 };

  const onMove = (event: PointerEvent): void => {
    if (!event.isTrusted || event.pointerType === "touch") {
      return;
    }

    hoverAt = { x: event.clientX, y: event.clientY };

    if (hoverFrame !== 0) {
      return;
    }

    hoverFrame = requestAnimationFrame(() => {
      hoverFrame = 0;

      const next =
        view.rings && !isOwnTarget(event.target)
          ? (overlay.chipAt(hoverAt.x, hoverAt.y) ??
            overlay.pick(hoverAt.x, hoverAt.y))
          : null;

      if (next !== pointerHover) {
        pointerHover = next;
        looks();
      }
    });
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
    panel.destroy();
    cancelAnimationFrame(hoverFrame);
    DOC.removeEventListener(document, "pointermove", onMove, true);
    DOC.removeEventListener(document, "pointerdown", onPress, true);
    DOC.removeEventListener(document, "mousedown", onPress, true);
    DOC.removeEventListener(document, "toggle", raise, true);
    DOC.removeEventListener(document, "fullscreenchange", onFullscreen);
    DOC.removeEventListener(document, "click", onPick, true);
    host.remove();
  };

  later.detach = detach;

  unsubscribe = instance.subscribe((event) => {
    if (event.type === "change") {
      absorb(event.change);

      if (event.change.trigger === "answer") {
        onPass();
        panel.render();
      }
    } else if (event.type === "pass") {
      onPass();
      panel.render();
    } else if (event.type === "level" || event.type === "checking") {
      panel.render();
    } else if (event.type === "destroy") {
      detach();
    }
  });

  DOC.addEventListener(document, "toggle", raise, true);
  DOC.addEventListener(document, "fullscreenchange", onFullscreen);
  DOC.addEventListener(document, "click", onPick, true);

  DOC.addEventListener(document, "pointerdown", onPress, true);
  DOC.addEventListener(document, "mousedown", onPress, true);

  DOC.addEventListener(document, "pointermove", onMove, {
    capture: true,
    passive: true,
  });

  looks();

  void (async () => {
    await loadFonts();

    if (host.isConnected) {
      overlay.refresh();
      panel.render();
    }
  })();

  sync();

  return detach;
};

export { attachOverlay };
