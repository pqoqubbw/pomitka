import { DOC } from "../core/doc";
import { describe, isRendered } from "../core/dom";
import { attrOf, closestOf, parentOf } from "../core/el";
import { wait } from "../live/keyboard";
import type { Evidence, Fix, Issue, LiveContext, Rule } from "../types";

const RULE_ID = "character-shortcuts";
const EFFECT_MS = 200;
const BUSY_MS = 500;
const SPACE = /\s/u;
const ONE_CHARACTER = /^.$/su;

const NON_TEXT_INPUTS = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "hidden",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

const KEYED_ELEMENTS = new Set([
  "textarea",
  "select",
  "iframe",
  "video",
  "audio",
  "embed",
  "object",
]);

const WIDGETS = [
  "textbox",
  "searchbox",
  "combobox",
  "spinbutton",
  "slider",
  "listbox",
  "option",
  "menu",
  "menubar",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "tree",
  "treeitem",
  "treegrid",
  "grid",
  "gridcell",
  "tablist",
  "radiogroup",
  "toolbar",
  "application",
]
  .map((name) => `[role~="${name}"]`)
  .join(", ");

const deepActive = (doc: Document): Element | null => {
  let active = DOC.activeElement(doc);

  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }

  return active;
};

const takesKeys = (el: Element): boolean =>
  (el.localName === "input" &&
    !NON_TEXT_INPUTS.has((attrOf(el, "type") ?? "").toLowerCase())) ||
  KEYED_ELEMENTS.has(el.localName) ||
  (el instanceof HTMLElement && el.isContentEditable) ||
  closestOf(el, WIDGETS) !== null;

const isCharacter = (event: KeyboardEvent): boolean =>
  ONE_CHARACTER.test(event.key) &&
  !SPACE.test(event.key) &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.altKey &&
  !event.repeat;

const watch = (ctx: LiveContext): (() => void) => {
  let done = false;
  let foreign = 0;
  let lastForeign = Number.NEGATIVE_INFINITY;

  const isForeign = (record: MutationRecord): boolean => {
    const el =
      record.target instanceof Element
        ? record.target
        : parentOf(record.target);

    return el !== null && !ctx.isOwn(el) && isRendered(el);
  };

  const observer = new MutationObserver(
    ctx.guard((records) => {
      const count = records.filter(isForeign).length;

      if (count > 0) {
        foreign += count;
        lastForeign = performance.now();
      }
    })
  );

  const judge = ctx.guard(
    async (event: KeyboardEvent, before: Element | null) => {
      const busy = performance.now() - lastForeign < BUSY_MS;
      const seen = foreign;

      await wait(EFFECT_MS);

      if (done || !DOC.hasFocus(ctx.doc)) {
        return;
      }

      foreign += observer.takeRecords().filter(isForeign).length;

      const moved = deepActive(ctx.doc) !== before;
      const changed = !busy && foreign !== seen;

      if (!event.defaultPrevented && !moved && !changed) {
        return;
      }

      const anchor =
        before && before !== DOC.body(ctx.doc) && before.isConnected
          ? before
          : DOC.documentElement(ctx.doc);

      done = true;

      ctx.report(anchor, RULE_ID, {
        data: {
          element:
            anchor === DOC.documentElement(ctx.doc)
              ? "the page"
              : describe(anchor),
          key: event.key,
        },
        reason:
          "a single character key does something here. check that people can turn it off or remap it, or that it only works while this element has focus",
        rule: RULE_ID,
        tier: "review",
      });
    }
  );

  const onKey = ctx.guard((event: KeyboardEvent): void => {
    if (done || !event.isTrusted || !isCharacter(event)) {
      return;
    }

    const active = deepActive(ctx.doc);

    if (active && (takesKeys(active) || ctx.isOwn(active))) {
      return;
    }

    judge(event, active);
  });

  observer.observe(ctx.doc, {
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  });

  ctx.win.addEventListener("keydown", onKey, true);

  return () => {
    observer.disconnect();
    ctx.win.removeEventListener("keydown", onKey, true);
  };
};

const headline = (issue: Issue): string =>
  `pressing "${issue.data?.key}" alone does something on ${issue.data?.element}`;

const value = (issue: Issue): string => `key ${issue.data?.key}`;

const fix = (): Fix => ({
  text: "let people turn single key shortcuts off or remap them, require a modifier like ctrl or alt, or only listen while the widget has focus",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["key", String(issue.data?.key)],
    ["focus on", String(issue.data?.element)],
  ],
});

const characterShortcuts: Rule = {
  evidence,
  fix,
  headline,
  meta: {
    family: "focus",
    help: "speech input users say words, and every letter can fire a one key shortcut by accident. people need a way to turn such shortcuts off or remap them.",
    id: RULE_ID,
    label: "key shortcut",
    level: "a",
    title: "single character key shortcut",
    wcag: "2.1.4",
  },
  scope: "live",
  value,
  watch,
};

export { characterShortcuts };
