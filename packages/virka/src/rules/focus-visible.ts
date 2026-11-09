import { onKeyboardFocus, settle } from "../live/keyboard";
import type { Fix, LiveContext, Rule } from "../types";

type Snapshot = string[];

type Pending = { nodes: Element[]; focused: Snapshot };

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
    style.outlineStyle === "none" || style.outlineWidth === "0px";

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

const watch = (ctx: LiveContext): (() => void) => {
  const focused = new Map<Element, Pending>();
  const blurred = new Map<Element, Pending>();

  const compare = async (el: Element, entry: Pending): Promise<void> => {
    const settled = await settle(entry.nodes);

    if (!settled || !el.isConnected || hovered(el) || !outside(entry)) {
      return;
    }

    const unchanged = same(entry.focused, snapshot(entry.nodes));

    ctx.report(
      el,
      RULE_ID,
      unchanged
        ? {
            reason: "nothing around it changed when it got keyboard focus",
            rule: RULE_ID,
            tier: "review",
          }
        : null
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
    const settled = await settle(nodes);

    if (settled && document.activeElement === el && !hovered(el)) {
      focused.set(el, { focused: snapshot(nodes), nodes });
    }
  };

  const keyboard = onKeyboardFocus(ctx.isOwn, (el) => {
    if (!isSkipped(el)) {
      void inspect(el);
    }
  });

  document.addEventListener("focusout", onBlur, true);
  document.addEventListener("focusin", onFocus, true);

  return () => {
    keyboard.stop();
    document.removeEventListener("focusout", onBlur, true);
    document.removeEventListener("focusin", onFocus, true);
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
