import { hasPrefix } from "../core/affix";
import { luminance, parseColor } from "../core/color";
import { DOC } from "../core/doc";
import { tagOf, removeNode } from "../core/dom";
import { microtask } from "../core/native";
import { undoZoom } from "../core/zoom";
import type { Instance } from "../instance";
import { detachNothing } from "../noop";
import type { Change, Issue } from "../types";
import { precedes } from "../watch/store";
import { shownOf } from "./answered";
import { TIER_RANK, byTier } from "./category";
import { CHIP_SLOP_X, CHIP_SLOP_Y } from "./chips/chip";
import { chipOf } from "./chips/spec";
import { h, isPage, sealed } from "./dom";
import { loadFonts } from "./fonts";
import { GROUPS, groupIdOf } from "./groups";
import type { GroupId } from "./groups";
import { createHairline } from "./hairline";
import { createOverlay } from "./overlay";
import type { ChipBox, ChipSpec, Shown } from "./overlay";
import { REPLAY_BLOCK } from "./replay";
import { cssText } from "./sheet";
import { DEFAULT_CORNER, isCorner } from "./shell/corner";
import { createShell } from "./shell/shell";
import type { Corner, View } from "./shell/types";
import { SLICES } from "./slices";
import { read, write } from "./store";
import { watchGamut, wideGamut } from "./tokens";
import type { Theme } from "./tokens";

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

const SHIELD_STYLE =
  "position:fixed;display:none;margin:0;padding:0;border:0;background:transparent;pointer-events:auto;cursor:default;";

const isOwnTag = (target: EventTarget | null): boolean =>
  target instanceof Element && hasPrefix(tagOf(target), OWN_PREFIX);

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

  undoZoom(host);
  DOC.documentElement(document).append(host);
  host.showPopover();

  return { host, shadow };
};

type AttachOptions = {
  closed?: boolean;
  levelLocked?: boolean;
};

const THEME_KEY = "pomitka:theme";
const NOTHING = (): void => undefined;
const RINGS_KEY = "pomitka:rings";
const OFF_KEY = "pomitka:off";
const CORNER_KEY = "pomitka:corner";
const OLD_IMPROVE = "improve-";

const SOLID = 0.5;
const MIDDLE = 0.18;

const pageIsDark = (): boolean => {
  const root = DOC.documentElement(document);

  for (const el of [DOC.body(document), root]) {
    const fill = parseColor(getComputedStyle(el).backgroundColor);

    if (fill && fill.rgba.a >= SOLID) {
      return luminance(fill.rgba) < MIDDLE;
    }
  }

  const scheme = getComputedStyle(root).colorScheme;

  return scheme.includes("dark") && !scheme.includes("light");
};

const storedTheme = (): Theme => {
  const value = read(THEME_KEY);

  if (value === "light" || value === "dark") {
    return value;
  }

  let theme: Theme = "light";

  try {
    theme = pageIsDark() ? "light" : "dark";
  } catch {
    theme = "light";
  }

  write(THEME_KEY, theme);

  return theme;
};

const offText = (off: ReadonlySet<GroupId>): string => [...off].join(",");

const storedOff = (): Set<GroupId> => {
  const raw = read(OFF_KEY) ?? "";
  const saved = new Set(
    raw
      .split(",")
      .map((id) =>
        hasPrefix(id, OLD_IMPROVE) ? id.slice(OLD_IMPROVE.length) : id
      )
  );
  const off = new Set(GROUPS.filter((group) => saved.has(group)));

  if (raw !== "" && offText(off) !== raw) {
    write(OFF_KEY, offText(off));
  }

  return off;
};

const storedCorner = (): Corner => {
  const value = read(CORNER_KEY);

  return isCorner(value) ? value : DEFAULT_CORNER;
};

const adopt = (shadow: ShadowRoot): (() => void) => {
  let apply: (text: string) => void;

  try {
    const sheet = new CSSStyleSheet();

    apply = (text) => {
      sheet.replaceSync(text);
    };

    apply(cssText(wideGamut()));
    shadow.adoptedStyleSheets = [sheet];
  } catch {
    const style = h("style", {}, cssText(wideGamut()));

    apply = (text) => {
      style.textContent = text;
    };

    shadow.append(style);
  }

  return watchGamut((wide) => {
    apply(cssText(wide));
  });
};

const attachOverlay = (
  instance: Instance,
  options: AttachOptions = {}
): (() => void) => {
  if (instance.destroyed()) {
    return detachNothing;
  }

  const { host, shadow } = mountHost(
    `${instance.id}@${instance.version}`,
    options.closed === true ? "closed" : "open"
  );
  let remounts: number[] = [];
  const changed = { run: NOTHING };

  const unwatchGamut = adopt(shadow);

  const hairline = createHairline(shadow, () => {
    changed.run();
  });
  const overlay = createOverlay(
    shadow,
    hairline.snap,
    hairline.track,
    () => shadow.querySelector(".k-panel")?.getBoundingClientRect() ?? null
  );
  const shield = h("div", { "aria-hidden": "true" });

  shield.style.cssText = SHIELD_STYLE;
  shadow.prepend(shield);

  let shieldBox: ChipBox | null = null;

  const setShield = (box: ChipBox | null): void => {
    shieldBox = box;

    if (box === null) {
      shield.style.display = "none";

      return;
    }

    shield.style.left = `${box.left - CHIP_SLOP_X}px`;
    shield.style.top = `${box.top - CHIP_SLOP_Y}px`;
    shield.style.width = `${box.w + CHIP_SLOP_X * 2}px`;
    shield.style.height = `${box.h + CHIP_SLOP_Y * 2}px`;
    shield.style.display = "block";
  };

  const onShield = (x: number, y: number): boolean =>
    shieldBox !== null &&
    x >= shieldBox.left - CHIP_SLOP_X &&
    x <= shieldBox.left + shieldBox.w + CHIP_SLOP_X &&
    y >= shieldBox.top - CHIP_SLOP_Y &&
    y <= shieldBox.top + shieldBox.h + CHIP_SLOP_Y;

  const isOwnAt = (event: MouseEvent): boolean =>
    isOwnTag(event.target) && !onShield(event.clientX, event.clientY);
  let view: View = {
    card: null,
    corner: storedCorner(),
    halo: [],
    off: storedOff(),
    picked: null,
    rings: read(RINGS_KEY) !== "off",
    theme: storedTheme(),
  };
  let pointerHover: Element | null = null;
  let raises: number[] = [];

  const members = new Map<Element, Map<string, Issue>>();
  const owners = new Map<string, Element>();
  const touched = new Set<Element>();
  let applied = 0;
  let primed = false;

  const put = (issue: Issue): void => {
    const { el, key } = issue;

    if (isPage(el)) {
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
      put(shownOf(issue));
    }
  };

  const groupOf = (el: Element, list: Iterable<Issue>): Group | null => {
    let group: Group | null = null;

    for (const issue of list) {
      if (group) {
        group.issues.push(issue);

        if (TIER_RANK[issue.tier] < TIER_RANK[group.worst.tier]) {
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
        const rule = instance.ruleOf(issue.rule);

        if (!view.off.has(groupIdOf(rule))) {
          chips.push(chipOf(issue, rule));
        }
      }

      if (chips.length === 0) {
        return null;
      }

      const open = chips.filter((chip) => !chip.hollow);

      group.tier = "improve";

      for (const chip of open.length === 0 ? chips : open) {
        if (TIER_RANK[chip.tier] < TIER_RANK[group.tier]) {
          group.tier = chip.tier;
        }
      }

      group.active = view.picked === el;
      group.chips = chips;
    }

    return group;
  };

  const rebuild = (): void => {
    members.clear();
    owners.clear();

    for (const issue of instance.issues().map(shownOf)) {
      put(issue);
    }

    const groups: Shown[] = [];

    for (const [el, list] of members) {
      const group = el.isConnected ? groupOf(el, list.values()) : null;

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
    undoZoom(host);
    remount();
    sync();
  };

  const looks = (): void => {
    overlay.setLook({
      rings: view.rings,
      theme: view.theme,
    });

    overlay.setHover(view.halo, pointerHover);
  };

  const deferred = { detach: NOTHING };
  const panelRoot = h("div");

  shadow.append(panelRoot);

  const controls = {
    boxOf: overlay.boxOf,
    dock: overlay.dock,
    instance,
    levelLocked: options.levelLocked === true,
    onHide: () => {
      deferred.detach();
    },
    onView: (now: View, previous: View) => {
      if (now.theme !== previous.theme) {
        write(THEME_KEY, now.theme);
      }

      if (now.rings !== previous.rings) {
        write(RINGS_KEY, now.rings ? "on" : "off");
      }

      if (now.corner !== previous.corner) {
        write(CORNER_KEY, now.corner);
      }

      view = now;
      looks();

      if (now.off !== previous.off) {
        write(OFF_KEY, offText(now.off));
        rebuild();

        return;
      }

      const marked = [previous.picked, previous.card, now.picked, now.card];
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
    snap: hairline.snap,
    view,
  };
  const shell = createShell({ ...controls, slices: SLICES });

  const pressed = { own: false };

  const onPick = (event: MouseEvent): void => {
    const { own } = pressed;

    pressed.own = false;

    if (!event.isTrusted || own || isOwnAt(event)) {
      return;
    }

    const chip = view.rings
      ? overlay.chipBox(event.clientX, event.clientY)
      : null;
    const el =
      chip?.el ??
      (event.altKey ? overlay.pick(event.clientX, event.clientY) : null);

    if (!el) {
      shell.closeCard();

      return;
    }

    event.preventDefault();
    event.stopPropagation();
    const key = chip?.key ?? null;

    shell.openCard(
      el,
      key === null ? { from: "canvas" } : { from: "canvas", key }
    );
  };

  const onScroll = (): void => {
    if (shieldBox !== null) {
      setShield(null);
    }
  };

  const onPress = (event: MouseEvent): void => {
    pressed.own = event.isTrusted && isOwnAt(event);

    if (
      event.isTrusted &&
      !pressed.own &&
      view.rings &&
      overlay.chipBox(event.clientX, event.clientY)
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  let hoverFrame = 0;
  let hoverAt = { alt: false, own: false, x: 0, y: 0 };

  const onMove = (event: PointerEvent): void => {
    if (!event.isTrusted || event.pointerType === "touch") {
      return;
    }

    hoverAt = {
      alt: event.altKey,
      own: isOwnAt(event),
      x: event.clientX,
      y: event.clientY,
    };

    if (hoverFrame !== 0) {
      return;
    }

    hoverFrame = requestAnimationFrame(() => {
      hoverFrame = 0;

      const chip =
        view.rings && !hoverAt.own
          ? overlay.chipBox(hoverAt.x, hoverAt.y)
          : null;
      const next =
        chip?.el ??
        (view.rings && !hoverAt.own && hoverAt.alt
          ? overlay.pick(hoverAt.x, hoverAt.y)
          : null);

      setShield(chip);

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
      isOwnTag(event.target) ||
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
    shell.destroy();
    cancelAnimationFrame(hoverFrame);
    DOC.removeEventListener(document, "pointermove", onMove, true);
    DOC.removeEventListener(document, "scroll", onScroll, true);
    DOC.removeEventListener(document, "wheel", onScroll, true);
    DOC.removeEventListener(document, "pointerdown", onPress, true);
    DOC.removeEventListener(document, "mousedown", onPress, true);
    DOC.removeEventListener(document, "toggle", raise, true);
    DOC.removeEventListener(document, "fullscreenchange", onFullscreen);
    DOC.removeEventListener(document, "click", onPick, true);
    hairline.destroy();
    unwatchGamut();
    removeNode(host);
  };

  deferred.detach = detach;

  changed.run = () => {
    overlay.refresh();
    shell.reflow();
  };

  unsubscribe = instance.subscribe((event) => {
    if (event.type === "change") {
      const { change } = event;

      absorb(change);

      if (
        change.added.length + change.changed.length + change.resolved.length >
        0
      ) {
        shell.invalidate();
      }

      if (change.trigger === "answer") {
        onPass();
        shell.render();
      }
    } else if (event.type === "pass") {
      onPass();
      shell.render();
    } else if (event.type === "level" || event.type === "checking") {
      shell.render();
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

  DOC.addEventListener(document, "scroll", onScroll, {
    capture: true,
    passive: true,
  });

  DOC.addEventListener(document, "wheel", onScroll, {
    capture: true,
    passive: true,
  });

  looks();

  void (async () => {
    await loadFonts();

    if (host.isConnected) {
      overlay.refresh();
      shell.refit();
    }
  })();

  sync();

  return detach;
};

export { attachOverlay };
