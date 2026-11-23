import { DOC } from "../core/doc";
import { tagOf } from "../core/dom";
import { parentOf } from "../core/el";
import { focusRulesStayIn } from "../core/focus-rules";
import type { Reach } from "../core/focus-rules";
import type { Finding, LiveContext } from "../types";
import { onKeyboardFocus, settle } from "./keyboard";

type Snapshot = string[];

type Mark = { mutations: number; animations: Set<Animation> };

type Tracker = {
  mark: () => Mark;
  calmSince: (mark: Mark) => boolean;
  stop: () => void;
};

type StyleChange = { node: Element; property: string };

type FocusEntry<Extra> = {
  nodes: Element[];
  focused: Snapshot;
  provable: boolean;
  mark: Mark;
  extra: Extra;
};

type FocusWatch<Extra> = {
  id: string;
  skip: (el: Element) => boolean;
  capture: (el: Element) => Extra;
  judge: (
    el: Element,
    entry: FocusEntry<Extra>,
    now: Snapshot,
    calm: boolean
  ) => Finding | null;
};

const ANCESTORS = 3;
const MAX_NODES = 24;

const PROPERTIES = [
  "outline-style",
  "outline-width",
  "outline-color",
  "outline-offset",
  "box-shadow",
  "border-top-color",
  "border-right-color",
  "border-bottom-color",
  "border-left-color",
  "border-top-width",
  "border-bottom-width",
  "background-color",
  "background-image",
  "color",
  "text-decoration-line",
  "text-decoration-color",
  "opacity",
  "transform",
  "filter",
  "font-weight",
  "fill",
  "stroke",
];

const PSEUDO_PROPERTIES = [
  "content",
  "box-shadow",
  "background-color",
  "border-top-color",
  "opacity",
  "transform",
];

const PSEUDOS = ["::before", "::after"] as const;

const STRIDE = PROPERTIES.length + PSEUDOS.length * PSEUDO_PROPERTIES.length;

const OUTLINE = new Set(["outline-width", "outline-color", "outline-offset"]);

const COMPARED = new Set(PROPERTIES);

const PSEUDO_COMPARED = new Set(PSEUDO_PROPERTIES);

const CLEAR_COLOR = /^rgba\((?:[^,]+,){3}\s*0\)$|^transparent$/u;

const NATIVE_UI = new Set(["audio", "video", "summary", "object", "embed"]);

const HOSTS_KEY = Symbol.for("pomitka.shadow-hosts/1");

const HOSTS_SCOPE: typeof globalThis & { [HOSTS_KEY]?: WeakSet<Element> } =
  globalThis;

const nodesAround = (el: Element): Element[] => {
  const nodes = new Set<Element>([el, ...el.children]);

  if (el instanceof HTMLButtonElement || el instanceof HTMLInputElement) {
    for (const label of el.labels ?? []) {
      nodes.add(label);
    }
  }

  let ancestor = parentOf(el);

  for (let depth = 0; depth < ANCESTORS && ancestor; depth += 1) {
    nodes.add(ancestor);
    ancestor = parentOf(ancestor);
  }

  for (const sibling of [el.previousElementSibling, el.nextElementSibling]) {
    if (sibling) {
      nodes.add(sibling);
    }
  }

  return [...nodes].slice(0, MAX_NODES);
};

const readStyle = (el: Element): string[] => {
  const style = getComputedStyle(el);
  const noOutline =
    style.outlineStyle === "none" ||
    style.outlineWidth === "0px" ||
    CLEAR_COLOR.test(style.outlineColor);

  return PROPERTIES.map((name) =>
    noOutline && OUTLINE.has(name) ? "" : style.getPropertyValue(name)
  );
};

const readPseudo = (el: Element, pseudo: "::before" | "::after"): string[] => {
  const style = getComputedStyle(el, pseudo);

  return PSEUDO_PROPERTIES.map((name) => style.getPropertyValue(name));
};

const snapshot = (nodes: readonly Element[]): Snapshot =>
  nodes.flatMap((node) => [
    ...readStyle(node),
    ...PSEUDOS.flatMap((pseudo) => readPseudo(node, pseudo)),
  ]);

const same = (a: Snapshot, b: Snapshot): boolean =>
  a.length === b.length && a.every((value, index) => value === b[index]);

const propertyAt = (offset: number): string => {
  if (offset < PROPERTIES.length) {
    return PROPERTIES[offset] ?? "";
  }

  const rest = offset - PROPERTIES.length;
  const pseudo = PSEUDOS[Math.floor(rest / PSEUDO_PROPERTIES.length)] ?? "";

  return `${pseudo} ${PSEUDO_PROPERTIES[rest % PSEUDO_PROPERTIES.length] ?? ""}`;
};

const changes = (
  nodes: readonly Element[],
  a: Snapshot,
  b: Snapshot
): StyleChange[] =>
  a.flatMap((value, index) => {
    const node = nodes[Math.floor(index / STRIDE)];

    return value === b[index] || node === undefined
      ? []
      : [{ node, property: propertyAt(index % STRIDE) }];
  });

const hovered = (el: Element): boolean =>
  [el, ...el.children, el.previousElementSibling, el.nextElementSibling].some(
    (node) => node?.matches(":hover") === true
  );

const hostSet = (): WeakSet<Element> | null => {
  const current = HOSTS_SCOPE[HOSTS_KEY];

  return current instanceof WeakSet ? current : null;
};

const isTrackedHost = (el: Element): boolean => hostSet()?.has(el) ?? false;

type ShadowOf = (el: Element) => ShadowRoot | null;

const isHost = (
  node: Element,
  isOwn: (el: Element) => boolean,
  shadowOf: ShadowOf
): boolean =>
  node.shadowRoot !== null ||
  shadowOf(node) !== null ||
  (hostSet()?.has(node) ?? false) ||
  (tagOf(node).includes("-") && !isOwn(node));

const isPlain = (
  el: Element,
  isOwn: (el: Element) => boolean,
  shadowOf: ShadowOf
): boolean => {
  if (
    el.getRootNode() !== document ||
    NATIVE_UI.has(el.localName) ||
    DOC.querySelector(document, "canvas")
  ) {
    return false;
  }

  for (let node: Element | null = el; node; node = parentOf(node)) {
    if (isHost(node, isOwn, shadowOf)) {
      return false;
    }
  }

  return true;
};

const isAttach = (value: unknown): value is Element["attachShadow"] =>
  typeof value === "function";

const trackHosts = (): void => {
  if (hostSet() !== null) {
    return;
  }

  const descriptor = Object.getOwnPropertyDescriptor(
    Element.prototype,
    "attachShadow"
  );
  const original: unknown = descriptor?.value;

  if (
    descriptor === undefined ||
    descriptor.configurable !== true ||
    !isAttach(original)
  ) {
    return;
  }

  const native = original;

  const hosts = new WeakSet<Element>();

  Object.defineProperty(HOSTS_SCOPE, HOSTS_KEY, {
    configurable: false,
    enumerable: false,
    value: hosts,
    writable: false,
  });

  Object.defineProperty(Element.prototype, "attachShadow", {
    ...descriptor,
    value(this: Element, init: ShadowRootInit): ShadowRoot {
      hosts.add(this);

      return native.call(this, init);
    },
  });
};

const reachOf = (nodes: readonly Element[]): Reach => ({
  nodes: new Set(nodes),
  properties: COMPARED,
  pseudoProperties: PSEUDO_COMPARED,
});

const provable = (
  el: Element,
  nodes: readonly Element[],
  isOwn: (el: Element) => boolean,
  shadowOf: ShadowOf = (node) => node.shadowRoot
): boolean => isPlain(el, isOwn, shadowOf) && focusRulesStayIn(reachOf(nodes));

const ownNode = (node: Node, isOwn: (el: Element) => boolean): boolean => {
  const el = node instanceof Element ? node : parentOf(node);

  return el !== null && isOwn(el);
};

const isOwnRecord = (
  record: MutationRecord,
  isOwn: (el: Element) => boolean
): boolean =>
  record.type === "childList"
    ? [...record.addedNodes, ...record.removedNodes].every((node) =>
        ownNode(node, isOwn)
      )
    : ownNode(record.target, isOwn);

const createTracker = (isOwn: (el: Element) => boolean): Tracker => {
  let foreign = 0;

  const count = (records: MutationRecord[]): void => {
    foreign += records.filter((record) => !isOwnRecord(record, isOwn)).length;
  };

  const observer = new MutationObserver(count);

  observer.observe(document, {
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  });

  const flush = (): number => {
    count(observer.takeRecords());

    return foreign;
  };

  return {
    calmSince: (mark) =>
      flush() === mark.mutations &&
      document
        .getAnimations()
        .every((animation) => mark.animations.has(animation)),
    mark: () => ({
      animations: new Set(DOC.getAnimations(document)),
      mutations: flush(),
    }),
    stop: () => {
      observer.disconnect();
    },
  };
};

const watchFocusChange = <Extra>(
  ctx: LiveContext,
  options: FocusWatch<Extra>
): (() => void) => {
  const focused = new Map<Element, FocusEntry<Extra>>();
  const blurred = new Map<Element, FocusEntry<Extra>>();
  const marks = new WeakMap<Element, Mark>();
  const tracker = createTracker(ctx.isOwn);

  trackHosts();

  const outside = (entry: FocusEntry<Extra>): boolean => {
    const active = DOC.activeElement(document);

    return active === null || !entry.nodes.includes(active);
  };

  const onFocusStart = ctx.guard((event: FocusEvent): void => {
    if (event.target instanceof Element) {
      marks.set(event.target, tracker.mark());
    }
  });

  const compare = ctx.guard(
    async (el: Element, entry: FocusEntry<Extra>): Promise<void> => {
      const settled = await settle(entry.nodes);

      if (!settled || !el.isConnected || hovered(el) || !outside(entry)) {
        return;
      }

      ctx.report(
        el,
        options.id,
        options.judge(
          el,
          entry,
          snapshot(entry.nodes),
          tracker.calmSince(entry.mark)
        )
      );
    }
  );

  const flushBlurred = ctx.guard((): void => {
    for (const [el, entry] of blurred) {
      if (outside(entry)) {
        blurred.delete(el);
        compare(el, entry);
      }
    }
  });

  const onBlur = ctx.guard((event: FocusEvent): void => {
    const { target } = event;
    const entry = target instanceof Element ? focused.get(target) : undefined;

    if (target instanceof Element && entry) {
      focused.delete(target);
      blurred.set(target, entry);
    }
  });

  const inspect = ctx.guard(async (el: Element): Promise<void> => {
    const nodes = nodesAround(el);
    const mark = marks.get(el) ?? tracker.mark();
    const settled = await settle(nodes);

    if (settled && DOC.activeElement(document) === el && !hovered(el)) {
      focused.set(el, {
        extra: options.capture(el),
        focused: snapshot(nodes),
        mark,
        nodes,
        provable: provable(el, nodes, ctx.isOwn, ctx.shadowRootOf),
      });
    }
  });

  const keyboard = onKeyboardFocus(
    ctx.isOwn,
    ctx.guard((el) => {
      if (!options.skip(el)) {
        inspect(el);
      }
    })
  );

  DOC.addEventListener(document, "focus", onFocusStart, true);
  DOC.addEventListener(document, "focusout", onBlur, true);
  DOC.addEventListener(document, "focusin", flushBlurred, true);

  return () => {
    keyboard.stop();
    DOC.removeEventListener(document, "focus", onFocusStart, true);
    DOC.removeEventListener(document, "focusout", onBlur, true);
    DOC.removeEventListener(document, "focusin", flushBlurred, true);
    tracker.stop();

    focused.clear();
    blurred.clear();
  };
};

export type { FocusEntry, Mark, Snapshot, StyleChange };
export {
  changes,
  createTracker,
  hovered,
  isTrackedHost,
  nodesAround,
  provable,
  same,
  snapshot,
  trackHosts,
  watchFocusChange,
};
