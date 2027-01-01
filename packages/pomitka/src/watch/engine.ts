import { accessibleName } from "../core/accname";
import { wakeLeft } from "../core/awaited";
import { tick } from "../core/clock";
import { joinCopies } from "../core/copies";
import {
  coverReads,
  outOfPlace,
  outOfReach,
  slidAlone,
  stanceOf,
  uncharted,
  veilsMoved,
} from "../core/cover";
import { uncrossed } from "../core/crossed";
import { cssVersion, cssWatcher } from "../core/css-index";
import { DOC } from "../core/doc";
import { isRendered, STYLE_VISIBLE, styleOf, tagOf, textOf } from "../core/dom";
import {
  attrOf,
  checkVisibilityOf,
  closestOf,
  controlsOf,
  domIdOf,
  firstChildOf,
  hasAttrOf,
  hasClobberedForm,
  insideClobbered,
  isClobbered,
  isDocumentNode,
  flatClosestOf,
  flatParentOf,
  isElementNode,
  isForeignTo,
  isStubbed,
  matchesOf,
  nextSiblingOf,
  nodeAfter,
  parentOf,
  previousSiblingOf,
  stubbedAround,
} from "../core/el";
import { dropEpoch, holdEpoch, releaseEpoch } from "../core/epoch";
import { FOREIGN } from "../core/foreign";
import { hoverLifts, hoverTainted } from "../core/hover";
import { tokensOf } from "../core/ids";
import { rechecksPending } from "../core/later";
import { modalsMoved } from "../core/modal";
import { ENDING_MS, leftOf, tints } from "../core/motion";
import { NATIVE_PROMISE, indexed, microtask } from "../core/native";
import { picturesOn } from "../core/pictured";
import { imagesLoading } from "../core/pixels";
import { CHANGED_REASON, OVERLAP_REASON } from "../core/reasons";
import { createSlicer, nextFrame } from "../core/schedule";
import { truncate } from "../core/text";
import { undoable } from "../core/undo";
import { LEVEL_RANK, NEW_IN_22, NOT_IN_21_REASON } from "../core/wcag";
import type { WcagVersion } from "../core/wcag";
import { isTrackedHost } from "../live/hosts";
import type {
  Change,
  Finding,
  Counts,
  Issue,
  LiveContext,
  Rule,
  RuleContext,
  RuleResult,
  Stats,
  Target,
  TargetSize,
} from "../types";
import { createDispatch } from "./dispatch";
import type { Dispatch } from "./dispatch";
import { watchFilms } from "./films";
import {
  bearsInk,
  boxOf,
  encloses,
  inkBox,
  meets,
  OUT_OF_FLOW,
  reachOf,
  spreadOf,
  upOf,
} from "./painted";
import type { Box } from "./painted";
import { createStore, INSERT_LIMIT } from "./store";
import type { Placement } from "./store";
import { createWorld } from "./world";

type EngineOptions = {
  root: Element;
  rules: readonly Rule[];
  target: Target;
  wcag?: WcagVersion;
  targetSize?: TargetSize;
  annotate?: (issue: Issue) => Issue;
  ignore: string[];
  isOwn: (el: Element) => boolean;
  follow?: boolean;
  shadowRootOf?: (el: Element) => ShadowRoot | null;
  onCheck?: () => void;
  onError?: (message: string, error: unknown, rule?: string) => void;
};

type Engine = {
  flushNow: () => Promise<void>;
  lookNow: () => Promise<boolean>;
  issues: ReadonlyMap<string, Issue>;
  counts: () => Counts;
  last: () => Change | null;
  stats: Stats;
  ruleOf: (id: string) => Rule | undefined;
  start: () => void;
  stop: () => void;
  rescan: () => void;
  setTarget: (target: Target) => void;
  refresh: () => void;
  subscribe: (listener: Listener) => () => void;
  drain: () => void;
  idle: () => boolean;
  pending: () => boolean;
  loading: () => boolean;
  rest: (ms: number) => Promise<void>;
  root: () => Element;
};

type Listener = (changed: boolean, partial?: boolean) => void;

type Draft = Map<string, Issue | null>;

type Later = {
  els: Element[];
  ranks: number[];
  styleOnly: boolean[];
  shifted: Element[];
  page: boolean;
  document: boolean;
  changed: Element[];
  removed: Node[];
  ordered: boolean;
  full: boolean;
  visited: Element[];
};

type Doubt = { el: Element; keys: string[]; rule: Rule };

type PassWork = {
  announced: boolean;
  improve: boolean;
  later: Later;
  rules: Rule[];
  everyStyle: Rule[];
  batch: boolean;
  checked: number;
  confirmations: Confirmation[];
  done: Set<Element>;
  draft: Draft;
  elementPlan: Dispatch;
  stylePlan: Dispatch;
  shiftPlan: Dispatch;
  shifted: Element[];
  seen: Set<Element>;
  reorder: boolean;
  label: string;
  nextBatch: number;
  order: Map<Element, number>;
  rankAll: boolean;
  visited: Element[];
  ranked: number;
  removed: boolean;
  started: number;
  styleRules: Rule[];
  pending: Set<Prepare>;
  doubts: Doubt[];
  riders: Doubt[];
};

type Prepare = NonNullable<Rule["prepare"]>;

type Publish = "batch" | "core" | "done";

type Seat = "go" | "loose" | "retry" | "stop";

type PageRun = "aborted" | "clean" | "shaken";

type Frame = {
  next: Element | null;
  misses: number;
  near: boolean;
  clear: boolean;
};

type Trigger = { verb: string; el: Element | null; priority: number };

type Confirmation = { el: Element; key: string; rule: Rule };

type Removal = { parent: Node; next: Node | null; stamp: number };

type Scope = Element | ShadowRoot;

type Painted = {
  readonly list: readonly [Element, Element | null][];
  readonly skip: ReadonlySet<Element>;
};

type Spot = {
  readonly boxes: readonly Box[];
  readonly from: Element;
  readonly led: boolean;
  readonly past: Box | null;
};

type Kept = { ref: WeakRef<Change>; items: number };

const LED_MS = 1000;

const SCROLL_GAP_MS = 150;

const SCROLL_LEAD_MS = 50;

const QUIET_MS = 150;
const MAX_WAIT_MS = 1000;
const MINOR_WAIT_MS = 300;
const INPUT_MS = 2000;
const ANIMATION_POLL_MS = 50;
const STALL_MS = 100;
const ENDING_BUDGET_MS = 5000;
const RESIZE_MS = 200;
const PAGE_RETRIES = 2;
const RELAYS = 4;
const RELAY_TRIES = 3;
const PROOF_ROOM_MS = 240;
const FIRST_ROOM_MS = 1200;
const PROOF_MS = 24;
const RELAY_MS = 4000;
const SHIFT = 0.1;
const CONFIRM_WEIGHT = 32;
const TIMELINE_CAP = 120;
const DEFAULT_TARGET_SIZE = 24;
const NEAR_VIEW_MARGIN = "50%";
const TIMELINE_ITEMS = 10_000;
const VIEWPORT_BUDGET = 20_000;
const MISS_LIMIT = 64;
const BATCH_MS = 250;
const SMALL_STORE = 2000;
const IGNORE_ATTR = "data-pomitka-ignore";
const SWEEP_MS = 60_000;

const LOAD_WAIT_MS = 10_000;
const TRIGGER_TEXT = 24;
const FIRST_PRIORITY = 5;
const CATCH_UP_MS = 1000;
const CATCH_UP_MAX_MS = 5000;

const SUBTREE_ATTRS = new Set([
  "class",
  "style",
  "hidden",
  "inert",
  "open",
  "aria-hidden",
  "aria-disabled",
  "dir",
  "disabled",
  "lang",
]);

const STYLE_ATTRS: ReadonlySet<string> = new Set(["class", "style"]);

const CLICK_ATTRS: ReadonlySet<string> = new Set(["onclick", "tabindex"]);

const startsOrStops = (
  el: Element,
  name: string,
  old: string | null
): boolean =>
  (old !== null) !== hasAttrOf(el, name) &&
  (name === "aria-activedescendant" ||
    (CLICK_ATTRS.has(name) && hasAttrOf(el, "role")));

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

const IMPROVE_SPAN_MS = 250;

const NAME_OWNERS =
  'button, a[href], summary, label, [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"], [role="checkbox"], [role="radio"], [role="switch"], [role="treeitem"]';

const HEADINGS = 'h1, h2, h3, h4, h5, h6, [role="heading"]';

const CONTROL =
  'button, a[href], [role="button"], [role="menuitem"], label, input, select';

const EDITABLE = /^(?:input|textarea|select)$/u;

const EMPTY_TRIGGER: Trigger = { el: null, priority: 0, verb: "" };

const REF_ATTRS = [
  "aria-labelledby",
  "aria-describedby",
  "for",
  "aria-owns",
  "aria-activedescendant",
  "aria-controls",
  "aria-details",
  "aria-errormessage",
  "aria-flowto",
  "list",
] as const;

const LINK_ATTRS: ReadonlySet<string> = new Set([
  "aria-owns",
  "aria-activedescendant",
]);

const LABEL_FOR = "label[for]";

const LINKED = "[id], [aria-owns], [aria-activedescendant]";

const CV_EVENT = "contentvisibilityautostatechange";

const SKIPPED_OPTIONS = {
  checkVisibilityCSS: true,
  visibilityProperty: true,
} as CheckVisibilityOptions;

const wait = async (ms: number): Promise<void> => {
  await new NATIVE_PROMISE((resolve) => {
    setTimeout(resolve, ms);
  });
};

const itemsOf = (change: Change): number =>
  change.added.length + change.changed.length + change.resolved.length;

const toList = (result: RuleResult): Finding[] => {
  if (!result) {
    return [];
  }

  return Array.isArray(result) ? result : [result];
};

const clones = new WeakSet<Element>();

const ORDER_SELECTOR = /:(?:nth-|first-|last-|only-|has\()|[+~]/u;

const MOVE_UNSURE: ReadonlySet<string> = new Set([
  "td",
  "th",
  "col",
  "colgroup",
]);

const NO_MOVES: ReadonlySet<Node> = new Set();

const NO_URLS: readonly string[] = [];

const changedBy = ({
  addedNodes,
  removedNodes,
  target,
  type,
}: MutationRecord): Element[] => {
  if (type === "attributes") {
    const el = elementOfNode(target);

    return el === null ? [] : [el];
  }

  return [...addedNodes, ...removedNodes].filter((node) => isElementNode(node));
};

const SHEETS = "style, link[rel~=stylesheet i]";

const changesSheet = ({
  addedNodes,
  removedNodes,
  target,
}: MutationRecord): boolean =>
  elementOfNode(target)?.localName === "style" ||
  [...addedNodes, ...removedNodes].some(
    (node) => isElementNode(node) && matchesOf(node, SHEETS)
  );

const orderSheet = (sheet: CSSStyleSheet): boolean => {
  try {
    return [...sheet.cssRules].some(orderRule);
  } catch {
    return true;
  }
};

const orderRule = (rule: CSSRule): boolean => {
  if (
    rule instanceof CSSStyleRule &&
    (ORDER_SELECTOR.test(rule.selectorText) ||
      rule.style.content.includes("counter"))
  ) {
    return true;
  }

  if (rule instanceof CSSImportRule) {
    return rule.styleSheet === null || orderSheet(rule.styleSheet);
  }

  return (
    "cssRules" in rule &&
    rule.cssRules instanceof CSSRuleList &&
    [...rule.cssRules].some(orderRule)
  );
};

const textOnly = (record: MutationRecord): boolean =>
  ![...record.addedNodes, ...record.removedNodes].some((node) =>
    isElementNode(node)
  );

const orderCss = (doc: Document): boolean =>
  [...DOC.styleSheets(doc), ...DOC.adoptedStyleSheets(doc)].some(orderSheet);

const snapshot = (issue: Issue): Issue => {
  if (issue.el.isConnected || clones.has(issue.el)) {
    return issue;
  }

  const clone = issue.el.cloneNode(false);

  if (!isElementNode(clone)) {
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

  const control = closestOf(el, CONTROL) ?? el;
  const name = accessibleName(control).name || textOf(control, TRIGGER_TEXT);
  const short = truncate(name, TRIGGER_TEXT);

  return `${verb} ${short ? `“${short}”` : `<${control.localName}>`}`;
};

const isAnimating = (): boolean =>
  DOC.getAnimations(document).some((animation) => {
    if (
      animation.playState !== "running" ||
      animation.timeline !== DOC.timeline(document)
    ) {
      return false;
    }

    return (
      animation.effect?.getComputedTiming().iterations !==
      Number.POSITIVE_INFINITY
    );
  });

const PAINTED =
  /^(?:color|background|opacity|filter|backdropFilter|transform|translate|scale|rotate|visibility|clipPath|mask|webkitMask|textShadow|fill|stroke|borderColor|outlineColor|textDecorationColor|webkitTextFillColor)/u;

const repaints = (animation: Animation): boolean =>
  animation.effect instanceof KeyframeEffect &&
  animation.effect
    .getKeyframes()
    .some((frame) =>
      Object.keys(frame).some((key) => PAINTED.test(key) || tints(key))
    );

const targetOf = (animation: Animation): Element | null =>
  animation.effect instanceof KeyframeEffect ? animation.effect.target : null;

const COVER_MIN_WIDTH = 40;
const COVER_MIN_HEIGHT = 16;

const nearText = (animation: Animation): boolean => {
  const el = targetOf(animation);

  if (
    el === null ||
    !el.isConnected ||
    (el.getClientRects().length === 0 &&
      getComputedStyle(el).display !== "contents")
  ) {
    return false;
  }

  if ((el.textContent ?? "").trim() !== "") {
    return true;
  }

  if (el instanceof SVGElement) {
    return false;
  }

  const box = el.getBoundingClientRect();

  return box.width >= COVER_MIN_WIDTH && box.height >= COVER_MIN_HEIGHT;
};

const isEditable = (el: Element): boolean =>
  (el instanceof HTMLElement && el.isContentEditable) ||
  EDITABLE.test(el.localName);

const memoIn =
  (store: Map<string, unknown>, opened?: () => void) =>
  <T>(key: string, create: () => T): T => {
    if (store.has(key)) {
      return store.get(key) as T;
    }

    if (store.size === 0) {
      opened?.();
    }

    const value = create();

    store.set(key, value);

    return value;
  };

const byIdIn = (el: Node, id: string): Element | null => {
  const scope = el.getRootNode();

  if (!(isDocumentNode(scope) || scope instanceof ShadowRoot)) {
    return null;
  }

  return DOC.compatMode(document) === "BackCompat"
    ? scope.querySelector(`#${CSS.escape(id)}`)
    : scope.getElementById(id);
};

const SHADOW_REASON =
  "inside a shadow root, where this check can't be sure; check it by hand";
const CLOBBER_REASON =
  "a form field's name hides a property of its form, so this could not be confirmed";

const STUB_REASON =
  "a script replaced DOM properties on this element or around it, so this could not be confirmed";

const PREPARE_RETRIES = 2;

const LATE_TRIES = 3;

const MAX_FLARED = 2000;

const MAX_LAYER_SEARCH = 200;

const TERMS = new Set(["dt", "dd"]);

const COLUMNS: ReadonlySet<string> = new Set(["col", "colgroup"]);

const tableOf = (el: Element): Element | null =>
  COLUMNS.has(el.localName) ? closestOf(el, "table") : null;

const HOST_CHECK_MS = 1000;
const HOST_CHECK_MAX_MS = 30_000;

const OBSERVED = {
  attributeOldValue: true,
  attributes: true,
  characterData: true,
  characterDataOldValue: true,
  childList: true,
  subtree: true,
} as const;

const hasElement = (nodes: NodeList): boolean => {
  for (const node of nodes) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      return true;
    }
  }

  return false;
};

const inShadow = (el: Element): boolean =>
  el.getRootNode() instanceof ShadowRoot;

const slottedUnder = (el: Element): Element[] => {
  if (!inShadow(el)) {
    return [];
  }

  const slots = [
    ...(el instanceof HTMLSlotElement ? [el] : []),
    ...el.querySelectorAll("slot"),
  ];

  return slots.flatMap((slot) =>
    slot instanceof HTMLSlotElement
      ? slot.assignedElements({ flatten: true })
      : []
  );
};

const composedContains = (scope: Element, el: Element): boolean => {
  for (let node: Element = el; ;) {
    if (scope.contains(node)) {
      return true;
    }

    const top = node.getRootNode();

    if (!(top instanceof ShadowRoot)) {
      return false;
    }

    node = top.host;
  }
};

const outermost = (tops: readonly Element[]): Element[] =>
  tops.filter(
    (top, index) =>
      tops.indexOf(top) === index &&
      !tops.some((other) => other !== top && composedContains(other, top))
  );

const elementOfNode = (node: Node): Element | null => {
  if (isElementNode(node)) {
    return node;
  }

  return node instanceof ShadowRoot ? node.host : parentOf(node);
};

const following = (node: Element, scope: Scope): Element | null => {
  for (let up: Element | null = node; up && up !== scope; up = parentOf(up)) {
    const next = nextSiblingOf(up);

    if (next) {
      return next;
    }
  }

  return null;
};

const firstElement = (node: Node | null): Element | null => {
  let at = node;

  while (at && !isElementNode(at)) {
    at = nodeAfter(at);
  }

  return at;
};

const neighbor = (node: Node | null, back: boolean): Element | null => {
  if (isElementNode(node)) {
    return node;
  }

  if (node instanceof CharacterData) {
    return back ? previousSiblingOf(node) : nextSiblingOf(node);
  }

  return null;
};

const sameData = (a: Finding["data"], b: Finding["data"]): boolean => {
  const left = Object.entries(a ?? {});

  return (
    left.length === Object.keys(b ?? {}).length &&
    left.every(([key, value]) => b?.[key] === value)
  );
};

const isImprove = (rule: Rule): boolean => rule.meta.tier === "improve";

const emptyLater = (ordered: boolean): Later => ({
  changed: [],
  document: false,
  els: [],
  full: false,
  ordered,
  page: false,
  ranks: [],
  removed: [],
  shifted: [],
  styleOnly: [],
  visited: [],
});

const mergeLater = (before: Later | null, next: Later): Later => {
  if (before === null || (next.ordered && next.full)) {
    return next;
  }

  const flags = new Map<Element, boolean>();

  for (const [index, el] of indexed(before.els)) {
    flags.set(el, before.styleOnly[index] === true);
  }

  const merged: Later = {
    changed: [...before.changed, ...next.changed],
    document: before.document || next.document,
    els: [],
    full: false,
    ordered: next.ordered,
    page: before.page || next.page,
    ranks: [],
    removed: [...before.removed, ...next.removed],
    shifted: [...new Set([...before.shifted, ...next.shifted])],
    styleOnly: [],
    visited: next.visited,
  };

  for (const [index, el] of indexed(next.els)) {
    const known = flags.get(el);
    const styleOnly = next.styleOnly[index] === true;

    flags.delete(el);
    merged.els.push(el);
    merged.ranks.push(next.ranks[index] ?? -1);
    merged.styleOnly.push(styleOnly && known !== false);
  }

  if (!next.ordered) {
    for (const [el, styleOnly] of flags) {
      merged.els.push(el);
      merged.ranks.push(-1);
      merged.styleOnly.push(styleOnly);
    }
  }

  return merged;
};

const isSkipped = (el: Element): boolean =>
  el.isConnected && checkVisibilityOf(el, SKIPPED_OPTIONS);

const hostOf = (scope: Scope): Element =>
  scope instanceof ShadowRoot ? scope.host : scope;

const shadowSafe = (rule: Rule, el: Element, finding: Finding): Finding => {
  if (finding.tier !== "certain") {
    return finding;
  }

  if (rule.meta.shadow !== true && inShadow(el)) {
    return { ...finding, reason: SHADOW_REASON, tier: "review" };
  }

  if (insideClobbered(el)) {
    return { ...finding, reason: CLOBBER_REASON, tier: "review" };
  }

  return stubbedAround(el)
    ? { ...finding, reason: STUB_REASON, tier: "review" }
    : finding;
};

const freshOf = (draft: Draft): Set<Element> => {
  const fresh = new Set<Element>();

  for (const issue of draft.values()) {
    if (issue) {
      fresh.add(issue.el);
    }
  }

  return fresh;
};

const rankIn =
  (order: Map<Element, number>) =>
  (issue: Issue): number =>
    issue.el === DOC.documentElement(document)
      ? -1
      : (order.get(issue.el) ?? Number.MAX_SAFE_INTEGER);

const groupIn =
  (order: Map<Element, number>, starts: number[]) =>
  (issue: Issue): number => {
    const rank = order.get(issue.el);

    if (rank === undefined) {
      return -1;
    }

    let low = 0;
    let high = starts.length;

    while (low < high) {
      const middle = Math.floor((low + high) / 2);

      if ((starts[middle] ?? 0) <= rank) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }

    return low - 1;
  };

const unconfirmed = (issue: Issue, result: false | string): Issue | null =>
  issue.tier === "improve"
    ? null
    : {
        ...issue,
        reason: result === false ? OVERLAP_REASON : result,
        tier: "review",
      };

const TICKED: ReadonlySet<string> = new Set(["checkbox", "radio"]);

const TICKABLE = [...TICKED]
  .map((type) => `input[type="${type}" i]`)
  .join(", ");

const matesOf = (el: HTMLInputElement): readonly Element[] => {
  const root = el.getRootNode();

  return el.type === "radio" &&
    el.name !== "" &&
    (root instanceof Document || root instanceof ShadowRoot)
    ? [
        ...root.querySelectorAll(
          `input[type="radio" i][name="${CSS.escape(el.name)}"]`
        ),
      ]
    : [el];
};

const shiftedFrom = (el: Element, from: DOMRect): boolean => {
  const { left, top } = el.getBoundingClientRect();

  return Math.abs(left - from.left) > SHIFT || Math.abs(top - from.top) > SHIFT;
};

const createEngine = (options: EngineOptions): Engine => {
  const { ignore, isOwn } = options;
  let { root } = options;
  const doc = root.ownerDocument;
  const whole = (): boolean =>
    root === DOC.body(doc) || root === DOC.documentElement(doc);
  const win = DOC.defaultView(doc) ?? window;

  const fail = (message: string, error: unknown, rule?: string): void => {
    if (options.onError) {
      options.onError(message, error, rule);
    } else {
      console.error(message, error);
    }
  };

  const listeners = new Set<Listener>();
  const resting = new Set<() => void>();
  const catalog = new Map(options.rules.map((rule) => [rule.meta.id, rule]));
  const ids = new WeakMap<Element, number>();
  const watchedShadows = new WeakSet<ShadowRoot>();
  const world = createWorld((shadow) => watchedShadows.has(shadow));
  const bareHosts = new Set<Element>();
  let hostsSeen = false;
  const waitingHosts = new Map<string, Set<Element>>();
  let hostTimer = 0;
  let hostDelay = HOST_CHECK_MS;
  const store = createStore();
  const issues = store.view;
  const renderedBefore = new WeakSet<Element>();
  const removedRoots: Node[] = [];
  const timeline: Kept[] = [];
  let timelineItems = 0;
  let last: Change | null = null;
  const stats: Stats = { checked: 0, checking: false, ms: 0, passes: 0 };
  const dirty = new Set<Element>();
  const shallow = new Set<Element>();
  const lateTries = new WeakMap<Element, number>();
  const touchedIds = new Set<string>();
  const damage = new Set<Element>();
  const painters = new Map<Element, Element | null>();
  const arrived = new Set<string>();
  const paintBoxes = new WeakMap<Element, Box | null>();
  const layers = new Set<Element>();
  const moved = new Set<Element>();
  let reinserted = false;
  const passthrough = new Set<Element>();
  const broken = new Set<string>();
  const refs = new Map<string, Set<Element>>();
  let linksSeen = false;
  let removedAt = new WeakMap<Node, Removal>();
  const cvContainers = new WeakSet<Element>();
  const slicer = createSlicer();
  const cvEvents = `on${CV_EVENT}` in HTMLElement.prototype;
  const passMemo = new Map<string, unknown>();
  const prepared = new Set<Prepare>();
  const retried = new Map<Prepare, number>();
  let eager = false;
  const cssMoved = cssWatcher();
  const sliceMemo = new Map<string, unknown>();
  const ignoreSelector = [`[${IGNORE_ATTR}]`, FOREIGN, ...ignore].join(", ");
  const memoIgnore = !ignore.some((selector) => /[:|\\]/u.test(selector));
  const ignoreAttrs = new Set([
    "class",
    "id",
    ...[...ignoreSelector.matchAll(/\[(?<name>[^\]=~|^$*\s]+)/gu)].map(
      (found) => (found.groups?.name ?? "").toLowerCase()
    ),
  ]);
  const ignoreMemo = new Map<Element, boolean>();
  let { target } = options;
  const { annotate, targetSize = DEFAULT_TARGET_SIZE, wcag = "2.2" } = options;
  let nextId = 1;
  let full = true;
  let documentDirty = true;
  let geometry = true;
  let running = false;
  let turns = 0;
  let flushing = false;
  let stopped = false;
  const leaveCopies = joinCopies();
  let lastSignal = 0;
  let lastHeavy = 0;
  let minorSignal = false;
  let lastScroll = 0;
  let lastMoved = 0;
  let lastInput = Number.NEGATIVE_INFINITY;
  let lastPress = Number.NEGATIVE_INFINITY;
  let lastSpot = { x: win.scrollX, y: win.scrollY };
  let scrollStart = Number.NEGATIVE_INFINITY;
  const restyles = new WeakMap<
    Element,
    { free: number; led: number; swept: number }
  >();

  const repainted = new WeakMap<Element, { free: number; led: number }>();

  const ledByScroll = (): boolean =>
    lastPress < lastScroll && performance.now() - lastScroll < LED_MS;

  const beforeScroll = (at: number): boolean =>
    at <= scrollStart &&
    scrollStart - at < SCROLL_LEAD_MS &&
    !(lastPress <= at && at - lastPress < SCROLL_GAP_MS);

  let firstSignal = 0;
  let timer = 0;
  let resizeTimer = 0;
  let changeId = 1;
  let mutations = 0;
  let relays = 0;
  let relaysFrom = 0;
  let relayRoom = RELAYS;
  let proofMs = 0;
  let strayedAt = Number.NEGATIVE_INFINITY;
  const strays = new WeakMap<Element, { at: number; tries: number }>();
  const proven = new WeakMap<Element, number>();
  const settledAt = new WeakMap<Element, number>();
  const drifters = new Set<Element>();
  const owed = new Map<Element, Set<Rule>>();
  let drifterTimer = 0;
  let removals = 0;
  let restyledAll = Number.NEGATIVE_INFINITY;
  let lastWidth = win.innerWidth;
  const pageAborts = new Map<boolean, number>();
  let visits = 0;
  let groupStarts: number[] = [];
  let walkRestyle = false;
  let noBox: Element | null = null;
  let passthroughReady = false;
  let restyle = false;
  let pageKeys = new Set<string>();
  let improvePageKeys = new Set<string>();
  let carry: Later | null = null;
  let lastFull = 0;
  let changedSinceFull = false;
  let sweepTimer = 0;
  let loadTimer = 0;
  let loadStuck = false;
  let pageStale = false;
  let waitingStale = false;
  let syncing = false;
  let staleSince = 0;
  let staleLast = 0;
  const shakenTiers = new Set<boolean>();
  let trigger: Trigger = {
    el: null,
    priority: FIRST_PRIORITY,
    verb: "first pass",
  };

  const ctx: RuleContext = {
    audits: (el) =>
      el !== DOC.documentElement(doc) &&
      composedContains(root, el) &&
      !ignored(el),
    byId: (el, id) => byIdIn(el, id),
    doc,
    get hosts() {
      return hostsSeen;
    },
    isOwn: (el) => isOwn(el),
    over: () => stopped,
    pass: memoIn(passMemo),
    passthrough,
    recheck: (el) => {
      world.shift();
      markDirty(el);
    },
    remeasure: (el) => {
      world.bump();
      addDamage(el);
    },
    rescan: (picture) => {
      if (picture === undefined) {
        rescanFor("image read", false);
      } else {
        arrived.add(picture);
        setTrigger("", "image read");
        schedule();
      }
    },
    shadowRootOf: (el) => shadowOf(el),
    slice: memoIn(sliceMemo, () => {
      microtask(() => {
        sliceMemo.clear();
      });
    }),
    get target() {
      return target;
    },
    targetSize,
    led: (els, since) => {
      let known = false;

      for (const el of els) {
        const { free = 0, led = 0 } = restyles.get(el) ?? {};

        const early = free > since && beforeScroll(free);

        if (
          free > since &&
          !early &&
          el !== DOC.documentElement(doc) &&
          el !== DOC.body(doc)
        ) {
          return false;
        }

        known ||= led > since || early;
      }

      return known ||
        win.scrollX !== lastSpot.x ||
        win.scrollY !== lastSpot.y ||
        ledByScroll()
        ? true
        : null;
    },
    swept: (els, since) => {
      const latest = { free: since, swept: since };

      for (const el of els) {
        const { free = 0, swept = 0 } = restyles.get(el) ?? {};

        latest.free = Math.max(latest.free, free);
        latest.swept = Math.max(latest.swept, swept);
      }

      return latest.free === latest.swept ? null : latest.swept > latest.free;
    },
    parked: (el, since) => {
      if (restyledAll > since) {
        return false;
      }

      const { free = 0, led = 0 } = repainted.get(el) ?? {};
      const latest = { free, led };

      for (let at: Element | null = el; at !== null; at = upOf(at)) {
        const restyled = restyles.get(at);

        latest.free = Math.max(latest.free, restyled?.free ?? 0);
        latest.led = Math.max(latest.led, restyled?.led ?? 0);
      }

      return latest.led > since && latest.free <= since;
    },
    win,
    world,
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
      !(el === DOC.documentElement(doc) ? whole() : composedContains(root, el))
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

  const holds = new Map<string, Set<object>>();

  const holdOf =
    (id: string): NonNullable<LiveContext["hold"]> =>
    () => {
      const token = {};
      const set = holds.get(id) ?? new Set<object>();

      set.add(token);
      holds.set(id, set);

      return () => {
        if (holds.get(id)?.delete(token) === true) {
          wakeResting();
        }
      };
    };

  const holding = (): boolean =>
    [...holds.values()].some((set) => set.size > 0);

  const turnOff = (id: string, error: unknown): void => {
    broken.add(id);
    holds.delete(id);

    fail(
      `pomitka: rule ${id} failed and is turned off until reload`,
      error,
      id
    );
  };

  const endLive = (id: string): void => {
    const stopLive = liveStops.get(id);

    liveStops.delete(id);

    try {
      stopLive?.();
    } catch (error) {
      fail(`pomitka: rule ${id} could not stop`, error, id);
    }

    holds.delete(id);
  };

  const breakLive = (id: string, error: unknown): void => {
    if (broken.has(id)) {
      return;
    }

    broken.add(id);
    endLive(id);
    turnOff(id, error);
  };

  const awaitLive = async (id: string, result: Promise<unknown>) => {
    try {
      await result;
    } catch (error) {
      breakLive(id, error);
    }
  };

  const guardOf =
    (id: string): LiveContext["guard"] =>
    (handler) =>
    (...args) => {
      if (broken.has(id) || stopped) {
        return;
      }

      try {
        const result = handler(...args);

        if (result instanceof NATIVE_PROMISE) {
          void awaitLive(id, result);
        }
      } catch (error) {
        breakLive(id, error);
      }
    };

  const liveCtxOf = (id: string): LiveContext =>
    Object.assign(Object.create(ctx) as RuleContext, {
      guard: guardOf(id),
      hold: holdOf(id),
      report,
    });

  const applyLive = (draft: Draft): void => {
    for (const [key, { el, finding }] of liveUpdates) {
      if (finding && el.isConnected) {
        draft.set(key, issueOf(key, el, finding));
      } else {
        draft.set(key, null);
      }
    }

    liveUpdates.clear();
  };

  const active = (scope: Rule["scope"]): Rule[] =>
    [...catalog.values()].filter(
      (rule) =>
        rule.scope === scope &&
        LEVEL_RANK[rule.meta.level] <= LEVEL_RANK[target]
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

  const regroups = (record: MutationRecord): boolean =>
    record.type === "attributes"
      ? ignoreAttrs.has((record.attributeName ?? "").toLowerCase())
      : record.type === "childList" &&
        (hasElement(record.addedNodes) || hasElement(record.removedNodes));

  const ignoredLive = (el: Element): boolean =>
    isOwn(el) || closestOf(el, ignoreSelector) !== null;

  const ignored = (el: Element): boolean => {
    const known = ignoreMemo.get(el);

    if (known !== undefined) {
      return known;
    }

    const value = ignoredLive(el);
    const top = el.getRootNode();

    if (
      memoIgnore &&
      (top === doc || (top instanceof ShadowRoot && watchedShadows.has(top)))
    ) {
      ignoreMemo.set(el, value);
    }

    return value;
  };

  const issueOf = (key: string, el: Element, finding: Finding): Issue => ({
    ...finding,
    el,
    first: store.get(key)?.first ?? Date.now(),
    key,
  });

  const keyOf = (el: Element, finding: Finding): string => {
    const attribute = finding.data?.attribute;

    return `${idOf(el)}:${finding.rule}${attribute === undefined ? "" : `:${attribute}`}`;
  };

  const runChecked = (rule: Rule, el: Element): RuleResult => {
    if (broken.has(rule.meta.id)) {
      return null;
    }

    try {
      return rule.check?.(el, ctx) ?? null;
    } catch (error) {
      if (insideClobbered(el) || stubbedAround(el) || hasClobberedForm(doc)) {
        return null;
      }

      turnOff(rule.meta.id, error);

      return null;
    }
  };

  const runOne = (rule: Rule, el: Element): RuleResult =>
    isClobbered(el) || isStubbed(el) ? null : runChecked(rule, el);

  const run = (rule: Rule, el: Element): Finding[] => toList(runOne(rule, el));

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

    if (waitingStale) {
      waitingStale = false;
      window.clearTimeout(timer);
      timer = 0;
    }

    if (!timer && !running) {
      firstSignal = now;
      timer = window.setTimeout(settle, QUIET_MS);
    }

    lastSignal = now;

    if (!minorSignal) {
      lastHeavy = now;
    }
  };

  const markDirty = (el: Element | null): void => {
    if (el && !ignored(el)) {
      dirty.add(el);
      schedule();
    }
  };

  const addDamage = (el: Element | null): void => {
    if (el && !ignored(el)) {
      damage.add(el);
      schedule();
    }
  };

  const addedIn = new WeakMap<Node, number>();
  const cameAndWent = new WeakSet<Node>();

  const noteVisit = ({ addedNodes, removedNodes }: MutationRecord): void => {
    for (const removed of removedNodes) {
      if (!running && addedIn.get(removed) === turns) {
        cameAndWent.add(removed);
      }

      addedIn.delete(removed);
    }

    for (const added of addedNodes) {
      cameAndWent.delete(added);

      if (!running) {
        addedIn.set(added, turns);
      }
    }
  };

  const markPainter = (el: Element | null, around: Element | null): void => {
    if (el && !isOwn(el)) {
      painters.set(el, painters.get(el) ?? around);
      schedule();
    }
  };

  const ending = new Map<Animation, () => void>();
  const stalls = new Map<Animation, number>();
  let settling = 0;
  const hooked = new WeakSet<Animation>();
  let endingFrom = 0;
  let lastSoon = 0;

  const unhook = (animation: Animation): void => {
    const done = ending.get(animation);

    if (done !== undefined) {
      animation.removeEventListener("finish", done);
      animation.removeEventListener("cancel", done);
      ending.delete(animation);
    }

    window.clearTimeout(stalls.get(animation));
    stalls.delete(animation);
  };

  const watchStall = (animation: Animation): void => {
    const left = Math.min(Math.max(leftOf(animation), 0), ENDING_MS);

    stalls.set(
      animation,
      window.setTimeout(() => {
        stalls.delete(animation);

        if (animation.playState === "running") {
          watchStall(animation);
        } else {
          ended(animation);
        }
      }, left + STALL_MS)
    );
  };

  const ended = (animation: Animation): void => {
    if (!ending.has(animation)) {
      return;
    }

    unhook(animation);

    const animated = targetOf(animation);

    settling += 1;

    window.setTimeout(() => {
      settling -= 1;

      if (!stopped) {
        world.bump();
        markDirty(animated);
        markAbove(animated);
        markPainter(animated, animated && parentOf(animated));
      }
    }, STALL_MS);
  };

  const dropEnding = (): void => {
    for (const animation of ending.keys()) {
      unhook(animation);
    }
  };

  const trackEnds = (): void => {
    for (const animation of DOC.getAnimations(document)) {
      if (
        hooked.has(animation) ||
        animation.playState !== "running" ||
        animation.timeline !== DOC.timeline(document)
      ) {
        continue;
      }

      if (!Number.isFinite(leftOf(animation)) || !repaints(animation)) {
        hooked.add(animation);

        continue;
      }

      if (!nearText(animation)) {
        continue;
      }

      hooked.add(animation);

      const done = (): void => {
        ended(animation);
      };

      ending.set(animation, done);
      animation.addEventListener("finish", done, { once: true });
      animation.addEventListener("cancel", done, { once: true });
      watchStall(animation);
    }
  };

  const endingSoon = (): boolean => {
    if (stopped) {
      return false;
    }

    trackEnds();

    let soon = false;

    for (const animation of ending.keys()) {
      if (animation.playState === "running") {
        soon ||= leftOf(animation) <= ENDING_MS;
      } else {
        ended(animation);
      }
    }

    const now = performance.now();

    if (!soon) {
      if (now - lastSoon > ENDING_BUDGET_MS) {
        endingFrom = 0;
      }

      return false;
    }

    lastSoon = now;

    if (endingFrom === 0) {
      endingFrom = now;
    }

    return now - endingFrom < ENDING_BUDGET_MS;
  };

  const stillEnding = (): boolean =>
    settling > 0 &&
    (endingFrom === 0 || performance.now() - endingFrom < ENDING_BUDGET_MS);

  const markShallow = (el: Element | null): void => {
    if (el && !ignored(el)) {
      shallow.add(el);
      schedule();
    }
  };

  const markTerm = (el: Element | null): void => {
    if (el && TERMS.has(el.localName)) {
      markShallow(el);
    }
  };

  const markListAround = (removed: Element, from: Element): void => {
    if (removed.localName === "li" || removed.querySelector("li") !== null) {
      markShallow(closestOf(from, "ul, ol, menu"));
    }
  };

  const markNameOwners = (node: Node | null): void => {
    const el = isElementNode(node) ? node : (node?.parentElement ?? null);

    if (!el) {
      return;
    }

    markShallow(flatClosestOf(el, HEADINGS));

    const owner = flatClosestOf(el, NAME_OWNERS);

    if (owner) {
      markShallow(owner);

      if (owner instanceof HTMLLabelElement && owner.control) {
        markShallow(owner.control);
      }

      if (owner === el) {
        const above = flatParentOf(el);

        markShallow(above === null ? null : flatClosestOf(above, NAME_OWNERS));
      }
    }

    for (
      let up: Element | null = el;
      up && up !== parentOf(root);
      up = parentOf(up)
    ) {
      if (domIdOf(up) !== "") {
        touchedIds.add(domIdOf(up));
      }
    }
  };

  const shadowOf = (el: Element): ShadowRoot | null => {
    if (isOwn(el)) {
      return null;
    }

    try {
      const shadow = options.shadowRootOf
        ? options.shadowRootOf(el)
        : el.shadowRoot;

      hostsSeen ||= shadow !== null;

      return shadow;
    } catch {
      return null;
    }
  };

  const slotHosts = new Map<Element, boolean>();

  const holdsLayer = (el: Element): boolean => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT);

    for (let at = 0; at < MAX_LAYER_SEARCH; at += 1) {
      const node = walker.currentNode;

      if (node instanceof Element && layers.has(node)) {
        return true;
      }

      if (walker.nextNode() === null) {
        break;
      }
    }

    return false;
  };

  const hadLayer = new WeakSet<Element>();

  const markGone = (removed: Element, around: Element): void => {
    if (cameAndWent.has(removed) && painters.get(removed) === null) {
      painters.delete(removed);
    } else {
      if (!paintBoxes.has(removed) && holdsLayer(removed)) {
        hadLayer.add(removed);
      }

      markPainter(removed, around);
    }
  };

  const markSlotHost = (host: Element): void => {
    if (shadowOf(host) !== null) {
      slotHosts.set(host, minorSignal && slotHosts.get(host) !== false);
    }
  };

  const markSlotOwners = (): void => {
    for (const [host, minor] of slotHosts) {
      minorSignal = minor;

      for (const slot of shadowOf(host)?.querySelectorAll("slot") ?? []) {
        markNameOwners(slot);
      }
    }

    minorSignal = false;
    slotHosts.clear();
  };

  const shadowLoads = new AbortController();

  const onShadowLoad = (event: Event): void => {
    onLoad(event);
  };

  const onShadowChange = (event: Event): void => {
    onChange(event);
  };

  const onShadowReset = (event: Event): void => {
    onReset(event);
  };

  const onShadowToggle = (event: Event): void => {
    onToggle(event);
  };

  const watchShadow = (shadow: ShadowRoot): void => {
    if (!watchedShadows.has(shadow)) {
      watchedShadows.add(shadow);
      observer.observe(shadow, OBSERVED);

      for (const type of ["load", "error"]) {
        shadow.addEventListener(type, onShadowLoad, {
          capture: true,
          signal: shadowLoads.signal,
        });
      }

      for (const [type, handler] of [
        ["toggle", onShadowToggle],
        ["change", onShadowChange],
        ["reset", onShadowReset],
      ] as const) {
        shadow.addEventListener(type, handler, {
          capture: true,
          signal: shadowLoads.signal,
        });
      }
    }
  };

  const films = watchFilms((el) => {
    relaid();

    if (inside(el)) {
      addDamage(el);
      markPainter(el, null);
    }
  });

  const registerRefs = (el: Element): void => {
    films.watch(el);

    if (!el.hasAttributes()) {
      return;
    }

    for (const name of REF_ATTRS) {
      if (hasAttrOf(el, name)) {
        linksSeen ||= LINK_ATTRS.has(name);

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
        return firstChildOf(node) ?? following(node, scope);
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

    if (isElementNode(parent) && parent.isConnected && scope.contains(parent)) {
      markDirty(parent);

      return parent === scope ? null : following(parent, scope);
    }

    markDirty(hostOf(scope));

    return null;
  };

  const holdsState = (el: Element): boolean =>
    renderedBefore.has(el) || store.holds(el) || passthrough.has(el);

  const leftovers = function* leftovers(top: Element): Generator<Element> {
    const stack: Element[] = [];

    const push = (from: Element): void => {
      for (const child of shadowOf(from)?.children ?? []) {
        stack.push(child);
      }

      for (const child of from.children) {
        stack.push(child);
      }
    };

    push(top);

    while (stack.length > 0) {
      const el = stack.pop();

      if (el) {
        if (holdsState(el)) {
          yield el;
        }

        push(el);
      }
    }
  };

  const walkScope = function* walkScope(
    scope: Scope,
    seen: Set<Element> | null
  ): Generator<Element> {
    if (isElementNode(scope)) {
      const own = shadowOf(scope);

      if (own) {
        watchShadow(own);
        yield* walkScope(own, seen);
      }
    }

    let node = firstChildOf(scope);

    while (node) {
      if (matchesOf(node, ignoreSelector)) {
        node = following(node, scope);

        continue;
      }

      if (seen?.has(node) === true) {
        node = firstChildOf(node) ?? following(node, scope);

        continue;
      }

      const stamp = removals;

      seen?.add(node);
      registerRefs(node);
      visits += 1;
      yield node;

      if (noBox === node && removals === stamp) {
        noBox = null;
        yield* leftovers(node);
        node = following(node, scope);

        continue;
      }

      const shadow = shadowOf(node);

      if (shadow) {
        bareHosts.delete(node);
        watchShadow(shadow);
        yield* walkScope(shadow, seen);
      } else if (tagOf(node).includes("-") && !isOwn(node)) {
        addBareHost(node);
      }

      node =
        removals === stamp
          ? (firstChildOf(node) ?? following(node, scope))
          : resume(node, scope, stamp);
    }
  };

  const elementsOf = function* elementsOf(
    scopes: Element[],
    singles: Element[],
    restyleWalk: boolean,
    seen: Set<Element> | null
  ): Generator<Element> {
    walkRestyle = restyleWalk;

    for (const scope of scopes) {
      if (!ignored(scope) && seen?.has(scope) !== true) {
        seen?.add(scope);
        registerRefs(scope);
        groupStarts.push(visits);
        visits += 1;
        yield scope;
        yield* walkScope(scope, seen);
      }
    }

    for (const el of singles) {
      if (!ignored(el) && seen?.has(el) !== true) {
        seen?.add(el);
        registerRefs(el);
        groupStarts.push(visits);
        visits += 1;
        yield el;
      }
    }

    walkRestyle = false;
  };

  const scrolling = (): boolean =>
    !stopped && performance.now() - lastScroll < QUIET_MS;

  const due = (weight?: number): boolean => !syncing && slicer.due(weight);

  const scrollBlocks = (): boolean => !syncing && scrolling();

  const busy = (): boolean => running && !stopped;

  const inFlush = (): boolean => flushing || busy();

  const waitForScroll = async (): Promise<void> => {
    while (scrollBlocks()) {
      await wait(QUIET_MS);
    }
  };

  const relaid = (): void => {
    dropEpoch();
    world.shift();
    prepared.clear();
    sliceMemo.clear();

    for (const key of passMemo.keys()) {
      if (!key.startsWith("css-index")) {
        passMemo.delete(key);
      }
    }
  };

  const openWindow = (now: number): void => {
    const calm = now - strayedAt > RELAY_MS;

    if (calm) {
      relayRoom = RELAYS;
    } else if (now - relaysFrom > RELAY_MS && relays >= relayRoom) {
      relayRoom = Math.floor(relayRoom / 2);
    }

    if (calm || now - relaysFrom > RELAY_MS) {
      relaysFrom = now;
      relays = 0;
      proofMs = 0;
    }
  };

  const wakeDrifters = (): void => {
    window.clearTimeout(drifterTimer);
    drifterTimer = 0;

    for (const drifter of drifters) {
      markDirty(drifter);
    }

    for (const el of owed.keys()) {
      if (!el.isConnected) {
        owed.delete(el);
      }
    }

    drifters.clear();
  };

  const owe = (el: Element, rule: Rule): void => {
    const rules = owed.get(el) ?? new Set<Rule>();

    rules.add(rule);
    owed.set(el, rules);
  };

  const repay = (el: Element, rule: Rule): void => {
    const rules = owed.get(el);

    rules?.delete(rule);

    if (rules?.size === 0) {
      owed.delete(el);
    }
  };

  const waitForRest = (el: Element): void => {
    drifters.add(el);
    drifterTimer ||= window.setTimeout(wakeDrifters, RELAY_MS);
  };

  const seatFor = (el: Element, work: PassWork): Seat => {
    if (work.done.has(el)) {
      return "go";
    }

    const stray = strays.get(el);
    const stance = stanceOf(el, ctx);

    if (stance === "roams") {
      return "loose";
    }

    if (stance === "still") {
      if (stray !== undefined && performance.now() - stray.at < RELAY_MS) {
        return "loose";
      }

      strays.delete(el);

      return "go";
    }

    const tries = stray?.tries ?? 0;

    const now = performance.now();

    openWindow(now);
    strayedAt = now;
    strays.set(el, { at: now, tries: tries + 1 });

    if (tries < RELAY_TRIES && relays < relayRoom) {
      relays += 1;
      relaid();

      return "retry";
    }

    return "loose";
  };

  const pauseWork = async (): Promise<void> => {
    await slicer.pause();
    await waitForScroll();
    sliceMemo.clear();
  };

  const confirmWith = (rule: Rule, el: Element): boolean | string => {
    if (!rule.confirm || broken.has(rule.meta.id)) {
      return true;
    }

    try {
      return rule.confirm(el, ctx);
    } catch (error) {
      if (isClobbered(el) || stubbedAround(el) || hasClobberedForm(doc)) {
        return false;
      }

      broken.add(rule.meta.id);

      fail(
        `pomitka: rule ${rule.meta.id} failed to confirm and is turned off until reload`,
        error,
        rule.meta.id
      );

      return false;
    }
  };

  const confirmAll = async (work: PassWork): Promise<boolean> => {
    const { confirmations, draft } = work;

    await waitForScroll();

    if (!(await proveAll(work))) {
      return false;
    }

    if (
      confirmations.length > 0 &&
      !passthroughReady &&
      !(await scanPassthrough())
    ) {
      return false;
    }

    for (const { el, key, rule } of confirmations) {
      if (due(CONFIRM_WEIGHT)) {
        await pauseWork();
      }

      if (stopped) {
        return false;
      }

      const issue = draft.get(key);

      if (issue && !el.isConnected) {
        draft.set(key, null);
      } else if (issue) {
        const result = confirmWith(rule, el);
        const { confirm: _confirm, ...rest } = issue;

        if (result === true) {
          draft.set(key, rest);
        } else {
          draft.set(key, unconfirmed(rest, result));
        }
      }
    }

    confirmations.length = 0;

    return true;
  };

  const place = (
    el: Element,
    rule: Rule,
    finding: Finding,
    draft: Draft,
    confirmations: Confirmation[]
  ): void => {
    if (isForeignTo(el)) {
      return;
    }

    const safe = shadowSafe(rule, el, finding);
    const key = keyOf(el, safe);

    draft.set(key, issueOf(key, el, safe));

    if (safe.confirm === true) {
      confirmations.push({ el, key, rule });
    }
  };

  const addPassthrough = (el: Element, style: CSSStyleDeclaration): void => {
    if (
      style.pointerEvents === "none" &&
      (style.position === "absolute" || style.position === "fixed")
    ) {
      passthrough.add(el);
    }
  };

  const markPassthrough = (el: Element): void => {
    if (cvEvents && !passthroughReady) {
      return;
    }

    const style = styleOf(el);

    if (
      !cvEvents &&
      style.contentVisibility === "auto" &&
      !cvContainers.has(el)
    ) {
      cvContainers.add(el);
      cvFallback.observe(el);
    }

    if (passthroughReady) {
      addPassthrough(el, style);
    }
  };

  const scanPassthrough = async (): Promise<boolean> => {
    const stack: Element[] = [root];

    while (stack.length > 0) {
      const el = stack.pop();

      if (el && !matchesOf(el, ignoreSelector)) {
        if (!SKIP.has(el.localName) && isRendered(el)) {
          addPassthrough(el, styleOf(el));
        }

        for (
          let child = el.lastElementChild;
          child;
          child = previousSiblingOf(child)
        ) {
          stack.push(child);
        }

        const shadow = shadowOf(el);

        for (
          let child = shadow?.lastElementChild ?? null;
          child;
          child = previousSiblingOf(child)
        ) {
          stack.push(child);
        }
      }

      if (due()) {
        await pauseWork();

        if (stopped) {
          return false;
        }
      }
    }

    passthroughReady = true;

    return true;
  };

  const held = new Set<Element>();

  const restingHeld = (rule: Rule, el: Element): boolean => {
    if (rule.scope !== "element" || rule.meta.input === true) {
      return false;
    }

    const tainted = hoverTainted(el, ctx);

    if (tainted || hoverLifts(el, ctx)) {
      held.add(el);
    }

    return tainted;
  };

  const releaseHeld = (): void => {
    sliceMemo.clear();

    for (const el of held) {
      if (!el.isConnected || !(hoverTainted(el, ctx) || hoverLifts(el, ctx))) {
        held.delete(el);

        if (el.isConnected) {
          setTrigger("hover", "hover", el);
          markDirty(el);
        }
      }
    }

    sliceMemo.clear();
  };

  const clearKeys = (
    el: Element,
    draft: Draft,
    only: readonly Rule[] | null
  ): void => {
    const keys = store.keysOf(el);

    if (!keys) {
      return;
    }

    for (const key of keys) {
      const rule = catalog.get(store.get(key)?.rule ?? "");

      if (
        rule?.scope === "element" &&
        (only === null || only.includes(rule)) &&
        !restingHeld(rule, el)
      ) {
        draft.set(key, null);
      }
    }
  };

  const heldBy = (rule: Rule, el: Element): Issue[] =>
    [...(store.keysOf(el) ?? [])]
      .map((key) => store.get(key))
      .filter((issue): issue is Issue => issue?.rule === rule.meta.id);

  const movesUnproven = (el: Element): boolean =>
    performance.now() - (proven.get(el) ?? Number.NEGATIVE_INFINITY) <
      RELAY_MS && stanceOf(el, ctx) === "strayed";

  const runLoose = (rule: Rule, el: Element, work: PassWork): Finding[] => {
    const known = heldBy(rule, el);
    const sure = known.filter(({ tier }) => tier === "certain");
    const from = sure.length > 0 ? el.getBoundingClientRect() : null;
    const reads = coverReads();
    const { undo, value } = undoable(() => toList(runChecked(rule, el)));
    const placedNow = value.map((finding) => shadowSafe(rule, el, finding));
    const fails = placedNow.filter(({ tier }) => tier === "certain");
    const left =
      value.length === 0 &&
      (known.length > 0 || proven.has(el)) &&
      outOfReach(el, el.getBoundingClientRect());

    if (left) {
      proven.delete(el);

      for (const issue of known) {
        if (issue.reason === CHANGED_REASON) {
          work.draft.set(issue.key, issue);
        }
      }
    }

    if (
      left ||
      (coverReads() === reads &&
        (fails.length > 0 || from === null || !shiftedFrom(el, from))) ||
      (fails.length === 0 && sure.length === 0)
    ) {
      repay(el, rule);

      return value;
    }

    const keys = [
      ...known.map(({ key }) => key),
      ...placedNow.map((finding) => keyOf(el, finding)),
    ];

    if (
      fails.length === sure.length &&
      fails.every((finding) => sureOf(keyOf(el, finding), finding))
    ) {
      repay(el, rule);
      work.riders.push({ el, keys, rule });

      return value;
    }

    undo();

    if (movesUnproven(el)) {
      repay(el, rule);
      waitForRest(el);
    } else {
      work.doubts.push({ el, keys, rule });
      work.order.set(el, visits);
    }

    for (const issue of known) {
      work.draft.set(issue.key, issue);
    }

    return known.length > 0
      ? []
      : value.filter(({ tier }) => tier !== "certain");
  };

  const provenAt = ({ el }: Doubt): number =>
    proven.get(el) ?? Number.NEGATIVE_INFINITY;

  const roomFor = (next: Doubt | undefined): number =>
    next && proven.has(next.el) ? PROOF_ROOM_MS : FIRST_ROOM_MS;

  const recentFails = (rule: Rule, el: Element): Issue[] =>
    performance.now() - (settledAt.get(el) ?? Number.NEGATIVE_INFINITY) <
    RELAY_MS
      ? heldBy(rule, el).filter(({ tier }) => tier === "certain")
      : [];

  const proveOne = ({ el, keys, rule }: Doubt, work: PassWork): void => {
    repay(el, rule);

    if (!el.isConnected) {
      return;
    }

    for (const key of keys) {
      work.draft.set(key, null);
    }

    proven.set(el, performance.now());

    const from = el.getBoundingClientRect();
    const { undo, value } = undoable(() => toList(runChecked(rule, el)));
    const recent = recentFails(rule, el);
    const fails = value.some(({ tier }) => tier === "certain");
    const strayed =
      (fails || recent.length > 0) &&
      outOfPlace(el, ctx) &&
      !slidAlone(el, ctx);
    const slipped = fails && strayed;
    const torn =
      recent.length > 0 && (strayed || (!fails && shiftedFrom(el, from)));

    if (slipped || torn) {
      undo();
    } else {
      settledAt.set(el, performance.now());
    }

    if (torn && !outOfReach(el, el.getBoundingClientRect())) {
      for (const issue of recent) {
        work.draft.set(issue.key, issue);
      }

      waitForRest(el);

      return;
    }

    for (const finding of value) {
      place(
        el,
        rule,
        slipped &&
          finding.tier === "certain" &&
          !sureOf(keyOf(el, finding), finding)
          ? { ...finding, reason: CHANGED_REASON, tier: "review" }
          : finding,
        work.draft,
        work.confirmations
      );
    }
  };

  const proveBatch = (queue: Doubt[], work: PassWork): void => {
    const first = queue.shift();

    if (first) {
      proveOne(first, work);
    }

    const from = performance.now();

    while (queue.length > 0 && performance.now() - from < PROOF_MS) {
      const next = queue.shift();

      if (next) {
        proveOne(next, work);
      }
    }
  };

  const proveAll = async (work: PassWork): Promise<boolean> => {
    const { doubts, riders } = work;

    work.doubts = [];
    work.riders = [];

    if (doubts.length === 0) {
      return true;
    }

    const queue = [
      ...doubts.toSorted((a, b) => Math.sign(provenAt(a) - provenAt(b)) || 0),
      ...riders,
    ];
    let fresh: { epoch: number; since: number } | null = null;

    while (queue.length > riders.length) {
      openWindow(performance.now());

      if (
        fresh === null ||
        reshapedSince(fresh.epoch, fresh.since) ||
        queue.some(({ el }) => stanceOf(el, ctx) !== "still")
      ) {
        if (proofMs >= roomFor(queue[0])) {
          break;
        }

        relaid();
        fresh = { epoch: mutations, since: performance.now() };
      }

      const from = performance.now();

      proveBatch(queue, work);
      proofMs += performance.now() - from;

      if (queue.length > riders.length) {
        await pauseWork();

        if (stopped) {
          return false;
        }
      }
    }

    for (const { el, rule } of queue.slice(0, -riders.length || undefined)) {
      if (!proven.has(el)) {
        owe(el, rule);
      }

      waitForRest(el);
    }

    return true;
  };

  const runAll = (
    el: Element,
    rules: readonly Rule[],
    work: PassWork,
    loose: boolean
  ): void => {
    for (const rule of rules) {
      if (restingHeld(rule, el)) {
        continue;
      }

      const found = loose
        ? runLoose(rule, el, work)
        : toList(runChecked(rule, el));

      for (const finding of found) {
        place(el, rule, finding, work.draft, work.confirmations);
      }
    }
  };

  const checkImprove = (
    el: Element,
    work: PassWork,
    restyleOnly: boolean
  ): void => {
    if (!el.isConnected || !isRendered(el)) {
      return;
    }

    clearKeys(el, work.draft, restyleOnly ? work.styleRules : work.rules);

    if (!isClobbered(el) && !isStubbed(el)) {
      runAll(
        el,
        (restyleOnly ? work.stylePlan : work.elementPlan)(el),
        work,
        false
      );
    }
  };

  const noteLayer = (el: Element, rendered: boolean): void => {
    if (rendered && OUT_OF_FLOW.has(styleOf(el).position)) {
      layers.add(el);
    } else {
      layers.delete(el);
    }
  };

  const noteDropped = (el: Element): void => {
    if (renderedBefore.delete(el)) {
      for (const rule of catalog.values()) {
        rule.dropped?.(el, ctx);
      }
    }
  };

  const comesLate = (el: Element, rendered: boolean): boolean => {
    const tries = lateTries.get(el) ?? 0;

    if (!rendered || tries >= LATE_TRIES || !uncharted(el, ctx)) {
      lateTries.delete(el);

      return false;
    }

    lateTries.set(el, tries + 1);
    markShallow(el);

    return true;
  };

  const checkOne = (
    el: Element,
    work: PassWork,
    restyleOnly: boolean,
    loose: boolean
  ): void => {
    if (isStubbed(el)) {
      return;
    }

    const rendered = el.isConnected && !SKIP.has(tagOf(el)) && isRendered(el);

    if (comesLate(el, rendered)) {
      return;
    }

    if (!loose || !rendered) {
      owed.delete(el);
    }

    const flipped = rendered !== renderedBefore.has(el);
    const restyled = restyleOnly && !flipped;
    const tier = restyled ? work.styleRules : work.rules;
    const every = restyled ? work.everyStyle : null;
    const only = rendered ? tier : every;

    if (rendered || !isSkipped(el)) {
      clearKeys(el, work.draft, only);
      passthrough.delete(el);
    }

    noteLayer(el, rendered);

    if (rendered) {
      renderedBefore.add(el);
      markPassthrough(el);

      const plan = restyled ? work.stylePlan : work.elementPlan;
      const rules = isClobbered(el) || isStubbed(el) ? [] : plan(el);

      runAll(el, rules, work, loose);
      work.later.els.push(el);
      work.later.ranks.push(visits);
      work.later.styleOnly.push(restyled);
    } else {
      noteDropped(el);

      if (
        el.isConnected &&
        !SKIP.has(el.localName) &&
        getComputedStyle(el).display === "none"
      ) {
        noBox = el;
      }
    }
  };

  const placeIn = (work: PassWork, el: Element, rank: number): void => {
    if (rank >= 0 && (store.holds(el) || work.draft.size > work.ranked)) {
      work.order.set(el, rank);
      work.ranked = work.draft.size;
    }
  };

  const checkElements = async (
    elements: Iterable<Element>,
    work: PassWork
  ): Promise<boolean> => {
    for (const el of elements) {
      let seat = unprepared(work) ? "retry" : seatFor(el, work);

      if (seat === "retry") {
        seat = await seated(el, work);
      }

      if (seat === "stop") {
        return false;
      }

      if (!work.done.has(el)) {
        checkOne(el, work, walkRestyle, seat === "loose");
      }

      if (work.rankAll) {
        work.visited.push(el);
      } else {
        placeIn(work, el, visits);
      }

      work.checked += 1;

      if (due()) {
        stats.checked = work.checked;
        await pauseWork();

        if (stopped) {
          return false;
        }

        if (
          work.batch &&
          performance.now() >= work.nextBatch &&
          !(await commitBatch(work))
        ) {
          return false;
        }
      }
    }

    return true;
  };

  const restyledByScroll = (el: Element): boolean => {
    const { free = 0, led = 0 } = restyles.get(el) ?? {};

    return led > free;
  };

  const boxAround = (el: Element): Box | null => {
    for (let at: Element | null = el; at !== null; at = upOf(at)) {
      const box = boxOf(at);

      if (box !== null || at === root) {
        return box;
      }
    }

    return null;
  };

  const boxBefore = (el: Element, around: Element | null): Box | null => {
    const known = paintBoxes.get(el);

    if (known) {
      return known;
    }

    if (around === null || !inside(around)) {
      return null;
    }

    return known === undefined && (hadLayer.has(el) || holdsLayer(el))
      ? boxAround(around)
      : boxOf(around);
  };

  const spotsOf = (painted: readonly [Element, Element | null][]): Spot[] => {
    const spots: Spot[] = [];
    const room = { left: MAX_FLARED };

    for (const [el, around] of painted) {
      if (el.isConnected && (!inside(el) || ignored(el))) {
        continue;
      }

      const table = tableOf(el);
      const now = el.isConnected ? reachOf(table ?? el, room) : null;
      const known = paintBoxes.get(el) ?? null;
      const before = boxBefore(el, around);
      const from = el.isConnected ? (table ?? upOf(el)) : around;

      if (el.isConnected) {
        paintBoxes.set(el, now);
      } else {
        paintBoxes.delete(el);
      }

      const boxes = [now, before].filter((box) => box !== null);

      if (boxes.length > 0 && from !== null && inside(from)) {
        spots.push({
          boxes,
          from,
          led: restyledByScroll(el),
          past: known === null && now !== null ? spreadOf(now) : null,
        });
      }
    }

    return spots;
  };

  const groundOf = ({ boxes, from }: Spot): Element => {
    for (let at: Element | null = from; at !== null && at !== root;) {
      const box = boxOf(at);

      if (box !== null && boxes.every((inner) => encloses(box, inner))) {
        return at;
      }

      at = upOf(at);
    }

    return root;
  };

  const scopesOf = (
    spots: readonly Spot[],
    areas: readonly Box[]
  ): Element[] => {
    const grounds = outermost(spots.map(groundOf));
    const raised = [...layers].filter((layer) => {
      if (!layer.isConnected || !inside(layer) || ignored(layer)) {
        layers.delete(layer);

        return false;
      }

      const box = boxOf(layer);

      return (
        (box === null || meets(box, areas)) &&
        !grounds.some((ground) => composedContains(ground, layer))
      );
    });

    return outermost([...grounds, ...raised]);
  };

  const nodesOf = function* nodesOf(
    scope: Scope,
    skip: ReadonlySet<Element>
  ): Generator<Element> {
    const own = isElementNode(scope) ? shadowOf(scope) : null;

    if (own) {
      yield* nodesOf(own, skip);
    }

    let node = firstChildOf(scope);

    while (node) {
      if (skip.has(node) || matchesOf(node, ignoreSelector)) {
        node = following(node, scope);

        continue;
      }

      yield node;

      const shadow = shadowOf(node);

      if (shadow) {
        yield* nodesOf(shadow, skip);
      }

      node = firstChildOf(node) ?? following(node, scope);
    }
  };

  const flaggedIn = (
    areas: readonly Box[],
    skip: ReadonlySet<Element>
  ): Element[] => {
    const flagged = new Set<Element>();

    for (const { el } of issues.values()) {
      if (el.isConnected && !skip.has(el) && bearsInk(el)) {
        flagged.add(el);
      }
    }

    return [...flagged].filter((node) => {
      const box = inkBox(node);

      return box !== null && meets(box, areas);
    });
  };

  const noteRepaint = (el: Element, box: Box, spots: readonly Spot[]): void => {
    const free = spots.some((spot) => !spot.led && meets(box, spot.boxes));

    repainted.set(el, {
      free: 0,
      led: 0,
      ...repainted.get(el),
      [free ? "free" : "led"]: performance.now(),
    });
  };

  const underPainted = async ({
    list,
    skip,
  }: Painted): Promise<Element[] | null> => {
    const spots = spotsOf(list);
    const areas = spots.flatMap((spot) => spot.boxes);
    const past = spots.flatMap((spot) => spot.past ?? []);
    const found = past.length === 0 ? [] : flaggedIn(past, skip);

    for (const scope of scopesOf(spots, areas)) {
      if (skip.has(scope)) {
        continue;
      }

      for (const el of [scope, ...nodesOf(scope, skip)]) {
        const box = bearsInk(el) ? inkBox(el) : null;

        if (box !== null && meets(box, areas)) {
          noteRepaint(el, box, spots);
          found.push(el);
        }

        if (due()) {
          await pauseWork();

          if (stopped) {
            return null;
          }
        }
      }
    }

    return found;
  };

  const withArea = function* withArea(
    first: Iterable<Element>,
    extra: readonly Element[],
    seen: Set<Element>
  ): Generator<Element> {
    yield* first;

    for (const el of extra) {
      if (el.isConnected && !seen.has(el) && !ignored(el)) {
        seen.add(el);
        groupStarts.push(visits);
        visits += 1;
        yield el;
      }
    }
  };

  const checkWithArea = async (
    elements: Iterable<Element>,
    painted: Painted,
    wide: boolean,
    work: PassWork
  ): Promise<boolean> => {
    const extra = wide ? [] : await underPainted(painted);

    return (
      extra !== null &&
      (await checkElements(withArea(elements, extra, work.seen), work))
    );
  };

  const shiftedOf = function* shiftedOf(
    tops: readonly Element[],
    seen: Set<Element>
  ): Generator<Element> {
    for (const top of tops) {
      if (top.isConnected && !ignored(top)) {
        if (!seen.has(top)) {
          seen.add(top);
          yield top;
        }

        yield* walkScope(top, seen);
      }
    }
  };

  const recheckShifted = (el: Element, work: PassWork): void => {
    if (store.holds(el)) {
      work.reorder = true;
    }

    if (!renderedBefore.has(el)) {
      return;
    }

    if (!work.improve) {
      work.later.shifted.push(el);
    }

    const rules = work.shiftPlan(el);

    if (rules.length === 0) {
      return;
    }

    clearKeys(el, work.draft, rules);

    for (const rule of rules) {
      if (restingHeld(rule, el)) {
        continue;
      }

      for (const finding of toList(runOne(rule, el))) {
        place(el, rule, finding, work.draft, work.confirmations);
      }
    }
  };

  const checkShifted = async (work: PassWork): Promise<boolean> => {
    if (work.shifted.length === 0 && !reinserted) {
      return true;
    }

    for (const el of shiftedOf(work.shifted, work.seen)) {
      recheckShifted(el, work);

      if (due()) {
        await pauseWork();

        if (stopped) {
          return false;
        }
      }
    }

    work.shifted = [];
    work.reorder ||= reinserted;
    reinserted = false;

    if (work.reorder && store.view.size > 0) {
      store.unsort();
    }

    return true;
  };

  const noteHost = (el: Element): void => {
    if (!hostsSeen) {
      hostsSeen = el.shadowRoot !== null || tagOf(el).includes("-");
    }
  };

  const passedOver = (frames: Frame[], frame: Frame, el: Element): boolean => {
    if (isStubbed(el)) {
      frames.push({
        clear: frame.clear,
        misses: 0,
        near: false,
        next: firstChildOf(el),
      });

      return true;
    }

    return (
      isClobbered(el) ||
      (frame.clear ? isOwn(el) || matchesOf(el, ignoreSelector) : ignored(el))
    );
  };

  const nearViewport = function* nearViewport(
    from: Element
  ): Generator<Element | null> {
    const margin = innerHeight;
    const frames: Frame[] = [
      {
        clear: closestOf(from, ignoreSelector) === null,
        misses: 0,
        near: false,
        next: firstChildOf(from),
      },
    ];
    let budget = VIEWPORT_BUDGET;

    while (frames.length > 0 && budget > 0) {
      const frame = frames.at(-1);
      const el = frame?.next ?? null;

      if (!frame || !el) {
        frames.pop();

        continue;
      }

      frame.next = nextSiblingOf(el);
      budget -= 1;
      noteHost(el);

      if (passedOver(frames, frame, el)) {
        yield null;

        continue;
      }

      const rect = el.getBoundingClientRect();
      const empty = rect.width === 0 && rect.height === 0;
      const near =
        rect.bottom >= -margin &&
        rect.top <= innerHeight + margin &&
        rect.right >= 0 &&
        rect.left <= innerWidth;

      yield near && !empty ? el : null;

      if (near || empty) {
        const shadow = shadowOf(el);

        frame.misses = 0;
        frame.near ||= near;

        frames.push({
          clear: true,
          misses: 0,
          near: false,
          next: firstChildOf(el),
        });

        if (shadow) {
          frames.push({
            clear: true,
            misses: 0,
            near: false,
            next: firstChildOf(shadow),
          });
        }
      } else {
        frame.misses += 1;

        if (frame.near && frame.misses > MISS_LIMIT) {
          frame.next = null;
        }
      }
    }
  };

  const unprepared = (work: PassWork): boolean =>
    work.pending.size > 0 ||
    work.rules.some(
      ({ meta, prepare }) =>
        prepare !== undefined && !prepared.has(prepare) && !broken.has(meta.id)
    );

  const prepareWith = async (prepare: Prepare): Promise<boolean> => {
    prepared.add(prepare);

    const epoch = mutations;
    const since = performance.now();

    const retry = (): boolean => {
      const tries = retried.get(prepare) ?? 0;

      if (tries >= PREPARE_RETRIES) {
        return false;
      }

      retried.set(prepare, tries + 1);
      prepared.delete(prepare);

      return true;
    };

    try {
      const steps = prepare(ctx);

      for (let step = steps.next(); ; step = steps.next()) {
        if (step.done === true) {
          if (reshapedSince(epoch, since)) {
            retry();
          } else {
            step.value();
          }

          return true;
        }

        if (step.value !== undefined || due()) {
          await (step.value ?? pauseWork());

          if (stopped) {
            return false;
          }

          if (reshapedSince(epoch, since) && retry()) {
            return true;
          }
        }
      }
    } catch {
      return true;
    }
  };

  const ready = async (
    rules: readonly Rule[],
    pending: Set<Prepare> | null
  ): Promise<boolean> => {
    for (const { prepare } of rules) {
      if (prepare && !prepared.has(prepare)) {
        pending?.delete(prepare);

        if (!(await prepareWith(prepare))) {
          return false;
        }
      }
    }

    return true;
  };

  const readyFor = async (el: Element, work: PassWork): Promise<boolean> => {
    if (work.done.has(el) || !el.isConnected || !isRendered(el)) {
      return true;
    }

    const rules = work.elementPlan(el);

    for (const { prepare } of rules) {
      if (prepare && prepared.has(prepare)) {
        work.pending.delete(prepare);
      }
    }

    return await ready(rules, work.pending);
  };

  const seated = async (el: Element, work: PassWork): Promise<Seat> => {
    for (;;) {
      if (unprepared(work) && !(await readyFor(el, work))) {
        return "stop";
      }

      const seat = seatFor(el, work);

      if (seat !== "retry") {
        return seat;
      }
    }
  };

  const checkViewport = async (work: PassWork): Promise<boolean> => {
    for (const el of nearViewport(root)) {
      let seat: Seat = "go";

      if (el) {
        seat = unprepared(work) ? "retry" : seatFor(el, work);
      }

      if (el && seat === "retry") {
        seat = await seated(el, work);
      }

      if (seat === "stop") {
        return false;
      }

      if (el && !work.done.has(el)) {
        work.done.add(el);

        checkOne(el, work, walkRestyle, seat === "loose");
      }

      if (due()) {
        await pauseWork();

        if (stopped) {
          return false;
        }
      }
    }

    return await commitBatch(work);
  };

  const changedSince = (epoch: number, since: number): boolean =>
    mutations !== epoch || lastMoved > since;

  const reshapedSince = (epoch: number, since: number): boolean =>
    mutations !== epoch || lastScroll > since;

  const drive = async (
    rule: Rule,
    strict: boolean
  ): Promise<Finding[] | null> => {
    if (broken.has(rule.meta.id)) {
      return [];
    }

    if (eager && !(await ready([rule], null))) {
      return null;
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

        if (due(step.value ?? 1)) {
          await pauseWork();

          if (stopped || (strict && changedSince(epoch, since))) {
            steps.return([]);

            return null;
          }
        }
      }
    } catch (error) {
      if (hasClobberedForm(doc)) {
        return [];
      }

      turnOff(rule.meta.id, error);

      return [];
    }
  };

  const tierOf = (scope: Rule["scope"], improve: boolean): Rule[] =>
    active(scope).filter((rule) => isImprove(rule) === improve);

  const markStale = (): void => {
    const now = performance.now();

    pageStale = true;
    staleSince ||= now;
    staleLast = now;
  };

  const doubtedOf = (key: string, el: Element, finding: Finding): Issue => {
    const before = store.get(key);

    return before?.tier === "certain"
      ? before
      : issueOf(key, el, {
          ...finding,
          reason: CHANGED_REASON,
          tier: "review",
        });
  };

  const sureOf = (key: string, finding: Finding): boolean => {
    const before = store.get(key);

    return before?.tier === "certain" && sameData(before.data, finding.data);
  };

  const checkPage = async (
    draft: Draft,
    improve: boolean,
    confirmations: Confirmation[]
  ): Promise<PageRun> => {
    const strict = (pageAborts.get(improve) ?? 0) < PAGE_RETRIES;
    const epoch = mutations;
    const since = performance.now();
    const found: { finding: Finding; el: Element; rule: Rule }[] = [];

    for (const rule of tierOf("page", improve)) {
      const findings = await drive(rule, strict);

      if (findings === null) {
        pageAborts.set(
          improve,
          (pageAborts.get(improve) ?? 0) + (stopped ? 0 : 1)
        );

        return "aborted";
      }

      for (const { node, ...finding } of findings) {
        found.push({ el: node ?? root, finding, rule });
      }
    }

    const shaken = changedSince(epoch, since);
    const keys = new Set<string>();
    let outcome: PageRun = "clean";

    pageAborts.delete(improve);

    for (const { el, finding, rule } of found) {
      if (!ignored(el)) {
        const doubted = shaken && finding.tier === "certain";
        const key = keyOf(el, finding);
        const issue =
          doubted && !sureOf(key, finding)
            ? doubtedOf(key, el, finding)
            : issueOf(key, el, finding);

        if (doubted) {
          outcome = "shaken";
        }

        keys.add(key);

        draft.set(key, issue);

        if (issue.confirm === true) {
          confirmations.push({ el, key, rule });
        }
      }
    }

    for (const key of improve ? improvePageKeys : pageKeys) {
      if (!keys.has(key)) {
        draft.set(key, null);
      }
    }

    if (improve) {
      improvePageKeys = keys;
    } else {
      pageKeys = keys;
    }

    return outcome;
  };

  const driveRegion = async (
    rule: Rule,
    changed: Element[],
    removed: Node[]
  ): Promise<{ findings: Finding[]; owners: readonly Element[] } | null> => {
    if (broken.has(rule.meta.id) || !rule.region) {
      return { findings: [], owners: [] };
    }

    if (eager && !(await ready([rule], null))) {
      return null;
    }

    try {
      const steps = rule.region(changed, removed, ctx);

      for (let step = steps.next(); ; step = steps.next()) {
        if (step.done === true) {
          return step.value;
        }

        if (due(step.value ?? 1)) {
          await pauseWork();

          if (stopped) {
            steps.return(null);

            return null;
          }
        }
      }
    } catch (error) {
      if (hasClobberedForm(doc)) {
        return { findings: [], owners: [] };
      }

      turnOff(rule.meta.id, error);

      return { findings: [], owners: [] };
    }
  };

  const checkRegion = async (
    draft: Draft,
    changed: Element[],
    removed: Node[],
    improve: boolean,
    confirmations: Confirmation[]
  ): Promise<boolean> => {
    const rules = tierOf("page", improve);
    const tierKeys = improve ? improvePageKeys : pageKeys;
    const epoch = mutations;
    const since = performance.now();

    for (const rule of rules) {
      const area = await driveRegion(rule, changed, removed);

      if (area === null) {
        return false;
      }

      const shaken = changedSince(epoch, since);

      for (const owner of area.owners) {
        for (const key of store.keysOf(owner) ?? []) {
          if (store.get(key)?.rule === rule.meta.id) {
            draft.set(key, null);
            tierKeys.delete(key);
          }
        }
      }

      for (const { node, ...finding } of area.findings) {
        const el = node ?? root;

        if (!ignored(el)) {
          const key = keyOf(el, finding);
          const issue =
            finding.tier === "certain" && (shaken || !sureOf(key, finding))
              ? doubtedOf(key, el, finding)
              : issueOf(key, el, finding);

          tierKeys.add(key);

          draft.set(key, issue);

          if (issue.confirm === true) {
            confirmations.push({ el, key, rule });
          }
        }
      }
    }

    if (rules.length > 0) {
      markStale();
    }

    return true;
  };

  const catchUpDue = (): boolean => {
    const now = performance.now();

    return (
      pageStale &&
      (now >= staleSince + CATCH_UP_MAX_MS ||
        (damage.size === 0 &&
          removedRoots.length === 0 &&
          now >= staleLast + CATCH_UP_MS))
    );
  };

  const staleDueAt = (): number =>
    Math.min(staleLast + CATCH_UP_MS, staleSince + CATCH_UP_MAX_MS);

  const onWindowLoad = (): void => {
    window.clearTimeout(loadTimer);
    loadTimer = 0;
    documentDirty = true;
    schedule();
  };

  const onLoadWait = (): void => {
    loadStuck = DOC.readyState(document) !== "loading";
    onWindowLoad();
  };

  const stillLoading = (): boolean => {
    if (DOC.readyState(document) === "complete") {
      return false;
    }

    window.addEventListener("load", onWindowLoad, { once: true });

    if (loadStuck) {
      return false;
    }

    loadTimer ||= window.setTimeout(onLoadWait, LOAD_WAIT_MS);

    return true;
  };

  const checkDocument = (draft: Draft, improve: boolean): void => {
    if (!whole() || stillLoading()) {
      return;
    }

    const html = DOC.documentElement(document);

    for (const key of store.keysOf(html) ?? []) {
      const rule = catalog.get(store.get(key)?.rule ?? "");

      if (rule?.scope === "document" && isImprove(rule) === improve) {
        draft.set(key, null);
      }
    }

    for (const rule of tierOf("document", improve)) {
      for (const finding of run(rule, html)) {
        const key = keyOf(html, finding);

        draft.set(key, issueOf(key, html, finding));
      }
    }
  };

  const recordChange = (change: Change): void => {
    const items = itemsOf(change);

    last = change;
    timeline.push({ items, ref: new WeakRef(change) });
    timelineItems += items;
    changeId += 1;

    while (
      timeline.length > 1 &&
      (timeline.length > TIMELINE_CAP || timelineItems > TIMELINE_ITEMS)
    ) {
      timelineItems -= timeline.shift()?.items ?? 0;
    }
  };

  const detachTimeline = (): void => {
    for (const kept of timeline) {
      const change = kept.ref.deref();

      if (!change) {
        continue;
      }

      for (const list of [change.added, change.changed, change.resolved]) {
        for (const [index, issue] of indexed(list)) {
          if (!issue.el.isConnected) {
            list[index] = snapshot(issue);
          }
        }
      }
    }
  };

  const hasWork = (): boolean =>
    carry !== null ||
    dirty.size > 0 ||
    shallow.size > 0 ||
    touchedIds.size > 0 ||
    damage.size > 0 ||
    painters.size > 0 ||
    arrived.size > 0 ||
    moved.size > 0 ||
    pageStale ||
    removedRoots.length > 0 ||
    full ||
    restyle ||
    geometry ||
    liveUpdates.size > 0 ||
    documentDirty;

  const onlyStale = (): boolean => {
    const stale = pageStale;

    pageStale = false;

    const other = hasWork();

    pageStale = stale;

    return stale && !other;
  };

  const profiled = (issue: Issue): Issue => {
    if (wcag !== "2.1" || issue.tier === "improve") {
      return issue;
    }

    const sc = issue.wcag ?? catalog.get(issue.rule)?.meta.wcag ?? "";

    return NEW_IN_22.has(sc)
      ? { ...issue, reason: NOT_IN_21_REASON, tier: "review" }
      : issue;
  };

  const annotateDraft = (draft: Draft): void => {
    if (wcag === "2.2" && annotate === undefined) {
      return;
    }

    for (const [key, issue] of draft) {
      if (issue) {
        const profiledIssue = profiled(issue);
        const next = annotate ? annotate(profiledIssue) : profiledIssue;

        if (next !== issue) {
          draft.set(key, next);
        }
      }
    }
  };

  const refresh = (): void => {
    if (annotate === undefined || stopped) {
      return;
    }

    const draft: Draft = new Map();

    for (const issue of store.all()) {
      const next = annotate(issue);

      if (next.answered !== issue.answered) {
        draft.set(issue.key, next);
      }
    }

    if (draft.size === 0) {
      return;
    }

    const { added, changed, resolved } = store.apply(
      draft,
      "append",
      () => 0,
      () => 0
    );

    recordChange({
      added,
      at: Date.now(),
      changed,
      id: changeId,
      resolved,
      trigger: "answer",
    });

    for (const listener of listeners) {
      try {
        listener(true, true);
      } catch (error) {
        fail("pomitka: a subscriber failed", error);
      }
    }
  };

  const publish = (
    work: PassWork,
    placement: Placement,
    mode: Publish
  ): void => {
    const partial = mode !== "done";

    annotateDraft(work.draft);

    const { added, changed, resolved } = store.apply(
      work.draft,
      placement,
      rankIn(work.order),
      groupIn(work.order, groupStarts)
    );

    work.draft.clear();
    work.ranked = 0;

    const anyChange =
      added.length > 0 || resolved.length > 0 || changed.length > 0;
    const first = stats.passes === 0 && !partial && !work.announced;

    if (anyChange || first) {
      recordChange({
        added,
        at: Date.now(),
        changed,
        id: changeId,
        resolved: resolved.map(snapshot),
        trigger: work.label,
      });

      work.announced = true;
    }

    if (work.removed) {
      detachTimeline();
    }

    if (mode === "core") {
      stats.wcagMs = Math.round(performance.now() - work.started);
    }

    if (!partial) {
      removedAt = new WeakMap();
      stats.checked = work.checked;
      stats.ms = Math.round(performance.now() - work.started);
      stats.passes += 1;
      stats.checking = false;
      running = false;
    }

    for (const listener of listeners) {
      try {
        listener(
          anyChange || first || (!partial && stats.passes === 1),
          partial
        );
      } catch (error) {
        fail("pomitka: a subscriber failed", error);
      }
    }

    if (!partial && hasWork()) {
      schedule();
    }

    if (!partial) {
      planSweep();
      wakeResting();
    }
  };

  const planSweep = (): void => {
    if (!changedSinceFull || sweepTimer !== 0 || stopped) {
      return;
    }

    sweepTimer = window.setTimeout(
      () => {
        sweepTimer = 0;

        if (!stopped && changedSinceFull) {
          setTrigger("", "background sweep");
          full = true;
          schedule();
        }
      },
      Math.max(0, lastFull + SWEEP_MS - performance.now())
    );
  };

  const commitBatch = async (work: PassWork): Promise<boolean> => {
    if (!(await confirmAll(work))) {
      return false;
    }

    publish(work, "append", "batch");
    work.nextBatch = performance.now() + BATCH_MS;

    return true;
  };

  const inside = (el: Element): boolean =>
    el.isConnected && composedContains(root, el);

  const touched = (singles: Element[]): void => {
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

    touchedIds.clear();
  };

  const gather = (
    wasFull: boolean,
    wasRestyle: boolean,
    work: PassWork
  ): Iterable<Element> => {
    const scopes = [...dirty].filter(inside);
    const singles = [...shallow].filter(inside);
    const shifted = wasFull ? [] : [...moved].filter(inside);

    touched(singles);

    if (wasFull) {
      refs.clear();
    }

    dirty.clear();
    shallow.clear();
    moved.clear();

    if (shifted.length > 0 && orderCss(doc)) {
      for (const el of shifted) {
        scopes.push(el);
      }

      reinserted = true;
    } else {
      work.shifted = shifted;
    }

    if (wasFull || wasRestyle) {
      return elementsOf([root], [], !wasFull, null);
    }

    return elementsOf(scopes, singles, false, work.seen);
  };

  const dropElement = (el: Element, draft: Draft): void => {
    for (const key of store.keysOf(el) ?? []) {
      draft.set(key, null);
    }

    held.delete(el);
    passthrough.delete(el);
    layers.delete(el);
    bareHosts.delete(el);
    waitingHosts.get(el.localName)?.delete(el);
    noteDropped(el);
  };

  const dropSubtree = (top: Node, draft: Draft): void => {
    const stack: Node[] = [top];

    while (stack.length > 0) {
      const node = stack.pop();

      if (isElementNode(node)) {
        dropElement(node, draft);

        for (const child of shadowOf(node)?.children ?? []) {
          stack.push(child);
        }

        for (const child of node.children) {
          stack.push(child);
        }
      }
    }
  };

  const pruneAll = (draft: Draft): void => {
    for (const el of held) {
      if (!el.isConnected) {
        held.delete(el);
      }
    }

    for (const el of passthrough) {
      if (!el.isConnected) {
        passthrough.delete(el);
      }
    }

    for (const el of layers) {
      if (!el.isConnected) {
        layers.delete(el);
      }
    }

    for (const issue of store.all()) {
      if (
        issue.el !== DOC.documentElement(document) &&
        (!inside(issue.el) || ignored(issue.el))
      ) {
        noteDropped(issue.el);
        draft.set(issue.key, null);
      }
    }
  };

  const prune = (draft: Draft, wasFull: boolean): Node[] => {
    const removed = removedRoots.splice(0);

    if (wasFull || store.view.size <= SMALL_STORE) {
      pruneAll(draft);
    } else {
      for (const node of removed) {
        if (!node.isConnected) {
          dropSubtree(node, draft);
        }
      }
    }

    return removed;
  };

  const flush = async (): Promise<void> => {
    if (queued.length > 0) {
      drainRecords();
      window.clearTimeout(timer);
      timer = 0;
      waitingStale = false;
    }

    holdEpoch();
    flushing = true;
    trackEnds();

    try {
      if (arrived.size > 0 && !stopped) {
        await findPictured();
      }

      await pass();
    } catch (error) {
      fail("pomitka: a pass failed", error);
    } finally {
      flushing = false;
      releaseEpoch();
      passMemo.clear();
      prepared.clear();
      retried.clear();
      sliceMemo.clear();
      running = false;
      stats.checking = false;

      if (hasWork()) {
        schedule();
      }
    }
  };

  const rankVisited = async (work: PassWork): Promise<boolean> => {
    const fresh = freshOf(work.draft);

    work.order.clear();

    let index = 0;

    for (const el of work.visited) {
      if (store.holds(el) || fresh.has(el)) {
        work.order.set(el, index);
      }

      index += 1;

      if (due()) {
        await pauseWork();

        if (stopped) {
          return false;
        }
      }
    }

    work.visited = [];

    return true;
  };

  const rankAll = async (work: PassWork): Promise<boolean> => {
    const fresh = freshOf(work.draft);

    work.order.clear();

    for (const el of elementsOf([root], [], false, null)) {
      if (store.holds(el) || fresh.has(el)) {
        work.order.set(el, visits);
      }

      if (due()) {
        await pauseWork();

        if (stopped) {
          return false;
        }
      }
    }

    return true;
  };

  const newWork = (wide: boolean, improve: boolean): PassWork => {
    const every = active("element");
    const everyStyle = every.filter((rule) => rule.meta.inputs !== "dom");
    const rules = every.filter((rule) => isImprove(rule) === improve);
    const styles = rules.filter((rule) => rule.meta.inputs !== "dom");
    const now = performance.now();

    return {
      announced: false,
      batch: wide,
      checked: 0,
      confirmations: [],
      doubts: [],
      riders: [],
      done: new Set(),
      draft: new Map(),
      elementPlan: createDispatch(rules),
      everyStyle,
      improve,
      label: describeTrigger(trigger),
      later: emptyLater(wide),
      nextBatch: now + BATCH_MS,
      order: new Map(),
      rankAll: wide,
      ranked: 0,
      removed: false,
      reorder: false,
      rules,
      seen: new Set(),
      shiftPlan: createDispatch(
        rules.filter((rule) => rule.meta.local !== true)
      ),
      shifted: [],
      started: now,
      pending: new Set(
        wide
          ? rules.flatMap(({ meta, prepare }) =>
              prepare && !broken.has(meta.id) ? [prepare] : []
            )
          : []
      ),
      stylePlan: createDispatch(styles),
      styleRules: styles,
      visited: [],
    };
  };

  const runPageRules = async (
    draft: Draft,
    improve: boolean,
    confirmations: Confirmation[]
  ): Promise<void> => {
    const outcome = await checkPage(draft, improve, confirmations);

    if (outcome === "aborted") {
      geometry = true;

      return;
    }

    if (outcome === "shaken") {
      shakenTiers.add(improve);
    } else {
      shakenTiers.delete(improve);
    }

    if (shakenTiers.size > 0) {
      markStale();
    } else {
      pageStale = false;
      staleSince = 0;
    }
  };

  const runWhole = async (
    draft: Draft,
    later: Later,
    improve: boolean,
    confirmations: Confirmation[]
  ): Promise<void> => {
    if (later.page) {
      await runPageRules(draft, improve, confirmations);
    } else if (
      (later.changed.length > 0 || later.removed.length > 0) &&
      !(await checkRegion(
        draft,
        later.changed,
        later.removed,
        improve,
        confirmations
      )) &&
      !stopped
    ) {
      await runPageRules(draft, improve, confirmations);
    }

    if (!stopped && later.document) {
      checkDocument(draft, improve);
    }
  };

  const finish = async (work: PassWork, wide: boolean): Promise<boolean> => {
    await runWhole(work.draft, work.later, false, work.confirmations);

    if (stopped || !(await confirmAll(work))) {
      return false;
    }

    if (!wide && !store.sorted() && !(await rankAll(work))) {
      return false;
    }

    work.later.visited = work.visited;

    if (wide && !(await rankVisited(work))) {
      return false;
    }

    if (stopped) {
      return false;
    }

    publish(work, wide || !store.sorted() ? "rank" : "insert", "core");

    return true;
  };

  const freshCount = (draft: Draft): number => {
    let count = 0;

    for (const [key, issue] of draft) {
      if (issue !== null && store.get(key) === undefined) {
        count += 1;
      }
    }

    return count;
  };

  const restOf = (job: Later, from: number): Later => ({
    ...job,
    els: job.els.slice(from),
    full: false,
    ordered: false,
    ranks: job.ranks.slice(from),
    styleOnly: job.styleOnly.slice(from),
    visited: [],
  });

  const improveElements = async (
    job: Later,
    work: PassWork
  ): Promise<number | null> => {
    const epoch = mutations;
    const from = performance.now();

    for (let index = 0; index < job.els.length; index += 1) {
      const el = job.els[index];

      if (el) {
        checkImprove(el, work, job.styleOnly[index] === true);
        placeIn(work, el, job.ranks[index] ?? -1);
      }

      if (due()) {
        await pauseWork();

        if (stopped) {
          return null;
        }

        if (mutations !== epoch && performance.now() - from > IMPROVE_SPAN_MS) {
          return index + 1;
        }
      }
    }

    for (const el of job.shifted) {
      recheckShifted(el, work);
    }

    return job.els.length;
  };

  const rankImprove = async (
    work: PassWork,
    ordered: boolean
  ): Promise<Placement | null> => {
    const fresh = freshCount(work.draft);

    if (!work.reorder && fresh === 0) {
      return "insert";
    }

    if (ordered && !work.reorder) {
      return (await rankVisited(work)) ? "rank" : null;
    }

    if (!work.reorder && store.sorted() && fresh <= INSERT_LIMIT) {
      return "insert";
    }

    store.unsort();

    return (await rankAll(work)) ? "rank" : null;
  };

  const improve = async (core: PassWork): Promise<void> => {
    const job = mergeLater(carry, core.later);
    const work = newWork(job.ordered, true);

    carry = null;
    work.announced = core.announced;
    work.checked = core.checked;
    work.label = core.label;
    work.started = core.started;
    work.visited = job.visited;

    const reached = await improveElements(job, work);

    if (reached === null) {
      return;
    }

    const complete = reached >= job.els.length;

    if (complete) {
      await runWhole(work.draft, job, true, work.confirmations);
    } else {
      carry = restOf(job, reached);
    }

    if (stopped || !(await confirmAll(work)) || stopped) {
      return;
    }

    const placement = await rankImprove(work, complete && job.ordered);

    if (placement !== null && !stopped) {
      publish(work, placement, "done");
    }
  };

  const cssBefore = (): number => {
    if (cssMoved(doc)) {
      world.bump();

      if (!full) {
        restyle = true;
      }
    }

    return cssVersion(doc);
  };

  const cssAfter = (wide: boolean, at: number): void => {
    if (cssVersion(doc) !== at) {
      world.bump();
    }

    if (!wide && cssVersion(doc) !== at) {
      restyle = true;
    }
  };

  const recheckBehind = (): void => {
    for (const el of [...modalsMoved(ctx), ...uncrossed(ctx)]) {
      markDirty(el);
    }
  };

  const markPictured = (el: Element): void => {
    if (el === root || el.contains(root)) {
      restyle = true;
      geometry = true;

      return;
    }

    addDamage(el);
    markDirty(el);
    markPainter(el, null);
    markAbove(el);
  };

  const findPictured = async (): Promise<void> => {
    const urls = [...arrived];
    const left = new Set(urls);

    running = true;
    turns += 1;
    arrived.clear();
    world.bump();
    passMemo.clear();

    const page = DOC.documentElement(document);
    const above = parentOf(root);

    full ||=
      above !== null &&
      (above !== page || picturesOn(above, urls, ctx).length > 0);

    if (full) {
      return;
    }

    slicer.restart();

    for (const el of elementsOf([root], [], false, null)) {
      const seen = full ? NO_URLS : picturesOn(el, urls, ctx);

      if (seen.length > 0) {
        markPictured(el);
      }

      for (const url of seen) {
        left.delete(url);
      }

      if (due()) {
        await pauseWork();

        if (stopped) {
          return;
        }
      }
    }

    full ||= left.size > 0;
    passMemo.clear();
    sliceMemo.clear();
  };

  const pass = async (): Promise<void> => {
    if (stopped) {
      return;
    }

    running = true;
    turns += 1;
    stats.checking = true;
    options.onCheck?.();
    passMemo.clear();
    prepared.clear();
    retried.clear();
    sliceMemo.clear();

    const cssAt = cssBefore();
    const wasFull = full;
    const wasRestyle = restyle && !full;
    const wide = wasFull || wasRestyle;

    eager = wide;
    const runDocument = documentDirty || wasFull;
    const runPage = geometry || wide || catchUpDue();
    const work = newWork(wide, false);

    visits = 0;
    groupStarts = [];

    const removedNodes = prune(work.draft, wasFull);
    const changedArea = runPage ? [] : [...damage].filter(inside);

    damage.clear();
    work.removed = removedNodes.length > 0;

    const painted = { list: [...painters], skip: new Set(dirty) };

    painters.clear();

    const elements = gather(wasFull, wasRestyle, work);

    applyLive(work.draft);

    full = false;
    restyle = false;
    documentDirty = false;
    geometry = false;
    trigger = EMPTY_TRIGGER;
    changedSinceFull = !wasFull;
    lastFull = wasFull ? performance.now() : lastFull;
    walkRestyle = wasRestyle;

    if (wide && !syncing) {
      await nextFrame();
    }

    slicer.restart();

    if (
      (wide && !(await checkViewport(work))) ||
      !(await checkWithArea(elements, painted, wide, work)) ||
      !(await checkShifted(work)) ||
      !(await confirmAll(work))
    ) {
      return;
    }

    work.later.page = runPage;
    work.later.document = runDocument;
    work.later.full = wasFull;
    work.later.changed = changedArea;
    work.later.removed = runPage ? [] : removedNodes;

    if (await finish(work, wide)) {
      await improve(work);
    }

    recheckBehind();

    if (veilsMoved(ctx, wasFull)) {
      world.bump();
      full = true;
    }

    cssAfter(wide, cssAt);
  };

  const settle = (): void => {
    timer = 0;
    waitingStale = false;

    if (stopped) {
      return;
    }

    const now = performance.now();
    const sinceScroll = now - lastScroll;
    const waited = now - firstSignal;
    const quiet = now - lastSignal;
    const heavyQuiet = now - lastHeavy;
    const minorDue = heavyQuiet >= QUIET_MS && waited >= MINOR_WAIT_MS;

    if (onlyStale() && staleDueAt() > now) {
      timer = window.setTimeout(settle, staleDueAt() - now);
      waitingStale = true;
    } else if (sinceScroll < QUIET_MS) {
      timer = window.setTimeout(settle, QUIET_MS - sinceScroll);
    } else if (quiet < QUIET_MS && waited < MAX_WAIT_MS && !minorDue) {
      timer = window.setTimeout(
        settle,
        Math.min(
          QUIET_MS - quiet,
          MAX_WAIT_MS - waited,
          Math.max(QUIET_MS - heavyQuiet, MINOR_WAIT_MS - waited)
        )
      );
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
    if (STYLE_ATTRS.has(name) || name.startsWith("data-")) {
      restyle = true;
      geometry = true;
    } else if (SUBTREE_ATTRS.has(name)) {
      full = true;
    }

    if (name === IGNORE_ATTR) {
      full = true;
    }

    if (name === "lang") {
      documentDirty = true;
    }

    schedule();
  };

  const touchTokens = (
    raw: string | null,
    scope: Node,
    owns: boolean
  ): void => {
    for (const id of (raw ?? "").trim().split(/\s+/u)) {
      if (id !== "") {
        touchedIds.add(id);

        if (owns) {
          markShallow(byIdIn(scope, id));
        }
      }
    }
  };

  const markLabeled = (scope: Node, id: string | null): void => {
    if (id !== null && id !== "") {
      markShallow(byIdIn(scope.isConnected ? scope : doc, id));
    }
  };

  const touchLabeled = (node: Node, scope: Node): void => {
    if (!isElementNode(node)) {
      return;
    }

    for (const label of [node, ...node.querySelectorAll(LABEL_FOR)]) {
      if (label.localName === "label") {
        markLabeled(scope, attrOf(label, "for"));
      }
    }
  };

  const touchLinked = (node: Node, scope: Node): void => {
    if (!isElementNode(node) || refs.size === 0) {
      return;
    }

    for (const el of [node, ...node.querySelectorAll(LINKED)]) {
      if (domIdOf(el) !== "" && refs.has(domIdOf(el))) {
        touchedIds.add(domIdOf(el));
      }

      if (linksSeen) {
        touchTokens(attrOf(el, "aria-owns"), scope, true);
        touchTokens(attrOf(el, "aria-activedescendant"), scope, false);
      }
    }
  };

  const markAbove = (el: Element | null): void => {
    if (!el) {
      return;
    }

    markShallow(flatClosestOf(el, NAME_OWNERS));
    markShallow(flatClosestOf(el, HEADINGS));

    for (let up = parentOf(el); up && up !== root; up = parentOf(up)) {
      if (store.holds(up)) {
        markShallow(up);
      }
    }
  };

  const onAttribute = (el: Element, record: MutationRecord): void => {
    const name = record.attributeName ?? "";

    if (el === DOC.documentElement(document) || el === DOC.body(document)) {
      onRootAttribute(name);

      return;
    }

    if (name === "id") {
      if (record.oldValue !== null) {
        touchedIds.add(record.oldValue);
      }

      if (domIdOf(el) !== "") {
        touchedIds.add(domIdOf(el));
      }
    }

    if (name === "for" && el.localName === "label") {
      markLabeled(el, record.oldValue);
    }

    if (LINK_ATTRS.has(name)) {
      touchTokens(record.oldValue, el, name === "aria-owns");
      touchTokens(attrOf(el, name), el, name === "aria-owns");
    }

    if (name === IGNORE_ATTR && ignored(el)) {
      full = true;
      world.bump();
      schedule();

      return;
    }

    if (SUBTREE_ATTRS.has(name) || name.startsWith("data-")) {
      addDamage(el);
      markDirty(el);
      markPainter(el, parentOf(el));
      markAbove(el);

      if (!STYLE_ATTRS.has(name) && !name.startsWith("data-")) {
        touchLinked(el, el);

        for (const slotted of slottedUnder(el)) {
          markDirty(slotted);
        }
      }
    } else {
      markShallow(el);
      markNameOwners(el);

      if (startsOrStops(el, name, record.oldValue)) {
        addDamage(el);
      }
    }
  };

  const followBody = (record: MutationRecord): boolean => {
    if (
      options.follow !== true ||
      record.type !== "childList" ||
      (record.target !== doc && record.target !== DOC.documentElement(doc)) ||
      DOC.body(doc) === null ||
      DOC.body(doc) === root
    ) {
      return false;
    }

    root = DOC.body(doc);
    setTrigger("click", "new page body");
    full = true;
    geometry = true;
    documentDirty = true;
    schedule();

    return true;
  };

  const damageGap = (record: MutationRecord, parent: Element): void => {
    const before = neighbor(record.previousSibling, true);
    const after = neighbor(record.nextSibling, false);

    if (before || after) {
      addDamage(before);
      addDamage(after);
    } else {
      addDamage(parent);
    }
  };

  const unsureMove = (
    el: Element,
    parent: Node,
    tables: Map<Element, boolean>
  ): boolean => {
    if (MOVE_UNSURE.has(el.localName) || el.getRootNode() !== doc) {
      return true;
    }

    if (isElementNode(parent) && shadowOf(parent) !== null) {
      return true;
    }

    if (el.localName !== "tr") {
      return false;
    }

    const table = closestOf(el, "table");

    if (table === null) {
      return true;
    }

    const known = tables.get(table);

    if (known !== undefined) {
      return known;
    }

    const columns = table.querySelector("col, colgroup") !== null;

    tables.set(table, columns);

    return columns;
  };

  const movesIn = (records: readonly MutationRecord[]): ReadonlySet<Node> => {
    const from = new Map<Node, Node>();

    for (const record of records) {
      if (record.type === "childList") {
        for (const node of record.removedNodes) {
          if (isElementNode(node)) {
            from.set(node, record.target);
          }
        }
      }
    }

    if (from.size === 0) {
      return NO_MOVES;
    }

    const moves = new Set<Node>();
    const tables = new Map<Element, boolean>();

    for (const record of records) {
      if (record.type === "childList") {
        for (const node of record.addedNodes) {
          if (!isElementNode(node) || !from.has(node)) {
            continue;
          }

          if (
            from.get(node) === record.target &&
            node.parentNode === record.target &&
            !unsureMove(node, record.target, tables)
          ) {
            moves.add(node);
          } else {
            reinserted = true;
          }
        }
      }
    }

    if (moves.size === 0) {
      return NO_MOVES;
    }

    const walked = new Set<Node>();

    for (const record of records) {
      for (
        let up: Node | null = record.target;
        up !== null && !walked.has(up);
        up = up.parentNode
      ) {
        walked.add(up);

        if (moves.delete(up)) {
          reinserted = true;
        }
      }
    }

    return moves;
  };

  const ownNode = (node: Node): boolean => isElementNode(node) && isOwn(node);

  const onlyOwn = (record: MutationRecord): boolean =>
    record.type === "childList" &&
    [...record.addedNodes].every(ownNode) &&
    [...record.removedNodes].every(ownNode);

  const onRecord = (
    record: MutationRecord,
    moves: ReadonlySet<Node> = NO_MOVES
  ): void => {
    if (followBody(record)) {
      return;
    }

    const node = record.target;
    const el = elementOfNode(node);

    if (!el || isOwn(el) || onlyOwn(record)) {
      return;
    }

    if (record.type !== "attributes" && changesSheet(record)) {
      restyledAll = tick();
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

      if (isElementNode(removed)) {
        removedRoots.push(removed);
        touchLabeled(removed, record.target);
        touchLinked(removed, record.target);

        if (!moves.has(removed)) {
          markGone(removed, el);
          markListAround(removed, el);
        }
      }
    }

    if (closestOf(el, "head")) {
      onHeadMutation(record);

      return;
    }

    minorSignal = record.type !== "childList" || textOnly(record);

    if (record.type === "childList") {
      markShallow(el);
      markNameOwners(node);
      markSlotHost(el);
      markTerm(neighbor(record.nextSibling, false));

      for (const added of record.addedNodes) {
        if (isElementNode(added) && !ignored(added)) {
          addDamage(added);
          touchLabeled(added, record.target);
          touchLinked(added, record.target);

          if (moves.has(added)) {
            moved.add(added);
          } else {
            moved.delete(added);
            markDirty(added);
            markPainter(added, null);
          }
        }
      }

      if (
        [...record.removedNodes].some(
          (removed) => !(isElementNode(removed) && ignored(removed))
        )
      ) {
        damageGap(record, el);
      }
    } else if (record.type === "characterData") {
      markShallow(el);
      markNameOwners(node);
      markSlotHost(el);
    } else {
      onAttribute(el, record);
    }

    minorSignal = false;
  };

  const forgetIgnored = (records: readonly MutationRecord[]): void => {
    if (ignoreMemo.size > 0 && records.some(regroups)) {
      ignoreMemo.clear();
    }
  };

  const onRecords = (records: readonly MutationRecord[]): void => {
    forgetIgnored(records);

    const moves = movesIn(records);

    for (const record of records) {
      onRecord(record, moves);
    }

    markSlotOwners();
    wakeLeft(records);
  };

  let queued: MutationRecord[] = [];
  let draining = false;

  const drainRecords = (): void => {
    if (queued.length > 0) {
      const batch = queued;

      queued = [];
      onRecords(batch);
    }
  };

  const drainLater = async (): Promise<void> => {
    await nextFrame();
    draining = false;

    if (!stopped) {
      drainRecords();
    }
  };

  const intake = (records: readonly MutationRecord[]): void => {
    const led = ledByScroll();
    const cause = led ? "led" : "free";
    const swept = led && performance.now() - lastScroll < SCROLL_GAP_MS;

    for (const record of records) {
      const el = elementOfNode(record.target);

      if (!el || !(isOwn(el) || onlyOwn(record))) {
        world.note(record);
      }

      noteVisit(record);

      for (const changed of changedBy(record)) {
        restyles.set(changed, {
          free: 0,
          led: 0,
          swept: 0,
          ...restyles.get(changed),
          ...(swept && { swept: tick() }),
          [cause]: tick(),
        });
      }
    }
  };

  const takeRecords = (): MutationRecord[] => {
    const records = observer.takeRecords();

    intake(records);

    return records;
  };

  const onObserved = (records: MutationRecord[]): void => {
    intake(records);
    forgetIgnored(records);

    if (running || stopped) {
      drainRecords();
      onRecords(records);

      return;
    }

    for (const record of records) {
      queued.push(record);
    }

    if (!draining) {
      draining = true;
      void drainLater();
    }
  };

  const observer = new MutationObserver(onObserved);

  const cvSeen = new WeakMap<Element, boolean>();

  const cvFallback = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target: el } of entries) {
        const before = cvSeen.get(el);

        cvSeen.set(el, isIntersecting);

        if (before === false && isIntersecting) {
          world.shift();
        }

        if (before === false && isIntersecting && !ignored(el)) {
          setTrigger("", "scrolled into view");
          markDirty(el);
        }
      }
    },
    { rootMargin: NEAR_VIEW_MARGIN }
  );

  const onContentShown = (event: Event): void => {
    const { target: el } = event;
    const { skipped } = event as Event & { skipped?: boolean };

    world.shift();

    if (isElementNode(el) && skipped === false && inside(el) && !ignored(el)) {
      setTrigger("", "scrolled into view");
      markDirty(el);
    }
  };

  const eventTarget = (event: Event): Element | null => {
    const { target: el } = event;

    return isElementNode(el) && !ignored(el) ? el : null;
  };

  const onClick = (event: Event): void => {
    const el = eventTarget(event);

    world.bump();

    if (el) {
      setTrigger("click", "click", el);
      schedule();
    }
  };

  const onKey = (event: Event): void => {
    const el = eventTarget(event);

    world.bump();

    if (el && isEditable(el)) {
      setTrigger("key", "typing in", el);
    }
  };

  const onFocus = (event: Event): void => {
    const el = eventTarget(event);

    world.bump();

    if (el) {
      setTrigger("focus", "focus", el);
      markDirty(el);
    }
  };

  const onInput = (): void => {
    lastInput = performance.now();
  };

  const onScroll = (event: Event): void => {
    const now = performance.now();
    const scrolled = event.target;

    if (isElementNode(scrolled) && scrolled.localName === "marquee") {
      return;
    }

    lastMoved = now;
    lastSpot = { x: win.scrollX, y: win.scrollY };

    if (isElementNode(scrolled) && now - lastInput > INPUT_MS) {
      return;
    }

    if (now - lastScroll > SCROLL_GAP_MS) {
      scrollStart = now;
    }

    lastScroll = tick();
  };

  const onPress = (): void => {
    lastPress = tick();
    onInput();
  };

  const onHover = (event: Event): void => {
    const { relatedTarget } = event as PointerEvent;

    if (event.type === "pointerover") {
      const [first] = event.composedPath();

      world.hover(isElementNode(first) ? first : null);
    } else if (relatedTarget === null) {
      world.hover(null);
    }

    if (held.size > 0) {
      window.setTimeout(releaseHeld, 0);
    }
  };

  const onAnimationEnd = (event: Event): void => {
    const el = eventTarget(event);

    world.bump();
    markDirty(el);
    markPainter(el, el && parentOf(el));
    markAbove(el);
  };

  const onToggle = (event: Event): void => {
    const { target: el } = event;

    world.bump();

    if (
      isElementNode(el) &&
      attrOf(el, "popover") !== null &&
      inside(el) &&
      !ignored(el)
    ) {
      setTrigger("", "popover toggled");
      addDamage(el);
      markDirty(el);
      markPainter(el, parentOf(el));
      markAbove(el);
    }
  };

  const rescanFor = (verb: string, restyled = true): void => {
    if (restyled) {
      restyledAll = tick();
    }

    world.bump();
    setTrigger("", verb);
    full = true;
    schedule();
  };

  const onLoad = (event: Event): void => {
    const { target: el } = event;

    world.shift();

    if (el instanceof HTMLLinkElement && el.rel.includes("stylesheet")) {
      rescanFor("stylesheet loaded");
    } else if (isElementNode(el) && EMBEDS.has(el.localName)) {
      markShallow(el);
    } else if (isElementNode(el) && el.localName === "img" && inside(el)) {
      addDamage(el);

      if (hasAttrOf(el, "alt") && !checkVisibilityOf(el, STYLE_VISIBLE)) {
        markNameOwners(el);
      }

      markPainter(el, null);
    }
  };

  const onResize = (): void => {
    world.bump();
    window.clearTimeout(resizeTimer);

    resizeTimer = window.setTimeout(() => {
      rescanFor("resize", win.innerWidth !== lastWidth);
      lastWidth = win.innerWidth;
    }, RESIZE_MS);
  };

  const onState = (): void => {
    world.bump();
  };

  const onChange = (event: Event): void => {
    const el = eventTarget(event);

    world.bump();

    if (el instanceof HTMLSelectElement) {
      setTrigger("", "option chosen");
      markDirty(el);
    } else if (el instanceof HTMLInputElement && TICKED.has(el.type)) {
      setTrigger("", "option chosen");

      for (const input of matesOf(el)) {
        markDirty(parentOf(closestOf(input, "label") ?? input));
      }
    }
  };

  const onReset = (event: Event): void => {
    const form = eventTarget(event);

    world.bump();

    if (form === null) {
      return;
    }

    window.setTimeout(() => {
      if (stopped) {
        return;
      }

      world.bump();
      setTrigger("", "form reset");

      for (const control of controlsOf(form)) {
        if (control instanceof HTMLSelectElement) {
          markDirty(control);
        } else if (matchesOf(control, TICKABLE)) {
          markDirty(parentOf(closestOf(control, "label") ?? control));
        }
      }
    }, 0);
  };

  const onFonts = (): void => {
    rescanFor("fonts loaded", false);
  };

  const scheme = matchMedia("(prefers-color-scheme: dark)");

  const onScheme = (): void => {
    rescanFor("system color scheme");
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
      ["wheel", onInput, { capture: true, passive: true }],
      ["touchmove", onInput, { capture: true, passive: true }],
      ["keydown", onPress, { capture: true }],
      ["pointerdown", onPress, { capture: true }],
      ["transitionend", onAnimationEnd, { capture: true }],
      ["animationend", onAnimationEnd, { capture: true }],
      ["load", onLoad, { capture: true }],
      ["error", onLoad, { capture: true }],
      [CV_EVENT, onContentShown, { capture: true }],
      ["input", onState, { capture: true }],
      ["change", onChange, { capture: true }],
      ["reset", onReset, { capture: true }],
      ["pointerdown", onState, { capture: true }],
      ["pointerup", onState, { capture: true }],
      ["toggle", onToggle, { capture: true }],
    ];

  const startLive = (): void => {
    for (const rule of active("live")) {
      const { id } = rule.meta;

      if (rule.watch && !liveStops.has(id) && !broken.has(id)) {
        try {
          liveStops.set(id, rule.watch(liveCtxOf(id)));
        } catch (error) {
          turnOff(id, error);
        }
      }
    }
  };

  const syncLive = (): void => {
    if (stopped) {
      return;
    }

    const wanted = new Set(active("live").map((rule) => rule.meta.id));

    for (const id of liveStops.keys()) {
      if (!wanted.has(id)) {
        endLive(id);
      }
    }

    for (const issue of issues.values()) {
      if (
        catalog.get(issue.rule)?.scope === "live" &&
        (!wanted.has(issue.rule) || (target !== "aaa" && issue.level === "aaa"))
      ) {
        liveUpdates.set(issue.key, { el: issue.el, finding: null });
      }
    }

    startLive();
  };

  const settleHost = (host: Element, list: Set<Element>): boolean => {
    if (!host.isConnected) {
      list.delete(host);

      return false;
    }

    if (shadowOf(host) === null && !isTrackedHost(host)) {
      return false;
    }

    list.delete(host);
    setTrigger("", "new shadow root");
    markDirty(host);

    return true;
  };

  const planHosts = (): void => {
    window.clearTimeout(hostTimer);
    hostTimer = 0;

    if (!stopped && (bareHosts.size > 0 || waitingHosts.size > 0)) {
      hostTimer = window.setTimeout(checkBareHosts, hostDelay);
    }
  };

  const checkBareHosts = (): void => {
    let found = false;

    for (const host of bareHosts) {
      found = settleHost(host, bareHosts) || found;
    }

    for (const [name, list] of waitingHosts) {
      for (const host of list) {
        settleHost(host, list);
      }

      if (list.size === 0) {
        waitingHosts.delete(name);
      }
    }

    hostDelay = found
      ? HOST_CHECK_MS
      : Math.min(hostDelay * 2, HOST_CHECK_MAX_MS);

    planHosts();
  };

  const onDefined = (name: string): void => {
    const list = waitingHosts.get(name);

    waitingHosts.delete(name);

    for (const host of list ?? []) {
      if (!settleHost(host, list ?? bareHosts) && host.isConnected) {
        bareHosts.add(host);
      }
    }

    hostDelay = HOST_CHECK_MS;
    planHosts();
  };

  const awaitDefined = async (
    registry: CustomElementRegistry,
    name: string
  ): Promise<void> => {
    try {
      await registry.whenDefined(name);
      onDefined(name);
    } catch {
      waitingHosts.delete(name);
    }
  };

  const addBareHost = (host: Element): void => {
    hostsSeen = true;

    const name = tagOf(host);
    const registry = win.customElements as
      | CustomElementRegistry
      | null
      | undefined;

    if (!registry || registry.get(name) !== undefined) {
      if (!bareHosts.has(host)) {
        bareHosts.add(host);
        hostDelay = HOST_CHECK_MS;

        if (hostTimer === 0) {
          planHosts();
        }
      }

      return;
    }

    const list = waitingHosts.get(name);

    if (list) {
      list.add(host);

      return;
    }

    waitingHosts.set(name, new Set([host]));

    void awaitDefined(registry, name);

    if (hostTimer === 0) {
      planHosts();
    }
  };

  const start = (): void => {
    startLive();

    observer.observe(doc, OBSERVED);
    planHosts();

    for (const [type, listener, listenerOptions] of handlers) {
      DOC.addEventListener(document, type, listener, listenerOptions);
    }

    window.addEventListener("resize", onResize);
    window.addEventListener("hashchange", onState);
    DOC.fonts(document).addEventListener("loadingdone", onFonts);
    scheme.addEventListener("change", onScheme);
    full = true;
    schedule();
  };

  const stop = (): void => {
    stopped = true;
    leaveCopies();
    removedAt = new WeakMap();
    dropEnding();

    for (const id of liveStops.keys()) {
      endLive(id);
    }

    observer.disconnect();
    painters.clear();
    arrived.clear();
    layers.clear();
    queued = [];
    window.clearTimeout(hostTimer);
    bareHosts.clear();
    waitingHosts.clear();
    cvFallback.disconnect();
    films.stop();
    window.clearTimeout(sweepTimer);
    window.clearTimeout(loadTimer);
    window.clearTimeout(drifterTimer);
    drifters.clear();
    owed.clear();
    window.clearTimeout(timer);
    window.clearTimeout(resizeTimer);

    for (const [type, listener, listenerOptions] of handlers) {
      DOC.removeEventListener(document, type, listener, listenerOptions);
    }

    window.removeEventListener("resize", onResize);
    window.removeEventListener("hashchange", onState);
    window.removeEventListener("load", onWindowLoad);
    DOC.fonts(document).removeEventListener("loadingdone", onFonts);
    shadowLoads.abort();
    scheme.removeEventListener("change", onScheme);
    wakeResting();
  };

  const flushNow = async (): Promise<void> => {
    await flushWith(true);
  };

  const flushWith = async (sync: boolean): Promise<void> => {
    while (busy()) {
      await wait(ANIMATION_POLL_MS);
    }

    if (stopped) {
      return;
    }

    drainRecords();
    onRecords(takeRecords());
    wakeDrifters();

    if (pageStale || damage.size > 0) {
      geometry = true;
    }

    if (!hasWork()) {
      return;
    }

    window.clearTimeout(timer);
    timer = 0;
    waitingStale = false;
    syncing = sync;

    try {
      await flush();
    } finally {
      syncing = false;
    }
  };

  const lookNow = async (): Promise<boolean> => {
    while (inFlush()) {
      await wait(busy() ? ANIMATION_POLL_MS : 0);
    }

    drainRecords();
    onRecords(takeRecords());

    const marked = new Set(dirty);
    const seen = new Set<Element>();
    const from = changeId;

    const collect: Listener = () => {
      if (last === null || last.id < from) {
        return;
      }

      for (const list of [last.added, last.changed, last.resolved]) {
        for (const issue of list) {
          seen.add(issue.el);
        }
      }
    };

    listeners.add(collect);

    try {
      await flushWith(false);
    } finally {
      listeners.delete(collect);
    }

    for (const issue of issues.values()) {
      if (marked.has(issue.el)) {
        seen.add(issue.el);
      }
    }

    if (!stopped && pageAborts.size > 0) {
      return true;
    }

    const again = [...seen].filter((el) => el.isConnected && inside(el));

    if (stopped || again.length === 0) {
      return false;
    }

    for (const el of again) {
      markDirty(el);
    }

    geometry = true;

    return true;
  };

  const drain = (): void => {
    if (!stopped && !running) {
      drainRecords();
      onRecords(takeRecords());
    }
  };

  const idle = (): boolean => !running && timer === 0 && !hasWork();

  const rest = async (ms: number): Promise<void> => {
    await new NATIVE_PROMISE<void>((resolve) => {
      let restTimer = 0;

      const done = (): void => {
        window.clearTimeout(restTimer);
        resting.delete(done);
        resolve();
      };

      restTimer = window.setTimeout(done, ms);
      resting.add(done);
    });
  };

  const wakeResting = (): void => {
    for (const done of resting) {
      done();
    }
  };

  const rescan = (): void => {
    restyledAll = tick();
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
    counts: () => store.counts(),
    drain,
    flushNow,
    idle,
    issues,
    last: () => last,
    lookNow,
    pending: hasWork,
    loading: () =>
      imagesLoading() ||
      rechecksPending() ||
      endingSoon() ||
      stillEnding() ||
      carry !== null ||
      owed.size > 0 ||
      holding(),
    refresh,
    rescan,
    rest,
    root: () => root,
    ruleOf: (id) => catalog.get(id),
    setTarget,
    start,
    stats,
    stop,
    subscribe,
  };
};

export type { Engine };
export { createEngine, LOAD_WAIT_MS, MINOR_WAIT_MS, QUIET_MS };
