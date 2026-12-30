import { DOC } from "../core/doc";
import {
  boxedBy,
  describe,
  isAriaHidden,
  isInvisible,
  tagOf,
} from "../core/dom";
import { attrOf, closestOf, matchesOf, parentOf } from "../core/el";
import { paintsBox } from "../core/fills";
import { note } from "../core/sheet";
import { deepActive } from "../live/action";
import { onKeyboardFocus } from "../live/keyboard";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Via = "pointer" | "focus";

type Kind = "hoverable" | "persistent" | "dismissible";

type Point = { x: number; y: number };

type Box = { left: number; top: number; right: number; bottom: number };

type Armed = { trigger: Element; via: Via; at: number };

type Shown = {
  content: Element;
  trigger: Element;
  via: Via;
  tooltip: boolean;
  box: Box;
  exit: Point | null;
  onPath: boolean;
  reached: boolean;
  arriving: boolean;
  input: boolean;
  hiddenAt: number;
};

type Failure = { kinds: Set<Kind>; certain: boolean; content: string };

type Tips = { at: number; tips: Element[] };

const RULE_ID = "hover-content";

const ARM_MS = 1500;

const APPEAR_MS = 450;

const TICK_MS = 60;

const DISMISS_MS = 600;

const CONFIRM_MS = 250;

const REACH_MS = 1000;

const DWELL_MS = 300;

const PATH_SLACK = 8;

const MIN_SIZE = 4;

const NEAR = 96;

const KEPT_KEYS: ReadonlySet<string> = new Set([
  "Alt",
  "Control",
  "Escape",
  "Meta",
  "Shift",
  "Tab",
]);

const NON_SPACE = /\S/u;

const PSEUDOS = ["::before", "::after"] as const;

const SAMPLES = [0.2, 0.5, 0.8];

const TRIGGER =
  'a[href], button, input, select, textarea, summary, [tabindex], [role="button"], [role="link"], [aria-describedby]';

const TOOLTIP = '[role="tooltip" i]';

const LIVE =
  '[role="alert" i], [role="status" i], [role="log" i], [role="alertdialog" i], [aria-live]:not([aria-live="off" i])';

const MODAL = 'dialog, [aria-modal="true" i]';

const LAYERS =
  '[aria-haspopup][aria-expanded="true" i], [role="combobox" i][aria-expanded="true" i], [role="menu" i], [role="listbox" i], [role="dialog" i], [role="alertdialog" i], dialog[open]';

const ROLE_SPLIT = /\s+/u;

const HIDING_STYLE =
  /display:\s*none|visibility:\s*hidden|opacity:\s*0(?:[;\s]|$)/iu;

const OPEN_STATE = /open/iu;

const TEXT_OR_MEDIA =
  "img, svg, video, canvas, input, button, select, textarea, a[href]";

const KIND_ORDER: readonly Kind[] = ["hoverable", "dismissible", "persistent"];

const inside = (point: Point, box: Box, slack = 0): boolean =>
  point.x >= box.left - slack &&
  point.x <= box.right + slack &&
  point.y >= box.top - slack &&
  point.y <= box.bottom + slack;

const cross = (a: Point, b: Point, c: Point): number =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

const inTriangle = (point: Point, a: Point, b: Point, c: Point): boolean => {
  const first = cross(a, b, point);
  const second = cross(b, c, point);
  const third = cross(c, a, point);
  const negative = first < 0 || second < 0 || third < 0;
  const positive = first > 0 || second > 0 || third > 0;

  return !(negative && positive);
};

const onPath = (point: Point, exit: Point, box: Box): boolean => {
  if (inside(point, box, PATH_SLACK)) {
    return true;
  }

  const corners: Point[] = [
    { x: box.left - PATH_SLACK, y: box.top - PATH_SLACK },
    { x: box.right + PATH_SLACK, y: box.top - PATH_SLACK },
    { x: box.right + PATH_SLACK, y: box.bottom + PATH_SLACK },
    { x: box.left - PATH_SLACK, y: box.bottom + PATH_SLACK },
  ];

  return corners.some((first, index) =>
    corners
      .slice(index + 1)
      .some((second) => inTriangle(point, exit, first, second))
  );
};

const hasOwnText = (el: Element): boolean =>
  [...el.childNodes].some(
    (child) =>
      child.nodeType === Node.TEXT_NODE &&
      (child.textContent ?? "").trim() !== ""
  );

const isBoxless = (el: Element): boolean =>
  getComputedStyle(el).display === "contents";

const holdsOnly = (el: Element): boolean =>
  isBoxless(el) ||
  (el.childElementCount > 0 &&
    el.shadowRoot === null &&
    !(el instanceof SVGElement) &&
    !hasOwnText(el) &&
    !paintsBox(getComputedStyle(el)) &&
    PSEUDOS.every((name) => {
      const { content } = getComputedStyle(el, name);

      return content === "none" || content === "normal";
    }));

const partsIn = (el: Element): Element[] => {
  if (el.shadowRoot !== null) {
    return [...el.shadowRoot.children];
  }

  return el instanceof HTMLSlotElement && el.assignedNodes().length > 0
    ? el.assignedElements()
    : [...el.children];
};

const isDrawn = ({ height, width }: DOMRect): boolean =>
  width >= MIN_SIZE && height >= MIN_SIZE;

const wordsOf = (el: Element): DOMRect[] => {
  if (!isBoxless(el) || getComputedStyle(el).visibility !== "visible") {
    return [];
  }

  const range = DOC.createRange(el.ownerDocument);
  const given = el instanceof HTMLSlotElement ? el.assignedNodes() : [];

  return (given.length > 0 ? given : [...el.childNodes]).flatMap((node) => {
    if (node.nodeType !== Node.TEXT_NODE) {
      return [];
    }

    range.selectNodeContents(node);

    return [...range.getClientRects()];
  });
};

const drawnRects = (el: Element): DOMRect[] => {
  if (!el.isConnected || isInvisible(boxedBy(el))) {
    return [];
  }

  return (
    holdsOnly(el)
      ? [...wordsOf(el), ...partsIn(el).flatMap(drawnRects)]
      : [el.getBoundingClientRect()]
  ).filter(isDrawn);
};

const isShowing = (el: Element): boolean => drawnRects(el).length > 0;

const boxOf = (el: Element): Box => {
  const rects = drawnRects(el);

  return {
    bottom: Math.max(...rects.map(({ bottom }) => bottom)),
    left: Math.min(...rects.map(({ left }) => left)),
    right: Math.max(...rects.map(({ right }) => right)),
    top: Math.min(...rects.map(({ top }) => top)),
  };
};

const isPositioned = (el: Element): boolean => {
  const { position } = getComputedStyle(el);

  return position === "absolute" || position === "fixed";
};

const isPopoverOpen = (el: Element): boolean => {
  try {
    return matchesOf(el, ":popover-open");
  } catch {
    return false;
  }
};

const shownAround = (tip: Element, node: Element): Element => {
  for (
    let current: Element | null = tip;
    current && node.contains(current);
    current = parentOf(current)
  ) {
    if (isShowing(current)) {
      return current;
    }
  }

  return tip;
};

const contentOf = (node: Element): Element | null => {
  const tip = matchesOf(node, TOOLTIP) ? node : node.querySelector(TOOLTIP);

  if (tip) {
    return shownAround(tip, node);
  }

  return isPositioned(node) || isPopoverOpen(node) ? node : null;
};

const UNREACHED = '[tabindex^="-"]';

const PAGE_PARTS = 'main, [role="main"], h1';

const holdsPage = (el: Element): boolean =>
  tagOf(el) === "html" ||
  tagOf(el) === "body" ||
  (matchesOf(el, UNREACHED) &&
    (matchesOf(el, PAGE_PARTS) || el.querySelector(PAGE_PARTS) !== null));

const speaks = (content: Element): boolean =>
  NON_SPACE.test(content.textContent ?? "") ||
  matchesOf(content, TEXT_OR_MEDIA) ||
  content.querySelector(TEXT_OR_MEDIA) !== null ||
  content.shadowRoot !== null ||
  content.querySelector("*:not(:defined), slot") !== null;

const wraps = (el: Element): boolean =>
  !matchesOf(el, TRIGGER) && el.querySelector(TRIGGER) !== null;

const gapOf = (a: Box, b: Box): number =>
  Math.max(
    a.left - b.right,
    b.left - a.right,
    a.top - b.bottom,
    b.top - a.bottom
  );

const LIFTED: ReadonlySet<string> = new Set(["absolute", "fixed"]);

const FILL_SLACK = 2;

const fillsFrame = (picture: Element): boolean => {
  const frame = picture instanceof HTMLElement ? picture.offsetParent : null;

  if (frame === null || frame === picture.ownerDocument.body) {
    return false;
  }

  const outer = frame.getBoundingClientRect();
  const inner = picture.getBoundingClientRect();

  return (
    Math.abs(outer.width - inner.width) <= FILL_SLACK &&
    Math.abs(outer.height - inner.height) <= FILL_SLACK
  );
};

const popsUp = (picture: Element): boolean =>
  LIFTED.has(getComputedStyle(picture).position) && !fillsFrame(picture);

const belongs = (content: Element, trigger: Element): boolean =>
  !matchesOf(content, "label") &&
  (!matchesOf(content, "img") || popsUp(content)) &&
  speaks(content) &&
  gapOf(boxOf(content), trigger.getBoundingClientRect()) <= NEAR;

const triggerOf = (el: Element): Element => {
  const trigger = closestOf(el, TRIGGER);

  if (trigger === null) {
    return el;
  }

  const parent =
    trigger instanceof SVGElement && matchesOf(trigger, UNREACHED)
      ? parentOf(trigger)
      : null;

  return parent === null ? trigger : triggerOf(parent);
};

const appeared = (record: MutationRecord): boolean => {
  const { attributeName, oldValue, target } = record;

  if (!(target instanceof Element)) {
    return false;
  }

  if (attributeName === "hidden" || attributeName === "open") {
    return oldValue !== null || attributeName === "open";
  }

  if (attributeName === "aria-hidden") {
    return oldValue === "true";
  }

  if (attributeName === "data-state") {
    return (
      !OPEN_STATE.test(oldValue ?? "") &&
      OPEN_STATE.test(attrOf(target, "data-state") ?? "")
    );
  }

  if (attributeName === "style") {
    return HIDING_STYLE.test(oldValue ?? "");
  }

  return false;
};

const describedBy = (
  trigger: Element,
  ctx: LiveContext,
  tipsIn: (parent: Element) => Element[]
): Element[] => {
  const found: Element[] = [];

  const chain = [
    trigger,
    parentOf(trigger),
    parentOf(parentOf(trigger) ?? trigger),
  ];

  for (const node of chain) {
    for (const id of (node
      ? (attrOf(node, "aria-describedby") ?? "")
      : ""
    ).split(ROLE_SPLIT)) {
      const target = id === "" || !node ? null : ctx.byId(node, id);

      if (target) {
        found.push(target);
      }
    }
  }

  const parent = parentOf(trigger);

  if (parent) {
    found.push(...tipsIn(parent));
  }

  return found;
};

const isError = (shown: Shown, ctx: LiveContext): boolean => {
  const { content, trigger } = shown;
  const field = closestOf(trigger, "[aria-invalid]") ?? trigger;
  const messages = (attrOf(field, "aria-errormessage") ?? "")
    .split(ROLE_SPLIT)
    .map((id) => (id === "" ? null : ctx.byId(field, id)));

  return (
    closestOf(content, LIVE) !== null ||
    content.querySelector(LIVE) !== null ||
    attrOf(field, "aria-invalid") === "true" ||
    messages.some((message) => message?.contains(content) === true)
  );
};

const obscures = (shown: Shown, doc: Document): boolean => {
  const { box, content } = shown;
  const width = box.right - box.left;
  const height = box.bottom - box.top;

  return SAMPLES.some((fx) =>
    SAMPLES.some((fy) => {
      const stack = DOC.elementsFromPoint(
        doc,
        box.left + width * fx,
        box.top + height * fy
      );

      return stack.some(
        (el) =>
          !content.contains(el) &&
          !el.contains(content) &&
          (hasOwnText(el) || matchesOf(el, TEXT_OR_MEDIA))
      );
    })
  );
};

const watch = (ctx: LiveContext): (() => void) => {
  const shown = new Map<Element, Shown>();
  const failures = new Map<Element, Failure>();
  const seenHidden = new WeakSet<Element>();
  const pending = new Set<Element>();
  let armed: Armed | null = null;
  let pointer: Point | null = null;
  let lastOnTrigger: Point | null = null;
  let observing = false;
  let tickTimer = 0;
  let idleTimer = 0;
  let tipsAt = 0;
  const tipCache = new WeakMap<Element, Tips>();

  const chasing = new Set<Shown>();

  const held = (item: Shown | Armed): boolean =>
    item.via === "pointer"
      ? item.trigger.isConnected && matchesOf(item.trigger, ":hover")
      : deepActive(ctx.doc) === item.trigger;

  const send = (trigger: Element, failure: Failure): void => {
    if (failure.kinds.size === 0) {
      failures.delete(trigger);
      ctx.report(trigger, RULE_ID, null);

      return;
    }

    const finding: Finding = {
      data: {
        content: failure.content,
        kinds: KIND_ORDER.filter((kind) => failure.kinds.has(kind)).join(", "),
      },
      rule: RULE_ID,
      tier: failure.certain ? "certain" : "review",
      ...(failure.certain
        ? {}
        : {
            reason:
              "the content is not a tooltip, or another key may dismiss it",
          }),
    };

    ctx.report(trigger, RULE_ID, finding);
  };

  const fail = (item: Shown, kind: Kind, certain: boolean): void => {
    const failure = failures.get(item.trigger) ?? {
      certain: false,
      content: describe(item.content),
      kinds: new Set<Kind>(),
    };

    if (failure.kinds.has(kind) && (failure.certain || !certain)) {
      return;
    }

    failure.kinds.add(kind);
    failure.certain ||= certain;
    failures.set(item.trigger, failure);
    send(item.trigger, failure);
  };

  const pass = (item: Shown, kind: Kind): void => {
    const failure = failures.get(item.trigger);

    if (failure?.kinds.delete(kind) === true) {
      send(item.trigger, failure);
    }
  };

  const confirmGone = ctx.guard((item: Shown): void => {
    if (
      item.input ||
      isShowing(item.content) ||
      !held(item) ||
      (item.tooltip &&
        [...DOC.querySelectorAll(ctx.doc, TOOLTIP)].some(isShowing)) ||
      [...shown.values()].some((other) => other.trigger === item.trigger)
    ) {
      return;
    }

    fail(item, "persistent", item.tooltip);
  });

  const hoverMiss = (item: Shown): void => {
    if (pointer && inside(pointer, item.box)) {
      fail(item, "hoverable", item.tooltip);
    }
  };

  const decide = ctx.guard((item: Shown): void => {
    if (item.input) {
      return;
    }

    if (held(item)) {
      ctx.win.setTimeout(() => {
        confirmGone(item);
      }, CONFIRM_MS);

      return;
    }

    item.exit ??= lastOnTrigger;

    if (item.via === "pointer" && item.exit && item.onPath && !item.reached) {
      hoverMiss(item);
      chasing.add(item);
    }
  });

  const gone = (item: Shown): void => {
    shown.delete(item.content);
    seenHidden.add(item.content);
    item.hiddenAt = performance.now();

    ctx.win.setTimeout(() => {
      decide(item);
    }, 0);
  };

  const review = (): void => {
    for (const item of shown.values()) {
      if (isShowing(item.content)) {
        item.box = boxOf(item.content);
      } else {
        gone(item);
      }
    }
  };

  const collect = (record: MutationRecord): void => {
    if (record.type === "childList") {
      for (const node of record.addedNodes) {
        if (node instanceof Element) {
          pending.add(node);
        }
      }
    } else if (
      record.target instanceof Element &&
      (appeared(record) || seenHidden.has(record.target))
    ) {
      pending.add(record.target);
    }
  };

  const accept = (node: Element, current: Armed): void => {
    const content = contentOf(node);

    if (
      !content ||
      holdsPage(current.trigger) ||
      shown.has(content) ||
      ctx.isOwn(content) ||
      content.contains(current.trigger) ||
      closestOf(content, LIVE) !== null ||
      closestOf(content, MODAL) !== null
    ) {
      pending.delete(node);

      return;
    }

    const tooltip =
      matchesOf(content, TOOLTIP) || content.querySelector(TOOLTIP) !== null;

    if (
      !tooltip &&
      (current.trigger.contains(content) ||
        wraps(current.trigger) ||
        isAriaHidden(current.trigger))
    ) {
      pending.delete(node);

      return;
    }

    if (!isShowing(content)) {
      seenHidden.add(content);

      return;
    }

    pending.delete(node);

    if (!tooltip && !belongs(content, current.trigger)) {
      return;
    }

    shown.set(content, {
      arriving: false,
      box: boxOf(content),
      content,
      exit: null,
      hiddenAt: 0,
      input: false,
      onPath: true,
      reached: false,
      tooltip,
      trigger: current.trigger,
      via: current.via,
    });
  };

  const tick = ctx.guard((): void => {
    tickTimer = 0;

    const current = armed;

    if (
      !current ||
      performance.now() - current.at > APPEAR_MS ||
      !held(current)
    ) {
      pending.clear();

      return;
    }

    for (const node of pending) {
      accept(node, current);
    }

    if (pending.size > 0) {
      tickTimer = ctx.win.setTimeout(tick, TICK_MS);
    }
  });

  const schedule = (): void => {
    if (tickTimer === 0 && pending.size > 0) {
      tickTimer = ctx.win.setTimeout(tick, TICK_MS);
    }
  };

  const observer = new MutationObserver(
    ctx.guard((records: MutationRecord[]): void => {
      if (armed && performance.now() - armed.at <= ARM_MS) {
        for (const record of records) {
          collect(record);
        }
      }

      schedule();
      review();
    })
  );

  const tipObserver = new MutationObserver(
    ctx.guard((): void => {
      tipsAt += 1;
    })
  );

  const tipsIn = (parent: Element): Element[] => {
    if (tipObserver.takeRecords().length > 0) {
      tipsAt += 1;
    }

    const cached = tipCache.get(parent);

    if (cached?.at === tipsAt) {
      return cached.tips;
    }

    const tips = [...parent.querySelectorAll(TOOLTIP)];

    if (observing && DOC.documentElement(ctx.doc).contains(parent)) {
      tipCache.set(parent, { at: tipsAt, tips });
    }

    return tips;
  };

  const idle = ctx.guard((): void => {
    idleTimer = 0;

    if (shown.size > 0) {
      idleTimer = ctx.win.setTimeout(idle, ARM_MS);

      return;
    }

    armed = null;
    pending.clear();
    observing = false;
    observer.disconnect();
    tipObserver.disconnect();
    tipsAt += 1;
  });

  const connect = (): void => {
    if (!observing) {
      observing = true;

      observer.observe(ctx.doc, {
        attributeFilter: [
          "class",
          "style",
          "hidden",
          "open",
          "data-state",
          "aria-hidden",
        ],
        attributeOldValue: true,
        attributes: true,
        childList: true,
        subtree: true,
      });

      tipObserver.observe(ctx.doc, {
        attributeFilter: ["role"],
        attributes: true,
        childList: true,
        subtree: true,
      });
    }

    ctx.win.clearTimeout(idleTimer);
    idleTimer = ctx.win.setTimeout(idle, ARM_MS);
  };

  const arm = (target: Element, via: Via): void => {
    if (ctx.isOwn(target)) {
      return;
    }

    const trigger = triggerOf(target);

    if (armed?.trigger === trigger && armed.via === via) {
      return;
    }

    armed = { at: performance.now(), trigger, via };
    connect();

    for (const related of describedBy(trigger, ctx, tipsIn)) {
      if (!isShowing(related)) {
        seenHidden.add(related);
        pending.add(related);
      } else if (seenHidden.has(related)) {
        pending.add(related);
      }
    }

    schedule();
  };

  const arrive = ctx.guard((item: Shown): void => {
    if (shown.has(item.content) && isShowing(item.content)) {
      item.reached = true;
      pass(item, "hoverable");
    }
  });

  const follow = (item: Shown, point: Point): void => {
    if (item.via !== "pointer" || item.reached) {
      return;
    }

    if (matchesOf(item.trigger, ":hover")) {
      lastOnTrigger = point;
      item.exit = null;
      item.onPath = true;

      return;
    }

    item.exit ??= lastOnTrigger ?? point;
    item.onPath &&= onPath(point, item.exit, item.box);

    if (
      item.onPath &&
      !item.arriving &&
      inside(point, item.box) &&
      isShowing(item.content)
    ) {
      item.arriving = true;

      ctx.win.setTimeout(() => {
        arrive(item);
      }, DWELL_MS);
    }
  };

  const chase = (point: Point): void => {
    const now = performance.now();

    for (const item of chasing) {
      if (
        now - item.hiddenAt > REACH_MS ||
        !item.exit ||
        !onPath(point, item.exit, item.box)
      ) {
        chasing.delete(item);
      } else if (inside(point, item.box)) {
        chasing.delete(item);
        fail(item, "hoverable", item.tooltip);
      }
    }
  };

  const onMove = ctx.guard((event: PointerEvent): void => {
    if (!event.isTrusted || event.pointerType === "touch") {
      return;
    }

    const point = { x: event.clientX, y: event.clientY };

    pointer = point;

    if (armed?.via === "pointer" && matchesOf(armed.trigger, ":hover")) {
      lastOnTrigger = point;
    }

    for (const item of shown.values()) {
      follow(item, point);
    }

    review();
    chase(point);
  });

  const onOver = ctx.guard((event: PointerEvent): void => {
    if (!event.isTrusted || event.pointerType === "touch") {
      return;
    }

    const [target] = event.composedPath();

    pointer = { x: event.clientX, y: event.clientY };

    if (
      target instanceof Element &&
      ![...shown.keys()].some((content) => content.contains(target))
    ) {
      arm(target, "pointer");
    }
  });

  const interrupt = ctx.guard((event: Event): void => {
    if (!event.isTrusted) {
      return;
    }

    chasing.clear();

    for (const item of shown.values()) {
      item.input = true;
    }
  });

  const layersBeside = (item: Shown): Element[] =>
    [...DOC.querySelectorAll(ctx.doc, LAYERS)].filter(
      (layer) => !item.content.contains(layer) && isShowing(layer)
    );

  const disarm = (): void => {
    armed = null;
    pending.clear();
  };

  const press = ctx.guard((event: PointerEvent): void => {
    if (event.isTrusted) {
      disarm();
    }

    interrupt(event);
  });

  const dismissCheck = ctx.guard((item: Shown, layers: Element[]): void => {
    if (
      layers.some((layer) => !isShowing(layer) || !matchesOf(layer, LAYERS)) ||
      !isShowing(item.content) ||
      item.content.getAnimations({ subtree: true }).length > 0 ||
      isError(item, ctx) ||
      !obscures(item, ctx.doc)
    ) {
      return;
    }

    fail(item, "dismissible", false);
  });

  const onKey = ctx.guard((event: KeyboardEvent): void => {
    if (!event.isTrusted) {
      return;
    }

    if (event.key === "Escape") {
      for (const item of shown.values()) {
        if (isShowing(item.content)) {
          const layers = layersBeside(item);

          ctx.win.setTimeout(() => {
            dismissCheck(item, layers);
          }, DISMISS_MS);
        }
      }
    }

    if (!KEPT_KEYS.has(event.key)) {
      disarm();
    }

    interrupt(event);
  });

  const onMotionEnd = ctx.guard((): void => {
    if (shown.size > 0) {
      review();
    }
  });

  const onMotionStart = ctx.guard((event: Event): void => {
    const { target } = event;

    if (
      armed &&
      target instanceof Element &&
      seenHidden.has(target) &&
      performance.now() - armed.at <= APPEAR_MS
    ) {
      pending.add(target);
      schedule();
    }
  });

  const onToggle = ctx.guard((event: Event): void => {
    const { target } = event;

    if (
      armed &&
      target instanceof Element &&
      "newState" in event &&
      event.newState === "open"
    ) {
      pending.add(target);
      schedule();
    }
  });

  const focus = onKeyboardFocus(
    ctx.isOwn,
    ctx.guard((el: Element): void => {
      arm(el, "focus");
    })
  );

  const capture = { capture: true, passive: true };

  DOC.addEventListener(ctx.doc, "pointermove", onMove, capture);
  DOC.addEventListener(ctx.doc, "pointerover", onOver, capture);
  DOC.addEventListener(ctx.doc, "pointerdown", press, capture);
  DOC.addEventListener(ctx.doc, "wheel", interrupt, capture);
  DOC.addEventListener(ctx.doc, "keydown", onKey, true);
  DOC.addEventListener(ctx.doc, "transitionend", onMotionEnd, capture);
  DOC.addEventListener(ctx.doc, "animationend", onMotionEnd, capture);
  DOC.addEventListener(ctx.doc, "transitionrun", onMotionStart, capture);
  DOC.addEventListener(ctx.doc, "animationstart", onMotionStart, capture);
  DOC.addEventListener(ctx.doc, "toggle", onToggle, capture);
  ctx.win.addEventListener("blur", interrupt);
  ctx.win.addEventListener("scroll", interrupt, capture);

  return () => {
    DOC.removeEventListener(ctx.doc, "pointermove", onMove, capture);
    DOC.removeEventListener(ctx.doc, "pointerover", onOver, capture);
    DOC.removeEventListener(ctx.doc, "pointerdown", press, capture);
    DOC.removeEventListener(ctx.doc, "wheel", interrupt, capture);
    DOC.removeEventListener(ctx.doc, "keydown", onKey, true);
    DOC.removeEventListener(ctx.doc, "transitionend", onMotionEnd, capture);
    DOC.removeEventListener(ctx.doc, "animationend", onMotionEnd, capture);
    DOC.removeEventListener(ctx.doc, "transitionrun", onMotionStart, capture);
    DOC.removeEventListener(ctx.doc, "animationstart", onMotionStart, capture);
    DOC.removeEventListener(ctx.doc, "toggle", onToggle, capture);
    ctx.win.removeEventListener("blur", interrupt);
    ctx.win.removeEventListener("scroll", interrupt, capture);
    focus.stop();
    observer.disconnect();
    tipObserver.disconnect();
    ctx.win.clearTimeout(tickTimer);
    ctx.win.clearTimeout(idleTimer);
    shown.clear();
    chasing.clear();
    failures.clear();
  };
};

const NAMES: Record<string, string> = {
  dismissible: "Escape doesn't hide it",
  hoverable: "it disappears before the pointer reaches it",
  persistent: "it disappears on its own",
};

const PROBLEMS: Record<string, string> = {
  dismissible: "ignores Escape",
  hoverable: "closes on the way to it",
  persistent: "disappears on its own",
};

const firstKind = (issue: Issue): string =>
  String(issue.data?.kinds).split(", ")[0] ?? "";

const COPY: Record<string, CardCopy> = {
  dismissible: {
    line: "Must hide without moving pointer",
    sheet: [note("hide it on Escape, keep focus")],
  },
  hoverable: {
    line: "Zoomed-in users must move onto it",
    sheet: [note("keep it open while it's hovered")],
  },
  persistent: {
    line: "Trigger was still hovered",
    sheet: [note("keep until hover or focus leave")],
  },
};

const headline = (issue: Issue): string =>
  `hover content ${PROBLEMS[firstKind(issue)] ?? "closes too early or won't close"}`;

const REVIEW_LINES: Record<string, string> = {
  dismissible: "Fine if another key hides it",
};

const card = (issue: Issue): CardCopy => {
  const kind = firstKind(issue);
  const copy = COPY[kind] ?? {
    line: "Closed too early or never closed",
    sheet: [note("keep until hover or focus leave")],
  };

  return issue.tier === "review"
    ? { ...copy, line: REVIEW_LINES[kind] ?? "Fine if it isn't a tooltip" }
    : copy;
};

const value = (issue: Issue): string => `not ${firstKind(issue)}`;

const fix = (): Fix => ({
  text: "keep the content open while the pointer is over the trigger or the content, until hover or focus leaves, and close it on Escape",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["content", String(issue.data?.content)],
    ...String(issue.data?.kinds)
      .split(", ")
      .map((kind): [string, string] => [kind, NAMES[kind] ?? kind]),
  ],
});

const hoverContent: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Hover content?",
    family: "focus",
    help: "tooltips and popups that open on hover or focus must stay while the pointer moves onto them, stay until hover or focus leaves, and close with escape.",
    id: RULE_ID,
    input: true,
    label: "hover content",
    level: "aa",
    source: "WCAG 2.2",
    tier: "certain",
    title: "content on hover or focus closes too early or won't close",
    wcag: "1.4.13",
  },
  scope: "live",
  value,
  watch,
};

export { CONFIRM_MS, DISMISS_MS, DWELL_MS, hoverContent, TICK_MS };
