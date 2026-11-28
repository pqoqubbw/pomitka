import { DOC } from "../core/doc";
import { tagOf } from "../core/dom";
import { IMPROVE_FAMILY_LIST } from "../core/improve";
import { componentChain } from "../core/source";
import type { Instance } from "../instance";
import { valueOf } from "../report/describe";
import { idOf } from "../report/json";
import type { Issue, Rule } from "../types";
import { isFine, shownOf } from "./answered";
import { createBar } from "./bar";
import type { BarTier } from "./bar";
import {
  RULE_GROUPS,
  byRank,
  byTier,
  chipOf,
  ruleGroupOf,
  sentence,
} from "./category";
import type { Kind, RuleGroup } from "./category";
import { CARD_GAP, EDGE, RING_OFF, cardLeft, cardMax } from "./dock";
import { h, isPage } from "./dom";
import { WCAG_GROUPS, groupIdOf } from "./groups";
import { spriteOf } from "./icons";
import {
  BAR_STACK,
  BASE,
  BUSY_DELAY,
  BUSY_HOLD,
  COPIED,
  EASE,
  ENTER_SCALE,
  EXIT_SCALE,
  FADE_OUT,
  FAST,
  LAYOUT,
  LIST_SHARE,
  PAGE_CHIP_H,
  ROLL_BLUR,
  ROLL_EM,
  ROW,
  SLOW,
  heightMs,
} from "./metrics";
import { calm, fades, moving } from "./motion";
import type { Theme } from "./palette";
import { morphInto, reconcile } from "./reconcile";
import type { Item, Rows } from "./reconcile";
import { playSwap, snapshotOf } from "./swap";
import type { Snapshot } from "./swap";
import {
  BUCKETS,
  agentsView,
  bucketView,
  busyView,
  checkingText,
  cardView,
  copyView,
  checkedText,
  emptyView,
  groupsView,
  headView,
  mainView,
  marksView,
  pageChipView,
  placeView,
  problemView,
  settingsView,
  spacerView,
  titleOf,
} from "./views";
import type { Bucket, CardModel, Command, Page } from "./views";

type View = {
  theme: Theme;
  rings: boolean;
  off: ReadonlySet<RuleGroup>;
  picked: Element | null;
  card: Element | null;
  hovered: readonly Element[];
};

type PanelOptions = {
  root: HTMLElement;
  instance: Instance;
  view: View;
  levelLocked: boolean;
  onView: (view: View, previous: View) => void;
  onHide: () => void;
  boxOf: (el: Element) => DOMRect | null;
  snap: (value: number) => number;
  dock: (el: Element | null, node: HTMLElement | null) => boolean;
};

type Panel = {
  render: () => void;
  openCard: (el: Element, focus?: boolean) => void;
  closeCard: () => boolean;
  destroy: () => void;
  reflow: () => void;
};

type Open = "none" | "list" | "settings";

type Problem = { id: string; rule: Rule | undefined; issues: Issue[] };

type Totals = Record<Bucket, number>;

type ListPage = Bucket | "home" | "empty";

type Roll = { from: string; up: boolean; y: number; opacity: number };

type Slot = "bar" | "panel" | "card" | "marks" | "head" | "body" | "foot";

type Pose = { opacity: number; transform: string };

const MAX_COUNT = 999;
const PLACE_CAP = 200;
const PAGE_TOP = EDGE + PAGE_CHIP_H + 8;
const PAGE_CHIPS = 3;

const NOTHING = (): void => undefined;

const KEY_MS = 100;
const PRESSABLE = ".copy, .count, .gear, .pager .step";
const RELEASE = ["pointerup", "pointercancel"] as const;
const ACTION_KEYS = new Set([
  " ",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "End",
  "Enter",
  "Escape",
  "Home",
  "PageDown",
  "PageUp",
]);
const EXITS: Partial<Record<Slot, "layer" | "card">> = {
  card: "card",
  panel: "layer",
};

const LEAVING = new WeakMap<HTMLElement, Animation | null>();

const drop = (node: HTMLElement): void => {
  LEAVING.delete(node);

  for (const animation of node.getAnimations()) {
    animation.cancel();
  }

  node.remove();
  node.inert = false;
  node.classList.remove("leaving");
};

const poseOf = (node: Element): Pose => {
  const style = getComputedStyle(node);

  return {
    opacity: Number(style.opacity || 1),
    transform: style.transform === "" ? "none" : style.transform,
  };
};

const revive = (node: HTMLElement): Pose | null => {
  if (!LEAVING.has(node)) {
    return null;
  }

  const pose = poseOf(node);

  LEAVING.get(node)?.cancel();
  LEAVING.delete(node);

  for (const animation of node.getAnimations()) {
    animation.cancel();
  }

  node.inert = false;
  node.classList.remove("leaving");

  return pose;
};

const enter = (node: HTMLElement, from: Pose | null): void => {
  if (!fades(node)) {
    return;
  }

  if (calm()) {
    node.animate([{ opacity: from?.opacity ?? 0 }, { opacity: 1 }], {
      duration: FAST,
      easing: EASE,
    });

    return;
  }

  node.animate(
    [
      {
        opacity: from?.opacity ?? 0,
        transform: from?.transform ?? `scale(${ENTER_SCALE})`,
      },
      { opacity: 1, transform: "none" },
    ],
    { duration: SLOW, easing: EASE }
  );
};

const freeze = (node: Element): void => {
  for (const animation of node.getAnimations()) {
    try {
      animation.commitStyles();
    } catch {
      node.removeAttribute("style");
    }

    animation.cancel();
  }
};

const leave = (
  node: HTMLElement,
  into: HTMLElement,
  instant: boolean,
  gone: () => void
): void => {
  if (instant || !fades(node)) {
    node.remove();
    gone();

    return;
  }

  const from = poseOf(node);
  const still = calm();

  for (const animation of node.getAnimations()) {
    animation.cancel();
  }

  node.inert = true;
  node.classList.add("leaving");
  LEAVING.set(node, null);
  into.append(node);

  const fade = node.animate([{ opacity: from.opacity }, { opacity: 0 }], {
    duration: still ? FAST : BASE,
    easing: FADE_OUT,
    fill: "forwards",
  });

  if (!still) {
    node.animate(
      [{ transform: from.transform }, { transform: `scale(${EXIT_SCALE})` }],
      { duration: BASE, easing: EASE, fill: "forwards" }
    );
  }

  LEAVING.set(node, fade);

  fade.addEventListener("finish", () => {
    if (LEAVING.get(node) === fade) {
      drop(node);
      gone();
    }
  });
};

const reviveAll = (nodes: readonly HTMLElement[]): Map<HTMLElement, Pose> => {
  const revived = new Map<HTMLElement, Pose>();

  for (const node of nodes) {
    const pose = revive(node);

    if (pose !== null) {
      revived.set(node, pose);
    }
  }

  return revived;
};

const actionKey = (event: KeyboardEvent): boolean =>
  !event.repeat && ACTION_KEYS.has(event.key);

const RING_VARS: Record<Theme, Record<Issue["tier"], string>> = {
  dark: {
    certain: "var(--c10)",
    improve: "var(--improve)",
    review: "var(--n10)",
  },
  light: {
    certain: "var(--c9)",
    improve: "var(--improve)",
    review: "var(--n9)",
  },
};

const shellQuote = (text: string): string =>
  `'${text.replaceAll("'", String.raw`'\''`)}'`;

const countText = (count: number): string =>
  count > MAX_COUNT ? `${MAX_COUNT}+` : String(count);

const writeClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);

    return true;
  } catch {
    return false;
  }
};

const copyThen = (text: string, onDone: () => void): void => {
  void (async () => {
    if (await writeClipboard(text)) {
      onDone();
    }
  })();
};

const bucketOf = (issue: Issue): Bucket =>
  isFine(issue) ? "ignored" : issue.tier;

const sizesOf = (list: readonly Issue[]): Totals => {
  const sizes: Totals = { certain: 0, ignored: 0, improve: 0, review: 0 };

  for (const issue of list) {
    sizes[bucketOf(issue)] += 1;
  }

  return sizes;
};

const barTier = (allOff: boolean, totals: Totals): BarTier | null => {
  if (allOff) {
    return "off";
  }

  if (totals.certain > 0) {
    return "certain";
  }

  if (totals.review > 0) {
    return "review";
  }

  return totals.improve > 0 ? "improve" : null;
};

const barCount = (totals: Totals): number => {
  if (totals.certain > 0) {
    return totals.certain;
  }

  return totals.review > 0 ? totals.review : totals.improve;
};

const sameView = (a: View, b: View): boolean =>
  a.theme === b.theme &&
  a.rings === b.rings &&
  a.off === b.off &&
  a.picked === b.picked &&
  a.card === b.card &&
  a.hovered.length === b.hovered.length &&
  a.hovered.every((el, index) => el === b.hovered[index]);

const actOf = (target: EventTarget | null): HTMLElement | null =>
  target instanceof Element ? target.closest<HTMLElement>("[data-act]") : null;

const keyOf = (node: Element | null): string | null =>
  node instanceof HTMLElement ? (node.dataset.key ?? null) : null;

const twinOf = (
  away: HTMLElement,
  first: HTMLElement | undefined
): HTMLElement | undefined =>
  first === undefined || keyOf(first) === null
    ? undefined
    : [...away.children].find(
        (node): node is HTMLElement =>
          node instanceof HTMLElement &&
          node !== first &&
          keyOf(node) === keyOf(first)
      );

const isExpanded = (node: HTMLElement, state: string): boolean =>
  node.dataset.act === "problem" &&
  node.getAttribute("aria-expanded") === state;

const isBucket = (value: string | undefined): value is Bucket =>
  BUCKETS.some((name) => name === value);

const placeValue = (issue: Issue, rule: Rule | undefined): string => {
  if (issue.tier === "review" || isFine(issue)) {
    return "";
  }

  return rule ? sentence(valueOf(issue, rule)) : "";
};

const createPanel = (options: PanelOptions): Panel => {
  const { instance, root } = options;
  let { view } = options;
  let open: Open = "none";
  let page: Page = "main";
  let bucket: Bucket | "home" = "home";
  let roll: Roll | null = null;
  let snapNext = true;
  let expanded: string | null = null;
  let listCopied = 0;
  let cardCopied = 0;
  let cliCopied: Command | null = null;
  let cliTimer = 0;
  let copyTimer = 0;
  let busyAt: number | null = null;
  let busyTimer = 0;
  let pendingFocus: (() => void) | null = null;
  let keyAt = Number.NEGATIVE_INFINITY;
  let keyed = false;
  let lineTop = 0;
  let jumped = false;
  let version = 0;
  let sizing: Animation | null = null;
  let sized: HTMLElement | null = null;
  let panelHeight = 0;
  let destroyed = false;
  let stale = true;
  let visible: Issue[] = [];
  let sizes: Totals = { certain: 0, ignored: 0, improve: 0, review: 0 };
  let swap: Snapshot | null = null;
  let cardPage = 0;
  let cardReturn: string | null = null;
  let cardBucket: ListPage | null = null;
  const chains = new WeakMap<Element, string | null>();
  let frame = 0;
  let force = false;
  let returnTo: string | null = null;
  let issues = new Map<string, Issue>();
  let problems = new Map<string, Problem>();
  let ids = new WeakMap<Element, number>();
  let nextId = 0;
  const sigs = new Map<Slot, string>();
  const rows: Rows = new Map();
  const kinds = new Map<string, Kind>();
  const groups = new Map<string, RuleGroup>();
  const later = { paint: NOTHING };

  const layer = h("div", { class: "ui", "data-theme": view.theme });
  const bar = createBar();
  const slots: Record<Slot, HTMLElement> = {
    bar: h("div"),
    body: h("div", { class: "rows" }),
    card: h("div"),
    foot: h("div"),
    head: h("div", { class: "cap" }),
    marks: h("div"),
    panel: h("div"),
  };
  const starts = h("div", { "aria-hidden": "true", class: "edge start" });
  const ends = h("div", { "aria-hidden": "true", class: "edge end" });
  const scroller = h("div", { class: "scroll" }, starts, slots.body, ends);
  const list = h(
    "div",
    {
      "aria-label": "Findings",
      class: "panel list",
      "data-key": "panel:list",
      role: "dialog",
    },
    slots.head,
    scroller,
    slots.foot
  );

  const exits = h("div", { class: "exits" });
  const cardExits = h("div", { class: "exits" });
  const cardSprite = spriteOf();
  const cardHost = h(
    "div",
    { class: "ui", "data-theme": view.theme },
    slots.card,
    cardExits
  );

  layer.append(spriteOf(), slots.marks, slots.bar, slots.panel, exits);

  root.append(layer);
  slots.bar.append(bar.node);

  const focused = (): Element | null => {
    for (const node of [cardHost, root]) {
      const top = node.getRootNode();
      const active = top instanceof ShadowRoot ? top.activeElement : null;

      if (active && (node === root || cardHost.contains(active))) {
        return active;
      }
    }

    return null;
  };

  const viaKeys = (): boolean => performance.now() - keyAt < KEY_MS;

  const focusKey = (key: string | null): boolean => {
    if (key === null) {
      return false;
    }

    for (const node of [
      ...layer.querySelectorAll<HTMLElement>("[data-key]"),
      ...cardHost.querySelectorAll<HTMLElement>("[data-key]"),
    ]) {
      if (node.dataset.key === key) {
        node.focus({ preventScroll: true });

        return true;
      }
    }

    return false;
  };

  const still = (): void => {
    layer.classList.add("still");
    cardHost.classList.add("still");

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        layer.classList.remove("still");
        cardHost.classList.remove("still");
      });
    });
  };

  const aim = (): void => {
    const chip = bar.node.querySelector(".count");

    if (!(chip instanceof HTMLElement) || !chip.isConnected) {
      list.style.removeProperty("transform-origin");

      return;
    }

    const from = chip.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    const scale = box.width > 0 ? list.offsetWidth / box.width : 1;

    list.style.transformOrigin = `${(from.left + from.width / 2 - box.left) * scale}px 100%`;
  };

  const dropCard = (): void => {
    if (view.card === null && slots.card.firstElementChild === null) {
      options.dock(null, null);
      cardHost.remove();
    }
  };

  const schedule = (): void => {
    if (frame === 0 && !destroyed) {
      frame = requestAnimationFrame(() => {
        frame = 0;
        later.paint();
      });
    }
  };

  const swapIn = (): void => {
    const before = swap;

    swap = null;

    playSwap(slots.card.firstElementChild, before, () => {
      if (view.card !== null && cardHost.classList.contains("docked")) {
        options.dock(view.card, cardHost);
      }

      schedule();
    });
  };

  const focusSoon = (key: string): void => {
    pendingFocus = () => {
      focusKey(key);
    };

    schedule();
  };

  const focusFirstRow = (): boolean => {
    const row = slots.body.querySelector<HTMLElement>("button, a");

    row?.focus({ preventScroll: true });

    return row !== null;
  };

  const focusFirst = (slot: HTMLElement): void => {
    pendingFocus = () => {
      slot
        .querySelector<HTMLElement>("button, a")
        ?.focus({ preventScroll: true });
    };

    schedule();
  };

  const setView = (next: Partial<View>): void => {
    const merged = { ...view, ...next };

    if (sameView(merged, view)) {
      return;
    }

    const previous = view;

    if (merged.theme !== view.theme) {
      still();
    }

    if (merged.off !== view.off) {
      stale = true;
    }

    view = merged;
    layer.dataset.theme = view.theme;
    cardHost.dataset.theme = view.theme;
    options.onView(view, previous);
    schedule();
  };

  const kindFor = (id: string): Kind => {
    let known = kinds.get(id);

    if (known === undefined) {
      known = groupIdOf(instance.ruleOf(id));
      kinds.set(id, known);
    }

    return known;
  };

  const groupFor = (issue: Issue): RuleGroup => {
    let known = groups.get(issue.rule);

    if (known === undefined) {
      known = ruleGroupOf(instance.ruleOf(issue.rule));
      groups.set(issue.rule, known);
    }

    return known;
  };

  const componentOf = (el: Element): string | null => {
    let known = chains.get(el);

    if (known === undefined) {
      known = isPage(el) ? null : (componentChain(el)[0] ?? null);
      chains.set(el, known);
    }

    return known;
  };

  const placeOf = (el: Element): string => {
    if (isPage(el)) {
      return "page";
    }

    const component = componentOf(el);

    return `${tagOf(el)}${component === null ? "" : ` in ${component}`}`;
  };

  const elementId = (el: Element): number => {
    let id = ids.get(el);

    if (id === undefined) {
      nextId += 1;
      id = nextId;
      ids.set(el, id);
    }

    return id;
  };

  const arrive = (
    node: HTMLElement | undefined,
    revived: ReadonlyMap<HTMLElement, Pose>
  ): void => {
    if (node === list) {
      aim();
    }

    if (node && !keyed) {
      enter(node, revived.get(node) ?? null);
    }
  };

  const region = (
    slot: Slot,
    sig: string,
    build: () => readonly (HTMLElement | null)[]
  ): boolean => {
    if (!force && sigs.get(slot) === sig) {
      return false;
    }

    sigs.set(slot, sig);

    const next = build().filter((node): node is HTMLElement => node !== null);

    const into = EXITS[slot];
    const old = slots[slot].firstElementChild;
    const [first] = next;
    const away = into === "card" ? cardExits : exits;
    const fresh = into !== undefined && !(old instanceof HTMLElement);
    const twin = fresh ? twinOf(away, first) : undefined;
    const revived = reviveAll(twin ? [...next, twin] : next);

    if (twin) {
      slots[slot].append(twin);
    }

    if (
      into !== undefined &&
      old instanceof HTMLElement &&
      keyOf(old) !== keyOf(first ?? null)
    ) {
      if (first) {
        old.remove();
      } else {
        leave(old, away, keyed, into === "card" ? dropCard : NOTHING);
      }
    }

    morphInto(slots[slot], next);

    if (fresh) {
      arrive(twin ?? first, revived);
    }

    return true;
  };

  const problemsOf = (shown: readonly Issue[], at: ListPage): Problem[] => {
    const byRule = new Map<string, Problem>();

    for (const issue of shown) {
      if (bucketOf(issue) !== at) {
        continue;
      }

      const known = byRule.get(issue.rule);

      if (known) {
        known.issues.push(issue);
      } else {
        byRule.set(issue.rule, {
          id: issue.rule,
          issues: [issue],
          rule: instance.ruleOf(issue.rule),
        });
      }
    }

    problems = byRule;

    return [...byRule.values()].toSorted(
      (a, b) => b.issues.length - a.issues.length
    );
  };

  const rowItems = (sorted: readonly Problem[], openId: string): Item[] => {
    const items: Item[] = [];

    for (const [index, problem] of sorted.entries()) {
      const isOpen = problem.id === openId;
      const [first] = problem.issues;
      const title = first ? titleOf(first, problem.rule) : problem.id;
      const icon = kindFor(problem.id);
      const count = countText(problem.issues.length);

      items.push({
        build: () => problemView(problem.id, icon, title, count, isOpen),
        key: `problem:${problem.id}`,
        sig: `${title}|${count}|${isOpen}`,
      });

      if (!isOpen) {
        continue;
      }

      for (const issue of problem.issues.slice(0, PLACE_CAP)) {
        const place = placeOf(issue.el);
        const value = placeValue(issue, problem.rule);

        items.push({
          build: () => placeView(issue, place, value),
          key: `place:${issue.key}`,
          sig: `${place}|${value}|${issue.tier}`,
        });
      }

      if (index < sorted.length - 1) {
        items.push({ build: spacerView, key: "spacer", sig: "" });
      }
    }

    return items;
  };

  const patchBusy = (text: string): void => {
    const last = slots.body.querySelector("[data-busy]")?.lastChild;

    if (last && last.textContent !== text) {
      last.replaceWith(DOC.createTextNode(document, text));
    }
  };

  const snapped = (spare: number): number => {
    const { body } = slots;
    let best = 0;

    for (const child of body.children) {
      if (!(child instanceof HTMLElement) || child.offsetHeight < ROW / 2) {
        continue;
      }

      const cut = child.offsetTop - body.offsetTop + child.offsetHeight / 2;

      if (cut > spare) {
        break;
      }

      best = cut;
    }

    return best > 0 ? best : spare;
  };

  const fitRows = (): void => {
    const cap = Math.min(
      Math.round(innerHeight * LIST_SHARE),
      innerHeight - BAR_STACK - EDGE
    );
    const spare = Math.max(
      ROW * 2,
      cap - slots.head.offsetHeight - slots.foot.offsetHeight
    );

    snapNext = false;

    scroller.style.maxHeight =
      slots.body.offsetHeight <= spare ? "" : `${snapped(spare)}px`;
  };

  const syncLines = (fade = false): void => {
    if (open !== "list") {
      return;
    }

    const { clientHeight, scrollHeight, scrollTop } = scroller;

    lineTop = scrollTop;
    const top = String(scrollTop >= 1);
    const bottom = String(scrollTop + clientHeight <= scrollHeight - 1);

    if (slots.head.dataset.line === top && slots.foot.dataset.line === bottom) {
      return;
    }

    if (fade) {
      list.dataset.fade = "";
    } else {
      delete list.dataset.fade;
    }

    slots.head.dataset.line = top;
    slots.foot.dataset.line = bottom;
  };

  const shownBuckets = (): Bucket[] =>
    BUCKETS.filter((name) => sizes[name] > 0);

  const listPage = (): ListPage => {
    const shown = shownBuckets();
    const [only] = shown;

    if (only === undefined) {
      return "empty";
    }

    if (shown.length === 1) {
      return only;
    }

    return bucket === "home" || sizes[bucket] === 0 ? "home" : bucket;
  };

  const homeItems = (): Item[] =>
    shownBuckets().map((name) => {
      const count = countText(sizes[name]);

      return {
        build: () => bucketView(name, count),
        key: `bucket:${name}`,
        sig: count,
      };
    });

  const paintHead = (at: ListPage, first: boolean): boolean => {
    const back = isBucket(at) && shownBuckets().length > 1;
    const count = isBucket(at) ? countText(sizes[at]) : "";
    const shown = at !== "empty" || first;

    return region("head", shown ? `${at}|${count}|${back}` : "", () => {
      if (!shown) {
        return [];
      }

      return [headView(isBucket(at) ? at : null, count, back)];
    });
  };

  const holdBusy = (first: boolean): boolean => {
    const now = performance.now();

    if (first) {
      busyAt ??= now;

      return true;
    }

    const age = busyAt === null ? Number.POSITIVE_INFINITY : now - busyAt;

    if (age < BUSY_DELAY || age >= BUSY_DELAY + BUSY_HOLD) {
      busyAt = null;

      return false;
    }

    clearTimeout(busyTimer);
    busyTimer = window.setTimeout(schedule, BUSY_DELAY + BUSY_HOLD - age + 16);

    return true;
  };

  const paintList = (): boolean => {
    const stats = instance.stats();
    const first = stats.passes === 0;
    const at = listPage();
    const sorted = problemsOf(visible, at);
    const openId = expanded ?? sorted[0]?.id ?? "";
    let moved = region("panel", "list", () => [list]);

    moved = paintHead(at, first) || moved;

    if (at === "empty" && !first) {
      rows.clear();

      const allOff = view.off.size === RULE_GROUPS.length;

      moved =
        region("body", `empty|${allOff}|${stats.checked}`, () => [
          allOff
            ? emptyView("All checks are off", "Turn them on in settings")
            : emptyView("Nothing to fix", checkedText(stats.checked)),
        ]) || moved;
    } else {
      if (sigs.get("body") !== "rows") {
        sigs.set("body", "rows");
        slots.body.replaceChildren();
        rows.clear();
      }

      const text = checkingText(stats.checked);
      const busy = holdBusy(first) ? text : null;
      const items = at === "home" ? homeItems() : rowItems(sorted, openId);

      moved =
        reconcile(
          slots.body,
          busy === null
            ? items
            : [{ build: () => busyView(busy), key: "busy", sig: "" }, ...items],
          rows
        ) || moved;

      patchBusy(text);
    }

    const hasFoot = !first && isBucket(at) && at !== "ignored";
    const copied = listCopied > performance.now();

    moved =
      region("foot", `${hasFoot}|${copied}`, () => [
        hasFoot ? copyView("copy-list", copied) : null,
      ]) || moved;

    slots.foot.className = hasFoot ? "foot" : "";

    if (moved || force || snapNext) {
      fitRows();
    }

    return moved;
  };

  const onCount = (groupsOf: readonly RuleGroup[]): number =>
    groupsOf.filter((group) => !view.off.has(group)).length;

  const mainModel = () => ({
    improve: onCount(IMPROVE_FAMILY_LIST),
    level: instance.level(),
    locked: options.levelLocked,
    rings: view.rings,
    theme: view.theme,
    version: instance.version,
    wcag: onCount(WCAG_GROUPS),
  });

  const paintSettings = (): boolean => {
    const model = mainModel();
    const sig = `settings|${page}|${model.level}|${model.rings}|${model.theme}|${[...view.off].join(",")}|${cliCopied ?? ""}`;

    return region("panel", sig, () => {
      if (page === "wcag" || page === "improve") {
        return [settingsView(page, groupsView(page, view.off))];
      }

      if (page === "agents") {
        return [settingsView(page, agentsView(cliCopied))];
      }

      return [settingsView(page, mainView(model))];
    });
  };

  const levelSlot = (): HTMLElement | null =>
    layer.querySelector<HTMLElement>('[data-key="main:level"] .slot');

  const stopRoll = (): { y: number; opacity: number } => {
    const slot = levelSlot();
    const now = slot?.querySelector<HTMLElement>(".value:not(.ghost)");
    let live = { opacity: 1, y: 0 };

    if (now && now.getAnimations().length > 0) {
      const style = getComputedStyle(now);
      const matrix =
        style.transform === "none"
          ? null
          : new DOMMatrixReadOnly(style.transform);

      live = { opacity: Number(style.opacity), y: matrix?.m42 ?? 0 };

      freeze(now);
    }

    for (const ghost of slot?.querySelectorAll(".ghost") ?? []) {
      freeze(ghost);
    }

    return live;
  };

  const clearRoll = (): void => {
    const slot = levelSlot();

    for (const ghost of slot?.querySelectorAll(".ghost") ?? []) {
      ghost.remove();
    }

    const now = slot?.querySelector<HTMLElement>(".value");

    for (const animation of now?.getAnimations() ?? []) {
      animation.cancel();
    }

    now?.style.removeProperty("transform");
    now?.style.removeProperty("opacity");
    now?.style.removeProperty("filter");

    if (slot) {
      delete slot.dataset.rolling;
    }
  };

  const playRoll = (): void => {
    const pending = roll;

    roll = null;

    const slot = levelSlot();
    const now = slot?.querySelector<HTMLElement>(".value:not(.ghost)");

    if (pending === null || !slot || !now || !fades(now)) {
      return;
    }

    for (const old of slot.querySelectorAll(".ghost")) {
      old.remove();
    }

    now.style.removeProperty("transform");
    now.style.removeProperty("opacity");
    now.style.removeProperty("filter");

    const ghost = h(
      "span",
      { "aria-hidden": "true", class: "value ghost" },
      pending.from
    );
    const travel = !calm();
    const step = pending.up ? -ROLL_EM : ROLL_EM;
    const blur = `blur(${ROLL_BLUR}px)`;

    slot.dataset.rolling = "";
    slot.append(ghost);

    const enterRoll = now.animate(
      travel
        ? [
            { filter: blur, opacity: 0, transform: `translateY(${-step}em)` },
            { filter: "blur(0px)", opacity: 1, transform: "translateY(0)" },
          ]
        : [{ opacity: 0 }, { opacity: 1 }],
      { duration: travel ? BASE : FAST, easing: EASE }
    );

    enterRoll.addEventListener("finish", () => {
      delete slot.dataset.rolling;
    });

    ghost
      .animate(
        travel
          ? [
              {
                filter: "blur(0px)",
                opacity: pending.opacity,
                transform: `translateY(${pending.y}px)`,
              },
              { filter: blur, opacity: 0, transform: `translateY(${step}em)` },
            ]
          : [{ opacity: pending.opacity }, { opacity: 0 }],
        { duration: FAST, easing: EASE, fill: "forwards" }
      )
      .addEventListener("finish", () => {
        ghost.remove();
      });
  };

  const placeCard = (el: Element): void => {
    const card = slots.card.firstElementChild;

    if (!(card instanceof HTMLElement)) {
      return;
    }

    if (isPage(el)) {
      card.style.left = `${options.snap(EDGE)}px`;
      card.style.top = `${options.snap(PAGE_TOP)}px`;

      card.style.setProperty(
        "--card-max",
        `${innerHeight - PAGE_TOP - EDGE}px`
      );

      return;
    }

    if (card.dataset.swapping !== undefined) {
      return;
    }

    card.style.removeProperty("--card-max");

    const box = options.boxOf(el);

    if (!box) {
      return;
    }

    const { above, height } = cardMax(card, box);
    const top = above
      ? box.top - RING_OFF - CARD_GAP - height
      : box.bottom + RING_OFF + CARD_GAP;

    card.style.left = `${options.snap(cardLeft(box, card.offsetWidth))}px`;
    card.style.top = `${options.snap(Math.max(EDGE, top))}px`;
  };

  const showCard = (el: Element | null): void => {
    if (el === null) {
      if (cardExits.firstElementChild === null) {
        options.dock(null, null);
        cardHost.remove();
      }

      return;
    }

    for (
      let node = cardExits.firstElementChild;
      node instanceof HTMLElement;
      node = cardExits.firstElementChild
    ) {
      drop(node);
    }

    cardHost.classList.add("docked");
    cardHost.prepend(cardSprite);

    if (!isPage(el) && options.dock(el, cardHost)) {
      return;
    }

    options.dock(null, null);
    cardHost.classList.remove("docked");
    cardSprite.remove();
    layer.append(cardHost);
    placeCard(el);
  };

  const cardModel = (
    el: Element,
    shown: readonly Issue[]
  ): CardModel | null => {
    const own = shown.filter((issue) => issue.el === el).toSorted(byRank);

    if (own.length === 0) {
      return null;
    }

    const component = componentOf(el);
    const head = isPage(el) ? "html" : tagOf(el);

    return {
      copied: cardCopied > performance.now(),
      entries: own.map((issue) => ({
        issue,
        kind: kindFor(issue.rule),
        rule: instance.ruleOf(issue.rule),
      })),
      page: cardPage,
      where: component === null ? [head] : [head, component],
    };
  };

  const paintCard = (): void => {
    const el = view.card;
    const count =
      el === null ? 0 : visible.filter((issue) => issue.el === el).length;
    const alive = count > 0;

    if (el && !alive) {
      setView({ card: null, picked: null });
    }

    cardPage = Math.min(cardPage, Math.max(0, count - 1));

    const current = slots.card.firstElementChild;

    if (
      current instanceof HTMLElement &&
      current.dataset.swapping !== undefined
    ) {
      return;
    }

    const copied = cardCopied > performance.now();
    const sig =
      el && alive ? `${elementId(el)}|${version}|${copied}|${cardPage}` : "";

    if (
      region("card", sig, () => {
        const model = el && alive ? cardModel(el, visible) : null;

        return [el && model ? cardView(model, `card:${elementId(el)}`) : null];
      })
    ) {
      showCard(el && alive ? el : null);
    }
  };

  const uncover = (): void => {
    const card = slots.card.firstElementChild;

    if (
      open !== "list" ||
      view.card === null ||
      !(card instanceof HTMLElement)
    ) {
      return;
    }

    const a = card.getBoundingClientRect();
    const b = list.getBoundingClientRect();

    if (
      a.right <= b.left ||
      b.right <= a.left ||
      a.bottom <= b.top ||
      b.bottom <= a.top
    ) {
      return;
    }

    open = "none";
    cardBucket = null;

    if (cardReturn !== null) {
      cardReturn = "bar:list";
    }

    schedule();
  };

  const paintMarks = (): void => {
    const own = view.rings
      ? visible.filter((issue) => isPage(issue.el)).toSorted(byTier)
      : [];
    const [worst] = own;
    const tier = worst === undefined || isFine(worst) ? "review" : worst.tier;
    const chips = own.slice(0, PAGE_CHIPS).map((issue) => ({
      issue,
      ...chipOf(issue, instance.ruleOf(issue.rule)),
    }));
    const sig = `${view.theme}|${chips.map((chip) => `${chip.issue.key}:${chip.tier}:${chip.text}`).join(",")}`;

    region("marks", sig, () =>
      chips.length === 0
        ? []
        : [
            marksView(
              RING_VARS[view.theme][tier],
              chips.map((chip) =>
                pageChipView(chip.issue, chip.icon, chip.text, chip.tier)
              )
            ),
          ]
    );
  };

  const resize = (changed: boolean): void => {
    const now = slots.panel.firstElementChild;

    if (!(now instanceof HTMLElement)) {
      sized = null;
      panelHeight = 0;

      return;
    }

    if (!changed && sized === now) {
      return;
    }

    const live = sizing?.playState === "running";
    const before = live ? now.offsetHeight : panelHeight;

    sizing?.cancel();
    sizing = null;
    delete now.dataset.sizing;

    const after = now.offsetHeight;

    panelHeight = after;

    if (
      sized !== now ||
      Math.abs(after - before) < 1 ||
      keyed ||
      !moving(now)
    ) {
      sized = now;

      return;
    }

    const motion = now.animate(
      [{ height: `${before}px` }, { height: `${after}px` }],
      { duration: heightMs(after - before), easing: LAYOUT }
    );

    const settle = (): void => {
      if (sizing === motion) {
        now.dataset.fade = "";
        delete now.dataset.sizing;
        syncLines(true);
      }
    };

    sizing = motion;
    now.dataset.sizing = "true";
    motion.addEventListener("finish", settle);
    motion.addEventListener("cancel", settle);
  };

  const recount = (): void => {
    sizes = sizesOf(visible);

    if (bucket !== "home" && sizes[bucket] === 0) {
      bucket = "home";
      expanded = null;
    }
  };

  const paint = (): void => {
    keyed = viaKeys();

    if (view.picked !== null && !view.picked.isConnected) {
      setView({ card: null, hovered: [], picked: null });
    }

    const key = keyOf(focused());

    if (stale) {
      stale = false;

      visible = instance
        .issues()
        .filter((issue) => !view.off.has(groupFor(issue)))
        .map(shownOf);

      recount();
      issues = new Map(visible.map((issue) => [issue.key, issue]));
      version += 1;
    }

    const allOff = view.off.size === RULE_GROUPS.length;
    const tier = barTier(allOff, sizes);
    const label = allOff
      ? "pomitka is off, every rule is hidden"
      : `${sizes.certain} to fix, ${sizes.review} to check, ${sizes.improve} to improve`;
    const shownCount = allOff ? "Off" : countText(barCount(sizes));

    bar.update({
      label,
      list: open === "list",
      settings: open === "settings",
      shown: shownCount,
      tier,
    });

    let changed = false;

    if (open === "list") {
      changed = paintList();
    } else if (open === "settings") {
      changed = paintSettings();
    } else {
      region("panel", "", () => []);
    }

    resize(changed);
    syncLines(!jumped && scroller.scrollTop !== lineTop);
    jumped = false;
    playRoll();
    paintCard();
    uncover();
    swapIn();
    paintMarks();
    force = false;
    keyed = false;
    keyAt = Number.NEGATIVE_INFINITY;

    if (pendingFocus !== null) {
      pendingFocus();
      pendingFocus = null;
    } else if (key !== null && keyOf(focused()) !== key) {
      focusKey(key);

      if (focused() === null && open === "list") {
        slots.body
          .querySelector<HTMLElement>("button")
          ?.focus({ preventScroll: true });
      }
    }
  };

  later.paint = paint;

  const openCard = (el: Element, focus = false): void => {
    cardReturn = focus ? keyOf(focused()) : null;
    cardBucket = open === "list" ? listPage() : null;
    cardPage = el === view.card ? cardPage : 0;
    setView({ card: el, picked: el });

    if (focus) {
      focusFirst(slots.card);
    }
  };

  const closeCard = (): boolean => {
    if (view.card === null) {
      return false;
    }

    setView({ card: null, picked: null });

    if (cardReturn !== null) {
      const back = cardReturn;
      const from = cardBucket;

      pendingFocus = () => {
        if (
          !focusKey(back) &&
          !focusKey(from === null ? null : `bucket:${from}`) &&
          !(open === "list" && focusFirstRow())
        ) {
          focusKey("bar:list");
        }
      };

      cardReturn = null;
      schedule();
    }

    return true;
  };

  const quiet = (): void => {
    setView({ hovered: [], picked: view.card });
  };

  const toggle = (next: Open, from: HTMLElement): void => {
    if (open === next) {
      open = "none";
      quiet();
      schedule();

      if (viaKeys()) {
        focusSoon(keyOf(from) ?? "");
      }

      return;
    }

    if (next === "list") {
      bucket = BUCKETS.find((name) => sizes[name] > 0) ?? "home";
      expanded = null;
      scroller.scrollTop = 0;
      jumped = true;
      snapNext = true;
    }

    open = next;
    page = "main";
    returnTo = keyOf(from);
    schedule();

    if (viaKeys()) {
      focusFirst(next === "list" ? slots.body : slots.panel);
    }
  };

  const goHome = (): void => {
    const from = listPage();

    bucket = "home";
    expanded = null;
    scroller.scrollTop = 0;
    jumped = true;
    snapNext = true;
    schedule();
    focusSoon(`bucket:${from}`);
  };

  const commandOf = (command: Command): string => {
    if (command === "init") {
      return "npx pomitka init";
    }

    const level = instance.level() === "aaa" ? " --level aaa" : "";

    return `npx pomitka ${command} ${shellQuote(location.href)}${level}`;
  };

  const pickPlace = (issue: Issue): void => {
    setView({ picked: issue.el });
  };

  const reveal = (el: Element): void => {
    if (isPage(el)) {
      return;
    }

    const box = options.boxOf(el);

    if (box && (box.bottom < 0 || box.top > innerHeight)) {
      el.scrollIntoView({ behavior: "instant", block: "center" });
    }
  };

  const issueOf = (node: HTMLElement): Issue | undefined =>
    issues.get(node.dataset.issue ?? "");

  const copied = (until: "list" | "card"): void => {
    const at = performance.now() + COPIED;

    if (until === "list") {
      listCopied = at;
    } else {
      cardCopied = at;
    }

    clearTimeout(copyTimer);
    copyTimer = window.setTimeout(schedule, COPIED + 16);
    schedule();
  };

  const ACTIONS: Record<string, (node: HTMLElement) => void> = {
    answer: (node) => {
      const issue = issues.get(node.dataset.issue ?? "");
      const value = node.dataset.answer;

      if (!issue) {
        return;
      }

      swap = viaKeys() ? null : snapshotOf(slots.card.firstElementChild);

      instance.answer(idOf(issue), value === "fine" ? "fine" : null);

      focusSoon(`answer:${issue.key}:${value === "fine" ? "undo" : "fine"}`);
    },
    back: () => {
      const from = page;

      page = "main";
      schedule();

      if (viaKeys()) {
        focusSoon(`main:${from}`);
      }
    },
    bucket: (node) => {
      const { bucket: next } = node.dataset;

      if (!isBucket(next)) {
        return;
      }

      bucket = next;
      expanded = null;
      scroller.scrollTop = 0;
      jumped = true;
      snapNext = true;
      schedule();

      if (viaKeys()) {
        focusFirst(slots.body);
      }
    },
    "card-page": (node) => {
      const count = view.card
        ? [...issues.values()].filter((issue) => issue.el === view.card).length
        : 0;
      const next = Math.max(
        0,
        Math.min(count - 1, cardPage + Number(node.dataset.step ?? 0))
      );

      if (next === cardPage) {
        return;
      }

      cardPage = next;
      schedule();

      if (next === 0 || next === count - 1) {
        focusSoon(next === 0 ? "card:next" : "card:prev");
      }
    },
    cli: (node) => {
      const { command } = node.dataset;

      if (command !== "init" && command !== "check" && command !== "verify") {
        return;
      }

      copyThen(commandOf(command), () => {
        cliCopied = command;
        clearTimeout(cliTimer);

        cliTimer = window.setTimeout(() => {
          cliCopied = null;
          schedule();
        }, COPIED);

        schedule();
      });
    },
    "copy-card": () => {
      const own = view.card
        ? [...issues.values()].filter(
            (issue) => issue.el === view.card && !isFine(issue)
          )
        : [];

      copyThen(instance.markdown(own.toSorted(byRank)), () => {
        copied("card");
      });
    },
    "copy-list": () => {
      const all = [...problems.values()].flatMap((problem) => problem.issues);

      copyThen(instance.markdown(all), () => {
        copied("list");
      });
    },
    hide: () => {
      options.onHide();
    },
    home: goHome,
    level: () => {
      if (options.levelLocked) {
        return;
      }

      const from = instance.level();

      if (viaKeys()) {
        clearRoll();
        roll = null;
      } else {
        roll = {
          from: from === "aaa" ? "AAA" : "AA",
          up: from !== "aaa",
          ...stopRoll(),
        };
      }

      instance.setLevel(from === "aaa" ? "aa" : "aaa");
      schedule();
    },
    list: (node) => {
      toggle("list", node);
    },
    page: (node) => {
      const { page: next } = node.dataset;

      page = next === "agents" || next === "improve" ? next : "wcag";

      schedule();

      if (viaKeys()) {
        focusSoon("back");
      }
    },
    "page-chip": (node) => {
      const issue = issueOf(node);

      if (issue) {
        openCard(issue.el, viaKeys());
      }
    },
    place: (node) => {
      const issue = issueOf(node);

      if (issue) {
        reveal(issue.el);
        openCard(issue.el, viaKeys());
      }
    },
    problem: (node) => {
      const id = node.dataset.problem ?? "";

      expanded = node.getAttribute("aria-expanded") === "true" ? "" : id;
      schedule();
    },
    rings: () => {
      if (viaKeys()) {
        still();
      }

      setView({ rings: !view.rings });
    },
    rule: (node) => {
      const category = RULE_GROUPS.find(
        (item) => item === node.dataset.category
      );

      if (category === undefined) {
        return;
      }

      const next = new Set(view.off);

      if (viaKeys()) {
        still();
      }

      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }

      setView({ off: next });
    },
    settings: (node) => {
      toggle("settings", node);
    },
    theme: () => {
      setView({ theme: view.theme === "light" ? "dark" : "light" });
    },
  };

  const run = (node: HTMLElement): void => {
    ACTIONS[node.dataset.act ?? ""]?.(node);
  };

  const fromCard = (event: Event): boolean =>
    !event.isTrusted ||
    (event.currentTarget === layer &&
      event.target instanceof Node &&
      cardHost.contains(event.target));

  const onClick = (event: MouseEvent): void => {
    if (fromCard(event)) {
      return;
    }

    const node = actOf(event.target);

    if (node) {
      keyAt = event.detail === 0 ? performance.now() : Number.NEGATIVE_INFINITY;

      run(node);
    }
  };

  const onPress = (event: PointerEvent): void => {
    const node =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>(PRESSABLE)
        : null;

    keyAt = Number.NEGATIVE_INFINITY;

    if (
      node === null ||
      event.button !== 0 ||
      !event.isPrimary ||
      node.dataset.pressed !== undefined ||
      node.matches(":disabled")
    ) {
      return;
    }

    node.dataset.pressed = "";

    const release = (): void => {
      delete node.dataset.pressed;
      node.removeEventListener("pointerleave", release);

      for (const type of RELEASE) {
        DOC.removeEventListener(document, type, release, true);
      }
    };

    node.addEventListener("pointerleave", release);

    for (const type of RELEASE) {
      DOC.addEventListener(document, type, release, true);
    }
  };

  const onOver = (event: PointerEvent): void => {
    if (fromCard(event)) {
      return;
    }

    const node = actOf(event.target);

    if (!node || node.contains(actOf(event.relatedTarget))) {
      return;
    }

    if (node.dataset.act === "problem") {
      const problem = problems.get(node.dataset.problem ?? "");

      setView({
        hovered: problem ? problem.issues.map((issue) => issue.el) : [],
      });
    } else if (node.dataset.act === "place") {
      const issue = issueOf(node);

      if (issue) {
        pickPlace(issue);
      }
    }
  };

  const onOut = (event: PointerEvent): void => {
    if (fromCard(event)) {
      return;
    }

    const node = actOf(event.target);

    if (
      !node ||
      node.contains(
        event.relatedTarget instanceof Node ? event.relatedTarget : null
      )
    ) {
      return;
    }

    if (node.dataset.act === "problem") {
      setView({ hovered: [] });
    } else if (node.dataset.act === "place" && view.card === null) {
      setView({ picked: null });
    }
  };

  const onFocus = (event: FocusEvent): void => {
    if (fromCard(event)) {
      return;
    }

    const node = actOf(event.target);

    if (node?.dataset.act === "place") {
      const issue = issueOf(node);

      if (issue) {
        pickPlace(issue);
      }
    }
  };

  const onEscape = (): boolean => {
    if (closeCard()) {
      return true;
    }

    if (open === "none") {
      return false;
    }

    open = "none";
    quiet();
    schedule();
    focusSoon(returnTo ?? "");

    return true;
  };

  const inside = (event: Event): boolean => {
    const path = event.composedPath();

    return path.includes(layer) || path.includes(cardHost);
  };

  const onDocKey = (event: KeyboardEvent): void => {
    if (!event.isTrusted || event.key !== "Escape" || inside(event)) {
      return;
    }

    if (actionKey(event)) {
      keyAt = performance.now();
    }

    if (onEscape()) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const onDocDown = (event: PointerEvent): void => {
    if (!event.isTrusted) {
      return;
    }

    keyAt = Number.NEGATIVE_INFINITY;

    if (inside(event)) {
      return;
    }

    if (open !== "none") {
      open = "none";
      quiet();
      schedule();
    }
  };

  const moveFocus = (step: number): void => {
    const now = focused();
    const scope = now?.closest(".list, .settings, .card");

    if (!scope || !(now instanceof HTMLElement)) {
      return;
    }

    const items = [...scope.querySelectorAll<HTMLElement>("button, a")];
    const next =
      items[Math.max(0, Math.min(items.length - 1, items.indexOf(now) + step))];

    next?.focus();
  };

  const onRight = (node: HTMLElement): boolean => {
    if (
      isExpanded(node, "false") ||
      node.dataset.act === "page" ||
      node.dataset.act === "bucket"
    ) {
      run(node);

      return true;
    }

    return false;
  };

  const onLeft = (node: HTMLElement): boolean => {
    if (isExpanded(node, "true")) {
      run(node);

      return true;
    }

    if (node.dataset.act === "place") {
      focusKey(`problem:${node.dataset.problem ?? ""}`);

      return true;
    }

    if (open === "settings" && page !== "main") {
      ACTIONS.back?.(node);

      return true;
    }

    if (open === "list" && isBucket(listPage()) && shownBuckets().length > 1) {
      goHome();

      return true;
    }

    return false;
  };

  const onKey = (event: KeyboardEvent): void => {
    if (fromCard(event)) {
      return;
    }

    if (actionKey(event)) {
      keyAt = performance.now();
    }

    const now = focused();
    let handled = false;

    if (event.key === "Escape") {
      handled = onEscape();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      moveFocus(event.key === "ArrowDown" ? 1 : -1);
      handled = true;
    } else if (now instanceof HTMLElement && event.key === "ArrowRight") {
      handled = onRight(now);
    } else if (now instanceof HTMLElement && event.key === "ArrowLeft") {
      handled = onLeft(now);
    }

    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const edges = new IntersectionObserver(
    () => {
      syncLines(true);
    },
    { root: scroller }
  );

  edges.observe(starts);
  edges.observe(ends);

  const onResize = (): void => {
    force = true;
    snapNext = true;
    schedule();
  };

  layer.addEventListener("pointerdown", onPress);
  layer.addEventListener("click", onClick);
  layer.addEventListener("pointerover", onOver);
  layer.addEventListener("pointerout", onOut);
  layer.addEventListener("focusin", onFocus);
  layer.addEventListener("keydown", onKey);
  DOC.addEventListener(document, "keydown", onDocKey, true);
  DOC.addEventListener(document, "pointerdown", onDocDown, true);
  cardHost.addEventListener("pointerdown", onPress);
  cardHost.addEventListener("click", onClick);
  cardHost.addEventListener("pointerover", onOver);
  cardHost.addEventListener("pointerout", onOut);
  cardHost.addEventListener("focusin", onFocus);
  cardHost.addEventListener("keydown", onKey);
  addEventListener("resize", onResize, { passive: true });

  const destroy = (): void => {
    destroyed = true;
    edges.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(cliTimer);
    clearTimeout(copyTimer);
    clearTimeout(busyTimer);
    options.dock(null, null);
    cardHost.remove();
    removeEventListener("resize", onResize);
    DOC.removeEventListener(document, "keydown", onDocKey, true);
    DOC.removeEventListener(document, "pointerdown", onDocDown, true);
    issues = new Map();
    problems = new Map();
    ids = new WeakMap();
    bar.destroy();
    layer.remove();
  };

  paint();

  const render = (): void => {
    stale = true;
    schedule();
  };

  const reflow = (): void => {
    if (view.card !== null && slots.card.firstElementChild !== null) {
      showCard(view.card);
    }

    render();
  };

  return { closeCard, destroy, openCard, reflow, render };
};

export type { View };
export { createPanel };
