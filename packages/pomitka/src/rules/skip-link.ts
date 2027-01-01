import { DOC } from "../core/doc";
import { textOf, describe, isRendered } from "../core/dom";
import { attrOf, closestOf, hasAttrOf, isDocumentNode } from "../core/el";
import { hasPrefix } from "../core/native";
import { createSlicer } from "../core/schedule";
import { code, note } from "../core/sheet";
import { WIN } from "../core/win";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type State = {
  done: boolean;
  fragment: string;
  prefixed: boolean;
  reported: boolean;
  since: number;
};

const RULE_ID = "skip-link-target";

const MUTATION_MS = 250;

const FIRST_TICK_MS = 500;

const LATE_MS = 2000;

const SETTLE_MS = 300;

const HOLD_MS = FIRST_TICK_MS + LATE_MS;

const TOP_SLOP = 8;

const USER_CONTENT = "user-content-";

const MAPPING_HOSTS = new Set([
  "github.com",
  "gist.github.com",
  "npmjs.com",
  "www.npmjs.com",
]);

const PREFIXED_REASON =
  "only an id with the user-content- prefix exists, which works only if a page script maps the link to it";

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

const WATCHED_ATTRS = [
  "href",
  "id",
  "name",
  "role",
  "class",
  "style",
  "hidden",
  "open",
  "data-pomitka-ignore",
  ...SCRIPTED_ATTRS,
];

const PLACEHOLDER = /^(?:none$|top$|elementor-action(?::|%3a))/iu;

const fragmentOf = (link: Element): string | null => {
  const raw = attrOf(link, "href")?.trim() ?? "";

  if (!hasPrefix(raw, "#")) {
    return null;
  }

  const fragment = raw.slice(1);

  if (
    fragment === "" ||
    hasPrefix(fragment, "/") ||
    hasPrefix(fragment, "!") ||
    PLACEHOLDER.test(fragment)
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
  SCRIPTED_ROLES.has(attrOf(link, "role")?.trim().toLowerCase() ?? "") ||
  SCRIPTED_ATTRS.some((attr) => hasAttrOf(link, attr));

const isHashLink = (node: Element): boolean =>
  node.localName === "a" && hasPrefix(attrOf(node, "href") ?? "", "#");

const namesIn = (
  names: Map<Node, Set<string>>,
  scope: Document | ShadowRoot
): Set<string> => {
  let known = names.get(scope);

  if (!known) {
    known = new Set();

    for (const anchor of scope.querySelectorAll("a[name]")) {
      known.add(attrOf(anchor, "name") ?? "");
    }

    names.set(scope, known);
  }

  return known;
};

const ROUTES = 3;

const routesIn = (
  links: Iterable<Element>,
  reaches: (link: Element, fragment: string) => boolean
): boolean => {
  const routes = new Set<string>();

  for (const link of links) {
    const fragment = fragmentOf(link);

    if (fragment?.includes("/") === true) {
      if (reaches(link, fragment)) {
        return false;
      }

      routes.add(fragment);
    }
  }

  return routes.size >= ROUTES;
};

const watch = (ctx: LiveContext): (() => void) => {
  const states = new Map<Element, State>();
  const handled = new Set<Element>();
  const links = new Set<Element>();
  const slicer = createSlicer();
  const run = {
    again: false,
    collected: false,
    running: false,
    stopped: false,
  };
  const timers = { late: 0, tick: 0 };
  const loadedAt = {
    at:
      DOC.readyState(ctx.doc) === "complete"
        ? performance.now()
        : Number.POSITIVE_INFINITY,
  };
  const hold: {
    end: number;
    release: (() => void) | undefined;
    timer: number;
  } = { end: 0, release: undefined, timer: 0 };
  const heldFor = new Set<string>();
  const waiting = new Set<Element>();
  const seenAt = new WeakMap<Element, number>();

  const release = (): void => {
    ctx.win.clearTimeout(hold.timer);
    hold.timer = 0;
    hold.end = 0;
    waiting.clear();
    hold.release?.();
    hold.release = undefined;
  };

  const collectAll = async (): Promise<void> => {
    const anchors = ctx.doc.getElementsByTagName("a");

    slicer.restart();

    for (const anchor of anchors) {
      if (isHashLink(anchor)) {
        links.add(anchor);
      }

      if (slicer.due()) {
        await slicer.pause();

        if (run.stopped) {
          return;
        }
      }
    }

    run.collected = true;
  };

  const exists = (
    link: Element,
    fragment: string,
    names: Map<Node, Set<string>>
  ): boolean => {
    const root = link.getRootNode();
    const scope =
      isDocumentNode(root) || root instanceof ShadowRoot ? root : ctx.doc;

    const found = (id: string): boolean =>
      ctx.byId(link, id) !== null || namesIn(names, scope).has(id);

    if (found(fragment)) {
      return true;
    }

    const decoded = decode(fragment);

    return decoded !== fragment && found(decoded);
  };

  const prefixedOf = (link: Element, fragment: string): Element | null =>
    ctx.byId(link, `${USER_CONTENT}${decode(fragment)}`);

  const mapping = {
    proven: MAPPING_HOSTS.has(ctx.win.location.hostname),
  };

  const answered = (link: Element): boolean =>
    [...handled].some(
      (known) =>
        known.isConnected &&
        attrOf(known, "href") === attrOf(link, "href") &&
        known.getRootNode() === link.getRootNode()
    );

  const awaits = (link: Element, names: Map<Node, Set<string>>): boolean => {
    const fragment = fragmentOf(link);

    return (
      fragment !== null &&
      !exists(link, fragment, names) &&
      !(mapping.proven && prefixedOf(link, fragment) !== null) &&
      !ctx.isOwn(link) &&
      ctx.audits?.(link) !== false &&
      !answered(link) &&
      !scripted(link)
    );
  };

  const track = (link: Element, names: Map<Node, Set<string>>): void => {
    links.add(link);

    if (run.stopped || !awaits(link, names)) {
      return;
    }

    const now = performance.now();
    const href = attrOf(link, "href") ?? "";

    if (!seenAt.has(link)) {
      seenAt.set(link, now);
    }

    if (heldFor.has(href)) {
      return;
    }

    heldFor.add(href);
    waiting.add(link);
    hold.release ??= ctx.hold?.();

    if (hold.end < now + HOLD_MS) {
      hold.end = now + HOLD_MS;
      ctx.win.clearTimeout(hold.timer);
      hold.timer = ctx.win.setTimeout(ctx.guard(release), HOLD_MS);
    }
  };

  const collect = (node: Node, names: Map<Node, Set<string>>): void => {
    if (!(node instanceof Element)) {
      return;
    }

    if (isHashLink(node)) {
      track(node, names);
    }

    if (node.firstElementChild) {
      for (const link of node.querySelectorAll('a[href^="#"]')) {
        track(link, names);
      }
    }
  };

  const clear = (link: Element, state: State): void => {
    if (state.reported) {
      ctx.report(link, RULE_ID, null);
    }

    states.delete(link);
  };

  const keep = (
    link: Element,
    fragment: string,
    prefixed: boolean,
    now: number
  ): void => {
    const known = states.get(link);

    if (known?.fragment === fragment && known.prefixed === prefixed) {
      return;
    }

    if (known !== undefined) {
      clear(link, known);
    }

    states.set(link, {
      done: false,
      fragment,
      prefixed,
      reported: false,
      since: known?.since ?? seenAt.get(link) ?? now,
    });
  };

  const visit = (
    link: Element,
    now: number,
    seen: Set<Element>,
    names: Map<Node, Set<string>>,
    routed: boolean
  ): void => {
    if (!link.isConnected || !isHashLink(link)) {
      links.delete(link);

      return;
    }

    const fragment = fragmentOf(link);

    const prefixed = fragment === null ? null : prefixedOf(link, fragment);

    if (
      fragment === null ||
      (routed && fragment.includes("/")) ||
      exists(link, fragment, names) ||
      (prefixed !== null && mapping.proven) ||
      ctx.isOwn(link) ||
      ctx.audits?.(link) === false ||
      answered(link) ||
      scripted(link) ||
      !isRendered(link)
    ) {
      return;
    }

    seen.add(link);

    keep(link, fragment, prefixed !== null, now);
  };

  const report = (link: Element, { fragment, prefixed }: State): void => {
    ctx.report(link, RULE_ID, {
      data: {
        fragment: decode(fragment),
        text: textOf(link),
        where: describe(link),
      },
      reason: prefixed ? PREFIXED_REASON : "no element on the page has this id",
      rule: RULE_ID,
      tier: "review",
    });
  };

  const ask = (now: number): void => {
    const asked = new Map<Node, Set<string>>();

    const asksFirst = (link: Element, { fragment }: State): boolean => {
      const root = link.getRootNode();
      const known = asked.get(root) ?? new Set<string>();
      const first = !known.has(fragment);

      asked.set(root, known.add(fragment));

      return first;
    };

    for (const [link, state] of states) {
      if (state.reported) {
        asksFirst(link, state);
      }
    }

    for (const [link, state] of states) {
      if (now - state.since >= LATE_MS && now - loadedAt.at >= LATE_MS) {
        state.done = true;

        if (!state.reported && asksFirst(link, state)) {
          state.reported = true;
          report(link, state);
        }
      }
    }
  };

  const later = ctx.guard((now: number): void => {
    let wait = Number.POSITIVE_INFINITY;

    for (const state of states.values()) {
      if (!state.done) {
        wait = Math.min(
          wait,
          Math.max(state.since, loadedAt.at) + LATE_MS - now
        );
      }
    }

    if (Number.isFinite(wait)) {
      ctx.win.clearTimeout(timers.late);

      timers.late = ctx.win.setTimeout(
        () => {
          request(0);
        },
        Math.max(0, wait) + 1
      );
    }
  });

  const tick = async (): Promise<void> => {
    if (!run.collected) {
      await collectAll();
    }

    for (const link of handled) {
      if (!link.isConnected) {
        handled.delete(link);
      }
    }

    const now = performance.now();
    const seen = new Set<Element>();
    const visited = new Set<Element>();
    const names = new Map<Node, Set<string>>();
    const routed = routesIn(links, (link, fragment) =>
      exists(link, fragment, names)
    );

    slicer.restart();

    for (const link of links) {
      visited.add(link);
      visit(link, now, seen, names, routed);

      if (slicer.due()) {
        await slicer.pause();
        names.clear();

        if (run.stopped) {
          return;
        }
      }
    }

    for (const [link, state] of states) {
      if (!seen.has(link)) {
        clear(link, state);
      }
    }

    ask(now);
    later(now);

    for (const link of waiting) {
      if (visited.has(link) && states.get(link)?.done !== false) {
        waiting.delete(link);
      }
    }

    if (waiting.size === 0) {
      release();
    }
  };

  const fire = ctx.guard(async (): Promise<void> => {
    timers.tick = 0;

    if (run.running) {
      run.again = true;

      return;
    }

    run.running = true;

    try {
      await tick();
    } finally {
      run.running = false;
    }

    if (run.again && !run.stopped) {
      run.again = false;
      request(MUTATION_MS);
    }
  });

  const request = (delay: number): void => {
    if (run.stopped || timers.tick !== 0) {
      return;
    }

    timers.tick = ctx.win.setTimeout(fire, delay);
  };

  const observer = new MutationObserver(
    ctx.guard((records) => {
      const names = new Map<Node, Set<string>>();

      for (const record of records) {
        if (record.type === "childList") {
          for (const node of record.addedNodes) {
            collect(node, names);
          }
        } else if (
          record.attributeName === "href" &&
          record.target instanceof Element &&
          isHashLink(record.target)
        ) {
          track(record.target, names);
        }
      }

      request(MUTATION_MS);
    })
  );

  const onClick = ctx.guard((event: Event): void => {
    const link =
      event.target instanceof Element ? closestOf(event.target, "a") : null;

    if (link === null) {
      return;
    }

    ctx.win.setTimeout(
      ctx.guard(() => {
        if (event.defaultPrevented && isHashLink(link)) {
          handled.add(link);
          request(0);
        }
      }),
      0
    );

    const fragment = isHashLink(link) ? fragmentOf(link) : null;
    const target = fragment === null ? null : prefixedOf(link, fragment);

    if (target === null || mapping.proven) {
      return;
    }

    const from = WIN.scrollY;

    ctx.win.setTimeout(
      ctx.guard(() => {
        const { top } = target.getBoundingClientRect();

        if (
          Math.abs(WIN.scrollY - from) > 1 &&
          top >= -TOP_SLOP &&
          top < WIN.innerHeight / 2
        ) {
          mapping.proven = true;
          request(0);
        }
      }),
      SETTLE_MS
    );
  });

  const onChange = ctx.guard((): void => {
    request(0);
  });

  const onLoad = ctx.guard((): void => {
    loadedAt.at = performance.now();
    request(0);
  });

  observer.observe(ctx.doc, {
    attributeFilter: WATCHED_ATTRS,
    attributes: true,
    childList: true,
    subtree: true,
  });

  ctx.win.addEventListener("load", onLoad, { once: true });
  ctx.win.addEventListener("hashchange", onChange);
  DOC.addEventListener(ctx.doc, "click", onClick, { capture: true });

  const names = new Map<Node, Set<string>>();

  for (const link of DOC.querySelectorAll(ctx.doc, 'a[href^="#"]')) {
    track(link, names);
  }

  request(FIRST_TICK_MS);

  return () => {
    run.stopped = true;
    release();
    observer.disconnect();
    ctx.win.clearTimeout(timers.tick);
    ctx.win.clearTimeout(timers.late);
    ctx.win.removeEventListener("load", onLoad);
    ctx.win.removeEventListener("hashchange", onChange);
    DOC.removeEventListener(ctx.doc, "click", onClick, { capture: true });
    states.clear();
    links.clear();
  };
};

const headline = (): string => "points to an id that isn't on the page";

const SKIP_TEXT = /\bskip\b|\bjump to\b|main content/iu;

const MAIN_IDS = /^(?:main|content|main-?content|main_content)$/iu;

const isSkip = (issue: Issue): boolean =>
  MAIN_IDS.test(String(issue.data?.fragment)) ||
  SKIP_TEXT.test(String(issue.data?.text ?? ""));

const targetOf = (issue: Issue): string =>
  isSkip(issue)
    ? `<main id="${issue.data?.fragment}">`
    : `id="${issue.data?.fragment}"`;

const isPrefixed = (issue: Issue): boolean => issue.reason === PREFIXED_REASON;

const prefixedHref = (issue: Issue): string =>
  `href="#${USER_CONTENT}${issue.data?.fragment}"`;

const card = (issue: Issue): CardCopy =>
  isPrefixed(issue)
    ? {
        line: `Only id="${USER_CONTENT}${issue.data?.fragment}" exists`,
        sheet: [
          code("+", prefixedHref(issue)),
          note("or map the hash to that id with a script"),
        ],
      }
    : plainCard(issue);

const plainCard = (issue: Issue): CardCopy => ({
  line: "None found 2 s after load",
  sheet: [
    code("+", targetOf(issue)),
    note(
      isSkip(issue)
        ? "or point it at an existing id"
        : "on the section it should jump to"
    ),
  ],
});

const value = (): string => "missing target";

const fix = (issue: Issue): Fix =>
  isPrefixed(issue)
    ? {
        code: prefixedHref(issue),
        text: "point the link at the prefixed id, or map the hash to it with a script",
      }
    : plainFix(issue);

const plainFix = (issue: Issue): Fix => ({
  code: targetOf(issue),
  text: isSkip(issue)
    ? "give the main content this id, or point the link at an id that exists"
    : "give the section the link should jump to this id, or point the link at an id that exists",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["link", String(issue.data?.where)],
    ["text", String(issue.data?.text ?? "")],
    ["target", `#${issue.data?.fragment}`],
    [
      "found",
      isPrefixed(issue)
        ? `only id="${USER_CONTENT}${issue.data?.fragment}"`
        : "no element with this id after 2 s",
    ],
  ],
});

const skipLink: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Link target?",
    family: "structure",
    help: "a same-page link whose target is missing goes nowhere, so a skip link fails to skip the repeated blocks.",
    id: RULE_ID,
    label: "link target",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "same-page link has no target",
    wcag: "2.4.1",
  },
  scope: "live",
  value,
  watch,
};

export { FIRST_TICK_MS, LATE_MS, skipLink };
