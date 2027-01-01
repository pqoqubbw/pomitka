import { DOC } from "../core/doc";
import { describe, styleOf, textOf, VISIBILITY_OPTIONS } from "../core/dom";
import {
  attrOf,
  checkVisibilityOf,
  closestOf,
  domIdOf,
  parentOf,
} from "../core/el";
import { code, note } from "../core/sheet";
import { SNIPPET_LENGTH } from "../core/text";
import { WIN } from "../core/win";
import { onAction } from "../live/action";
import type { Action } from "../live/action";
import { settle } from "../live/keyboard";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

const RULE_ID = "status-message";
const MIN_TEXT = 2;
const MAX_TEXT = 200;
const MAX_CONTROLS = 2;
const MAX_IDS = 50;
const SPACE = /\s+/gu;
const HIDDEN_STYLE = /(?:display\s*:\s*none|visibility\s*:\s*hidden)/iu;

const LIVE =
  '[aria-live]:not([aria-live="off" i]), [role~="status"], [role~="alert"], [role~="log"], [role~="marquee"], [role~="timer"], [role~="progressbar"], output';

const POPUP =
  '[role~="dialog"], [role~="alertdialog"], [aria-modal="true"], dialog, [role~="menu"], [role~="menubar"], [role~="listbox"], [role~="tooltip"], [role~="tree"], [role~="grid"], [role~="treegrid"], [role~="combobox"], [role~="tablist"], [popover], [data-radix-popper-content-wrapper], nav, [role~="navigation"]';

const OPENER =
  '[aria-expanded], [aria-haspopup]:not([aria-haspopup="false"]), [aria-controls], summary, [role~="tab"], label';

const FIELDS =
  'input:not([type="hidden"]), select, textarea, [contenteditable=""], [contenteditable="true"]';

const CONTROLS = "a[href], button, [role~='button'], [role~='link']";

const ACTIVATE_KEYS = new Set(["Enter", " "]);

const SUBMITS =
  'button:not([type]), button[type="submit"], input[type="submit"], input[type="image"]';

const normal = (text: string): string =>
  text.replace(SPACE, " ").trim().toLowerCase();

const isShown = (el: Element): boolean => {
  if (!checkVisibilityOf(el, VISIBILITY_OPTIONS)) {
    return false;
  }

  const rect = el.getBoundingClientRect();

  return rect.width > 1 && rect.height > 1;
};

const PAGE = 'main, [role~="main"], h1';

const VIEW_SHARE = 0.9;

const fillsWindow = (el: Element): boolean => {
  const { height, width } = el.getBoundingClientRect();

  return (
    width >= WIN.innerWidth * VIEW_SHARE &&
    height >= WIN.innerHeight * VIEW_SHARE
  );
};

const floats = (el: Element, target: Element | null): boolean => {
  let lifted = false;
  let shared = false;

  for (let node: Element | null = el; node; node = parentOf(node)) {
    const { pointerEvents, position } = styleOf(node);
    const page =
      node.querySelector(PAGE) !== null ||
      ((pointerEvents !== "none" || shared) && fillsWindow(node));

    if (position === "fixed") {
      return !page || lifted;
    }

    shared ||=
      node.contains(target) && (pointerEvents !== "none" || !fillsWindow(node));

    lifted ||=
      position === "absolute" &&
      !page &&
      (target === null || !node.contains(target));
  }

  return false;
};

const isWired = (el: Element, doc: Document): boolean => {
  const ids = [el, ...el.querySelectorAll("[id]")]
    .slice(0, MAX_IDS)
    .map((node) => domIdOf(node))
    .filter(Boolean);

  return ids.some(
    (id) =>
      DOC.querySelector(
        doc,
        `[aria-describedby~="${CSS.escape(id)}"], [aria-errormessage~="${CSS.escape(id)}"], [aria-labelledby~="${CSS.escape(id)}"]`
      ) !== null
  );
};

const announced = (action: Action): string[] => {
  const spoken: string[] = [];

  for (const el of [...action.added, ...action.texts]) {
    const region = closestOf(el, LIVE);

    if (region) {
      spoken.push(normal(region.textContent ?? ""));
    }

    for (const inner of el.querySelectorAll(LIVE)) {
      spoken.push(normal(inner.textContent ?? ""));
    }
  }

  return spoken.filter((text) => text.length >= MIN_TEXT);
};

const appeared = (action: Action): Element[] => {
  const list: Element[] = [];

  for (const [el, changed] of action.attributes) {
    const hidden = changed.get("hidden");
    const style = changed.get("style");

    if (
      (hidden !== undefined && hidden !== null && !el.hasAttribute("hidden")) ||
      (style !== undefined &&
        style !== null &&
        HIDDEN_STYLE.test(style) &&
        !HIDDEN_STYLE.test(attrOf(el, "style") ?? ""))
    ) {
      list.push(el);
    }
  }

  return list;
};

const causeOk = (action: Action): boolean => {
  const { type, key } = action.cause;

  if (type === "keydown") {
    return ACTIVATE_KEYS.has(key);
  }

  return (
    type === "pointerdown" ||
    type === "click" ||
    type === "submit" ||
    type === "change"
  );
};

const formOf = (action: Action): Element | null => {
  const { target } = action.cause;

  if (!target) {
    return null;
  }

  const submitted =
    action.events.includes("submit") || closestOf(target, SUBMITS) !== null;

  return submitted ? closestOf(target, "form") : null;
};

const isCandidate = (
  el: Element,
  target: Element | null,
  active: Element | null
): boolean =>
  el.isConnected &&
  isShown(el) &&
  closestOf(el, LIVE) === null &&
  closestOf(el, POPUP) === null &&
  el.querySelector(POPUP) === null &&
  el.querySelector(LIVE) === null &&
  el.querySelector(FIELDS) === null &&
  el.querySelectorAll(CONTROLS).length <= MAX_CONTROLS &&
  (active === null || !el.contains(active)) &&
  (target === null || (!el.contains(target) && !target.contains(el)));

const isMessage = (
  el: Element,
  spoken: readonly string[],
  doc: Document
): boolean => {
  const text = normal(el.textContent ?? "");

  return (
    text.length >= MIN_TEXT &&
    text.length <= MAX_TEXT &&
    !spoken.some((said) => said.includes(text) || text.includes(said)) &&
    !isWired(el, doc)
  );
};

const watch = (ctx: LiveContext): (() => void) => {
  const reported = new WeakSet<Element>();

  const judge = ctx.guard(async (action: Action): Promise<void> => {
    const candidates = [...action.added, ...appeared(action)];

    await settle(candidates);

    const { target } = action.cause;
    const form = formOf(action);
    const area = form ? parentOf(form) : null;
    const spoken = announced(action);
    const active = DOC.activeElement(ctx.doc);
    const modal =
      DOC.querySelector(
        ctx.doc,
        'dialog:modal, [aria-modal="true"], [role~="alertdialog"]'
      ) !== null;

    if (modal) {
      return;
    }

    for (const el of candidates) {
      if (
        reported.has(el) ||
        ctx.isOwn(el) ||
        !isCandidate(el, target, active) ||
        !isMessage(el, spoken, ctx.doc)
      ) {
        continue;
      }

      const inline = area !== null && area.contains(el);

      if (!inline && !floats(el, target)) {
        continue;
      }

      reported.add(el);

      ctx.report(el, RULE_ID, {
        data: {
          element: describe(el),
          kind: inline ? "inline" : "toast",
          text: textOf(el, SNIPPET_LENGTH),
        },
        reason: inline
          ? "new text appeared next to the form after it was sent, outside any live region"
          : "a message appeared after the action outside any live region",
        rule: RULE_ID,
        tier: "review",
      });
    }
  });

  const stop = onAction(ctx.win, {
    end: ctx.guard((action: Action): void => {
      const { target } = action.cause;

      if (
        action.noisy ||
        action.routed ||
        !causeOk(action) ||
        (target !== null && closestOf(target, OPENER) !== null) ||
        (action.added.length === 0 && action.attributes.size === 0)
      ) {
        return;
      }

      judge(action);
    }),
    isOwn: ctx.isOwn,
  });

  return stop;
};

const headline = (): string => "screen readers miss this message";

const card = (): CardCopy => ({
  line: "It showed outside any live region",
  sheet: [
    code("+", '<div role="status"></div>'),
    note("on load, then set its text"),
  ],
});

const value = (): string => "not announced";

const fix = (): Fix => ({
  code: '<div role="status">saved</div>',
  text: 'render an empty role="status" region on load and put the message text into it',
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["message", String(issue.data?.text)],
    ["element", String(issue.data?.element)],
    ["live region", "none"],
  ],
});

const statusMessage: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Announced?",
    family: "aria",
    help: "a message that reports a result, progress or an error must reach screen readers without moving focus. outside a live region it shows on screen but stays silent.",
    id: RULE_ID,
    input: true,
    label: "silent message",
    level: "aa",
    source: "WCAG 2.2",
    tier: "review",
    title: "status message is not announced",
    wcag: "4.1.3",
  },
  scope: "live",
  value,
  watch,
};

export { statusMessage };
