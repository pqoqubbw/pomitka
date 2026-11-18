import { textOf, describe, isRendered } from "../core/dom";
import type { Evidence, Fix, Issue, LiveContext, Rule } from "../types";

type State = { since: number; reported: boolean };

const RULE_ID = "skip-link-target";

const TICK_MS = 500;

const LATE_MS = 2000;

const SCRIPTED_ROLES = new Set([
  "button",
  "tab",
  "menuitem",
  "option",
  "switch",
]);

const SCRIPTED_ATTRS = [
  "aria-controls",
  "data-toggle",
  "data-bs-toggle",
  "data-target",
  "data-bs-target",
];

const fragmentOf = (link: HTMLAnchorElement): string | null => {
  const raw = link.getAttribute("href")?.trim() ?? "";

  if (!raw.startsWith("#")) {
    return null;
  }

  const fragment = raw.slice(1);

  if (
    fragment === "" ||
    fragment.startsWith("/") ||
    fragment.startsWith("!") ||
    fragment.toLowerCase() === "top"
  ) {
    return null;
  }

  return fragment;
};

const decode = (fragment: string): string => {
  try {
    return decodeURIComponent(fragment);
  } catch {
    return fragment;
  }
};

const scripted = (link: Element): boolean =>
  SCRIPTED_ROLES.has(link.getAttribute("role")?.trim().toLowerCase() ?? "") ||
  SCRIPTED_ATTRS.some((attr) => link.hasAttribute(attr));

const watch = (ctx: LiveContext): (() => void) => {
  const states = new Map<HTMLAnchorElement, State>();
  const handled = new WeakSet<Element>();
  const loadedAt = {
    at:
      ctx.doc.readyState === "complete"
        ? performance.now()
        : Number.POSITIVE_INFINITY,
  };

  const exists = (link: HTMLAnchorElement, fragment: string): boolean => {
    const root = link.getRootNode();
    const scope =
      root instanceof Document || root instanceof ShadowRoot ? root : ctx.doc;

    for (const id of new Set([fragment, decode(fragment)])) {
      if (ctx.byId(link, id) !== null) {
        return true;
      }

      if (scope.querySelector(`a[name="${CSS.escape(id)}"]`) !== null) {
        return true;
      }
    }

    return false;
  };

  const clear = (link: HTMLAnchorElement, state: State): void => {
    if (state.reported) {
      ctx.report(link, RULE_ID, null);
    }

    states.delete(link);
  };

  const tick = (): void => {
    const now = performance.now();
    const seen = new Set<HTMLAnchorElement>();

    for (const link of ctx.doc.querySelectorAll<HTMLAnchorElement>(
      'a[href^="#"]'
    )) {
      const fragment = fragmentOf(link);

      if (
        fragment === null ||
        ctx.isOwn(link) ||
        handled.has(link) ||
        scripted(link) ||
        !isRendered(link) ||
        exists(link, fragment)
      ) {
        continue;
      }

      seen.add(link);

      const state = states.get(link) ?? { reported: false, since: now };

      states.set(link, state);

      if (
        !state.reported &&
        now - state.since >= LATE_MS &&
        now - loadedAt.at >= LATE_MS
      ) {
        state.reported = true;

        ctx.report(link, RULE_ID, {
          data: {
            fragment: decode(fragment),
            text: textOf(link),
            where: describe(link),
          },
          reason: "no element on the page has this id",
          rule: RULE_ID,
          tier: "review",
        });
      }
    }

    for (const [link, state] of states) {
      if (!seen.has(link)) {
        clear(link, state);
      }
    }
  };

  const onClick = (event: Event): void => {
    const link =
      event.target instanceof Element ? event.target.closest("a") : null;

    if (link === null) {
      return;
    }

    ctx.win.setTimeout(() => {
      if (event.defaultPrevented) {
        handled.add(link);
        tick();
      }
    }, 0);
  };

  const onLoad = (): void => {
    loadedAt.at = performance.now();
  };

  const timer = ctx.win.setInterval(tick, TICK_MS);

  ctx.win.addEventListener("load", onLoad, { once: true });
  ctx.doc.addEventListener("click", onClick, { capture: true });

  return () => {
    ctx.win.clearInterval(timer);
    ctx.win.removeEventListener("load", onLoad);
    ctx.doc.removeEventListener("click", onClick, { capture: true });
    states.clear();
  };
};

const headline = (issue: Issue): string =>
  `link points to #${issue.data?.fragment}, which is not on the page`;

const value = (): string => "missing target";

const fix = (issue: Issue): Fix => ({
  code: `<main id="${issue.data?.fragment}">`,
  text: "give the target element this id, or point the link at an id that exists",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["link", String(issue.data?.where)],
    ["text", String(issue.data?.text ?? "")],
    ["target", `#${issue.data?.fragment}`],
    ["found", "no element with this id after 2 s"],
  ],
});

const skipLink: Rule = {
  evidence,
  fix,
  headline,
  meta: {
    family: "structure",
    help: "a same-page link whose target is missing goes nowhere, so a skip link fails to skip the repeated blocks.",
    id: RULE_ID,
    label: "link target",
    level: "a",
    title: "same-page link has no target",
    wcag: "2.4.1",
  },
  scope: "live",
  value,
  watch,
};

export { skipLink };
