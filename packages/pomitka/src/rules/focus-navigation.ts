import { describe } from "../core/dom";
import { focusTarget } from "../live/keyboard";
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

const RULE_ID = "focus-navigation";

const WHAT: Record<Leave, string> = {
  form: "submits a form",
  page: "loads another page",
  window: "opens a new window",
};

const CHIP: Record<Leave, string> = {
  form: "submits on focus",
  page: "loads on focus",
  window: "opens on focus",
};

const watch = (ctx: LiveContext): (() => void) => {
  let armed = false;
  let focused: Element | null = null;
  let timer = 0;

  const onKey = ctx.guard((event: KeyboardEvent): void => {
    if (
      !event.isTrusted ||
      event.key !== "Tab" ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }

    armed = true;
    focused = null;
    ctx.win.clearTimeout(timer);

    timer = ctx.win.setTimeout(
      ctx.guard(() => {
        armed = false;
        focused = null;
      }),
      0
    );
  });

  const onFocus = ctx.guard((event: FocusEvent): void => {
    const el = focusTarget(event);

    if (armed && event.isTrusted && el && !ctx.isOwn(el)) {
      focused = el;
    }
  });

  const leaving = watchLeaving(
    ctx.win,
    ctx.guard((kind) => {
      const el = focused;

      if (el?.isConnected === true) {
        ctx.report(el, RULE_ID, {
          data: { element: describe(el), kind },
          rule: RULE_ID,
          tier: "certain",
        });
      }
    })
  );

  ctx.win.addEventListener("keydown", onKey, true);
  ctx.win.addEventListener("focus", onFocus, true);

  return () => {
    leaving.stop();
    ctx.win.removeEventListener("keydown", onKey, true);
    ctx.win.removeEventListener("focus", onFocus, true);
    ctx.win.clearTimeout(timer);
  };
};

const kindOf = (issue: Issue): Leave => {
  const kind = issue.data?.kind;

  return kind === "form" || kind === "window" ? kind : "page";
};

const headline = (issue: Issue): string =>
  `tabbing here ${WHAT[kindOf(issue)]}`;

const card = (): CardCopy => ({
  line: "Moved the handler to click",
  sheet: [
    { kind: "code", sign: "-", text: "onFocus={…}" },
    { kind: "code", sign: "+", text: "onClick={…}" },
  ],
});

const value = (issue: Issue): string => CHIP[kindOf(issue)];

const fix = (): Fix => ({
  text: "navigate, submit or open windows only on click, never on focus",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["element", String(issue.data?.element)],
    ["on focus it", WHAT[kindOf(issue)]],
  ],
});

const focusNavigation: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    family: "focus",
    help: "moving keyboard focus onto an element must not change the context. a page load, form submit or new window on focus throws keyboard users somewhere they did not ask to go.",
    id: RULE_ID,
    input: true,
    label: "focus navigates",
    level: "a",
    source: "WCAG 2.2",
    tier: "certain",
    title: "focus changes the context",
    wcag: "3.2.1",
  },
  scope: "live",
  value,
  watch,
};

export { focusNavigation };
