import { DOC } from "../core/doc";
import { tagOf } from "../core/dom";
import { componentChain } from "../core/source";
import type { Instance } from "../instance";
import { valueOf } from "../report/describe";
import { idOf } from "../report/json";
import { RULES } from "../rules";
import type { Issue, Rule, Target } from "../types";
import { activeOf, isFine, shownOf } from "./answered";
import { createBar } from "./bar";
import { CATEGORIES, byTier, categoryOf, chipOf, sentence } from "./category";
import type { Category } from "./category";
import { h } from "./dom";
import { spriteOf } from "./icons";
import { calm, moving } from "./motion";
import type { Theme } from "./palette";
import { morphInto, reconcile } from "./reconcile";
import type { Item, Rows } from "./reconcile";
import {
  agentsView,
  busyView,
  checkingText,
  cardView,
  copyView,
  emptyView,
  mainView,
  marksView,
  menuView,
  pageChipView,
  placeView,
  problemView,
  rulesView,
  settingsView,
  spacerView,
  tabsView,
  tipView,
  titleOf,
} from "./views";
import type { CardModel, Command, Page, Tab } from "./views";

type View = {
  theme: Theme;
  rings: boolean;
  off: ReadonlySet<Category>;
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
  dock: (el: Element | null, node: HTMLElement | null) => boolean;
};

type Panel = {
  render: () => void;
  openCard: (el: Element, focus?: boolean) => void;
  closeCard: () => boolean;
  destroy: () => void;
};

type Open = "none" | "list" | "settings";

type Problem = { id: string; rule: Rule | undefined; issues: Issue[] };

type Part = { left: number; top: number; width: number; parent: Element };

type Snapshot = {
  card: Element;
  height: number;
  top: number;
  parts: Map<Element, Part>;
};

type Totals = { certain: number; review: number };

type Slot =
  | "bar"
  | "tip"
  | "panel"
  | "menu"
  | "card"
  | "marks"
  | "tabs"
  | "body"
  | "foot";

const EMPTY: Record<Tab, string> = {
  certain: "Nothing to fix",
  ignored: "Nothing ignored",
  review: "Nothing to check",
};
const GAP = 8;
const EDGE = 8;
const ROW = 32;
const BAR_STACK = 76;
const TABS_H = 42;
const FOOT_H = 40;
const LIST_COPIED_MS = 2000;
const CLI_COPIED_MS = 1500;
const MAX_COUNT = 999;
const PLACE_CAP = 200;
const MENU_W = 148;
const PAGE_TOP = EDGE + 18 + 8;
const PAGE_CHIPS = 3;

const NOTHING = (): void => undefined;

const EXIT_MS = 120;
const FADE_MS = 90;
const MOVE_MS = 190;
const SWAP_MS = 290;
const MOVE_EASE = "cubic-bezier(0.645, 0.045, 0.355, 1)";
const RESIZE_MS = 200;
const EXITS: Partial<Record<Slot, "layer" | "card">> = {
  card: "card",
  menu: "layer",
  panel: "layer",
  tip: "layer",
};

const revive = (node: HTMLElement): void => {
  if (!node.classList.contains("leaving")) {
    return;
  }

  for (const animation of node.getAnimations()) {
    animation.cancel();
  }

  node.inert = false;
  node.classList.remove("leaving");
};

const leave = (node: HTMLElement, into: HTMLElement): void => {
  if (!moving(node)) {
    node.remove();

    return;
  }

  node.inert = true;
  node.classList.add("leaving");
  into.append(node);

  const motion = node.animate(
    [
      { opacity: 1, transform: "scale(1)" },
      { opacity: 0, transform: "scale(0.98)" },
    ],
    {
      duration: EXIT_MS,
      easing: "cubic-bezier(0.4, 0, 1, 1)",
      fill: "forwards",
    }
  );

  motion.addEventListener("finish", () => {
    if (node.classList.contains("leaving")) {
      node.remove();
    }
  });
};

const RING_VARS: Record<Theme, Record<Issue["tier"], string>> = {
  dark: { certain: "var(--c10)", review: "var(--n10)" },
  light: { certain: "var(--c9)", review: "var(--n9)" },
};

const isPage = (el: Element): boolean => el === DOC.documentElement(document);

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

const byRank = (a: Issue, b: Issue): number =>
  Number(a.tier !== "certain") - Number(b.tier !== "certain");

const countsOf = (list: readonly Issue[]): Totals => {
  let certain = 0;

  for (const issue of list) {
    if (issue.tier === "certain") {
      certain += 1;
    }
  }

  return { certain, review: list.length - certain };
};

const barTier = (allOff: boolean, totals: Totals): string | null => {
  if (allOff) {
    return "off";
  }

  if (totals.certain > 0) {
    return "certain";
  }

  return totals.review > 0 ? "review" : null;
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

const isExpanded = (node: HTMLElement, state: string): boolean =>
  node.dataset.act === "problem" &&
  node.getAttribute("aria-expanded") === state;

const placeValue = (issue: Issue, rule: Rule | undefined): string => {
  if (issue.tier === "review" || isFine(issue)) {
    return "";
  }

  return rule ? sentence(valueOf(issue, rule)) : "";
};

const onRight = (node: HTMLElement): boolean => {
  if (isExpanded(node, "false") || node.dataset.act === "page") {
    node.click();

    return true;
  }

  return false;
};

const insideAnswer = (node: Element): boolean =>
  node.parentElement?.closest(".answer") !== null &&
  node.parentElement?.closest(".answer") !== undefined;

type Phase = {
  hold: number;
  settle: number;
  timing: KeyframeAnimationOptions;
};

const slideKept = (
  card: HTMLElement,
  before: Snapshot,
  phase: Phase
): Element[] => {
  const { hold, settle, timing } = phase;
  const origin = card.getBoundingClientRect().top;
  const nodes = [...card.querySelectorAll(":scope *")].filter(
    (node) => !insideAnswer(node)
  );
  const tops = new Map(
    nodes.map((node) => [node, node.getBoundingClientRect().top - origin])
  );
  const applied = new Map<Element, number>();
  const added: Element[] = [];

  for (const node of nodes) {
    const part = before.parts.get(node);
    const parent = node.parentElement;

    if (part === undefined) {
      if (parent !== null && (parent === card || before.parts.has(parent))) {
        added.push(node);
      }

      continue;
    }

    const delta = part.top - (tops.get(node) ?? part.top);
    const above = parent === null ? 0 : (applied.get(parent) ?? 0);

    applied.set(node, delta);

    if (Math.abs(delta - above) >= 0.5) {
      const from = `translateY(${delta - above}px)`;

      node.animate(
        [
          { easing: MOVE_EASE, offset: 0, transform: from },
          { easing: MOVE_EASE, offset: hold, transform: from },
          { offset: settle, transform: "none" },
          { offset: 1, transform: "none" },
        ],
        timing
      );
    }
  }

  return added;
};

const ghostOf = (card: HTMLElement, node: Element, part: Part): void => {
  if (!(node instanceof HTMLElement || node instanceof SVGElement)) {
    return;
  }

  node.style.position = "absolute";
  node.style.left = `${part.left}px`;
  node.style.top = `${part.top}px`;
  node.style.width = `${part.width}px`;
  node.style.margin = "0";
  node.style.pointerEvents = "none";
  node.setAttribute("aria-hidden", "true");
  card.append(node);

  node
    .animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: FADE_MS,
      easing: "ease-in",
      fill: "forwards",
    })
    .addEventListener("finish", () => {
      node.remove();
    });
};

const createPanel = (options: PanelOptions): Panel => {
  const { instance, root } = options;
  let { view } = options;
  let open: Open = "none";
  let page: Page = "main";
  let tab: Tab = "certain";
  let menu = false;
  let expanded: string | null = null;
  let tip = false;
  let listCopied = 0;
  let cardCopied = 0;
  let cliCopied: Command | null = null;
  let cliTimer = 0;
  let copyTimer = 0;
  let closing = 0;
  let pendingFocus: (() => void) | null = null;
  let viaKeys = false;
  let version = 0;
  let sizing: Animation | null = null;
  let sized: HTMLElement | null = null;
  let panelHeight = 0;
  let destroyed = false;
  let stale = true;
  let visible: Issue[] = [];
  let counting: Issue[] = [];
  let counted: Totals = { certain: 0, review: 0 };
  let ignored = 0;
  let swap: Snapshot | null = null;
  let cardReturn: string | null = null;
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
  const places = new WeakMap<Element, string>();
  const families = new Map<string, Category>();
  const later = { paint: NOTHING };

  const layer = h("div", { class: "ui", "data-theme": view.theme });
  const bar = createBar();
  const slots: Record<Slot, HTMLElement> = {
    bar: h("div"),
    body: h("div", { class: "rows" }),
    card: h("div"),
    foot: h("div"),
    marks: h("div"),
    menu: h("div"),
    panel: h("div"),
    tabs: h("div"),
    tip: h("div"),
  };
  const list = h(
    "div",
    { class: "panel list", "data-key": "panel:list", "data-panel": "list" },
    slots.tabs,
    slots.body,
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

  layer.append(
    spriteOf(),
    slots.marks,
    slots.bar,
    slots.tip,
    slots.panel,
    slots.menu,
    exits
  );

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

  const focusKey = (key: string | null): void => {
    if (key === null) {
      return;
    }

    for (const node of [
      ...layer.querySelectorAll<HTMLElement>("[data-key]"),
      ...cardHost.querySelectorAll<HTMLElement>("[data-key]"),
    ]) {
      if (node.dataset.key === key) {
        node.focus({ preventScroll: true });

        return;
      }
    }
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

  const snapshotCard = (): Snapshot | null => {
    const card = slots.card.firstElementChild;

    if (!(card instanceof HTMLElement)) {
      return null;
    }

    const origin = card.getBoundingClientRect();
    const parts = new Map<Element, Part>();

    for (const node of card.querySelectorAll(":scope *")) {
      if (node.parentElement && !insideAnswer(node)) {
        const box = node.getBoundingClientRect();

        parts.set(node, {
          left: box.left - origin.left,
          parent: node.parentElement,
          top: box.top - origin.top,
          width: box.width,
        });
      }
    }

    return { card, height: card.offsetHeight, parts, top: origin.top };
  };

  const swapIn = (): void => {
    const before = swap;

    swap = null;

    const card = slots.card.firstElementChild;

    if (
      before === null ||
      card !== before.card ||
      !(card instanceof HTMLElement) ||
      !moving(card)
    ) {
      return;
    }

    const origin = card.getBoundingClientRect();
    const after = card.offsetHeight;
    const shrinking = after < before.height;
    const hold = shrinking ? FADE_MS / SWAP_MS : 0;
    const settle = shrinking ? 1 : MOVE_MS / SWAP_MS;
    const timing = { duration: SWAP_MS, fill: "backwards" as const };
    const added = slideKept(card, before, { hold, settle, timing });

    for (const [node, part] of before.parts) {
      if (!node.isConnected && part.parent.isConnected) {
        ghostOf(card, node, part);
      }
    }

    for (const node of added) {
      node.animate(
        [
          { offset: 0, opacity: 0 },
          { easing: "ease-out", offset: settle * 0.7, opacity: 0 },
          { offset: 1, opacity: 1 },
        ],
        timing
      );
    }

    const shift = before.top - origin.top;

    if (Math.abs(after - before.height) < 1 && Math.abs(shift) < 0.5) {
      return;
    }

    const start = {
      height: `${before.height}px`,
      transform: `translateY(${shift}px)`,
    };
    const end = { height: `${after}px`, transform: "none" };

    card.animate(
      [
        { ...start, easing: MOVE_EASE, offset: 0 },
        { ...start, easing: MOVE_EASE, offset: hold },
        { ...end, offset: settle },
        { ...end, offset: 1 },
      ],
      timing
    );
  };

  const schedule = (): void => {
    if (frame === 0 && !destroyed) {
      frame = requestAnimationFrame(() => {
        frame = 0;
        later.paint();
      });
    }
  };

  const focusSoon = (key: string): void => {
    pendingFocus = () => {
      focusKey(key);
    };

    schedule();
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

  const family = (issue: Issue): Category => {
    let known = families.get(issue.rule);

    if (known === undefined) {
      known = categoryOf(instance.ruleOf(issue.rule));
      families.set(issue.rule, known);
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
    let known = places.get(el);

    if (known === undefined) {
      const [component] = componentChain(el);

      known = isPage(el)
        ? "page"
        : `${tagOf(el)}${component === undefined ? "" : ` in ${component}`}`;

      places.set(el, known);
    }

    return known;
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

    for (const node of next) {
      revive(node);
    }

    const into = EXITS[slot];
    const old = slots[slot].firstElementChild;

    const [first] = next;

    if (
      into !== undefined &&
      old instanceof HTMLElement &&
      keyOf(old) !== keyOf(first ?? null)
    ) {
      if (first) {
        old.remove();
        first.classList.add("instant");

        requestAnimationFrame(() => {
          first.classList.remove("instant");
        });
      } else {
        leave(old, into === "card" ? cardExits : exits);
      }
    }

    morphInto(slots[slot], next);

    return true;
  };

  const problemsOf = (shown: readonly Issue[]): Problem[] => {
    const byRule = new Map<string, Problem>();

    for (const issue of shown) {
      const fine = isFine(issue);

      if (tab === "ignored" ? !fine : fine || issue.tier !== tab) {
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

    const sorted = [...byRule.values()].toSorted(
      (a, b) => b.issues.length - a.issues.length
    );

    return sorted;
  };

  const problemTitle = (problem: Problem, first: Issue | undefined): string =>
    first ? titleOf(first, problem.rule) : problem.id;

  const rowItems = (
    sorted: readonly Problem[],
    openId: string,
    busy: boolean
  ): Item[] => {
    const items: Item[] = [];

    if (busy) {
      items.push({ build: busyView, key: "busy", sig: "" });
    }

    for (const [index, problem] of sorted.entries()) {
      const isOpen = problem.id === openId;
      const [first] = problem.issues;
      const title = problemTitle(problem, first);
      const icon = categoryOf(problem.rule);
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

  const fitRows = (hasFoot: boolean): void => {
    const { body } = slots;
    const spare =
      innerHeight - BAR_STACK - EDGE - TABS_H - (hasFoot ? FOOT_H : 0);

    body.style.maxHeight = "";

    const fits = body.scrollHeight <= spare;

    if (!fits) {
      body.style.maxHeight = `${Math.max(ROW * 2, Math.floor(spare / ROW) * ROW - ROW / 2)}px`;
    }

    slots.foot.dataset.line = String(
      !fits && body.scrollTop + body.clientHeight < body.scrollHeight - 1
    );
  };

  const paintList = (shown: readonly Issue[], totals: Totals): boolean => {
    const stats = instance.stats();
    const first = stats.passes === 0;
    const sorted = problemsOf(shown);
    const openId = expanded ?? sorted[0]?.id ?? "";
    const empty = !first && sorted.length === 0;
    let moved = region("panel", "list", () => [list]);

    moved =
      region(
        "tabs",
        `${tab}|${totals.certain}|${totals.review}|${ignored}`,
        () => [
          tabsView(
            tab,
            countText(totals.certain),
            countText(totals.review),
            ignored === 0 ? null : countText(ignored)
          ),
        ]
      ) || moved;

    if (empty) {
      rows.clear();

      moved =
        region("body", `empty|${tab}|${stats.checked}`, () => [
          emptyView(EMPTY[tab], stats.checked),
        ]) || moved;
    } else {
      if (sigs.get("body") !== "rows") {
        sigs.set("body", "rows");
        slots.body.replaceChildren();
        rows.clear();
      }

      moved =
        reconcile(slots.body, rowItems(sorted, openId, first), rows) || moved;

      const busy = slots.body.querySelector("[data-busy]");
      const text = checkingText(stats.checked);

      if (busy && busy.lastChild?.textContent !== text) {
        busy.lastChild?.replaceWith(DOC.createTextNode(document, text));
      }
    }

    const hasFoot = !first && sorted.length > 0 && tab !== "ignored";
    const copied = listCopied > performance.now();

    moved =
      region("foot", `${hasFoot}|${copied}`, () => [
        hasFoot ? copyView("copy-list", copied) : null,
      ]) || moved;

    slots.foot.className = hasFoot ? "foot" : "";

    if (moved || force) {
      fitRows(hasFoot);
    }

    return moved;
  };

  const groupSizes = (): Map<Category, number> => {
    const sizes = new Map<Category, number>();

    for (const rule of RULES) {
      if (instance.ruleOf(rule.meta.id) !== undefined) {
        const group = categoryOf(rule);

        sizes.set(group, (sizes.get(group) ?? 0) + 1);
      }
    }

    return sizes;
  };

  const mainModel = () => ({
    level: instance.level(),
    locked: options.levelLocked,
    menu,
    on: CATEGORIES.length - view.off.size,
    rings: view.rings,
    theme: view.theme,
    version: instance.version,
  });

  const paintSettings = (): boolean => {
    const model = mainModel();
    const sig = `settings|${page}|${model.level}|${model.menu}|${model.rings}|${model.theme}|${[...view.off].join(",")}|${cliCopied ?? ""}`;

    return region("panel", sig, () => {
      if (page === "rules") {
        return [settingsView(page, rulesView(view.off, groupSizes()))];
      }

      if (page === "agents") {
        return [settingsView(page, agentsView(cliCopied))];
      }

      return [settingsView(page, mainView(model))];
    });
  };

  const placeMenu = (): void => {
    const anchor = layer.querySelector<HTMLElement>('[data-key="main:level"]');
    const node = slots.menu.firstElementChild;

    if (anchor && node instanceof HTMLElement) {
      const box = anchor.getBoundingClientRect();

      node.style.left = `${box.right - MENU_W}px`;
      node.style.top = `${box.bottom + 4}px`;
    }
  };

  const placeCard = (el: Element): void => {
    const card = slots.card.firstElementChild;

    if (!(card instanceof HTMLElement)) {
      return;
    }

    if (isPage(el)) {
      card.style.left = `${EDGE}px`;
      card.style.top = `${PAGE_TOP}px`;

      return;
    }

    const box = options.boxOf(el);

    if (!box) {
      return;
    }

    const height = card.offsetHeight;
    const below = box.bottom + 2 + GAP;
    const top =
      below + height <= innerHeight - EDGE ? below : box.top - 2 - GAP - height;

    card.style.left = `${Math.max(EDGE, Math.min(box.left - 2, innerWidth - card.offsetWidth - EDGE))}px`;
    card.style.top = `${Math.max(EDGE, top)}px`;
  };

  const showCard = (el: Element | null): void => {
    clearTimeout(closing);

    if (el === null) {
      closing = window.setTimeout(
        () => {
          options.dock(null, null);
          cardHost.remove();
        },
        calm() ? 0 : EXIT_MS
      );

      return;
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
      categories: [...new Set(own.map(family))],
      copied: cardCopied > performance.now(),
      entries: own.map((issue) => ({
        issue,
        rule: instance.ruleOf(issue.rule),
      })),
      where: component === null ? [head] : [head, component],
    };
  };

  const paintCard = (): void => {
    const el = view.card;
    const alive = el !== null && visible.some((issue) => issue.el === el);

    if (el && !alive) {
      setView({ card: null, picked: null });
    }

    const copied = cardCopied > performance.now();
    const sig = el && alive ? `${elementId(el)}|${version}|${copied}` : "";

    if (
      region("card", sig, () => {
        const model = el && alive ? cardModel(el, visible) : null;

        return [el && model ? cardView(model, `card:${elementId(el)}`) : null];
      })
    ) {
      showCard(el && alive ? el : null);
    }
  };

  const paintMarks = (shown: readonly Issue[]): void => {
    const own = view.rings
      ? shown.filter((issue) => isPage(issue.el)).toSorted(byTier)
      : [];
    const tier = own.some((issue) => issue.tier === "certain")
      ? "certain"
      : "review";
    const chips = own.slice(0, PAGE_CHIPS).map((issue) => ({
      issue,
      ...chipOf(issue, instance.ruleOf(issue.rule)),
    }));
    const sig = `${view.theme}|${chips.map((chip) => `${chip.issue.key}:${chip.text}`).join(",")}`;

    region("marks", sig, () =>
      chips.length === 0
        ? []
        : [
            marksView(
              RING_VARS[view.theme][tier],
              chips.map((chip) =>
                pageChipView(chip.issue, chip.icon, chip.text)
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

    const after = now.offsetHeight;

    panelHeight = after;

    if (
      sized !== now ||
      Math.abs(after - before) < 1 ||
      viaKeys ||
      !moving(now)
    ) {
      sized = now;

      return;
    }

    sizing = now.animate(
      [{ height: `${before}px` }, { height: `${after}px` }],
      { duration: RESIZE_MS, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }
    );
  };

  const recount = (): void => {
    counting = activeOf(visible);
    counted = countsOf(counting);
    ignored = visible.length - counting.length;

    if (tab === "ignored" && ignored === 0) {
      tab = "review";
      expanded = null;
    }
  };

  const paint = (): void => {
    if (view.picked !== null && !view.picked.isConnected) {
      setView({ card: null, hovered: [], picked: null });
    }

    const key = keyOf(focused());

    if (stale) {
      stale = false;

      visible = instance
        .issues()
        .filter((issue) => !view.off.has(family(issue)))
        .map(shownOf);

      recount();
      issues = new Map(visible.map((issue) => [issue.key, issue]));
      version += 1;
    }

    const allOff = view.off.size === CATEGORIES.length;
    const tier = barTier(allOff, counted);
    const label = allOff
      ? "pomitka is off, every rule is hidden"
      : `${counted.certain} to fix, ${counted.review} to check`;
    const shownCount = allOff
      ? "Off"
      : countText(counted.certain > 0 ? counted.certain : counted.review);

    bar.update({
      label,
      list: open === "list",
      settings: open === "settings",
      shown: shownCount,
      tier,
    });

    const tipText =
      tip && open === "none" && tier !== null && !allOff
        ? `${countText(counted.certain)} to fix, ${countText(counted.review)} to check`
        : "";

    region("tip", tipText, () => [tipText === "" ? null : tipView(tipText)]);

    let changed = false;

    if (open === "list") {
      changed = paintList(visible, counted);
    } else if (open === "settings") {
      changed = paintSettings();
    } else {
      region("panel", "", () => []);
    }

    resize(changed);

    const menuOpen = open === "settings" && page === "main" && menu;

    if (
      region("menu", menuOpen ? `menu|${instance.level()}` : "", () => [
        menuOpen ? menuView(instance.level()) : null,
      ])
    ) {
      placeMenu();
    }

    paintCard();
    swapIn();
    paintMarks(visible);
    force = false;

    if (pendingFocus !== null) {
      pendingFocus();
      pendingFocus = null;
    } else if (key !== null && keyOf(focused()) !== key) {
      focusKey(key);
    }
  };

  later.paint = paint;

  const openCard = (el: Element, focus = false): void => {
    cardReturn = focus ? keyOf(focused()) : null;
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
      focusSoon(cardReturn);
      cardReturn = null;
    }

    return true;
  };

  const quiet = (): void => {
    setView({ hovered: [], picked: view.card });
  };

  const toggle = (next: Open, from: HTMLElement): void => {
    menu = false;
    tip = false;

    if (open === next) {
      open = "none";
      quiet();
      schedule();

      if (viaKeys) {
        focusSoon(keyOf(from) ?? "");
      }

      return;
    }

    if (next === "list") {
      tab = counted.certain === 0 && counted.review > 0 ? "review" : "certain";
      expanded = null;
    }

    open = next;
    page = "main";
    returnTo = keyOf(from);
    schedule();

    if (viaKeys) {
      focusFirst(slots.panel);
    }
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
    const at = performance.now() + LIST_COPIED_MS;

    if (until === "list") {
      listCopied = at;
    } else {
      cardCopied = at;
    }

    clearTimeout(copyTimer);
    copyTimer = window.setTimeout(schedule, LIST_COPIED_MS + 16);
    schedule();
  };

  const ACTIONS: Record<string, (node: HTMLElement) => void> = {
    answer: (node) => {
      const issue = issues.get(node.dataset.issue ?? "");
      const value = node.dataset.answer;

      if (!issue) {
        return;
      }

      swap = viaKeys ? null : snapshotCard();

      instance.answer(idOf(issue), value === "fine" ? "fine" : null);

      focusSoon(`answer:${issue.key}:${value === "fine" ? "undo" : "fine"}`);
    },
    back: () => {
      const from = page;

      page = "main";
      schedule();

      if (viaKeys) {
        focusSoon(`main:${from}`);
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
        }, CLI_COPIED_MS);

        schedule();
      });
    },
    "copy-card": () => {
      const own = view.card
        ? [...issues.values()].filter(
            (issue) => issue.el === view.card && !isFine(issue)
          )
        : [];

      copyThen(instance.markdown(own.toSorted(byTier)), () => {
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
    level: (node) => {
      const level: Target = node.dataset.level === "aaa" ? "aaa" : "aa";

      menu = false;
      instance.setLevel(level);
      schedule();
      focusSoon("main:level");
    },
    list: (node) => {
      toggle("list", node);
    },
    menu: () => {
      menu = !menu;
      schedule();

      if (menu) {
        focusSoon(`level:${instance.level()}`);
      }
    },
    page: (node) => {
      page = node.dataset.page === "agents" ? "agents" : "rules";

      schedule();

      if (viaKeys) {
        focusSoon("back");
      }
    },
    "page-chip": (node) => {
      const issue = issueOf(node);

      if (issue) {
        openCard(issue.el, viaKeys);
      }
    },
    place: (node) => {
      const issue = issueOf(node);

      if (issue) {
        reveal(issue.el);
        openCard(issue.el, viaKeys);
      }
    },
    problem: (node) => {
      const id = node.dataset.problem ?? "";

      expanded = node.getAttribute("aria-expanded") === "true" ? "" : id;
      schedule();
    },
    rings: () => {
      setView({ rings: !view.rings });
    },
    rule: (node) => {
      const category = CATEGORIES.find(
        (item) => item === node.dataset.category
      );

      if (category === undefined) {
        return;
      }

      const next = new Set(view.off);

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
    tab: (node) => {
      const { tab: next } = node.dataset;

      tab = next === "review" || next === "ignored" ? next : "certain";
      expanded = null;
      slots.body.scrollTop = 0;
      schedule();
    },
    theme: () => {
      setView({ theme: view.theme === "light" ? "dark" : "light" });
    },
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
      viaKeys = event.detail === 0;
      ACTIONS[node.dataset.act ?? ""]?.(node);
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
    } else if (node.dataset.act === "list" && !tip) {
      tip = true;
      schedule();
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
    } else if (node.dataset.act === "list" && tip) {
      tip = false;
      schedule();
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
    if (menu) {
      menu = false;
      schedule();
      focusSoon("main:level");

      return true;
    }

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

    if (onEscape()) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const onDocDown = (event: PointerEvent): void => {
    if (!event.isTrusted || inside(event)) {
      return;
    }

    menu = false;

    if (open !== "none") {
      open = "none";
      quiet();
      schedule();
    }
  };

  const onLayerDown = (event: PointerEvent): void => {
    if (!menu) {
      return;
    }

    const path = event.composedPath();
    const menuNode = slots.menu.firstElementChild;
    const trigger = layer.querySelector('[data-key="main:level"]');

    if (
      menuNode &&
      !path.includes(menuNode) &&
      !(trigger && path.includes(trigger))
    ) {
      menu = false;
      schedule();
    }
  };

  const moveFocus = (step: number): void => {
    const now = focused();
    const scope = now?.closest(".rows, .settings, .menu, .card");

    if (!scope || !(now instanceof HTMLElement)) {
      return;
    }

    const items = [...scope.querySelectorAll<HTMLElement>("button, a")];
    const next =
      items[Math.max(0, Math.min(items.length - 1, items.indexOf(now) + step))];

    next?.focus();
  };

  const onLeft = (node: HTMLElement): boolean => {
    if (isExpanded(node, "true")) {
      node.click();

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

    return false;
  };

  const onKey = (event: KeyboardEvent): void => {
    if (fromCard(event)) {
      return;
    }

    viaKeys = true;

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

  const onRowsScroll = (): void => {
    const { body } = slots;

    slots.foot.dataset.line = String(
      body.style.maxHeight !== "" &&
        body.scrollTop + body.clientHeight < body.scrollHeight - 1
    );
  };

  const onResize = (): void => {
    force = true;
    schedule();
  };

  layer.addEventListener("click", onClick);
  layer.addEventListener("pointerover", onOver);
  layer.addEventListener("pointerout", onOut);
  layer.addEventListener("focusin", onFocus);
  layer.addEventListener("keydown", onKey);
  layer.addEventListener("pointerdown", onLayerDown);
  DOC.addEventListener(document, "keydown", onDocKey, true);
  DOC.addEventListener(document, "pointerdown", onDocDown, true);
  slots.body.addEventListener("scroll", onRowsScroll, { passive: true });
  cardHost.addEventListener("click", onClick);
  cardHost.addEventListener("pointerover", onOver);
  cardHost.addEventListener("pointerout", onOut);
  cardHost.addEventListener("focusin", onFocus);
  cardHost.addEventListener("keydown", onKey);
  addEventListener("resize", onResize, { passive: true });

  const destroy = (): void => {
    destroyed = true;
    cancelAnimationFrame(frame);
    clearTimeout(cliTimer);
    clearTimeout(copyTimer);
    clearTimeout(closing);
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

  return { closeCard, destroy, openCard, render };
};

export type { View };
export { createPanel };
