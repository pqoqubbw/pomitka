import { DOC } from "../../core/doc";
import { removeNode } from "../../core/dom";
import { hasSuffix } from "../../core/native";
import { WIN } from "../../core/win";
import type { Instance } from "../../instance";
import {
  EDGE,
  cardLeft,
  cardMax,
  cardTop,
  clampCard,
  clearOf,
  roomless,
} from "../dock";
import { h, isPage } from "../dom";
import { createFindings } from "../findings";
import type { Findings } from "../findings";
import { placeTip } from "../kit/tooltip";
import { BADGE_EDGE, COPIED, FRAME } from "../metrics";
import { copyThen } from "./clipboard";
import { byKeyIn, focusFirstIn, focusKeyIn, focusedIn } from "./focus";
import { FOCUSABLE, actionKey, createKeys, moveFocus } from "./keys";
import { drop, keyOf } from "./presence";
import { press } from "./press";
import { createRegions } from "./region";
import type {
  CardAt,
  CardOpen,
  Ctx,
  PanelId,
  Slice,
  SliceFactory,
  SlotId,
  View,
} from "./types";

type ShellOptions = {
  readonly root: HTMLElement;
  readonly instance: Instance;
  readonly view: View;
  readonly levelLocked: boolean;
  readonly slices: readonly SliceFactory[];
  readonly onView: (view: View, previous: View) => void;
  readonly onHide: () => void;
  readonly boxOf: (el: Element) => DOMRect | null;
  readonly snap: (value: number) => number;
  readonly dock: (el: Element | null, node: HTMLElement | null) => boolean;
};

type Shell = {
  readonly invalidate: () => void;
  readonly render: () => void;
  readonly reflow: () => void;
  readonly refit: () => void;
  readonly openCard: (el: Element, options?: CardOpen) => void;
  readonly closeCard: () => boolean;
  readonly destroy: () => void;
};

const SCOPE = "[data-scope]";
const PRESSABLE = "[data-press]";

const sameView = (a: View, b: View): boolean =>
  a.theme === b.theme &&
  a.rings === b.rings &&
  a.off === b.off &&
  a.corner === b.corner &&
  a.picked === b.picked &&
  a.card === b.card &&
  a.halo.length === b.halo.length &&
  a.halo.every((el, index) => el === b.halo[index]);

const actOf = (target: EventTarget | null): HTMLElement | null =>
  target instanceof Element ? target.closest<HTMLElement>("[data-act]") : null;

const tipOf = (target: EventTarget | null): void => {
  const tipped =
    target instanceof Element
      ? (target.closest<HTMLElement>(".k-tipped") ??
        actOf(target)?.querySelector<HTMLElement>(".k-tipped"))
      : null;

  if (tipped) {
    placeTip(tipped);
  }
};

const ownerOf = (node: Element | null): string => {
  const act = node?.closest<HTMLElement>("[data-act]")?.dataset.act;
  const key = node?.closest<HTMLElement>("[data-key]")?.dataset.key;

  return (act ?? key ?? "").split(":")[0] ?? "";
};

const nearOf = (node: Element | null): readonly string[] => {
  const scope = node?.closest(SCOPE);

  if (!node || !scope) {
    return [];
  }

  const keys = [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].flatMap(
    (item) => (item === node ? [""] : [keyOf(item) ?? ""])
  );
  const at = keys.indexOf("");

  return [keys[at + 1], keys[at - 1]].filter(
    (key): key is string => key !== undefined && key !== ""
  );
};

const overlaps = (a: DOMRect, b: DOMRect): boolean =>
  a.right > b.left && b.right > a.left && a.bottom > b.top && b.bottom > a.top;

const hiddenIn = (node: HTMLElement, event: Event, path: EventTarget[]) => {
  const own = node.getRootNode();

  if (!(own instanceof ShadowRoot)) {
    return false;
  }

  let scope: Node = own;

  while (scope instanceof ShadowRoot && !path.includes(scope.host)) {
    scope = scope.host.getRootNode();
  }

  if (!(scope instanceof ShadowRoot)) {
    return false;
  }

  const at =
    event instanceof MouseEvent
      ? own.elementFromPoint(event.clientX, event.clientY)
      : own.activeElement;

  return at !== null && node.contains(at);
};

const createShell = (options: ShellOptions): Shell => {
  const { instance, root } = options;
  const source = createFindings(instance);
  const keys = createKeys();
  const later = { paint: (): void => undefined };
  const copiedUntil = new Map<string, number>();
  const copyTimers = new Map<string, number>();
  let { view } = options;
  let open: PanelId = "none";
  let returnTo: string | null = null;
  let cardAt: CardAt | null = null;
  let badged: Element | null = null;
  let cardReturn: string | null = null;
  let data: Findings | null = null;
  let stale = true;
  let panelLast = false;
  let keyed = false;
  let force = false;
  let frame = 0;
  let destroyed = false;
  let pendingFocus: (() => void) | null = null;
  const byId = new Map<string, Slice>();

  const theme = { "data-corner": view.corner, "data-theme": view.theme };
  const slots: Record<SlotId, HTMLElement> = {
    badge: h("div"),
    card: h("div", { class: "sh-card" }),
    panel: h("div"),
  };
  const exits = h("div", { class: "sh-exits" });
  const cardExits = h("div", { class: "sh-exits sh-card" });
  const live = h("div", {
    "aria-live": "polite",
    class: "k-sr sh-live",
    role: "status",
  });
  const layer = h(
    "div",
    { class: "ui", ...theme },
    slots.badge,
    slots.panel,
    exits,
    live
  );
  const cardHost = h("div", { class: "ui", ...theme }, slots.card, cardExits);
  const roots = [layer, cardHost];

  root.append(layer);

  const focused = (): Element | null => focusedIn([cardHost, root]);

  const focusKey = (key: string | null): boolean => focusKeyIn(roots, key);

  const pageFocused = (): boolean => {
    const active = DOC.activeElement(document);
    const top = root.getRootNode();

    return (
      active !== null &&
      focused() === null &&
      active !== DOC.body(document) &&
      active !== DOC.documentElement(document) &&
      !(top instanceof ShadowRoot && active === top.host)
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

  const still = (): void => {
    for (const node of roots) {
      node.classList.add("sh-still");
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        for (const node of roots) {
          node.classList.remove("sh-still");
        }
      });
    });
  };

  const focusSoon = (key: string): void => {
    pendingFocus = () => {
      focusKey(key);
    };

    schedule();
  };

  const focusFirst = (scope: Element): void => {
    pendingFocus = () => {
      focusFirstIn(scope);
    };

    schedule();
  };

  const placeCard = (el: Element): void => {
    const card = slots.card.firstElementChild;

    if (!(card instanceof HTMLElement)) {
      return;
    }

    if (badged === el) {
      const left = hasSuffix(view.corner, "left")
        ? layer.clientWidth - BADGE_EDGE - card.offsetWidth
        : Math.min(BADGE_EDGE, (WIN.innerWidth - card.offsetWidth) / 2);

      card.style.left = `${options.snap(left)}px`;
      card.style.top = `${options.snap(BADGE_EDGE)}px`;
      clampCard(card, WIN.innerHeight - BADGE_EDGE * 2);

      return;
    }

    const box = options.boxOf(el);

    if (!box) {
      return;
    }

    const { height, side } = cardMax(card, box);
    const left = cardLeft(box, card.offsetWidth);

    card.style.left = `${options.snap(left)}px`;
    card.style.top = `${options.snap(Math.max(EDGE, cardTop(box, side, height)))}px`;

    const shift = clearOf(
      card.getBoundingClientRect(),
      slots.panel.firstElementChild?.getBoundingClientRect() ?? null
    );

    if (shift !== 0) {
      card.style.left = `${options.snap(left + shift)}px`;
    }
  };

  const setView = (patch: Partial<View>): void => {
    const next = { ...view, ...patch };

    if (sameView(next, view)) {
      return;
    }

    const previous = view;

    if (next.theme !== view.theme) {
      still();
    }

    if (next.off !== view.off) {
      stale = true;
    }

    view = next;

    for (const node of roots) {
      node.dataset.theme = view.theme;
      node.dataset.corner = view.corner;
    }

    if (
      view.corner !== previous.corner &&
      view.card !== null &&
      badged === view.card
    ) {
      placeCard(view.card);
    }

    options.onView(view, previous);
    schedule();
  };

  const current = (): Findings => {
    if (stale || data === null) {
      stale = false;
      data = source.build(view.off);
    }

    return data;
  };

  const unmountCard = (): void => {
    options.dock(null, null);
    removeNode(cardHost);
  };

  const dropCard = (): void => {
    if (view.card === null && slots.card.firstElementChild === null) {
      unmountCard();
    }
  };

  const paintRegion = createRegions<SlotId>({
    exits: {
      card: { gone: dropCard, into: cardExits },
      panel: { into: exits },
    },
    force: () => force,
    keyed: () => keyed,
    slots,
  });

  const showCard = (el: Element | null): void => {
    if (el === null) {
      if (cardExits.firstElementChild === null) {
        unmountCard();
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

    cardHost.classList.add("sh-docked");

    const box = isPage(el) ? null : options.boxOf(el);

    badged = isPage(el) || (box !== null && roomless(box)) ? el : null;

    if (badged === null && options.dock(el, cardHost)) {
      return;
    }

    options.dock(null, null);
    cardHost.classList.remove("sh-docked");
    cardHost.style.removeProperty("transform");
    delete cardHost.dataset.above;
    layer.append(cardHost);
    placeCard(el);
  };

  const region = (
    slot: SlotId,
    sig: string,
    build: () => readonly (HTMLElement | null)[]
  ): boolean => {
    const changed = paintRegion(slot, sig, build);

    if (changed && slot === "card") {
      showCard(slots.card.firstElementChild === null ? null : view.card);
    }

    return changed;
  };

  const closeCard = (): boolean => {
    if (view.card === null) {
      return false;
    }

    const inside = cardHost.contains(focused());
    const back = cardReturn;

    cardAt = null;
    cardReturn = null;
    setView({ card: null, picked: null });

    if (inside) {
      pendingFocus = () => {
        if (!focusKey(back)) {
          focusKey(returnTo);
        }
      };
    }

    return true;
  };

  const openCard = (el: Element, at: CardOpen = {}): void => {
    const from = focused();

    cardReturn = cardHost.contains(from) ? cardReturn : keyOf(from);

    panelLast = false;

    cardAt = {
      el,
      from: at.from ?? "canvas",
      key: at.key ?? null,
      rule: at.rule ?? null,
    };

    setView({ card: el, picked: el });

    if (at.focus === true) {
      focusFirst(slots.card);
    }

    schedule();
  };

  const setOpen = (
    next: PanelId,
    from: HTMLElement | null = null,
    restore = true
  ): void => {
    if (next === open) {
      return;
    }

    const now = focused();
    const wasInside = slots.panel.contains(now);

    open = next;

    if (next === "none") {
      setView({ halo: [], picked: view.card });

      if (restore && (wasInside || (keys.recent() && !pageFocused()))) {
        focusSoon(returnTo ?? "");
      }
    } else {
      panelLast = true;
      returnTo = keyOf(from) ?? keyOf(now) ?? returnTo;

      if (keys.recent()) {
        focusFirst(slots.panel);
      }

      for (const slice of byId.values()) {
        slice.opened?.(next);
      }
    }

    schedule();
  };

  const announce = (text: string): void => {
    live.replaceChildren();

    requestAnimationFrame(() => {
      live.replaceChildren(DOC.createTextNode(document, text));
    });
  };

  const copy = (text: string, id: string): void => {
    const instant = keys.recent();

    copyThen(text, () => {
      if (destroyed) {
        return;
      }

      copiedUntil.set(id, performance.now() + COPIED);
      clearTimeout(copyTimers.get(id));
      copyTimers.set(id, window.setTimeout(schedule, COPIED + FRAME));

      if (instant) {
        still();
      }

      announce("Copied");
      schedule();
    });
  };

  const reveal = (el: Element): void => {
    if (isPage(el)) {
      return;
    }

    const box = options.boxOf(el);
    const panel = slots.panel.firstElementChild;

    if (
      box &&
      (box.top < 0 ||
        box.bottom > WIN.innerHeight ||
        (panel !== null && overlaps(box, panel.getBoundingClientRect())))
    ) {
      el.scrollIntoView({ behavior: "instant", block: "center" });
    }
  };

  const ctx: Ctx = {
    announce,
    card: () => (view.card === null ? null : cardAt),
    closeCard,
    copied: (id) => (copiedUntil.get(id) ?? 0) > performance.now(),
    copy,
    data: current,
    focusSoon,
    hide: options.onHide,
    instance,
    keyed: () => keyed || keys.recent(),
    levelLocked: options.levelLocked,
    open: () => open,
    openCard,
    panel: () =>
      slots.panel.firstElementChild instanceof HTMLElement
        ? slots.panel.firstElementChild
        : null,
    region,
    retarget: (key) => {
      if (view.card !== null && cardReturn !== null) {
        cardReturn = key;
      }
    },
    reveal,
    schedule,
    setOpen,
    setView,
    still,
    view: () => view,
  };

  for (const make of options.slices) {
    const slice = make(ctx);

    byId.set(slice.id, slice);
  }

  const uncover = (): void => {
    const card = slots.card.firstElementChild;
    const panel = slots.panel.firstElementChild;

    if (
      open === "none" ||
      cardAt === null ||
      cardAt.from === "list" ||
      !(card instanceof HTMLElement) ||
      !(panel instanceof HTMLElement) ||
      !overlaps(card.getBoundingClientRect(), panel.getBoundingClientRect())
    ) {
      return;
    }

    if (panelLast) {
      closeCard();
    } else {
      setOpen("none");
    }
  };

  const holdFocus = (): (() => void) => {
    const was = focused();
    const key = keyOf(was);
    const near = nearOf(was);
    const inCard = cardHost.contains(was);

    return () => {
      if (
        key === null ||
        keyOf(focused()) === key ||
        focusKey(key) ||
        focused() !== null ||
        near.some((item) => focusKey(item))
      ) {
        return;
      }

      if (inCard && view.card !== null) {
        focusFirstIn(slots.card);
      } else if (open !== "none") {
        focusFirstIn(slots.panel);
      }
    };
  };

  const paint = (): void => {
    keyed = keys.recent();

    if (view.picked !== null && !view.picked.isConnected) {
      closeCard();
      setView({ halo: [], picked: null });
    }

    const refocus = holdFocus();
    const findings = current();

    if (view.card !== null && findings.byElement(view.card).length === 0) {
      closeCard();
    }

    byId.get("badge")?.paint?.();

    const panel = open === "none" ? undefined : byId.get(open);

    if (panel?.paint === undefined) {
      region("panel", "", () => []);
    } else {
      panel.paint();
    }

    byId.get("card")?.paint?.();

    if (view.card === null) {
      region("card", "", () => []);
    }

    uncover();
    force = false;
    keyed = false;
    keys.clear();

    if (pendingFocus === null) {
      refocus();
    } else {
      const run = pendingFocus;

      pendingFocus = null;
      run();
    }
  };

  later.paint = paint;

  const run = (node: HTMLElement, event: Event): void => {
    const act = node.dataset.act ?? "";
    const at = act.indexOf(":");

    byId.get(act.slice(0, at))?.actions?.[act.slice(at + 1)]?.(node, event);
  };

  const fromCard = (event: Event): boolean =>
    !event.isTrusted ||
    (event.currentTarget === layer &&
      event.target instanceof Node &&
      cardHost.contains(event.target));

  const onClick = (event: MouseEvent): void => {
    const node = fromCard(event) ? null : actOf(event.target);

    if (!node) {
      return;
    }

    if (event.detail === 0) {
      keys.stamp();
    } else {
      keys.clear();
    }

    run(node, event);
  };

  const onMenu = (event: MouseEvent): void => {
    const node = fromCard(event) ? null : actOf(event.target);

    if (node && byId.get(ownerOf(node))?.menu?.(event, node) === true) {
      event.preventDefault();
    }
  };

  const onPress = (event: PointerEvent): void => {
    keys.clear();

    if (!fromCard(event)) {
      press(event, PRESSABLE);
    }
  };

  const onOver = (event: PointerEvent): void => {
    if (fromCard(event) || !(event.target instanceof Element)) {
      return;
    }

    tipOf(event.target);

    const node = actOf(event.target);

    if (node && !node.contains(actOf(event.relatedTarget))) {
      byId.get(ownerOf(node))?.hover?.(node);
    }
  };

  const onOut = (event: PointerEvent): void => {
    const node = fromCard(event) ? null : actOf(event.target);
    const to = event.relatedTarget instanceof Node ? event.relatedTarget : null;

    if (node && !node.contains(to)) {
      byId.get(ownerOf(node))?.hover?.(null);
    }
  };

  const onFocus = (event: FocusEvent): void => {
    if (fromCard(event)) {
      return;
    }

    tipOf(event.target);

    const node = actOf(event.target);

    if (node) {
      byId.get(ownerOf(node))?.focus?.(node);
    }
  };

  const onEscape = (): boolean => {
    if (closeCard()) {
      return true;
    }

    if (open === "none") {
      return false;
    }

    setOpen("none");

    return true;
  };

  const intoCard = (back: boolean, now: Element | null): boolean => {
    if (view.card === null || cardReturn === null) {
      return false;
    }

    if (!back && keyOf(now) === cardReturn) {
      return focusFirstIn(slots.card);
    }

    const items = [...slots.card.querySelectorAll<HTMLElement>(FOCUSABLE)];

    if (back) {
      return items[0] === now && focusKey(cardReturn);
    }

    if (now === null || items.at(-1) !== now) {
      return false;
    }

    const row = byKeyIn([slots.panel], cardReturn);

    if (row === null) {
      return focusKey(returnTo);
    }

    const order = [...slots.panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const after = order[order.indexOf(row) + 1];

    after?.focus({ preventScroll: true });

    return after !== undefined;
  };

  const onKey = (event: KeyboardEvent): void => {
    if (fromCard(event)) {
      return;
    }

    if (actionKey(event)) {
      keys.stamp();
    }

    const now = focused();
    const node = now instanceof HTMLElement ? now : null;
    let handled =
      node !== null && byId.get(ownerOf(node))?.key?.(event, node) === true;

    if (!handled && event.key === "Escape") {
      handled = onEscape();
    } else if (!handled && event.key === "Tab") {
      handled = intoCard(event.shiftKey, now);
    } else if (
      !handled &&
      (event.key === "ArrowDown" || event.key === "ArrowUp")
    ) {
      handled = moveFocus(now, SCOPE, event.key === "ArrowDown" ? 1 : -1);
    }

    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const inside = (event: Event): boolean => {
    const path = event.composedPath();

    return roots.some(
      (node) => path.includes(node) || hiddenIn(node, event, path)
    );
  };

  const onDocKey = (event: KeyboardEvent): void => {
    if (!event.isTrusted || event.key !== "Escape" || inside(event)) {
      return;
    }

    if (actionKey(event)) {
      keys.stamp();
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

    keys.clear();

    if (!inside(event)) {
      setOpen("none", null, false);
    }
  };

  const onResize = (): void => {
    force = true;
    schedule();
  };

  for (const node of roots) {
    node.addEventListener("pointerdown", onPress);
    node.addEventListener("click", onClick);
    node.addEventListener("contextmenu", onMenu);
    node.addEventListener("pointerover", onOver);
    node.addEventListener("pointerout", onOut);
    node.addEventListener("focusin", onFocus);
    node.addEventListener("keydown", onKey);
  }

  DOC.addEventListener(document, "keydown", onDocKey, true);
  DOC.addEventListener(document, "pointerdown", onDocDown, true);
  window.addEventListener("resize", onResize, { passive: true });

  const destroy = (): void => {
    destroyed = true;
    cancelAnimationFrame(frame);

    for (const timer of copyTimers.values()) {
      clearTimeout(timer);
    }

    for (const slice of byId.values()) {
      slice.destroy?.();
    }

    unmountCard();
    window.removeEventListener("resize", onResize);
    DOC.removeEventListener(document, "keydown", onDocKey, true);
    DOC.removeEventListener(document, "pointerdown", onDocDown, true);
    data = null;
    removeNode(layer);
  };

  paint();

  const invalidate = (): void => {
    stale = true;
    schedule();
  };

  const reflow = (): void => {
    if (view.card !== null && slots.card.firstElementChild !== null) {
      showCard(view.card);
    }

    schedule();
  };

  return {
    closeCard,
    destroy,
    invalidate,
    openCard,
    refit: onResize,
    reflow,
    render: schedule,
  };
};

export { createShell };
