import { focusRulesStayIn } from "../core/focus-rules";
import type { Reach } from "../core/focus-rules";
import { onKeyboardFocus, settle } from "../live/keyboard";
import type { Fix, LiveContext, Rule } from "../types";

type Snapshot = string[];

type Mark = { mutations: number; animations: Set<Animation> };

type Tracker = {
  mark: () => Mark;
  calmSince: (mark: Mark) => boolean;
  stop: () => void;
};

type Pending = {
  nodes: Element[];
  focused: Snapshot;
  provable: boolean;
  mark: Mark;
};

const RULE_ID = "focus-visible";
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

const SKIPPED = new Set(["input", "textarea", "select", "canvas", "iframe"]);

const OUTLINE = new Set(["outline-width", "outline-color", "outline-offset"]);

const COMPARED = new Set(PROPERTIES);

const PSEUDO_COMPARED = new Set(PSEUDO_PROPERTIES);

const CLEAR_COLOR = /^rgba\((?:[^,]+,){3}\s*0\)$|^transparent$/u;

const REVIEW_REASON = "nothing around it changed when it got keyboard focus";

const CERTAIN_REASON =
  "no style, script or animation reacts to focus on this element";

const isSkipped = (el: Element): boolean =>
  SKIPPED.has(el.localName) ||
  (el instanceof HTMLElement && el.isContentEditable) ||
  (el.localName.includes("-") && el.shadowRoot !== null);

const nodesAround = (el: Element): Element[] => {
  const nodes = new Set<Element>([el, ...el.children]);

  if (el instanceof HTMLButtonElement || el instanceof HTMLInputElement) {
    for (const label of el.labels ?? []) {
      nodes.add(label);
    }
  }

  let ancestor = el.parentElement;

  for (let depth = 0; depth < ANCESTORS && ancestor; depth += 1) {
    nodes.add(ancestor);
    ancestor = ancestor.parentElement;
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
    ...readPseudo(node, "::before"),
    ...readPseudo(node, "::after"),
  ]);

const same = (a: Snapshot, b: Snapshot): boolean =>
  a.length === b.length && a.every((value, index) => value === b[index]);

const hovered = (el: Element): boolean =>
  [el, ...el.children, el.previousElementSibling, el.nextElementSibling].some(
    (node) => node?.matches(":hover") === true
  );

const outside = (entry: Pending): boolean => {
  const active = document.activeElement;

  return active === null || !entry.nodes.includes(active);
};

const NATIVE_UI = new Set(["audio", "video", "summary", "object", "embed"]);

const HOSTS_KEY = Symbol.for("pomitka.shadow-hosts/1");

const HOSTS_SCOPE: typeof globalThis & { [HOSTS_KEY]?: WeakSet<Element> } =
  globalThis;

const hostSet = (): WeakSet<Element> | null => {
  const current = HOSTS_SCOPE[HOSTS_KEY];

  return current instanceof WeakSet ? current : null;
};

const isHost = (node: Element, isOwn: (el: Element) => boolean): boolean =>
  node.shadowRoot !== null ||
  (hostSet()?.has(node) ?? false) ||
  (node.localName.includes("-") && !isOwn(node));

const isPlain = (el: Element, isOwn: (el: Element) => boolean): boolean => {
  if (
    el.getRootNode() !== document ||
    NATIVE_UI.has(el.localName) ||
    document.querySelector("canvas")
  ) {
    return false;
  }

  for (let node: Element | null = el; node; node = node.parentElement) {
    if (isHost(node, isOwn)) {
      return false;
    }
  }

  return true;
};

const trackHosts = (): void => {
  if (hostSet() !== null) {
    return;
  }

  const descriptor = Object.getOwnPropertyDescriptor(
    Element.prototype,
    "attachShadow"
  );
  const original: unknown = descriptor?.value;

  if (descriptor === undefined || typeof original !== "function") {
    return;
  }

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

      const root: unknown = Reflect.apply(original, this, [init]);

      if (root instanceof ShadowRoot) {
        return root;
      }

      throw new TypeError("attachShadow did not return a shadow root");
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
  isOwn: (el: Element) => boolean
): boolean => isPlain(el, isOwn) && focusRulesStayIn(reachOf(nodes));

const ownNode = (node: Node, isOwn: (el: Element) => boolean): boolean => {
  const el = node instanceof Element ? node : node.parentElement;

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
      animations: new Set(document.getAnimations()),
      mutations: flush(),
    }),
    stop: () => {
      observer.disconnect();
    },
  };
};

const watch = (ctx: LiveContext): (() => void) => {
  const focused = new Map<Element, Pending>();
  const blurred = new Map<Element, Pending>();
  const marks = new WeakMap<Element, Mark>();
  const tracker = createTracker(ctx.isOwn);

  trackHosts();

  const onFocusStart = (event: FocusEvent): void => {
    if (event.target instanceof Element) {
      marks.set(event.target, tracker.mark());
    }
  };

  const compare = async (el: Element, entry: Pending): Promise<void> => {
    const settled = await settle(entry.nodes);

    if (!settled || !el.isConnected || hovered(el) || !outside(entry)) {
      return;
    }

    const unchanged = same(entry.focused, snapshot(entry.nodes));
    const calm = tracker.calmSince(entry.mark);

    if (!unchanged) {
      ctx.report(el, RULE_ID, null);

      return;
    }

    const certain = entry.provable && calm;

    ctx.report(
      el,
      RULE_ID,
      certain
        ? { reason: CERTAIN_REASON, rule: RULE_ID, tier: "certain" }
        : { reason: REVIEW_REASON, rule: RULE_ID, tier: "review" }
    );
  };

  const flushBlurred = (): void => {
    for (const [el, entry] of blurred) {
      if (outside(entry)) {
        blurred.delete(el);
        void compare(el, entry);
      }
    }
  };

  const onBlur = (event: FocusEvent): void => {
    const { target } = event;
    const entry = target instanceof Element ? focused.get(target) : undefined;

    if (target instanceof Element && entry) {
      focused.delete(target);
      blurred.set(target, entry);
    }
  };

  const onFocus = (): void => {
    flushBlurred();
  };

  const inspect = async (el: Element): Promise<void> => {
    const nodes = nodesAround(el);
    const mark = marks.get(el) ?? tracker.mark();
    const settled = await settle(nodes);

    if (settled && document.activeElement === el && !hovered(el)) {
      focused.set(el, {
        focused: snapshot(nodes),
        mark,
        nodes,
        provable: provable(el, nodes, ctx.isOwn),
      });
    }
  };

  const keyboard = onKeyboardFocus(ctx.isOwn, (el) => {
    if (!isSkipped(el)) {
      void inspect(el);
    }
  });

  document.addEventListener("focus", onFocusStart, true);
  document.addEventListener("focusout", onBlur, true);
  document.addEventListener("focusin", onFocus, true);

  return () => {
    keyboard.stop();
    document.removeEventListener("focus", onFocusStart, true);
    document.removeEventListener("focusout", onBlur, true);
    document.removeEventListener("focusin", onFocus, true);
    tracker.stop();

    focused.clear();
    blurred.clear();
  };
};

const fix = (): Fix => ({
  code: ":focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }",
  text: "give keyboard focus a visible style",
});

const focusVisible: Rule = {
  fix,
  meta: {
    family: "focus",
    help: "keyboard users need to see which element has focus. add an outline, ring or other clear change on :focus-visible.",
    id: RULE_ID,
    label: "no focus style",
    level: "aa",
    title: "focus is not visible",
    wcag: "2.4.7",
  },
  scope: "live",
  watch,
};

export { focusVisible };
