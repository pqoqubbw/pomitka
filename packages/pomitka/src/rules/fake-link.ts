import { describe, isDisabled, styleOf } from "../core/dom";
import { attrOf, closestOf, matchesOf, parentOf } from "../core/el";
import { navigationOf } from "../live/action";
import { GENERIC_ROLES, roleOf } from "../live/effect";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Pending = {
  control: Element;
  at: number;
  href: string;
  length: number;
};

const RULE_ID = "fake-link";

const WINDOW_MS = 150;

const SETTLE_MS = 1000;

const RECHECK_MS = 250;

const START_SLACK_MS = 100;

const GIVE_UP_MS = 4000;

const KEEP_MS = 5000;

const LINKS = "a[href], area[href]";

const SKIP =
  'select, textarea, label, summary, video, audio, iframe, [contenteditable]:not([contenteditable="false" i]), [role~="application"]';

const SUBMITS = new Set(["submit", "image"]);

const BUTTON_INPUTS = new Set(["button", "reset"]);

const ROLED = "[role]";

const buttonOf = (el: Element): Element | null => {
  if (el.localName === "button") {
    const type = (attrOf(el, "type") ?? "submit").toLowerCase();
    const submits = type !== "button" && type !== "reset";

    return submits && el instanceof HTMLButtonElement && el.form !== null
      ? null
      : el;
  }

  const type = (attrOf(el, "type") ?? "text").toLowerCase();

  if (SUBMITS.has(type)) {
    return el instanceof HTMLInputElement && el.form !== null ? null : el;
  }

  return BUTTON_INPUTS.has(type) ? el : null;
};

const pointerOrigin = (target: Element): Element | null => {
  let origin: Element | null = null;

  for (let node: Element | null = target; node; node = parentOf(node)) {
    if (styleOf(node).cursor !== "pointer") {
      break;
    }

    origin = node;
  }

  return origin;
};

const nativeOrRoled = (target: Element): Element | null | undefined => {
  for (let node: Element | null = target; node; node = parentOf(node)) {
    if (matchesOf(node, LINKS) || matchesOf(node, SKIP)) {
      return null;
    }

    if (matchesOf(node, ROLED)) {
      const role = roleOf(node);

      if (role === "button") {
        return node.localName === "button" || node.localName === "input"
          ? buttonOf(node)
          : node;
      }

      if (!GENERIC_ROLES.has(role)) {
        return null;
      }
    }

    if (node.localName === "button" || node.localName === "input") {
      return buttonOf(node);
    }
  }

  return undefined;
};

const controlOf = (target: Element): Element | null => {
  const found = nativeOrRoled(target);

  if (found === null) {
    return null;
  }

  const control = found ?? pointerOrigin(target);

  if (
    !control ||
    control.localName === "body" ||
    control.localName === "html" ||
    isDisabled(control) ||
    attrOf(control, "aria-pressed") !== null ||
    attrOf(control, "aria-expanded") !== null ||
    control.querySelector(LINKS) !== null ||
    closestOf(control, LINKS) !== null
  ) {
    return null;
  }

  return found === undefined && !GENERIC_ROLES.has(roleOf(control))
    ? null
    : control;
};

const pathOf = (href: string, base: string): string | null => {
  try {
    const url = new URL(href, base);

    return `${url.origin}${url.pathname}`;
  } catch {
    return null;
  }
};

const between = (start: number, from: number, to: number): boolean =>
  start >= from && start <= to;

const observe = (
  note: (list: PerformanceObserverEntryList) => void
): PerformanceObserver | null => {
  try {
    const observer = new PerformanceObserver(note);

    observer.observe({ buffered: true, type: "resource" });

    return observer;
  } catch {
    return null;
  }
};

const watch = (ctx: LiveContext): (() => void) => {
  const { win } = ctx;
  let pending: Pending | null = null;
  let stopped = false;
  let starts: number[] = [];
  const timers = new Set<number>();

  const remember = (entries: readonly PerformanceEntry[]): void => {
    const now = performance.now();

    starts = [
      ...starts.filter((start) => now - start <= KEEP_MS),
      ...entries
        .map((entry) => entry.startTime)
        .filter((start) => now - start <= KEEP_MS),
    ];
  };

  const observer = observe(
    ctx.guard((list: PerformanceObserverEntryList): void => {
      remember(list.getEntries());
    })
  );

  const requested = (from: number, navigated: number): boolean => {
    const to = navigated + START_SLACK_MS;

    remember(observer?.takeRecords() ?? []);

    return (
      starts.some((start) => between(start, from, to)) ||
      performance
        .getEntriesByType("resource")
        .some((entry) => between(entry.startTime, from, to))
    );
  };

  const leads = (current: Pending, href: string): boolean =>
    performance.now() - current.at <= WINDOW_MS &&
    current.control.isConnected &&
    pathOf(href, current.href) !== pathOf(current.href, current.href);

  const later = (run: () => void, ms: number): void => {
    const timer = win.setTimeout(
      ctx.guard((): void => {
        timers.delete(timer);
        run();
      }),
      ms
    );

    timers.add(timer);
  };

  const report = (current: Pending, navigated: number): void => {
    if (
      stopped ||
      !current.control.isConnected ||
      requested(current.at, navigated)
    ) {
      return;
    }

    if (performance.now() - current.at < GIVE_UP_MS) {
      later(() => {
        report(current, navigated);
      }, RECHECK_MS);

      return;
    }

    ctx.report(current.control, RULE_ID, {
      data: { element: describe(current.control) },
      rule: RULE_ID,
      tier: "improve",
    });
  };

  const flag = (current: Pending): void => {
    pending = null;

    if (observer === null) {
      return;
    }

    const navigated = performance.now();

    later(() => {
      report(current, navigated);
    }, SETTLE_MS);
  };

  const onNavigate = ctx.guard((event: NavigateEvent): void => {
    const current = pending;

    if (
      current !== null &&
      event.navigationType === "push" &&
      !event.hashChange &&
      event.formData === null &&
      event.downloadRequest === null &&
      leads(current, event.destination.url)
    ) {
      flag(current);
    }
  });

  const navigation = navigationOf(win);

  const late = ctx.guard((): void => {
    const current = pending;

    if (
      current !== null &&
      win.history.length > current.length &&
      leads(current, win.location.href)
    ) {
      flag(current);
    }
  });

  const onClick = ctx.guard((event: MouseEvent): void => {
    pending = null;

    const [target] = event.composedPath();

    if (
      !event.isTrusted ||
      event.button !== 0 ||
      !(target instanceof Element) ||
      ctx.isOwn(target)
    ) {
      return;
    }

    const control = controlOf(target);

    if (control === null || ctx.isOwn(control)) {
      return;
    }

    pending = {
      at: performance.now(),
      control,
      href: win.location.href,
      length: win.history.length,
    };

    if (navigation === null) {
      win.setTimeout(late, 0);
    }
  });

  const onAfter = ctx.guard((event: MouseEvent): void => {
    if (event.isTrusted && navigation === null && pending !== null) {
      late();
    }
  });

  navigation?.addEventListener("navigate", onNavigate);
  win.addEventListener("click", onClick, true);
  win.addEventListener("click", onAfter);

  return () => {
    stopped = true;
    navigation?.removeEventListener("navigate", onNavigate);
    win.removeEventListener("click", onClick, true);
    win.removeEventListener("click", onAfter);
    observer?.disconnect();

    for (const timer of timers) {
      win.clearTimeout(timer);
    }

    timers.clear();
    pending = null;
  };
};

const value = (): string => "acts as link";

const fix = (): Fix => ({
  code: '<a href="…">',
  text: "use a link with a real href, so Cmd-click, middle-click and copy link work",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["element", String(issue.data?.element)],
    ["click", "opened another page"],
  ],
});

const openingTag = (el: Element): string => {
  const attrs = ["type", "role"].flatMap((name) => {
    const found = attrOf(el, name);

    return found === null ? [] : [` ${name}="${found}"`];
  });

  return `<${el.localName}${attrs.join("")}>`;
};

const headline = (): string => "opens a page but isn't a link";

const card = (issue: Issue): CardCopy => ({
  line: "Made a link, so new tabs work",
  sheet: [
    { kind: "code", sign: "-", text: openingTag(issue.el) },
    { kind: "code", sign: "+", text: '<a href="…">' },
  ],
});

const fakeLink: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    family: "improve-links",
    help: "a click here opens another page, but cmd-click and middle-click don't work on a button.",
    id: RULE_ID,
    input: true,
    label: "fake link",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "button acts as a link",
    wcag: "",
  },
  scope: "live",
  value,
  watch,
};

export { fakeLink };
