import { DOC } from "../core/doc";
import { textOf } from "../core/dom";
import { attrOf, closestOf, hasAttrOf, parentOf } from "../core/el";
import { WEB_PROTOCOLS } from "../core/keywords";
import { code, note } from "../core/sheet";
import { navigationOf } from "../live/action";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Pending = { el: Element; from: string; mark: string; to: string };

const RULE_ID = "cmd-click";

const LINKS = "a[href]";

const WINDOW_MS = 3000;

const LOOK_MS = [0, 300, 1500];

const RETURN_MS = 600;

const MAX_PAGES = 20;

const TEXT_LENGTH = 80;

const APPLE = /mac|iphone|ipad/iu;

const MODIFIERS = new Set(["Alt", "Control", "Meta", "Shift"]);

const isAnchor = (el: Element): el is HTMLAnchorElement =>
  el.localName === "a" && "protocol" in el;

const pathOf = (href: string): string | null => {
  try {
    const url = new URL(href);

    return WEB_PROTOCOLS.has(url.protocol)
      ? `${url.origin}${url.pathname}`
      : null;
  } catch {
    return null;
  }
};

const markOf = (link: Element, to: string): string => {
  const path: string[] = [];

  for (let node: Element | null = link; node; node = parentOf(node)) {
    path.push(node.localName);
  }

  return [to, path.join("<"), textOf(link, TEXT_LENGTH)].join(" ");
};

const opensHere = (link: HTMLAnchorElement): boolean => {
  const target = (attrOf(link, "target") ?? "").trim().toLowerCase();

  return (target === "" || target === "_self") && !hasAttrOf(link, "download");
};

const watch = (ctx: LiveContext): (() => void) => {
  const { doc, win } = ctx;
  const apple = APPLE.test(win.navigator.platform);
  const navigation = navigationOf(win);
  const timers = new Set<number>();
  const pages = new Map<string, Set<string>>();
  let pending: Pending | null = null;

  const here = (): string => pathOf(win.location.href) ?? "";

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

  const flag = (el: Element): void => {
    ctx.report(el, RULE_ID, {
      data: { key: apple ? "Cmd" : "Ctrl" },
      rule: RULE_ID,
      tier: "improve",
    });
  };

  const linksOf = (marks: ReadonlySet<string>): Element[] =>
    [...DOC.querySelectorAll(doc, LINKS)].filter((link) => {
      const to = isAnchor(link) ? pathOf(link.href) : null;

      return to !== null && !ctx.isOwn(link) && marks.has(markOf(link, to));
    });

  const revisit = (): void => {
    const marks = pages.get(here());

    if (marks !== undefined && marks.size > 0) {
      for (const link of linksOf(marks)) {
        flag(link);
      }
    }
  };

  const caught = (current: Pending): void => {
    const marks = pages.get(current.from) ?? new Set<string>();

    pending = null;
    marks.add(current.mark);
    pages.set(current.from, marks);

    if (pages.size > MAX_PAGES) {
      pages.delete(pages.keys().next().value ?? "");
    }

    if (current.el.isConnected) {
      flag(current.el);
    }
  };

  const look = (current: Pending): void => {
    if (pending === current && here() === current.to) {
      caught(current);
    }
  };

  const behaved = (current: Pending): void => {
    if (pending !== current) {
      return;
    }

    pending = null;

    if (pages.get(current.from)?.delete(current.mark) === true) {
      for (const link of new Set([
        current.el,
        ...linksOf(new Set([current.mark])),
      ])) {
        ctx.report(link, RULE_ID, null);
      }
    }
  };

  const onNavigate = ctx.guard((event: NavigateEvent): void => {
    if (
      pending !== null &&
      event.downloadRequest === null &&
      pathOf(event.destination.url) === pending.to
    ) {
      caught(pending);
    } else if (pages.size > 0) {
      later(revisit, RETURN_MS);
    }
  });

  const onReturn = ctx.guard((): void => {
    if (pages.size > 0) {
      later(revisit, RETURN_MS);
    }
  });

  const onInput = (event: Event): void => {
    if (!(event instanceof KeyboardEvent && MODIFIERS.has(event.key))) {
      pending = null;
    }
  };

  const onClick = ctx.guard((event: MouseEvent): void => {
    const [target] = event.composedPath();
    const link = target instanceof Element ? closestOf(target, LINKS) : null;

    if (
      !event.isTrusted ||
      event.button !== 0 ||
      !(apple ? event.metaKey : event.ctrlKey) ||
      link === null ||
      !isAnchor(link) ||
      ctx.isOwn(link) ||
      !opensHere(link)
    ) {
      return;
    }

    const from = here();
    const to = pathOf(link.href);

    if (to === null || to === from) {
      return;
    }

    const current: Pending = { el: link, from, mark: markOf(link, to), to };

    pending = current;

    if (navigation === null) {
      const again = look.bind(null, current);

      for (const ms of LOOK_MS) {
        later(again, ms);
      }
    }

    later(() => {
      behaved(current);
    }, WINDOW_MS);
  });

  navigation?.addEventListener("navigate", onNavigate);
  win.addEventListener("popstate", onReturn);
  win.addEventListener("pointerdown", onInput, true);
  win.addEventListener("keydown", onInput, true);
  win.addEventListener("click", onClick, true);

  return () => {
    navigation?.removeEventListener("navigate", onNavigate);
    win.removeEventListener("popstate", onReturn);
    win.removeEventListener("pointerdown", onInput, true);
    win.removeEventListener("keydown", onInput, true);
    win.removeEventListener("click", onClick, true);

    for (const timer of timers) {
      win.clearTimeout(timer);
    }

    timers.clear();
    pending = null;
  };
};

const keyOf = (issue: Issue): string => String(issue.data?.key ?? "Cmd");

const headline = (issue: Issue): string =>
  `${keyOf(issue)}-click opens it here, not in a new tab`;

const value = (): string => "no new tab";

const fix = (): Fix => ({
  code: "if (event.metaKey || event.ctrlKey) return;",
  text: "leave clicks with Cmd or Ctrl held to the browser, before preventDefault() and the router run",
});

const card = (): CardCopy => ({
  line: "Left to the browser, it opens a tab",
  sheet: [
    code("+", "if (event.metaKey || event.ctrlKey)"),
    code("+", "  return;"),
    note("before preventDefault()"),
  ],
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["click", `with ${keyOf(issue)} held`],
    ["result", "this tab went to the link"],
  ],
});

const cmdClick: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    family: "improve-links",
    help: "cmd-click and ctrl-click should open a link in a new tab, but the page's own handler opens it in this one.",
    id: RULE_ID,
    input: true,
    label: "new tab click",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "link ignores cmd-click",
    wcag: "",
  },
  scope: "live",
  value,
  watch,
};

export { cmdClick, WINDOW_MS };
