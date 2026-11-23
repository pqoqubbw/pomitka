import { describe } from "../core/dom";
import { navigationOf } from "../live/action";
import { focusTarget } from "../live/keyboard";
import { watchLeaving } from "../live/navigation";
import type { Leave } from "../live/navigation";
import type { Evidence, Fix, Issue, LiveContext, Rule } from "../types";

type Kind = Leave | "route";

type Down = { target: Element; at: number; during: boolean };

const RULE_ID = "pointer-cancel";
const HELD_MS = 5000;

const DOWN_EVENTS = ["pointerdown", "mousedown", "touchstart"];

const UP_EVENTS = [
  "pointerup",
  "pointercancel",
  "mouseup",
  "touchend",
  "touchcancel",
  "dragstart",
  "click",
];

const WHAT: Record<Kind, string> = {
  form: "submits a form",
  page: "loads another page",
  route: "changes the route",
  window: "opens a new window",
};

const isPrimary = (event: Event): boolean =>
  !(event instanceof MouseEvent) || event.button === 0;

const watch = (ctx: LiveContext): (() => void) => {
  let down: Down | null = null;
  let timer = 0;

  const report = (kind: Kind): void => {
    const held = down;

    if (
      held === null ||
      !held.target.isConnected ||
      performance.now() - held.at > HELD_MS ||
      ctx.isOwn(held.target)
    ) {
      return;
    }

    const certain = held.during && kind !== "route";

    ctx.report(held.target, RULE_ID, {
      data: { element: describe(held.target), kind },
      rule: RULE_ID,
      tier: certain ? "certain" : "review",
      ...(certain
        ? {}
        : {
            reason: held.during
              ? "the route changed on the down event. check that it can be cancelled by moving the pointer away before release"
              : "this happened while the pointer was still held down. check whether it is a long press that can be cancelled",
          }),
    });
  };

  const onDown = ctx.guard((event: Event): void => {
    const target = focusTarget(event);

    if (!event.isTrusted || !isPrimary(event) || !target) {
      return;
    }

    if (down && event.type !== "pointerdown") {
      down.during = true;
    } else {
      down = { at: performance.now(), during: true, target };
    }

    ctx.win.clearTimeout(timer);

    timer = ctx.win.setTimeout(
      ctx.guard(() => {
        if (down) {
          down.during = false;
        }
      }),
      0
    );
  });

  const onUp = ctx.guard((event: Event): void => {
    if (event.isTrusted) {
      down = null;
    }
  });

  const onRoute = ctx.guard((event: NavigateEvent): void => {
    if (
      event.destination.sameDocument &&
      event.navigationType === "push" &&
      down?.during === true
    ) {
      report("route");
    }
  });

  const leaving = watchLeaving(
    ctx.win,
    ctx.guard((kind: Leave) => {
      report(kind);
    })
  );

  const navigation = navigationOf(ctx.win);

  for (const type of DOWN_EVENTS) {
    ctx.win.addEventListener(type, onDown, { capture: true, passive: true });
  }

  for (const type of UP_EVENTS) {
    ctx.win.addEventListener(type, onUp, { capture: true, passive: true });
  }

  ctx.win.addEventListener("blur", onUp, true);
  navigation?.addEventListener("navigate", onRoute);

  return () => {
    leaving.stop();
    navigation?.removeEventListener("navigate", onRoute);
    ctx.win.removeEventListener("blur", onUp, true);

    for (const type of DOWN_EVENTS) {
      ctx.win.removeEventListener(type, onDown, { capture: true });
    }

    for (const type of UP_EVENTS) {
      ctx.win.removeEventListener(type, onUp, { capture: true });
    }

    ctx.win.clearTimeout(timer);
  };
};

const kindOf = (issue: Issue): Kind => {
  const kind = issue.data?.kind;

  return kind === "form" || kind === "window" || kind === "route"
    ? kind
    : "page";
};

const headline = (issue: Issue): string =>
  `pressing down on ${issue.data?.element} ${WHAT[kindOf(issue)]}`;

const value = (issue: Issue): string =>
  kindOf(issue) === "window" ? "opens on press" : "fires on press";

const fix = (): Fix => ({
  text: "run the action on click, after the pointer is released, so people can slide off the control to cancel. use onclick instead of onmousedown, onpointerdown or ontouchstart",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["element", String(issue.data?.element)],
    ["on pointer down it", WHAT[kindOf(issue)]],
  ],
});

const pointerCancel: Rule = {
  evidence,
  fix,
  headline,
  meta: {
    family: "focus",
    help: "an action that fires as soon as the pointer goes down cannot be cancelled. people with tremors or who mis-tap need to slide off and release elsewhere to back out.",
    id: RULE_ID,
    input: true,
    label: "fires on press",
    level: "a",
    source: "WCAG 2.2",
    tier: "certain",
    title: "action fires on pointer down",
    wcag: "2.5.2",
  },
  scope: "live",
  value,
  watch,
};

export { pointerCancel };
