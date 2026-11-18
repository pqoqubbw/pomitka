import { accessibleName } from "../core/accname";
import { isRendered, textOf } from "../core/dom";
import { dropEpoch, holdEpoch, releaseEpoch } from "../core/epoch";
import { createSlicer } from "../core/schedule";
import type {
  Change,
  Finding,
  Issue,
  Level,
  LiveContext,
  Rule,
  RuleContext,
  RuleResult,
  Stats,
  Target,
} from "../types";

type EngineOptions = {
  root: Element;
  rules: readonly Rule[];
  target: Target;
  ignore: string[];
  isOwn: (el: Element) => boolean;
  follow?: boolean;
  shadowRootOf?: (el: Element) => ShadowRoot | null;
  onCheck?: () => void;
  onError?: (message: string, error: unknown, rule?: string) => void;
};

type Engine = {
  issues: Map<string, Issue>;
  timeline: Change[];
  stats: Stats;
  ruleOf: (id: string) => Rule | undefined;
  start: () => void;
  stop: () => void;
  rescan: () => void;
  setTarget: (target: Target) => void;
  subscribe: (listener: Listener) => () => void;
  idle: () => boolean;
  unchecked: () => number;
  root: () => Element;
};

type Listener = (changed: boolean) => void;

type Trigger = { verb: string; el: Element | null; priority: number };

type Confirmation = { el: Element; key: string; rule: Rule };

type Removal = { parent: Node; next: Node | null; stamp: number };

type Scope = Element | ShadowRoot;

const QUIET_MS = 150;
const MAX_WAIT_MS = 1000;
const ANIMATION_POLL_MS = 50;
const HOVER_AFTER_SCROLL_MS = 200;
const RESIZE_MS = 200;
const PAGE_RETRIES = 2;
const CONFIRM_WEIGHT = 32;
const TIMELINE_CAP = 120;
const TRIGGER_TEXT = 24;
const FIRST_PRIORITY = 5;
const VISIBLE_SHARE = 0.5;
const VISIBLE_STEPS = [0, 0.01, 0.05, 0.1, 0.25, 0.5, 0.75, 1];

const SUBTREE_ATTRS = new Set([
  "class",
  "style",
  "hidden",
  "inert",
  "open",
  "aria-hidden",
  "dir",
  "lang",
]);

const EMBEDS: ReadonlySet<string> = new Set(["iframe", "object"]);

const SKIP = new Set([
  "script",
  "style",
  "noscript",
  "template",
  "head",
  "meta",
  "link",
  "title",
  "br",
  "wbr",
]);

const PRIORITY: Record<string, number> = {
  click: 4,
  focus: 2,
  hover: 1,
  key: 3,
};

const LEVELS: Record<Level, number> = { a: 1, aa: 2, aaa: 3 };

const NAME_OWNERS =
  'button, a[href], summary, label, [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"], [role="checkbox"], [role="radio"], [role="switch"], [role="treeitem"]';

const HOVERABLE =
  'a[href], button, label, summary, input, select, textarea, [tabindex], [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="option"], [role="checkbox"], [role="radio"], [role="switch"]';

const CONTROL =
  'button, a[href], [role="button"], [role="menuitem"], label, input, select';

const EDITABLE = /^(?:input|textarea|select)$/u;

const EMPTY_TRIGGER: Trigger = { el: null, priority: 0, verb: "" };

const REF_ATTRS = ["aria-labelledby", "aria-describedby", "for"] as const;

const CV_EVENT = "contentvisibilityautostatechange";

const SKIPPED_OPTIONS = {
  checkVisibilityCSS: true,
  visibilityProperty: true,
} as CheckVisibilityOptions;

const CHANGED_REASON = "the page changed while it was measured";

const wait = async (ms: number): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

const toList = (result: RuleResult): Finding[] => {
  if (!result) {
    return [];
  }

  return Array.isArray(result) ? result : [result];
};

const clones = new WeakSet<Element>();

const snapshot = (issue: Issue): Issue => {
  if (issue.el.isConnected || clones.has(issue.el)) {
    return issue;
  }

  const clone = issue.el.cloneNode(false);

  if (!(clone instanceof Element)) {
    return issue;
  }

  clones.add(clone);

  return { ...issue, el: clone };
};

const describeTrigger = ({ el, verb }: Trigger): string => {
  if (!verb) {
    return "dom change";
  }

  if (!el) {
    return verb;
  }

  const control = el.closest(CONTROL) ?? el;
  const name = accessibleName(control).name || textOf(control, TRIGGER_TEXT);
  const short =
    name.length > TRIGGER_TEXT ? `${name.slice(0, TRIGGER_TEXT - 1)}…` : name;

  return `${verb} ${short ? `“${short}”` : `<${control.localName}>`}`;
};

const isAnimating = (): boolean =>
  document.getAnimations().some((animation) => {
    if (
      animation.playState !== "running" ||
      animation.timeline !== document.timeline
    ) {
      return false;
    }

    return (
      animation.effect?.getComputedTiming().iterations !==
      Number.POSITIVE_INFINITY
    );
  });

const isEditable = (el: Element): boolean =>
  (el instanceof HTMLElement && el.isContentEditable) ||
  EDITABLE.test(el.localName);

const hasFlag = (value: number, flag: number): boolean =>
  Math.floor(value / flag) % 2 === 1;

const memoIn =
  (store: Map<string, unknown>) =>
  <T>(key: string, create: () => T): T => {
    if (store.has(key)) {
      return store.get(key) as T;
    }

    const value = create();

    store.set(key, value);

    return value;
  };

const precedes = (a: Issue, b: Issue): boolean => {
  const html = document.documentElement;

  if (a.el === b.el) {
    return a.key < b.key;
  }

  if (a.el === html) {
    return true;
  }

  if (b.el === html) {
    return false;
  }

  return hasFlag(
    a.el.compareDocumentPosition(b.el),
    Node.DOCUMENT_POSITION_FOLLOWING
  );
};

const mergeSorted = (left: Issue[], right: Issue[]): Issue[] => {
  const out: Issue[] = [];
  let i = 0;
  let j = 0;

  while (i < left.length && j < right.length) {
    const a = left[i];
    const b = right[j];

    if (a && b && precedes(b, a)) {
      out.push(b);
      j += 1;
    } else if (a) {
      out.push(a);
      i += 1;
    }
  }

  return [...out, ...left.slice(i), ...right.slice(j)];
};

const sortByVisit = (
  draft: Map<string, Issue>,
  order: Map<Element, number>
): Issue[] => {
  const html = document.documentElement;
  const rank = (issue: Issue): number =>
    issue.el === html ? -1 : (order.get(issue.el) ?? Number.MAX_SAFE_INTEGER);

  return [...draft.values()].toSorted(
    (a, b) => rank(a) - rank(b) || (a.key < b.key ? -1 : 1)
  );
};

const isShown = (entry: IntersectionObserverEntry): boolean => {
  if (!entry.isIntersecting) {
    return false;
  }

  const view = entry.rootBounds?.height ?? 0;
  const cover = view > 0 ? entry.intersectionRect.height / view : 0;

  return entry.intersectionRatio >= VISIBLE_SHARE || cover >= VISIBLE_SHARE;
};

const byIdIn = (el: Element, id: string): Element | null => {
  const scope = el.getRootNode();

  if (!(scope instanceof Document || scope instanceof ShadowRoot)) {
    return null;
  }

  return document.compatMode === "BackCompat"
    ? scope.querySelector(`#${CSS.escape(id)}`)
    : scope.getElementById(id);
};

const SHADOW_REASON =
  "inside a shadow root, where this check can't be sure; check it by hand";

const HOST_CHECK_MS = 1000;

const OBSERVED = {
  attributeOldValue: true,
  attributes: true,
  characterData: true,
  childList: true,
  subtree: true,
} as const;

const inShadow = (el: Element): boolean =>
  el.getRootNode() instanceof ShadowRoot;

const composedContains = (scope: Element, el: Element): boolean => {
  for (let node: Node | null = el; node;) {
    if (node === scope) {
      return true;
    }

    const parent: Node | null = node.parentNode;

    node = parent instanceof ShadowRoot ? parent.host : parent;
  }

  return false;
};

const elementOfNode = (node: Node): Element | null => {
  if (node instanceof Element) {
    return node;
  }

  return node instanceof ShadowRoot ? node.host : node.parentElement;
};

const following = (node: Element, scope: Scope): Element | null => {
  for (
    let up: Element | null = node;
    up && up !== scope;
    up = up.parentElement
  ) {
    const next = up.nextElementSibling;

    if (next) {
      return next;
    }
  }

  return null;
};

const firstElement = (node: Node | null): Element | null => {
  let at = node;

  while (at && !(at instanceof Element)) {
    at = at.nextSibling;
  }

  return at;
};

const isSkipped = (el: Element): boolean =>
  el.isConnected && el.checkVisibility(SKIPPED_OPTIONS);

const hostOf = (scope: Scope): Element =>
  scope instanceof ShadowRoot ? scope.host : scope;

const tokensOf = (el: Element, name: string): string[] =>
  (el.getAttribute(name) ?? "").trim().split(/\s+/u);

const shadowSafe = (rule: Rule, el: Element, finding: Finding): Finding =>
  finding.tier === "certain" && rule.meta.shadow !== true && inShadow(el)
    ? { ...finding, reason: SHADOW_REASON, tier: "review" }
    : finding;

const createEngine = (options: EngineOptions): Engine => {
  const { ignore, isOwn } = options;
  let { root } = options;
  const doc = root.ownerDocument;
  const whole = (): boolean =>
    root === doc.body || root === doc.documentElement;
  const win = doc.defaultView ?? window;

  const fail = (message: string, error: unknown, rule?: string): void => {
    if (options.onError) {
      options.onError(message, error, rule);
    } else {
      console.error(message, error);
    }
  };

  const listeners = new Set<Listener>();
  const catalog = new Map(options.rules.map((rule) => [rule.meta.id, rule]));
  const ids = new WeakMap<Element, number>();
  const watchedShadows = new WeakSet<ShadowRoot>();
  const bareHosts = new Set<Element>();
  let hostTimer = 0;
  const issues = new Map<string, Issue>();
  const timeline: Change[] = [];
  const stats: Stats = { checked: 0, checking: false, ms: 0, passes: 0 };
  const dirty = new Set<Element>();
  const shallow = new Set<Element>();
  const pending = new Set<Element>();
  const touchedIds = new Set<string>();
  const passthrough = new Set<Element>();
  const broken = new Set<string>();
  const refs = new Map<string, Set<Element>>();
  const removedAt = new WeakMap<Node, Removal>();
  const cvContainers = new WeakSet<Element>();
  const slicer = createSlicer();
  const cvEvents = `on${CV_EVENT}` in HTMLElement.prototype;
  const passMemo = new Map<string, unknown>();
  const sliceMemo = new Map<string, unknown>();
  const ignoreSelector = ignore.join(", ");
  let { target } = options;
  let nextId = 1;
  let full = true;
  let documentDirty = true;
  let geometry = true;
  let running = false;
  let stopped = false;
  let lastSignal = 0;
  let lastScroll = 0;
  let scrollEndTimer = 0;
  let firstSignal = 0;
  let timer = 0;
  let resizeTimer = 0;
  let watchFrame = 0;
  let changeId = 1;
  let mutations = 0;
  let removals = 0;
  let pageAborts = 0;
  let trigger: Trigger = {
    el: null,
    priority: FIRST_PRIORITY,
    verb: "first pass",
  };

  const ctx: RuleContext = {
    byId: (el, id) => byIdIn(el, id),
    doc,
    isOwn: (el) => isOwn(el),
    pass: memoIn(passMemo),
    passthrough,
    shadowRootOf: (el) => shadowOf(el),
    slice: memoIn(sliceMemo),
    get target() {
      return target;
    },
    win,
  };

  const liveUpdates = new Map<
    string,
    { el: Element; finding: Finding | null }
  >();
  const liveStops = new Map<string, () => void>();

  const report = (el: Element, rule: string, finding: Finding | null): void => {
    if (
      stopped ||
      ignored(el) ||
      !(el === doc.documentElement ? whole() : composedContains(root, el))
    ) {
      return;
    }

    const owner = catalog.get(rule);

    liveUpdates.set(keyOf(el, finding ?? { rule, tier: "review" }), {
      el,
      finding: finding && owner ? shadowSafe(owner, el, finding) : finding,
    });

    setTrigger("", "focus check");
    schedule();
  };

  const liveCtx: LiveContext = Object.assign(
    Object.create(ctx) as RuleContext,
    { report }
  );

  const applyLive = (draft: Map<string, Issue>): void => {
    for (const [key, { el, finding }] of liveUpdates) {
      if (finding && el.isConnected) {
        draft.set(key, {
          ...finding,
          el,
          first: issues.get(key)?.first ?? Date.now(),
          key,
        });
      } else {
        draft.delete(key);
      }
    }

    liveUpdates.clear();
  };

  const active = (scope: Rule["scope"]): Rule[] =>
    [...catalog.values()].filter(
      (rule) =>
        rule.scope === scope && LEVELS[rule.meta.level] <= LEVELS[target]
    );

  const idOf = (el: Element): number => {
    const known = ids.get(el);

    if (known !== undefined) {
      return known;
    }

    const id = nextId;

    nextId += 1;
    ids.set(el, id);

    return id;
  };

  const ignored = (el: Element): boolean =>
    isOwn(el) || (ignoreSelector !== "" && el.closest(ignoreSelector) !== null);

  const keyOf = (el: Element, finding: Finding): string => {
    const attribute = finding.data?.attribute;

    return `${idOf(el)}:${finding.rule}${attribute === undefined ? "" : `:${attribute}`}`;
  };

  const run = (rule: Rule, el: Element): Finding[] => {
    if (broken.has(rule.meta.id)) {
      return [];
    }

    try {
      return toList(rule.check?.(el, ctx) ?? null);
    } catch (error) {
      broken.add(rule.meta.id);

      fail(
        `pomitka: rule ${rule.meta.id} failed and is turned off until reload`,
        error,
        rule.meta.id
      );

      return [];
    }
  };

  const setTrigger = (
    kind: string,
    verb: string,
    el: Element | null = null
  ): void => {
    const priority = PRIORITY[kind] ?? 0;

    if (priority >= trigger.priority || trigger.verb === "") {
      trigger = { el, priority, verb };
    }
  };

  const schedule = (): void => {
    if (stopped) {
      return;
    }

    const now = performance.now();

    if (!timer && !running) {
      firstSignal = now;
      timer = window.setTimeout(settle, QUIET_MS);
    }

    lastSignal = now;
  };

  const markDirty = (el: Element | null): void => {
    if (el && !ignored(el)) {
      dirty.add(el);
      schedule();
    }
  };

  const markShallow = (el: Element | null): void => {
    if (el && !ignored(el)) {
      shallow.add(el);
      schedule();
    }
  };

  const markNameOwners = (node: Node | null): void => {
    const el = node instanceof Element ? node : (node?.parentElement ?? null);

    if (!el) {
      return;
    }

    const owner = el.closest(NAME_OWNERS);

    if (owner) {
      markShallow(owner);

      if (owner instanceof HTMLLabelElement && owner.control) {
        markShallow(owner.control);
      }
    }

    for (
      let up: Element | null = el;
      up && up !== root.parentElement;
      up = up.parentElement
    ) {
      if (up.id !== "") {
        touchedIds.add(up.id);
      }
    }
  };

  const shadowOf = (el: Element): ShadowRoot | null => {
    if (isOwn(el)) {
      return null;
    }

    try {
      return options.shadowRootOf ? options.shadowRootOf(el) : el.shadowRoot;
    } catch {
      return null;
    }
  };

  const watchShadow = (shadow: ShadowRoot): void => {
    if (!watchedShadows.has(shadow)) {
      watchedShadows.add(shadow);
      observer.observe(shadow, OBSERVED);
    }
  };

  const registerRefs = (el: Element): void => {
    for (const name of REF_ATTRS) {
      if (el.hasAttribute(name)) {
        for (const id of tokensOf(el, name)) {
          if (id !== "") {
            const set = refs.get(id);

            if (set) {
              set.add(el);
            } else {
              refs.set(id, new Set([el]));
            }
          }
        }
      }
    }
  };

  const outermostRemoved = (
    node: Element,
    scope: Scope,
    since: number
  ): Node | null => {
    let found: Node | null = null;

    for (let up: Node | null = node; up && up !== scope; up = up.parentNode) {
      if ((removedAt.get(up)?.stamp ?? 0) > since) {
        found = up;
      }
    }

    return found;
  };

  const resume = (
    node: Element,
    scope: Scope,
    since: number
  ): Element | null => {
    const removed = outermostRemoved(node, scope, since);

    if (removed === null) {
      if (node.isConnected && scope.contains(node)) {
        return node.firstElementChild ?? following(node, scope);
      }

      markDirty(hostOf(scope));

      return null;
    }

    const record = removedAt.get(removed);
    const parent = record?.parent ?? null;
    const next = firstElement(record?.next ?? null);

    if (
      next &&
      next.isConnected &&
      next.parentNode === parent &&
      scope.contains(next)
    ) {
      return next;
    }

    if (
      parent instanceof Element &&
      parent.isConnected &&
      scope.contains(parent)
    ) {
      markDirty(parent);

      return parent === scope ? null : following(parent, scope);
    }

    markDirty(hostOf(scope));

    return null;
  };

  const walkScope = function* walkScope(
    scope: Scope,
    seen: Set<Element>
  ): Generator<Element> {
    if (scope instanceof Element) {
      const own = shadowOf(scope);

      if (own) {
        watchShadow(own);
        yield* walkScope(own, seen);
      }
    }

    let node = scope.firstElementChild;

    while (node) {
      if (ignoreSelector !== "" && node.matches(ignoreSelector)) {
        node = following(node, scope);

        continue;
      }

      if (seen.has(node)) {
        node = node.firstElementChild ?? following(node, scope);

        continue;
      }

      const stamp = removals;

      seen.add(node);
      registerRefs(node);
      yield node;

      const shadow = shadowOf(node);

      if (shadow) {
        bareHosts.delete(node);
        watchShadow(shadow);
        yield* walkScope(shadow, seen);
      } else if (node.localName.includes("-") && !isOwn(node)) {
        bareHosts.add(node);
      }

      node =
        removals === stamp
          ? (node.firstElementChild ?? following(node, scope))
          : resume(node, scope, stamp);
    }
  };

  const elementsOf = function* elementsOf(
    scopes: Element[],
    singles: Element[]
  ): Generator<Element> {
    const seen = new Set<Element>();

    for (const scope of scopes) {
      if (!ignored(scope) && !seen.has(scope)) {
        seen.add(scope);
        registerRefs(scope);
        yield scope;
        yield* walkScope(scope, seen);
      }
    }

    for (const el of singles) {
      if (!ignored(el) && !seen.has(el)) {
        seen.add(el);
        registerRefs(el);
        yield el;
      }
    }
  };

  const sortIssues = (draft: Map<string, Issue>, added: Issue[]): Issue[] => {
    const addedKeys = new Set(added.map((issue) => issue.key));
    const kept = [...issues.keys()]
      .filter((key) => draft.has(key) && !addedKeys.has(key))
      .flatMap((key) => draft.get(key) ?? []);

    return mergeSorted(
      kept,
      added.toSorted((a, b) => (precedes(a, b) ? -1 : 1))
    );
  };

  const scrolling = (): boolean =>
    !stopped && performance.now() - lastScroll < QUIET_MS;

  const waitForScroll = async (): Promise<void> => {
    while (scrolling()) {
      await wait(QUIET_MS);
    }
  };

  const pauseWork = async (): Promise<void> => {
    await slicer.pause();
    await waitForScroll();
    sliceMemo.clear();
  };

  const keep = (key: string, finding: Finding): boolean => {
    const before = issues.get(key);

    return (
      before?.tier === "certain" && before.data?.ratio === finding.data?.ratio
    );
  };

  const confirmWith = (rule: Rule, el: Element): boolean | null => {
    if (!rule.confirm || broken.has(rule.meta.id)) {
      return true;
    }

    try {
      return rule.confirm(el, ctx);
    } catch (error) {
      broken.add(rule.meta.id);

      fail(
        `pomitka: rule ${rule.meta.id} failed to confirm and is turned off until reload`,
        error,
        rule.meta.id
      );

      return false;
    }
  };

  const confirmAll = async (
    draft: Map<string, Issue>,
    confirmations: Confirmation[]
  ): Promise<boolean> => {
    await waitForScroll();

    for (const { el, key, rule } of confirmations) {
      if (slicer.due(CONFIRM_WEIGHT)) {
        await pauseWork();
      }

      if (stopped) {
        return false;
      }

      const issue = draft.get(key);

      if (issue && !el.isConnected) {
        draft.delete(key);
      } else if (issue) {
        const result = confirmWith(rule, el);
        const { confirm: _confirm, ...rest } = issue;

        if (result === true) {
          draft.set(key, rest);
        } else if (result === false) {
          draft.set(key, {
            ...rest,
            reason: "another element overlaps it",
            tier: "review",
          });
        } else {
          const before = issues.get(key);

          draft.set(
            key,
            before && keep(key, rest)
              ? before
              : {
                  ...rest,
                  pending: true,
                  reason: "offscreen, confirmed when scrolled into view",
                  tier: "review",
                }
          );

          pending.add(el);
        }
      }
    }

    return true;
  };

  const place = (
    el: Element,
    rule: Rule,
    finding: Finding,
    draft: Map<string, Issue>,
    confirmations: Confirmation[]
  ): void => {
    const safe = shadowSafe(rule, el, finding);
    const key = keyOf(el, safe);
    const before = issues.get(key);

    if (safe.pending === true && before && keep(key, safe)) {
      draft.set(key, before);

      return;
    }

    draft.set(key, { ...safe, el, first: before?.first ?? Date.now(), key });

    if (safe.pending === true) {
      pending.add(el);
    }

    if (safe.confirm === true) {
      confirmations.push({ el, key, rule });
    }
  };

  const markPassthrough = (el: Element): void => {
    const style = getComputedStyle(el);

    if (style.contentVisibility === "auto" && !cvContainers.has(el)) {
      cvContainers.add(el);

      if (!cvEvents) {
        cvFallback.observe(el);
      }
    }

    if (
      style.pointerEvents === "none" &&
      (style.position === "absolute" || style.position === "fixed")
    ) {
      passthrough.add(el);
    }
  };

  const checkElements = async (
    elements: Iterable<Element>,
    order: Map<Element, number>,
    draft: Map<string, Issue>,
    confirmations: Confirmation[]
  ): Promise<number | null> => {
    const elementKeys = new Map<Element, string[]>();
    const rules = active("element");
    let checked = 0;

    for (const [key, issue] of draft) {
      if (catalog.get(issue.rule)?.scope === "element") {
        elementKeys.set(issue.el, [...(elementKeys.get(issue.el) ?? []), key]);
      }
    }

    for (const el of elements) {
      const rendered =
        el.isConnected && !SKIP.has(el.localName) && isRendered(el);

      if (rendered || !isSkipped(el)) {
        for (const key of elementKeys.get(el) ?? []) {
          draft.delete(key);
        }

        pending.delete(el);
        passthrough.delete(el);
      }

      if (rendered) {
        markPassthrough(el);

        for (const rule of rules) {
          for (const finding of run(rule, el)) {
            place(el, rule, finding, draft, confirmations);
          }
        }
      }

      order.set(el, checked);
      checked += 1;

      if (slicer.due()) {
        stats.checked = checked;
        await pauseWork();

        if (stopped) {
          return null;
        }
      }
    }

    return checked;
  };

  const changedSince = (epoch: number, since: number): boolean =>
    mutations !== epoch || lastScroll > since;

  const drive = async (
    rule: Rule,
    strict: boolean
  ): Promise<Finding[] | null> => {
    if (broken.has(rule.meta.id)) {
      return [];
    }

    if (!rule.steps) {
      return run(rule, root);
    }

    const epoch = mutations;
    const since = performance.now();

    try {
      const steps = rule.steps(root, ctx);

      for (let step = steps.next(); ; step = steps.next()) {
        if (step.done === true) {
          return step.value;
        }

        if (slicer.due()) {
          await pauseWork();

          if (stopped || (strict && changedSince(epoch, since))) {
            steps.return([]);

            return null;
          }
        }
      }
    } catch (error) {
      broken.add(rule.meta.id);

      fail(
        `pomitka: rule ${rule.meta.id} failed and is turned off until reload`,
        error,
        rule.meta.id
      );

      return [];
    }
  };

  const checkPage = async (draft: Map<string, Issue>): Promise<boolean> => {
    const strict = pageAborts < PAGE_RETRIES;
    const epoch = mutations;
    const since = performance.now();
    const found: { finding: Finding; el: Element }[] = [];

    for (const rule of active("page")) {
      const findings = await drive(rule, strict);

      if (findings === null) {
        pageAborts += stopped ? 0 : 1;

        return false;
      }

      for (const { node, ...finding } of findings) {
        found.push({ el: node ?? root, finding });
      }
    }

    const shaken = changedSince(epoch, since);

    pageAborts = 0;

    for (const [key, issue] of draft) {
      if (catalog.get(issue.rule)?.scope === "page") {
        draft.delete(key);
      }
    }

    for (const { el, finding } of found) {
      if (!ignored(el)) {
        const settledFinding: Finding =
          shaken && finding.tier === "certain"
            ? { ...finding, reason: CHANGED_REASON, tier: "review" }
            : finding;
        const key = keyOf(el, settledFinding);

        draft.set(key, {
          ...settledFinding,
          el,
          first: issues.get(key)?.first ?? Date.now(),
          key,
        });
      }
    }

    return true;
  };

  const checkDocument = (draft: Map<string, Issue>): void => {
    if (!whole()) {
      return;
    }

    if (document.readyState !== "complete") {
      window.addEventListener(
        "load",
        () => {
          documentDirty = true;
          schedule();
        },
        { once: true }
      );

      return;
    }

    const html = document.documentElement;
    const prefix = `${idOf(html)}:`;

    for (const [key, issue] of draft) {
      if (
        key.startsWith(prefix) &&
        catalog.get(issue.rule)?.scope === "document"
      ) {
        draft.delete(key);
      }
    }

    for (const rule of active("document")) {
      for (const finding of run(rule, html)) {
        const key = keyOf(html, finding);

        draft.set(key, {
          ...finding,
          el: html,
          first: issues.get(key)?.first ?? Date.now(),
          key,
        });
      }
    }
  };

  const diff = (
    draft: Map<string, Issue>
  ): { added: Issue[]; changed: Issue[]; resolved: Issue[] } => {
    const added: Issue[] = [];
    const resolved: Issue[] = [];
    const changed: Issue[] = [];

    for (const [key, issue] of draft) {
      const before = issues.get(key);

      if (!before) {
        added.push(issue);
      } else if (
        before.tier !== issue.tier ||
        before.reason !== issue.reason ||
        before.pending !== issue.pending ||
        JSON.stringify(before.data) !== JSON.stringify(issue.data)
      ) {
        changed.push(issue);
      }
    }

    for (const [key, issue] of issues) {
      if (!draft.has(key)) {
        resolved.push(snapshot(issue));
      }
    }

    return { added, changed, resolved };
  };

  const detachTimeline = (): void => {
    for (const change of timeline) {
      for (const list of [change.added, change.changed]) {
        for (const [index, issue] of list.entries()) {
          if (!issue.el.isConnected) {
            list[index] = snapshot(issue);
          }
        }
      }
    }
  };

  const hasWork = (): boolean =>
    dirty.size > 0 ||
    shallow.size > 0 ||
    touchedIds.size > 0 ||
    full ||
    geometry ||
    liveUpdates.size > 0 ||
    documentDirty;

  const commit = (
    draft: Map<string, Issue>,
    label: string,
    checked: number,
    started: number,
    order: Map<Element, number> | null
  ): void => {
    const { added, changed, resolved } = diff(draft);
    const sorted = order ? sortByVisit(draft, order) : sortIssues(draft, added);

    issues.clear();

    for (const issue of sorted) {
      issues.set(issue.key, issue);
    }

    const anyChange =
      added.length > 0 || resolved.length > 0 || changed.length > 0;

    if (anyChange || stats.passes === 0) {
      timeline.push({
        added,
        at: Date.now(),
        changed,
        id: changeId,
        resolved,
        trigger: label,
      });

      changeId += 1;

      if (timeline.length > TIMELINE_CAP) {
        timeline.shift();
      }
    }

    detachTimeline();

    stats.checked = checked;
    stats.ms = Math.round(performance.now() - started);
    stats.passes += 1;
    stats.checking = false;
    running = false;
    watchFrame = requestAnimationFrame(watchPending);

    for (const listener of listeners) {
      try {
        listener(anyChange || stats.passes === 1);
      } catch (error) {
        fail("pomitka: a subscriber failed", error);
      }
    }

    if (hasWork()) {
      schedule();
    }
  };

  const inside = (el: Element): boolean =>
    el.isConnected && composedContains(root, el);

  const gather = (wasFull: boolean): Iterable<Element> => {
    const scopes = wasFull ? [root] : [...dirty].filter(inside);
    const singles = wasFull ? [] : [...shallow].filter(inside);

    for (const id of touchedIds) {
      const set = refs.get(id);

      for (const el of set ?? []) {
        if (
          el.isConnected &&
          REF_ATTRS.some((name) => tokensOf(el, name).includes(id))
        ) {
          if (inside(el)) {
            singles.push(el);
          }
        } else {
          set?.delete(el);
        }
      }

      if (set?.size === 0) {
        refs.delete(id);
      }
    }

    if (wasFull) {
      refs.clear();
    }

    dirty.clear();
    shallow.clear();
    touchedIds.clear();

    return elementsOf(scopes, singles);
  };

  const prune = (): Map<string, Issue> => {
    for (const el of pending) {
      if (!el.isConnected) {
        pending.delete(el);
      }
    }

    for (const el of passthrough) {
      if (!el.isConnected) {
        passthrough.delete(el);
      }
    }

    const draft = new Map(issues);

    for (const [key, issue] of draft) {
      if (
        issue.el !== document.documentElement &&
        (!inside(issue.el) || ignored(issue.el))
      ) {
        draft.delete(key);
      }
    }

    return draft;
  };

  const flush = async (): Promise<void> => {
    holdEpoch();

    try {
      await pass();
    } catch (error) {
      fail("pomitka: a pass failed", error);
    } finally {
      releaseEpoch();
      passMemo.clear();
      sliceMemo.clear();
      running = false;
      stats.checking = false;

      if (hasWork()) {
        schedule();
      }
    }
  };

  const pass = async (): Promise<void> => {
    if (stopped) {
      return;
    }

    running = true;
    stats.checking = true;
    options.onCheck?.();
    passMemo.clear();
    sliceMemo.clear();

    const started = performance.now();
    const runDocument = documentDirty || full;
    const runPage = geometry || full;
    const wasFull = full;
    const order = new Map<Element, number>();
    const elements = gather(full);
    const label = describeTrigger(trigger);
    const draft = prune();

    applyLive(draft);
    const confirmations: Confirmation[] = [];

    full = false;
    documentDirty = false;
    geometry = false;
    trigger = EMPTY_TRIGGER;

    slicer.restart();

    const checked = await checkElements(elements, order, draft, confirmations);

    if (checked === null || !(await confirmAll(draft, confirmations))) {
      return;
    }

    if (runPage && !(await checkPage(draft))) {
      geometry = true;
    }

    if (stopped) {
      return;
    }

    if (runDocument) {
      checkDocument(draft);
    }

    if (!stopped) {
      commit(draft, label, checked, started, wasFull ? order : null);
    }
  };

  const settle = (): void => {
    timer = 0;

    if (stopped) {
      return;
    }

    const now = performance.now();
    const sinceScroll = now - lastScroll;
    const waited = now - firstSignal;
    const quiet = now - lastSignal;

    if (sinceScroll < QUIET_MS) {
      timer = window.setTimeout(settle, QUIET_MS - sinceScroll);
    } else if (quiet < QUIET_MS && waited < MAX_WAIT_MS) {
      timer = window.setTimeout(settle, QUIET_MS - quiet);
    } else if (isAnimating() && waited < MAX_WAIT_MS) {
      timer = window.setTimeout(settle, ANIMATION_POLL_MS);
    } else {
      void flush();
    }
  };

  const onHeadMutation = (record: MutationRecord): void => {
    documentDirty = true;

    if (record.type !== "attributes") {
      full = true;
    }

    schedule();
  };

  const onRootAttribute = (name: string): void => {
    if (SUBTREE_ATTRS.has(name) || name.startsWith("data-")) {
      full = true;
    }

    if (name === "lang") {
      documentDirty = true;
    }

    schedule();
  };

  const onAttribute = (el: Element, record: MutationRecord): void => {
    const name = record.attributeName ?? "";

    if (el === document.documentElement || el === document.body) {
      onRootAttribute(name);

      return;
    }

    if (name === "id") {
      if (record.oldValue !== null) {
        touchedIds.add(record.oldValue);
      }

      if (el.id !== "") {
        touchedIds.add(el.id);
      }
    }

    if (SUBTREE_ATTRS.has(name) || name.startsWith("data-")) {
      geometry = true;
      markDirty(el);
    } else {
      markShallow(el);
      markNameOwners(el);
    }
  };

  const followBody = (record: MutationRecord): boolean => {
    if (
      options.follow !== true ||
      record.type !== "childList" ||
      (record.target !== doc && record.target !== doc.documentElement) ||
      doc.body === null ||
      doc.body === root
    ) {
      return false;
    }

    root = doc.body;
    setTrigger("click", "new page body");
    full = true;
    geometry = true;
    documentDirty = true;
    schedule();

    return true;
  };

  const ownNode = (node: Node): boolean =>
    node instanceof Element && isOwn(node);

  const onlyOwn = (record: MutationRecord): boolean =>
    record.type === "childList" &&
    [...record.addedNodes].every(ownNode) &&
    [...record.removedNodes].every(ownNode);

  const onRecord = (record: MutationRecord): void => {
    if (followBody(record)) {
      return;
    }

    const node = record.target;
    const el = elementOfNode(node);

    if (!el || isOwn(el) || onlyOwn(record)) {
      return;
    }

    mutations += 1;
    dropEpoch();

    for (const removed of record.removedNodes) {
      removals += 1;

      removedAt.set(removed, {
        next: record.nextSibling,
        parent: record.target,
        stamp: removals,
      });
    }

    if (el.closest("head")) {
      onHeadMutation(record);

      return;
    }

    if (record.type === "childList") {
      markShallow(el);
      markNameOwners(node);

      for (const added of record.addedNodes) {
        if (added instanceof Element && !ignored(added)) {
          geometry = true;
          markDirty(added);
        }
      }

      for (const removed of record.removedNodes) {
        if (!(removed instanceof Element && ignored(removed))) {
          geometry = true;
        }
      }
    } else if (record.type === "characterData") {
      markShallow(el);
      markNameOwners(node);
    } else {
      onAttribute(el, record);
    }
  };

  const observer = new MutationObserver((records) => {
    for (const record of records) {
      onRecord(record);
    }
  });

  const observed = new Set<Element>();
  const inView = new Set<Element>();
  const seenAt = new WeakMap<Element, number>();

  const visibility = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target;

        if (isShown(entry)) {
          inView.add(el);
        } else {
          inView.delete(el);
        }

        if (!entry.isIntersecting) {
          seenAt.delete(el);
        } else if (
          isShown(entry) &&
          pending.has(el) &&
          seenAt.get(el) !== entry.intersectionRatio
        ) {
          seenAt.set(el, entry.intersectionRatio);
          setTrigger("", "scrolled into view");
          markDirty(el);
        }
      }
    },
    { threshold: VISIBLE_STEPS }
  );

  const cvSeen = new WeakMap<Element, boolean>();

  const cvFallback = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target: el } of entries) {
        const before = cvSeen.get(el);

        cvSeen.set(el, isIntersecting);

        if (before === false && isIntersecting && !ignored(el)) {
          setTrigger("", "scrolled into view");
          markDirty(el);
        }
      }
    },
    { rootMargin: "50%" }
  );

  const onContentShown = (event: Event): void => {
    const { target: el } = event;
    const { skipped } = event as Event & { skipped?: boolean };

    if (
      el instanceof Element &&
      skipped === false &&
      cvContainers.has(el) &&
      !ignored(el)
    ) {
      setTrigger("", "scrolled into view");
      markDirty(el);
    }
  };

  const watchPending = (): void => {
    for (const el of observed) {
      if (stopped || !pending.has(el) || !el.isConnected) {
        visibility.unobserve(el);
        observed.delete(el);
        inView.delete(el);
      }
    }

    if (stopped) {
      return;
    }

    for (const el of pending) {
      if (!observed.has(el)) {
        visibility.observe(el);
        observed.add(el);
      }
    }
  };

  const eventTarget = (event: Event): Element | null => {
    const { target: el } = event;

    return el instanceof Element && !ignored(el) ? el : null;
  };

  const onClick = (event: Event): void => {
    const el = eventTarget(event);

    if (el) {
      setTrigger("click", "click", el);
      schedule();
    }
  };

  const onKey = (event: Event): void => {
    const el = eventTarget(event);

    if (el && isEditable(el)) {
      setTrigger("key", "typing in", el);
    }
  };

  const onFocus = (event: Event): void => {
    const el = eventTarget(event);

    if (el) {
      setTrigger("focus", "focus", el);
      markDirty(el);
    }
  };

  const recheckInView = (): void => {
    scrollEndTimer = 0;

    for (const el of inView) {
      if (pending.has(el)) {
        setTrigger("", "scrolled into view");
        markDirty(el);
      }
    }
  };

  const onScroll = (event: Event): void => {
    if (
      event.target instanceof Element &&
      event.target.localName === "marquee"
    ) {
      return;
    }

    lastScroll = performance.now();

    if (inView.size > 0) {
      window.clearTimeout(scrollEndTimer);
      scrollEndTimer = window.setTimeout(recheckInView, QUIET_MS);
    }
  };

  const onHover = (event: Event): void => {
    if (performance.now() - lastScroll < HOVER_AFTER_SCROLL_MS) {
      return;
    }

    const el = eventTarget(event)?.closest(HOVERABLE) ?? null;

    if (el && !ignored(el)) {
      setTrigger("hover", "hover", el);
      markDirty(el);
    }
  };

  const onAnimationEnd = (event: Event): void => {
    markDirty(eventTarget(event));
  };

  const rescanFor = (verb: string): void => {
    setTrigger("", verb);
    full = true;
    schedule();
  };

  const onLoad = (event: Event): void => {
    const { target: el } = event;

    if (el instanceof HTMLLinkElement && el.rel.includes("stylesheet")) {
      rescanFor("stylesheet loaded");
    } else if (el instanceof Element && EMBEDS.has(el.localName)) {
      markShallow(el);
    }
  };

  const onResize = (): void => {
    window.clearTimeout(resizeTimer);

    resizeTimer = window.setTimeout(() => {
      rescanFor("resize");
    }, RESIZE_MS);
  };

  const onFonts = (): void => {
    rescanFor("fonts loaded");
  };

  const scheme = matchMedia("(prefers-color-scheme: dark)");

  const onScheme = (): void => {
    rescanFor("system colour scheme");
  };

  const handlers: [string, (event: Event) => void, AddEventListenerOptions][] =
    [
      ["click", onClick, { capture: true }],
      ["keydown", onKey, { capture: true }],
      ["focusin", onFocus, { capture: true }],
      ["focusout", onFocus, { capture: true }],
      ["pointerover", onHover, { capture: true }],
      ["pointerout", onHover, { capture: true }],
      ["scroll", onScroll, { capture: true, passive: true }],
      ["transitionend", onAnimationEnd, { capture: true }],
      ["animationend", onAnimationEnd, { capture: true }],
      ["load", onLoad, { capture: true }],
      ["error", onLoad, { capture: true }],
      [CV_EVENT, onContentShown, { capture: true }],
    ];

  const startLive = (): void => {
    for (const rule of active("live")) {
      if (rule.watch && !liveStops.has(rule.meta.id)) {
        liveStops.set(rule.meta.id, rule.watch(liveCtx));
      }
    }
  };

  const syncLive = (): void => {
    if (stopped) {
      return;
    }

    const wanted = new Set(active("live").map((rule) => rule.meta.id));

    for (const [id, stopLive] of liveStops) {
      if (!wanted.has(id)) {
        liveStops.delete(id);
        stopLive();
      }
    }

    for (const issue of issues.values()) {
      if (
        catalog.get(issue.rule)?.scope === "live" &&
        !wanted.has(issue.rule)
      ) {
        liveUpdates.set(issue.key, { el: issue.el, finding: null });
      }
    }

    startLive();
  };

  const checkBareHosts = (): void => {
    for (const host of bareHosts) {
      if (!host.isConnected) {
        bareHosts.delete(host);
      } else if (shadowOf(host) !== null) {
        bareHosts.delete(host);
        setTrigger("", "new shadow root");
        markDirty(host);
        schedule();
      }
    }
  };

  const start = (): void => {
    startLive();

    observer.observe(doc, OBSERVED);
    hostTimer = window.setInterval(checkBareHosts, HOST_CHECK_MS);

    for (const [type, listener, listenerOptions] of handlers) {
      document.addEventListener(type, listener, listenerOptions);
    }

    window.addEventListener("resize", onResize);
    document.fonts.addEventListener("loadingdone", onFonts);
    scheme.addEventListener("change", onScheme);
    full = true;
    schedule();
  };

  const stop = (): void => {
    stopped = true;

    for (const stopLive of liveStops.values()) {
      stopLive();
    }

    liveStops.clear();

    observer.disconnect();
    window.clearInterval(hostTimer);
    bareHosts.clear();
    visibility.disconnect();
    cvFallback.disconnect();
    observed.clear();
    inView.clear();
    window.clearTimeout(scrollEndTimer);
    window.clearTimeout(timer);
    window.clearTimeout(resizeTimer);
    cancelAnimationFrame(watchFrame);

    for (const [type, listener, listenerOptions] of handlers) {
      document.removeEventListener(type, listener, listenerOptions);
    }

    window.removeEventListener("resize", onResize);
    document.fonts.removeEventListener("loadingdone", onFonts);
    scheme.removeEventListener("change", onScheme);
  };

  const rescan = (): void => {
    setTrigger("click", "manual rescan");
    full = true;
    schedule();
  };

  const setTarget = (next: Target): void => {
    if (next !== target) {
      target = next;
      syncLive();
      rescanFor(`level ${next}`);
    }
  };

  const subscribe = (listener: Listener): (() => void) => {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  };

  return {
    idle: () => !running && timer === 0 && scrollEndTimer === 0 && !hasWork(),
    issues,
    rescan,
    root: () => root,
    ruleOf: (id) => catalog.get(id),
    setTarget,
    start,
    stats,
    stop,
    subscribe,
    timeline,
    unchecked: () => pending.size,
  };
};

export type { Engine, EngineOptions, Listener };
export { createEngine };
