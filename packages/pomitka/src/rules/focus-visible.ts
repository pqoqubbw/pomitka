import { DOC } from "../core/doc";
import { tagOf } from "../core/dom";
import {
  createTracker,
  hovered,
  nodesAround,
  provable,
  same,
  snapshot,
  trackHosts,
} from "../live/focus-style";
import type { Mark, Snapshot } from "../live/focus-style";
import { onKeyboardFocus, settle } from "../live/keyboard";
import type { Fix, LiveContext, Rule } from "../types";

type Pending = {
  nodes: Element[];
  focused: Snapshot;
  provable: boolean;
  mark: Mark;
};

const RULE_ID = "focus-visible";
const SKIPPED = new Set(["input", "textarea", "select", "canvas", "iframe"]);

const REVIEW_REASON = "nothing around it changed when it got keyboard focus";

const CERTAIN_REASON =
  "no style, script or animation reacts to focus on this element";

const isSkipped = (el: Element): boolean =>
  SKIPPED.has(el.localName) ||
  (el instanceof HTMLElement && el.isContentEditable) ||
  (tagOf(el).includes("-") && el.shadowRoot !== null);

const outside = (entry: Pending): boolean => {
  const active = DOC.activeElement(document);

  return active === null || !entry.nodes.includes(active);
};

const watch = (ctx: LiveContext): (() => void) => {
  const focused = new Map<Element, Pending>();
  const blurred = new Map<Element, Pending>();
  const marks = new WeakMap<Element, Mark>();
  const tracker = createTracker(ctx.isOwn);

  trackHosts();

  const onFocusStart = ctx.guard((event: FocusEvent): void => {
    if (event.target instanceof Element) {
      marks.set(event.target, tracker.mark());
    }
  });

  const compare = ctx.guard(
    async (el: Element, entry: Pending): Promise<void> => {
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

  const onFocus = ctx.guard((): void => {
    flushBlurred();
  });

  const inspect = ctx.guard(async (el: Element): Promise<void> => {
    const nodes = nodesAround(el);
    const mark = marks.get(el) ?? tracker.mark();
    const settled = await settle(nodes);

    if (settled && DOC.activeElement(document) === el && !hovered(el)) {
      focused.set(el, {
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
      if (!isSkipped(el)) {
        inspect(el);
      }
    })
  );

  DOC.addEventListener(document, "focus", onFocusStart, true);
  DOC.addEventListener(document, "focusout", onBlur, true);
  DOC.addEventListener(document, "focusin", onFocus, true);

  return () => {
    keyboard.stop();
    DOC.removeEventListener(document, "focus", onFocusStart, true);
    DOC.removeEventListener(document, "focusout", onBlur, true);
    DOC.removeEventListener(document, "focusin", onFocus, true);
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
    input: true,
    label: "no focus style",
    level: "aa",
    source: "WCAG 2.2",
    tier: "certain",
    title: "focus is not visible",
    wcag: "2.4.7",
  },
  scope: "live",
  watch,
};

export { focusVisible };
