import {
  describe,
  isUnexposed,
  OPAQUE_OPTIONS,
  styleOf,
  VISIBILITY_OPTIONS,
} from "../core/dom";
import {
  attrOf,
  checkVisibilityOf,
  closestOf,
  matchesOf,
  parentOf,
} from "../core/el";
import { code, note } from "../core/sheet";
import { onAction } from "../live/action";
import type { Action, ActionStart } from "../live/action";
import { settle } from "../live/keyboard";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
  SheetRow,
} from "../types";

type Shown = "shown" | "hidden" | "unknown";

type Look = {
  signature: string;
  value: string;
  valuetext: string | null;
  box: string;
};

type Snapshot = {
  el: Element;
  states: Map<string, string | null>;
  controls: string[];
  shown: Shown[];
  look: Look;
};

const RULE_ID = "aria-state-sync";
const PARTS = /[,;،、]\s/u;

const CLOCK = /\d+(?::\d+)+/gu;

const NUMBERS = /-?\d+(?:\.\d+)?/gu;

const DEFAULT_MAX = 100;

const SPLIT = /\s+/u;
const LOOKS =
  "the control looks different after the click but this state did not change";
const ON_CLASS =
  /(?:^|[-_])(?:active|selected|checked|pressed|on|toggled|open|expanded)$/iu;

const STATES = [
  "aria-expanded",
  "aria-selected",
  "aria-pressed",
  "aria-checked",
  "aria-valuenow",
];

const STATEFUL =
  '[aria-expanded], [aria-selected], [aria-pressed], [aria-checked], [role~="slider"], [role~="spinbutton"]';

const RANGE_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
  "PageUp",
  "PageDown",
]);

const ACTIVATE_KEYS = new Set(["Enter", " "]);

const TEXT_ENTRY =
  'input:not([type="button"], [type="checkbox"], [type="radio"], [type="submit"], [type="reset"], [type="image"], [type="range"], [type="color"], [type="file"]), textarea, [contenteditable=""], [contenteditable="true"]';

const NATIVE_STATE = 'input[type="checkbox"], input[type="radio"], option';

const roleOf = (el: Element): string =>
  (attrOf(el, "role") ?? "").trim().split(SPLIT)[0] ?? "";

const isRange = (el: Element): boolean =>
  roleOf(el) === "slider" || roleOf(el) === "spinbutton";

const shownOf = (el: Element | null): Shown => {
  if (el === null || !el.isConnected) {
    return "hidden";
  }

  if (styleOf(el).display === "contents") {
    return "unknown";
  }

  if (!checkVisibilityOf(el, VISIBILITY_OPTIONS)) {
    return "hidden";
  }

  const rect = el.getBoundingClientRect();

  return checkVisibilityOf(el, OPAQUE_OPTIONS) &&
    rect.width > 0 &&
    rect.height > 0
    ? "shown"
    : "unknown";
};

const signatureOf = (el: Element): string => {
  const classes = [...el.classList].filter((name) => ON_CLASS.test(name));
  const children = [...el.children].filter(
    (child) => shownOf(child) === "shown"
  ).length;

  return [
    attrOf(el, "data-state") ?? "",
    attrOf(el, "data-checked") ?? "",
    attrOf(el, "data-selected") ?? "",
    attrOf(el, "data-active") ?? "",
    attrOf(el, "data-on") ?? "",
    classes.toSorted().join(" "),
    String(children),
  ].join("|");
};

const inSeconds = (clock: string): string => {
  let total = 0;

  for (const part of clock.split(":")) {
    total = total * 60 + Number(part);
  }

  return ` ${total} `;
};

const numbersIn = (text: string): number[] =>
  (text.replace(CLOCK, inSeconds).match(NUMBERS) ?? []).map(Number);

const saysNow = (el: Element, before: string | null): boolean => {
  const now = Number(attrOf(el, "aria-valuenow") ?? Number.NaN);
  const limit = Number(attrOf(el, "aria-valuemax") ?? DEFAULT_MAX);
  const text = attrOf(el, "aria-valuetext") ?? "";
  const told = numbersIn(text);
  const old = numbersIn(before ?? "");
  const kept =
    told.includes(now) &&
    !old.some((number, at) => number === now && told[at] !== now);

  return now === limit
    ? told[0] === now || (kept && old.includes(now))
    : kept || text.split(PARTS).some((part) => numbersIn(part)[0] === now);
};

const boxOf = (el: Element): string => {
  const parent = parentOf(el);

  if (!parent) {
    return "";
  }

  const own = el.getBoundingClientRect();
  const frame = parent.getBoundingClientRect();

  return `${Math.round(own.left - frame.left)},${Math.round(own.top - frame.top)}`;
};

const lookOf = (el: Element): Look => ({
  box: isRange(el) ? boxOf(el) : "",
  signature: signatureOf(el),
  value: el instanceof HTMLInputElement ? el.value : (el.textContent ?? ""),
  valuetext: attrOf(el, "aria-valuetext"),
});

const controlsOf = (el: Element): string[] =>
  (attrOf(el, "aria-controls") ?? "").trim().split(SPLIT).filter(Boolean);

const snapshotOf = (el: Element, ctx: LiveContext): Snapshot => {
  const controls = controlsOf(el);

  return {
    controls,
    el,
    look: lookOf(el),
    shown: controls.map((id) => shownOf(ctx.byId(el, id))),
    states: new Map(STATES.map((name) => [name, attrOf(el, name)])),
  };
};

const subjectOf = (start: ActionStart): Element | null => {
  const { target, type, key } = start.cause;

  if (!target) {
    return null;
  }

  const el = closestOf(target, STATEFUL);

  if (!el || matchesOf(el, NATIVE_STATE) || isUnexposed(el)) {
    return null;
  }

  if (type === "keydown") {
    if (RANGE_KEYS.has(key)) {
      return isRange(el) && el === target ? el : null;
    }

    if (!ACTIVATE_KEYS.has(key) || matchesOf(el, TEXT_ENTRY)) {
      return null;
    }
  }

  return type === "keydown" || type === "pointerdown" || type === "click"
    ? el
    : null;
};

const contradiction = (
  state: string | null,
  before: Shown,
  after: Shown,
  on: string
): boolean =>
  before !== "unknown" &&
  after !== "unknown" &&
  before !== after &&
  ((after === "shown" && state !== on) || (after === "hidden" && state === on));

const movedOn = (el: Element, before: Look, look: Look): boolean => {
  const retold = look.valuetext !== before.valuetext;

  return retold
    ? !saysNow(el, before.valuetext)
    : (el instanceof HTMLInputElement && look.value !== before.value) ||
        (look.box !== "" && look.box !== before.box);
};

const watch = (ctx: LiveContext): (() => void) => {
  const pending = new Map<number, Snapshot>();

  const judge = ctx.guard(async (snap: Snapshot): Promise<void> => {
    const { el } = snap;
    const targets = snap.controls.map((id) => ctx.byId(el, id));

    await settle([
      el,
      ...targets.filter((node): node is Element => node !== null),
    ]);

    if (!el.isConnected || shownOf(el) !== "shown") {
      return;
    }

    const now = (name: string): string | null => attrOf(el, name);
    const kept = (name: string): boolean =>
      snap.states.get(name) !== null && snap.states.get(name) === now(name);
    const after = snap.controls.map((id) => {
      const node = ctx.byId(el, id);

      return node && (node === el || node.contains(el))
        ? "unknown"
        : shownOf(node);
    });
    const single = snap.controls.length === 1;
    const role = roleOf(el);

    const report = (
      state: string,
      tier: "certain" | "review",
      reason?: string
    ): void => {
      ctx.report(el, RULE_ID, {
        data: {
          element: describe(el),
          state,
          value: String(now(state)),
        },
        rule: RULE_ID,
        tier,
        ...(reason === undefined ? {} : { reason }),
      });
    };

    const flipped = (name: string, on: string): boolean =>
      kept(name) &&
      snap.controls.some((_, index) =>
        contradiction(
          now(name),
          snap.shown[index] ?? "unknown",
          after[index] ?? "unknown",
          on
        )
      );

    if (flipped("aria-expanded", "true")) {
      report(
        "aria-expanded",
        single ? "certain" : "review",
        single
          ? undefined
          : "one of several controlled elements changed. check which one this state describes"
      );

      return;
    }

    if (role === "tab" && flipped("aria-selected", "true")) {
      report(
        "aria-selected",
        single ? "certain" : "review",
        single
          ? undefined
          : "one of several controlled panels changed. check which one this tab selects"
      );

      return;
    }

    const look = lookOf(el);

    if (isRange(el) && kept("aria-valuenow")) {
      if (movedOn(el, snap.look, look)) {
        report(
          "aria-valuenow",
          "review",
          "the value on screen changed but aria-valuenow did not"
        );
      }

      return;
    }

    for (const name of ["aria-pressed", "aria-checked", "aria-selected"]) {
      if (kept(name) && look.signature !== snap.look.signature) {
        report(name, "review", LOOKS);

        return;
      }
    }
  });

  const stop = onAction(ctx.win, {
    begin: ctx.guard((start: ActionStart): void => {
      const el = subjectOf(start);

      if (el && !ctx.isOwn(el)) {
        pending.set(start.id, snapshotOf(el, ctx));
      }
    }),
    end: ctx.guard((action: Action): void => {
      const snap = pending.get(action.id);

      pending.delete(action.id);

      if (snap && !action.noisy && !action.routed) {
        judge(snap);
      }
    }),
    isOwn: ctx.isOwn,
  });

  return () => {
    stop();
    pending.clear();
  };
};

const headline = (issue: Issue): string =>
  `${String(issue.data?.state)} stuck at "${issue.data?.value}"`;

const card = (issue: Issue): CardCopy => {
  const state = String(issue.data?.state);
  const stale = String(issue.data?.value);
  const was: SheetRow = code("-", `${state}="${stale}"`);
  const now = stale === "true" ? "false" : "true";
  const swap = (line: string, hint: string): CardCopy => ({
    line,
    sheet: [was, code("+", `${state}="${now}"`), note(hint)],
  });

  if (state === "aria-expanded") {
    return stale === "true"
      ? swap("What it controls is now hidden", "set it in the close handler")
      : swap("What it controls is now shown", "set it in the open handler");
  }

  if (state === "aria-selected" && issue.reason !== LOOKS) {
    return stale === "true"
      ? swap("Its panel is now hidden", "set it where the tab switches")
      : swap("Its panel is now shown", "set it where the tab switches");
  }

  return {
    line:
      state === "aria-valuenow"
        ? "The value on screen changed"
        : "The control looks different now",
    sheet: [
      was,
      note(
        state === "aria-valuenow"
          ? "update it with the value"
          : "update it in the click handler"
      ),
    ],
  };
};

const value = (): string => "stale state";

const fix = (issue: Issue): Fix => ({
  text: `update ${issue.data?.state} in the same handler that shows, hides or changes the content, so screen readers hear the new state`,
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["element", String(issue.data?.element)],
    ["attribute", String(issue.data?.state)],
    ["still", String(issue.data?.value)],
  ],
});

const ariaStateSync: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "State?",
    family: "aria",
    help: "the control changed what it shows but its aria state did not. screen readers keep announcing the old state, so people cannot tell what happened.",
    id: RULE_ID,
    input: true,
    label: "stale state",
    level: "a",
    source: "WCAG 2.2",
    tier: "certain",
    title: "ARIA state is out of date",
    wcag: "4.1.2",
  },
  scope: "live",
  value,
  watch,
};

export { ariaStateSync };
