import { describe, styleOf, STYLE_VISIBLE } from "../core/dom";
import { attrOf, closestOf, matchesOf, parentOf } from "../core/el";
import { onAction, stillFor } from "../live/action";
import type { Action, ActionStart } from "../live/action";
import { isStill, roleOf } from "../live/effect";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Axis = "horizontal" | "vertical" | "both";

type Spec = { items: ReadonlySet<string>; axis: Axis };

type Press = { widget: Element; role: string; key: string };

type Seen = { quiet: number; reported: boolean };

const RULE_ID = "composite-keys";

const FOLLOW_MS = 300;

const QUIET_PRESSES = 2;

const MENU_ITEMS = new Set(["menuitem", "menuitemcheckbox", "menuitemradio"]);

const LISTS: Record<string, Spec> = {
  listbox: { axis: "vertical", items: new Set(["option"]) },
  menu: { axis: "vertical", items: MENU_ITEMS },
  menubar: { axis: "horizontal", items: MENU_ITEMS },
  radiogroup: { axis: "both", items: new Set(["radio"]) },
  tablist: { axis: "horizontal", items: new Set(["tab"]) },
  tree: { axis: "vertical", items: new Set(["treeitem"]) },
};

const CELLS = new Set(["gridcell", "columnheader", "rowheader"]);

const WIDGETS =
  '[role~="listbox"], [role~="menu"], [role~="menubar"], [role~="radiogroup"], [role~="tablist"], [role~="tree"], [role~="grid"], [role~="treegrid"]';

const ARROWS: Record<string, { axis: Axis; step: number }> = {
  ArrowDown: { axis: "vertical", step: 1 },
  ArrowLeft: { axis: "horizontal", step: -1 },
  ArrowRight: { axis: "horizontal", step: 1 },
  ArrowUp: { axis: "vertical", step: -1 },
};

const TYPING =
  'input, textarea, select, [contenteditable]:not([contenteditable="false" i]), [role~="textbox"], [role~="searchbox"], [role~="combobox"]';

const numberOf = (text: string | null): number =>
  text === null || text.trim() === "" ? Number.NaN : Number(text);

const isOff = (el: Element): boolean =>
  attrOf(el, "aria-disabled") === "true" || matchesOf(el, ":disabled");

const widgetOf = (el: Element): Element | null => {
  const parent = parentOf(el);

  return parent ? closestOf(parent, WIDGETS) : null;
};

const ownedBy = (
  widget: Element,
  roles: ReadonlySet<string>,
  holder: Element = widget
): Element[] =>
  [...holder.querySelectorAll("[role]")].filter(
    (el) =>
      roles.has(roleOf(el)) &&
      closestOf(parentOf(el) ?? el, WIDGETS) === widget &&
      el.checkVisibility(STYLE_VISIBLE)
  );

const flowOf = (items: readonly Element[]): Axis | null => {
  const [first, second] = items;

  if (!first || !second) {
    return null;
  }

  const a = first.getBoundingClientRect();
  const b = second.getBoundingClientRect();

  return Math.abs(b.left - a.left) > Math.abs(b.top - a.top)
    ? "horizontal"
    : "vertical";
};

const stepOf = (key: string, widget: Element): number => {
  const arrow = ARROWS[key];

  if (!arrow) {
    return 0;
  }

  return arrow.axis === "horizontal" && styleOf(widget).direction === "rtl"
    ? -arrow.step
    : arrow.step;
};

const activeOf = (
  widget: Element,
  target: Element,
  ctx: LiveContext
): Element | null => {
  if (target !== widget) {
    return target;
  }

  const id = attrOf(widget, "aria-activedescendant");

  return id === null || id.trim() === "" ? null : ctx.byId(widget, id);
};

const listMoves = (
  widget: Element,
  role: string,
  target: Element,
  key: string,
  ctx: LiveContext
): boolean => {
  const spec = LISTS[role];
  const arrow = ARROWS[key];

  if (!spec || !arrow) {
    return false;
  }

  const items = ownedBy(widget, spec.items);

  if (target !== widget && !items.includes(target)) {
    return false;
  }

  if (items.filter((item) => !isOff(item)).length < 2) {
    return false;
  }

  const declared = attrOf(widget, "aria-orientation");

  if (spec.axis !== "both") {
    const axis =
      declared === "horizontal" || declared === "vertical"
        ? declared
        : spec.axis;

    if (arrow.axis !== axis || (declared === null && flowOf(items) !== axis)) {
      return false;
    }
  }

  const active = activeOf(widget, target, ctx);

  if (!active) {
    return target === widget;
  }

  const index = items.indexOf(active);
  const next = items[index + stepOf(key, widget)];

  return index !== -1 && next !== undefined && !isOff(next);
};

const gridMoves = (
  widget: Element,
  target: Element,
  key: string,
  ctx: LiveContext
): boolean => {
  const arrow = ARROWS[key];
  const cell = activeOf(widget, target, ctx);

  if (!arrow || !cell || !CELLS.has(roleOf(cell))) {
    return false;
  }

  const rows = ownedBy(widget, new Set(["row"]));
  const grid = rows.map((row) => ownedBy(widget, CELLS, row));
  const r = grid.findIndex((cells) => cells.includes(cell));
  const c = grid[r]?.indexOf(cell) ?? -1;

  if (r === -1 || c === -1) {
    return false;
  }

  const step = stepOf(key, widget);
  const next =
    arrow.axis === "horizontal" ? grid[r]?.[c + step] : grid[r + step]?.[c];

  return next !== undefined && !isOff(next);
};

const rangeMoves = (el: Element, role: string, key: string): boolean => {
  const arrow = ARROWS[key];

  if (!arrow || el instanceof HTMLInputElement) {
    return false;
  }

  const axis =
    role === "spinbutton" || attrOf(el, "aria-orientation") === "vertical"
      ? "vertical"
      : "horizontal";

  if (arrow.axis !== axis || attrOf(el, "aria-readonly") === "true") {
    return false;
  }

  const fallback = role === "slider";
  const now = numberOf(attrOf(el, "aria-valuenow"));
  const min = numberOf(attrOf(el, "aria-valuemin") ?? (fallback ? "0" : null));
  const max = numberOf(
    attrOf(el, "aria-valuemax") ?? (fallback ? "100" : null)
  );

  return (
    Number.isFinite(now) &&
    !(Number.isFinite(min) && now <= min) &&
    !(Number.isFinite(max) && now >= max)
  );
};

const pressOf = (start: ActionStart, ctx: LiveContext): Press | null => {
  const { cause } = start;
  const { target } = cause;

  if (
    cause.type !== "keydown" ||
    cause.modified ||
    cause.repeat ||
    !ARROWS[cause.key] ||
    !target ||
    target !== start.focusBefore ||
    ctx.isOwn(target)
  ) {
    return null;
  }

  const own = roleOf(target);

  if (own === "slider" || own === "spinbutton") {
    return !isOff(target) && rangeMoves(target, own, cause.key)
      ? { key: cause.key, role: own, widget: target }
      : null;
  }

  if (matchesOf(target, TYPING)) {
    return null;
  }

  const widget = matchesOf(target, WIDGETS) ? target : widgetOf(target);

  if (!widget || isOff(widget)) {
    return null;
  }

  const role = roleOf(widget);
  const moves =
    role === "grid"
      ? gridMoves(widget, target, cause.key, ctx)
      : listMoves(widget, role, target, cause.key, ctx);

  return moves ? { key: cause.key, role, widget } : null;
};

const watch = (ctx: LiveContext): (() => void) => {
  const pending = new Map<number, Press>();
  const seen = new WeakMap<Element, Seen>();

  const judge = ctx.guard(
    async (action: Action, press: Press): Promise<void> => {
      const { widget } = press;
      const state = seen.get(widget) ?? { quiet: 0, reported: false };

      seen.set(widget, state);

      const still =
        isStill(action) &&
        (await stillFor(ctx.win, FOLLOW_MS, ctx.isOwn, action.started));

      if (!still) {
        state.quiet = 0;

        if (state.reported) {
          state.reported = false;
          ctx.report(widget, RULE_ID, null);
        }

        return;
      }

      state.quiet += 1;

      if (state.quiet >= QUIET_PRESSES && widget.isConnected) {
        state.reported = true;

        ctx.report(widget, RULE_ID, {
          data: {
            element: describe(widget),
            key: press.key,
            now: attrOf(widget, "aria-valuenow") ?? "",
            role: press.role,
          },
          rule: RULE_ID,
          tier: "review",
        });
      }
    }
  );

  const stop = onAction(ctx.win, {
    begin: ctx.guard((start: ActionStart): void => {
      const press = pressOf(start, ctx);

      if (press) {
        pending.set(start.id, press);
      }
    }),
    end: ctx.guard((action: Action): void => {
      const press = pending.get(action.id);

      pending.delete(action.id);

      if (press) {
        judge(action, press);
      }
    }),
    isOwn: ctx.isOwn,
  });

  return () => {
    stop();
    pending.clear();
  };
};

const RANGE = new Set(["slider", "spinbutton"]);

const ITEMS: ReadonlyMap<string, string> = new Map([
  ["grid", "cell"],
  ["listbox", "option"],
  ["radiogroup", "radio"],
  ["tablist", "tab"],
]);

const headline = (issue: Issue): string =>
  RANGE.has(String(issue.data?.role))
    ? `${issue.data?.key} doesn't change the value`
    : `${issue.data?.key} doesn't move focus inside`;

const card = (issue: Issue): CardCopy => {
  const role = String(issue.data?.role);
  const line = "Pressed twice, nothing happened";

  if (RANGE.has(role)) {
    return {
      line,
      sheet: [
        {
          kind: "code",
          sign: "-",
          text: `aria-valuenow="${String(issue.data?.now ?? "")}"`,
        },
        { kind: "code", sign: "+", text: 'aria-valuenow="…"' },
        { kind: "note", text: "step it on arrows, Home and End" },
      ],
    };
  }

  return {
    line,
    sheet: [
      {
        kind: "note",
        text: `focus the next ${ITEMS.get(role) ?? "item"} on arrows`,
      },
      { kind: "note", text: `as in the APG ${role} pattern` },
    ],
  };
};

const value = (issue: Issue): string => `${issue.data?.key} ignored`;

const fix = (issue: Issue): Fix =>
  RANGE.has(String(issue.data?.role))
    ? {
        text: "change aria-valuenow with the arrow keys, Home and End, and update what the slider shows",
      }
    : {
        text: `move focus or aria-activedescendant to the next item on the arrow keys, as the ${issue.data?.role} pattern in the ARIA Authoring Practices describes`,
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["element", String(issue.data?.element)],
    ["role", String(issue.data?.role)],
    ["key", String(issue.data?.key)],
    ["result", "nothing changed, twice"],
  ],
});

const compositeKeys: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Arrow keys?",
    family: "focus",
    help: "this widget has a role that keyboard users drive with the arrow keys, but pressing them did nothing. screen reader users expect the arrows to move between items or change the value.",
    id: RULE_ID,
    input: true,
    label: "arrows ignored",
    level: "a",
    source: "APG",
    tier: "review",
    title: "widget ignores the arrow keys",
    wcag: "2.1.1",
  },
  scope: "live",
  value,
  watch,
};

export { compositeKeys };
