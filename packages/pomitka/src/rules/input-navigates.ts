import { DOC } from "../core/doc";
import { describe } from "../core/dom";
import { attrOf } from "../core/el";
import { code, note } from "../core/sheet";
import { watchLeaving } from "../live/navigation";
import type { Leave } from "../live/navigation";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Pending = { el: Element; at: number };

const RULE_ID = "input-navigates";
const WINDOW_MS = 300;

const CHOICE_TYPES = new Set(["radio", "checkbox"]);

const WHAT: Record<Leave, string> = {
  form: "submits the form",
  page: "loads another page",
  window: "opens a new window",
};

const isChoice = (el: Element): boolean =>
  el.localName === "select" ||
  (el.localName === "input" &&
    CHOICE_TYPES.has((attrOf(el, "type") ?? "").toLowerCase()));

const watch = (ctx: LiveContext): (() => void) => {
  let pending: Pending | null = null;

  const onChange = ctx.guard((event: Event): void => {
    const [el] = event.composedPath();

    if (event.isTrusted && el instanceof Element && isChoice(el)) {
      pending = ctx.isOwn(el) ? null : { at: performance.now(), el };
    }
  });

  const onAction = ctx.guard((event: Event): void => {
    if (event.isTrusted) {
      pending = null;
    }
  });

  const leaving = watchLeaving(
    ctx.win,
    ctx.guard((kind) => {
      const current = pending;

      if (
        current === null ||
        performance.now() - current.at > WINDOW_MS ||
        !current.el.isConnected
      ) {
        return;
      }

      pending = null;

      ctx.report(current.el, RULE_ID, {
        data: { element: describe(current.el), kind },
        reason: "the page may say beforehand that this happens",
        rule: RULE_ID,
        tier: "review",
      });
    })
  );

  for (const type of ["input", "change"]) {
    DOC.addEventListener(ctx.doc, type, onChange, true);
  }

  for (const type of ["keydown", "pointerdown"]) {
    DOC.addEventListener(ctx.doc, type, onAction, true);
  }

  return () => {
    leaving.stop();

    for (const type of ["input", "change"]) {
      DOC.removeEventListener(ctx.doc, type, onChange, true);
    }

    for (const type of ["keydown", "pointerdown"]) {
      DOC.removeEventListener(ctx.doc, type, onAction, true);
    }
  };
};

const kindOf = (issue: Issue): Leave => {
  const kind = issue.data?.kind;

  return kind === "form" || kind === "window" ? kind : "page";
};

const DONE: Record<Leave, string> = {
  form: "Sent the form right after a change",
  page: "Left the page right after a change",
  window: "Opened a window right after a change",
};

const headline = (issue: Issue): string => `changing it ${WHAT[kindOf(issue)]}`;

const card = (issue: Issue): CardCopy => ({
  line: DONE[kindOf(issue)],
  sheet: [
    code("+", "<button>Apply</button>"),
    note("fine if text before it warns"),
  ],
});

const value = (issue: Issue): string =>
  kindOf(issue) === "window" ? "opens window" : "navigates";

const fix = (): Fix => ({
  code: '<button type="submit">Apply</button>',
  text: "add an Apply button, or say next to the field that changing it loads a new page",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["field", String(issue.data?.element)],
    ["right after a change it", WHAT[kindOf(issue)]],
  ],
});

const inputNavigates: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Navigates?",
    family: "forms",
    help: "changing a field should not load a page or open a window by itself unless people were told beforehand. keyboard users often move through options one by one.",
    id: RULE_ID,
    label: "input navigates",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "changing a field changes the context",
    wcag: "3.2.2",
  },
  scope: "live",
  value,
  watch,
};

export { inputNavigates };
