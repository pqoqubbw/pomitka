type Level = "a" | "aa" | "aaa";

type Target = "aa" | "aaa";

type Tier = "certain" | "review";

type Data = Record<string, string | number>;

type Finding = {
  rule: string;
  tier: Tier;
  reason?: string;
  data?: Data;
  wcag?: string;
  level?: Level;
  pending?: boolean;
  confirm?: boolean;
  node?: Element;
};

type Issue = Finding & {
  key: string;
  el: Element;
  first: number;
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
  title: string;
  help: string;
  wcag: string;
  level: Level;
  family: string;
  shadow?: boolean;
  local?: boolean;
  input?: boolean;
  inputs?: "dom";
  gate?: RuleGate;
};

type RuleContext = {
  target: Target;
  doc: Document;
  win: Window;
  byId: (el: Element, id: string) => Element | null;
  shadowRootOf: (el: Element) => ShadowRoot | null;
  isOwn: (el: Element) => boolean;
  passthrough: ReadonlySet<Element>;
  hosts: boolean;
  pass: <T>(key: string, create: () => T) => T;
  slice: <T>(key: string, create: () => T) => T;
};

type RuleResult = Finding | Finding[] | null;

type LiveContext = RuleContext & {
  report: (el: Element, rule: string, finding: Finding | null) => void;
  guard: <A extends unknown[]>(
    handler: (...args: A) => unknown
  ) => (...args: A) => void;
};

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
  watch?: (ctx: LiveContext) => () => void;
  confirm?: (el: Element, ctx: RuleContext) => boolean | string | null;
  headline?: (issue: Issue) => string;
  value?: (issue: Issue) => string;
  fix?: (issue: Issue) => Fix;
  evidence?: (issue: Issue) => Evidence;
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
};

type Options = {
  root?: Element;
  ignore?: string[];
  level?: Target;
  rules?: readonly Rule[];
  overlay?: boolean;
};

export type {
  Change,
  Data,
  Evidence,
  Finding,
  Fix,
  Issue,
  Level,
  LiveContext,
  Options,
  Rule,
  RuleContext,
  RuleGate,
  RuleMeta,
  RuleResult,
  Stats,
  Target,
  Tier,
};
