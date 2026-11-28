import { describe, isFocusable, styleOf } from "../core/dom";
import { attrOf, closestOf, matchesOf, parentOf } from "../core/el";
import { onAction, stillFor } from "../live/action";
import type { Action, ActionStart } from "../live/action";
import {
  GENERIC_ROLES,
  hasEffect,
  isDragHandle,
  isStill,
  popupOpen,
  roleOf,
} from "../live/effect";
import { watchLeaving } from "../live/navigation";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Kind = "button" | "link" | "generic";

type Press = { control: Element; key: string };

type Seen = {
  kind: Kind;
  clicked: boolean;
  quiet: Set<string>;
  worked: Set<string>;
  reported: boolean;
};

const RULE_ID = "key-activation";

const FOLLOW_MS = 1000;

const SPACE = " ";

const KEYS: Record<Kind, readonly string[]> = {
  button: ["Enter", SPACE],
  generic: ["Enter"],
  link: ["Enter"],
};

const NATIVE =
  'a[href], area[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable]:not([contenteditable="false" i])';

const kindOf = (el: Element): Kind | null => {
  if (
    attrOf(el, "aria-disabled") === "true" ||
    closestOf(el, '[role~="application"]') !== null
  ) {
    return null;
  }

  const role = roleOf(el);

  if (isDragHandle(el)) {
    return null;
  }

  if (role === "button" || role === "link") {
    return role;
  }

  return GENERIC_ROLES.has(role) &&
    el instanceof HTMLElement &&
    el.tabIndex >= 0 &&
    styleOf(el).cursor === "pointer"
    ? "generic"
    : null;
};

const controlOf = (target: Element | null): Element | null => {
  for (let node = target; node; node = parentOf(node)) {
    if (matchesOf(node, NATIVE)) {
      return null;
    }

    if (isFocusable(node)) {
      return kindOf(node) === null ? null : node;
    }
  }

  return null;
};

const keyName = (key: string): string => (key === SPACE ? "Space" : key);

const watch = (ctx: LiveContext): (() => void) => {
  const seen = new WeakMap<Element, Seen>();
  const clicks = new Map<number, Element>();
  const presses = new Map<number, Press>();
  let leftAt = -1;

  const seenOf = (el: Element, kind: Kind): Seen => {
    const known = seen.get(el);

    if (known) {
      return known;
    }

    const fresh: Seen = {
      clicked: false,
      kind,
      quiet: new Set(),
      reported: false,
      worked: new Set(),
    };

    seen.set(el, fresh);

    return fresh;
  };

  const judge = (el: Element, state: Seen): void => {
    const failing = KEYS[state.kind].filter(
      (key) => state.quiet.has(key) && !state.worked.has(key)
    );

    if (state.clicked && failing.length > 0 && el.isConnected) {
      state.reported = true;

      ctx.report(el, RULE_ID, {
        data: {
          element: describe(el),
          keys: failing.map(keyName).join(" and "),
          role: state.kind === "generic" ? "clickable element" : state.kind,
        },
        rule: RULE_ID,
        tier: "review",
      });
    } else if (state.reported) {
      state.reported = false;
      ctx.report(el, RULE_ID, null);
    }
  };

  const onKeyEnd = ctx.guard(
    async (action: Action, press: Press): Promise<void> => {
      const kind = kindOf(press.control);

      if (!kind) {
        return;
      }

      const state = seenOf(press.control, kind);
      const still =
        isStill(action) &&
        leftAt < action.started &&
        (await stillFor(ctx.win, FOLLOW_MS, ctx.isOwn, action.started)) &&
        leftAt < action.started;

      if (still) {
        state.quiet.add(press.key);
      } else {
        state.worked.add(press.key);
      }

      judge(press.control, state);
    }
  );

  const stop = onAction(ctx.win, {
    begin: ctx.guard((start: ActionStart): void => {
      const { cause } = start;

      if (cause.modified || cause.repeat) {
        return;
      }

      const control = controlOf(cause.target);

      if (!control || ctx.isOwn(control)) {
        return;
      }

      if (cause.type === "pointerdown") {
        if (!popupOpen(ctx.doc, control)) {
          clicks.set(start.id, control);
        }

        return;
      }

      if (
        cause.type === "keydown" &&
        (cause.key === "Enter" || cause.key === SPACE) &&
        cause.target === control &&
        start.focusBefore === control
      ) {
        presses.set(start.id, { control, key: cause.key });
      }
    }),
    end: ctx.guard((action: Action): void => {
      const control = clicks.get(action.id);
      const press = presses.get(action.id);

      clicks.delete(action.id);
      presses.delete(action.id);

      if (press) {
        onKeyEnd(action, press);

        return;
      }

      if (!control || !action.events.includes("click")) {
        return;
      }

      const kind = kindOf(control);

      if (kind && hasEffect(action, control)) {
        const state = seenOf(control, kind);

        state.clicked = true;
        judge(control, state);
      }
    }),
    isOwn: ctx.isOwn,
  });

  const mark = (): void => {
    leftAt = performance.now();
  };

  const leaving = watchLeaving(ctx.win, ctx.guard(mark));
  const onBlur = ctx.guard(mark);

  ctx.win.addEventListener("blur", onBlur);

  return () => {
    stop();
    leaving.stop();
    ctx.win.removeEventListener("blur", onBlur);
    clicks.clear();
    presses.clear();
  };
};

const headline = (issue: Issue): string => {
  const keys = String(issue.data?.keys);

  return `click works, ${keys} ${keys.includes(" and ") ? "don't" : "doesn't"}`;
};

const value = (issue: Issue): string => `${issue.data?.keys} ignored`;

const FIXES: Record<string, Fix> = {
  "clickable element": {
    code: '<button type="button">…</button>',
    text: "use a real button or link, which the keyboard activates for free",
  },
  link: {
    code: '<a href="…">…</a>',
    text: "use a real <a href>, or run the click handler on Enter too",
  },
};

const BUTTON_FIX: Fix = {
  code: '<button type="button">…</button>',
  text: "use a real <button>, or run the click handler on Enter and Space too",
};

const fix = (issue: Issue): Fix =>
  FIXES[String(issue.data?.role)] ?? BUTTON_FIX;

const LINES: Record<string, string> = {
  "clickable element": "A real button handles Enter",
  link: "A real link handles Enter",
};

const card = (issue: Issue): CardCopy => {
  const tag = issue.el.localName;
  const role = attrOf(issue.el, "role")?.trim();
  const open =
    role === undefined || role === "" ? tag : `${tag} role="${role}"`;

  return {
    line: LINES[String(issue.data?.role)] ?? "A real button handles both keys",
    sheet: [
      { kind: "code", sign: "-", text: `<${open}>…</${tag}>` },
      { kind: "code", sign: "+", text: fix(issue).code ?? "" },
      { kind: "note", text: "or run the click on keydown too" },
    ],
  };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["element", String(issue.data?.element)],
    ["role", String(issue.data?.role)],
    ["click", "changed the page"],
    ["ignored", String(issue.data?.keys)],
  ],
});

const keyActivation: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Keyboard?",
    family: "focus",
    help: "a mouse click on this control did something, but Enter or Space while it had focus did nothing. people who use a keyboard or a switch cannot run it from here.",
    id: RULE_ID,
    input: true,
    label: "keys ignored",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "control ignores the keyboard",
    wcag: "2.1.1",
  },
  scope: "live",
  value,
  watch,
};

export { keyActivation };
