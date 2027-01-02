type Level = "a" | "aa" | "aaa";

type Target = "aa" | "aaa";

type Tier = "certain" | "review" | "improve";

type Counts = { certain: number; review: number; improve: number };

type Data = Record<string, string | number>;

type Source =
  | "WCAG 2.2"
  | "WAI-ARIA 1.2"
  | "ARIA in HTML"
  | "ARIA 1.3 ED"
  | "AccName ED"
  | "HTML-AAM WD"
  | "APG"
  | "platform guideline";

type TargetSize = 24 | 44 | 48;

type Answer = "fine" | "bug";

type Finding = {
  rule: string;
  tier: Tier;
  reason?: string;
  data?: Data;
  wcag?: string;
  level?: Level;
  source?: Source;
  confirm?: boolean;
  node?: Element;
};

type Issue = Finding & {
  key: string;
  el: Element;
  first: number;
  answered?: Answer;
};

type Fix = { text: string; code?: string; swatch?: string };

type Evidence =
  | { kind: "swatch"; fg: string; bg: string; lines: string[] }
  | { kind: "pairs"; pairs: [string, string][] }
  | { kind: "text"; text: string };

type RuleGate = {
  tags?: readonly string[];
  attrs?: readonly string[];
  attributes?: boolean;
  text?: boolean;
};

type RuleMeta = {
  id: string;
  label: string;
  ask?: string;
  title: string;
  help: string;
  wcag: string;
  level: Level;
  family: string;
  tier?: Tier;
  source?: Source;
  shadow?: boolean;
  local?: boolean;
  input?: boolean;
  inputs?: "dom";
  gate?: RuleGate;
  topOnly?: boolean;
};

type Mark = { readonly stamp: number; readonly text: number };

type World = {
  mark: () => Mark;
  touched: (since: Mark) => readonly (Element | null)[] | null;
  watches: (root: ShadowRoot) => boolean;
  era: () => object;
};

type RuleContext = {
  target: Target;
  audits?: (el: Element) => boolean;
  targetSize?: TargetSize;
  doc: Document;
  win: Window;
  byId: (el: Element, id: string) => Element | null;
  shadowRootOf: (el: Element) => ShadowRoot | null;
  isOwn: (el: Element) => boolean;
  passthrough: ReadonlySet<Element>;
  hosts: boolean;
  pass: <T>(key: string, create: () => T) => T;
  slice: <T>(key: string, create: () => T) => T;
  rescan?: (picture?: string) => void;
  recheck?: (el: Element) => void;
  remeasure?: (el: Element) => void;
  led?: (els: Iterable<Element>, since: number) => boolean | null;
  swept?: (els: Iterable<Element>, since: number) => boolean | null;
  parked?: (el: Element, since: number) => boolean;
  apart?: <T>(lane: string, run: () => T) => T;
  over?: () => boolean;
  world?: World;
};

type RuleResult = Finding | Finding[] | null;

type LiveContext = RuleContext & {
  report: (el: Element, rule: string, finding: Finding | null) => void;
  guard: <A extends unknown[]>(
    handler: (...args: A) => unknown
  ) => (...args: A) => void;
  hold?: () => () => void;
};

type Sign = "+" | "-" | "";

type SheetRow =
  | {
      readonly kind: "code";
      readonly sign: Sign;
      readonly text: string;
      readonly swatch?: string | undefined;
      readonly ratio?: string | undefined;
    }
  | { readonly kind: "note"; readonly text: string };

type CardCopy = { readonly line: string; readonly sheet: readonly SheetRow[] };

type Rule = {
  meta: RuleMeta;
  scope: "element" | "document" | "page" | "live";
  check?: (el: Element, ctx: RuleContext) => RuleResult;
  steps?: (
    root: Element,
    ctx: RuleContext
  ) => Generator<number | undefined, Finding[], undefined>;
  region?: (
    changed: readonly Element[],
    removed: readonly Node[],
    ctx: RuleContext
  ) => Generator<
    number | undefined,
    { findings: Finding[]; owners: readonly Element[] } | null,
    undefined
  >;
  prepare?: (
    ctx: RuleContext
  ) => Generator<Promise<void> | undefined, () => void, undefined>;
  watch?: (ctx: LiveContext) => () => void;
  confirm?: (el: Element, ctx: RuleContext) => boolean | string;
  dropped?: (el: Element, ctx: RuleContext) => void;
  headline?: (issue: Issue) => string;
  value?: (issue: Issue) => string;
  fix?: (issue: Issue) => Fix;
  evidence?: (issue: Issue) => Evidence;
  judged?: (issue: Issue) => string;
  card?: (issue: Issue) => CardCopy;
};

type Change = {
  id: number;
  at: number;
  trigger: string;
  added: Issue[];
  resolved: Issue[];
  changed: Issue[];
};

type Stats = {
  checking: boolean;
  checked: number;
  ms: number;
  passes: number;
  wcagMs?: number;
};

export type {
  Answer,
  CardCopy,
  Change,
  Counts,
  Data,
  Evidence,
  Finding,
  Fix,
  Issue,
  Level,
  LiveContext,
  Mark,
  Rule,
  RuleContext,
  RuleGate,
  RuleMeta,
  RuleResult,
  SheetRow,
  Sign,
  Source,
  Stats,
  Target,
  TargetSize,
  Tier,
  World,
};
