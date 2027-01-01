import { describe } from "../core/dom";
import { attrOf, closestOf, matchesOf, parentOf } from "../core/el";
import { indexed } from "../core/native";
import { code, note } from "../core/sheet";
import { WIN } from "../core/win";
import { settle, wait } from "../live/keyboard";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Spot = { el: Element; x: number; y: number };

type Drag = {
  pointer: number;
  x: number;
  y: number;
  far: number;
  target: Element;
  spots: Spot[];
  scrolled: boolean;
};

const RULE_ID = "dragging";
const MIN_DRAG = 10;
const MIN_MOVE = 8;
const CHAIN = 8;
const LATE_MS = 450;

const SKIP =
  'input, textarea, select, [contenteditable=""], [contenteditable="true"], canvas, video, audio, iframe, embed, object, dialog, [role~="dialog"], [role~="alertdialog"], [role~="scrollbar"], [role~="slider"], [role~="application"]';

const SLIDERS = '[role~="slider"], input[type="range" i]';

const CONTROLS =
  'button, [role~="button"], a[href], select, input:not([type="hidden" i]), [role~="menuitem"], [role~="spinbutton"], [role~="slider"]';

const ALTERNATIVE =
  'select, input[type="number" i], input[type="range" i], [role~="spinbutton"], [role~="slider"], [aria-haspopup]:not([aria-haspopup="false" i])';

const MOVE_WORDS =
  /\b(?:move|up|down|left|right|top|bottom|first|last|earlier|later|before|after|reorder|sort|position|prev|previous|next|forward|back|increase|decrease|grow|shrink|collapse|expand|resize|reset|actions|options|more|menu)\b|[↑↓←→+−‹›«»⋮⋯…]/iu;

const placeOf = (el: Element): Spot => {
  const rect = el.getBoundingClientRect();

  return { el, x: rect.left + WIN.scrollX, y: rect.top + WIN.scrollY };
};

const chainOf = (target: Element): Spot[] => {
  const spots: Spot[] = [];

  for (
    let node: Element | null = target;
    node && spots.length < CHAIN && node.localName !== "body";
    node = parentOf(node)
  ) {
    spots.push(placeOf(node));
  }

  return spots;
};

const shift = (spot: Spot): number => {
  const now = placeOf(spot.el);

  return Math.hypot(now.x - spot.x, now.y - spot.y);
};

const movedItem = (spots: readonly Spot[]): Element | null => {
  let item: Element | null = null;

  for (const [index, spot] of indexed(spots)) {
    if (!spot.el.isConnected) {
      return null;
    }

    const outer = spots[index + 1];

    if (
      shift(spot) >= MIN_MOVE &&
      (outer === undefined || shift(outer) < MIN_MOVE)
    ) {
      item = spot.el;
    }
  }

  return item;
};

const nameOf = (el: Element): string =>
  `${attrOf(el, "aria-label") ?? ""} ${attrOf(el, "title") ?? ""} ${el.textContent ?? ""}`;

const hasAlternative = (scope: Element, target: Element): boolean =>
  [...scope.querySelectorAll(CONTROLS)].some(
    (control) =>
      !control.contains(target) &&
      (matchesOf(control, ALTERNATIVE) || MOVE_WORDS.test(nameOf(control)))
  );

const scopeOf = (item: Element): Element => {
  const parent = parentOf(item);

  return (parent && parentOf(parent)) ?? parent ?? item;
};

const watch = (ctx: LiveContext): (() => void) => {
  const reported = new WeakSet<Element>();
  let drag: Drag | null = null;

  const judge = ctx.guard(async (done: Drag): Promise<void> => {
    await wait(LATE_MS);
    await settle(done.spots.map((spot) => spot.el));

    const item = movedItem(done.spots);

    if (
      !item ||
      ctx.isOwn(item) ||
      item.querySelector(SLIDERS) !== null ||
      closestOf(item, SLIDERS) !== null
    ) {
      return;
    }

    const scope = scopeOf(item);

    if (reported.has(scope) || hasAlternative(scope, done.target)) {
      return;
    }

    reported.add(scope);

    ctx.report(item, RULE_ID, {
      data: { element: describe(item) },
      reason:
        "it moves only by dragging, which people who can't hold a pointer down can't do",
      rule: RULE_ID,
      tier: "review",
    });
  });

  const onDown = ctx.guard((event: Event): void => {
    drag = null;

    if (!(event instanceof PointerEvent)) {
      return;
    }

    const [target] = event.composedPath();

    if (
      !event.isTrusted ||
      !event.isPrimary ||
      event.button !== 0 ||
      !(target instanceof Element) ||
      ctx.isOwn(target) ||
      closestOf(target, SKIP) !== null
    ) {
      return;
    }

    drag = {
      far: 0,
      pointer: event.pointerId,
      scrolled: false,
      spots: chainOf(target),
      target,
      x: event.clientX,
      y: event.clientY,
    };
  });

  const onMove = (event: Event): void => {
    if (
      event instanceof PointerEvent &&
      drag &&
      event.pointerId === drag.pointer &&
      event.isTrusted
    ) {
      drag.far = Math.max(
        drag.far,
        Math.hypot(event.clientX - drag.x, event.clientY - drag.y)
      );
    }
  };

  const onUp = ctx.guard((event: Event): void => {
    const done = drag;

    drag = null;

    if (!(event instanceof PointerEvent)) {
      return;
    }

    if (
      !done ||
      event.pointerId !== done.pointer ||
      !event.isTrusted ||
      done.far <= MIN_DRAG ||
      done.scrolled
    ) {
      return;
    }

    judge(done);
  });

  const onCancel = (): void => {
    drag = null;
  };

  const onScroll = (): void => {
    if (drag) {
      drag.scrolled = true;
    }
  };

  const LISTEN = { capture: true, passive: true };
  const pairs: [string, EventListener][] = [
    ["pointerdown", onDown],
    ["pointermove", onMove],
    ["pointerup", onUp],
    ["pointercancel", onCancel],
    ["dragstart", onCancel],
    ["scroll", onScroll],
  ];

  for (const [type, listener] of pairs) {
    ctx.win.addEventListener(type, listener, LISTEN);
  }

  return () => {
    for (const [type, listener] of pairs) {
      ctx.win.removeEventListener(type, listener, LISTEN);
    }
  };
};

const headline = (): string => "works only by dragging";

const value = (): string => "drag only";

const fix = (): Fix => ({
  code: '<button aria-label="Move up">↑</button>\n<button aria-label="Move down">↓</button>',
  text: "add single-click controls, such as Move up and Move down buttons",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["moved", String(issue.data?.element)],
    ["by", "dragging"],
    ["click alternative", "none found nearby"],
  ],
});

const card = (): CardCopy => ({
  line: "No single-click way found nearby",
  sheet: [
    code("+", "<button>Move up</button>"),
    code("+", "<button>Move down</button>"),
    note("fine if a menu moves it too"),
  ],
});

const dragging: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Drag only?",
    family: "targets",
    help: "anything that works by dragging also needs a way to work with single taps or clicks, for people who use a head pointer, eye tracking or have tremors. keyboard support alone is not enough.",
    id: RULE_ID,
    input: true,
    label: "drag only",
    level: "aa",
    source: "WCAG 2.2",
    tier: "review",
    title: "dragging has no single-pointer alternative",
    wcag: "2.5.7",
  },
  scope: "live",
  value,
  watch,
};

export { dragging, LATE_MS };
