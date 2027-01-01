import { describe, isUnexposed } from "../core/dom";
import { attrOf } from "../core/el";
import { hasSuffix } from "../core/native";
import { code, note, replaced } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  SheetRow,
} from "../types";

type Kind =
  | "modifier"
  | "alias"
  | "loose-modifier"
  | "soft-modifier"
  | "key"
  | "loose-key"
  | "unknown";

type Problem = { problem: string; tier: "certain" | "review" };

const RULE_ID = "aria-keyshortcuts";

const WHITESPACE = /[\t\n\f\r ]+/u;

const SINGLE = /^.$/su;

const FUNCTION_KEY = /^F(?:[1-9]|1\d|2[0-4])$/u;

const MODIFIERS = new Set(["Alt", "AltGraph", "Control", "Meta", "Shift"]);

const ALIASES = new Set([
  "cmd",
  "command",
  "ctl",
  "ctrl",
  "opt",
  "option",
  "win",
  "windows",
]);

const SOFT_MODIFIERS = new Set([
  "capslock",
  "fn",
  "fnlock",
  "hyper",
  "numlock",
  "os",
  "scrolllock",
  "super",
  "symbol",
  "symbollock",
]);

const NAMED_KEYS = new Set([
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "Backspace",
  "Clear",
  "ContextMenu",
  "Delete",
  "End",
  "Enter",
  "Escape",
  "Help",
  "Home",
  "Insert",
  "PageDown",
  "PageUp",
  "Pause",
  "Plus",
  "PrintScreen",
  "Space",
  "Tab",
]);

const LOOSE_KEYS = new Map(
  [
    ...NAMED_KEYS,
    "Del",
    "Down",
    "Esc",
    "Ins",
    "Left",
    "PgDn",
    "PgUp",
    "Return",
    "Right",
    "Spacebar",
    "Up",
  ].map((name) => [name.toLowerCase(), name])
);

const LOOSE_MODIFIERS = new Set(
  [...MODIFIERS].map((name) => name.toLowerCase())
);

const SHIFTED: ReadonlySet<string> = new Set('~!@#$%^&*()_{}|:"<>?');

const kindOf = (token: string): Kind => {
  const lower = token.toLowerCase();

  if (MODIFIERS.has(token)) {
    return "modifier";
  }

  if (ALIASES.has(lower)) {
    return "alias";
  }

  if (LOOSE_MODIFIERS.has(lower)) {
    return "loose-modifier";
  }

  if (SOFT_MODIFIERS.has(lower)) {
    return "soft-modifier";
  }

  if (SINGLE.test(token) || NAMED_KEYS.has(token)) {
    return "key";
  }

  if (FUNCTION_KEY.test(token)) {
    return "key";
  }

  return LOOSE_KEYS.has(lower) || FUNCTION_KEY.test(token.toUpperCase())
    ? "loose-key"
    : "unknown";
};

const isModifier = (kind: Kind): boolean =>
  kind === "modifier" ||
  kind === "alias" ||
  kind === "loose-modifier" ||
  kind === "soft-modifier";

const isFirm = (kind: Kind): boolean =>
  kind === "modifier" || kind === "alias" || kind === "key";

const certain = (problem: string): Problem => ({ problem, tier: "certain" });

const review = (problem: string): Problem => ({ problem, tier: "review" });

const structure = (kinds: readonly Kind[]): Problem | null => {
  const firm = kinds.every(isFirm);

  if (kinds.every(isModifier)) {
    return firm ? certain("modifier-only") : review("modifier-only");
  }

  const last = kinds.length - 1;
  const lastKey = kinds.findLastIndex((kind) => !isModifier(kind));

  if (lastKey < last) {
    return firm ? certain("order") : review("order");
  }

  const keys = kinds.filter((kind) => !isModifier(kind));

  if (keys.length > 1) {
    return firm ? certain("keys") : review("keys");
  }

  return null;
};

const problemOf = (shortcut: string): Problem | null => {
  const tokens = shortcut.split("+");

  if (tokens.includes("")) {
    return certain("empty");
  }

  const kinds = tokens.map(kindOf);
  const shape = structure(kinds);

  if (shape?.tier === "certain") {
    return shape;
  }

  if (kinds.includes("alias")) {
    return certain("alias");
  }

  if (shape) {
    return shape;
  }

  if (kinds.includes("loose-modifier") || kinds.includes("loose-key")) {
    return review("case");
  }

  const key = tokens.at(-1) ?? "";

  return tokens.includes("Shift") && SHIFTED.has(key)
    ? review("shifted")
    : null;
};

const REASONS: Record<string, string> = {
  case: "key names are case-sensitive, but assistive tech may still read this one",
  keys: "one of these names is not a key value pomitka knows",
  "modifier-only": "it uses a key that may act as a modifier on some keyboards",
  order: "one of these names is not a key value pomitka knows",
  shifted:
    "on most keyboards this character already needs shift, so name the unshifted key; some layouts type it directly",
};

const scan = (el: Element): Finding | null => {
  const shortcuts = (attrOf(el, "aria-keyshortcuts") ?? "")
    .split(WHITESPACE)
    .filter((shortcut) => shortcut !== "");
  let found: { problem: Problem; shortcut: string } | null = null;

  for (const shortcut of shortcuts) {
    const problem = problemOf(shortcut);

    if (problem?.tier === "certain") {
      return {
        data: { problem: problem.problem, shortcut },
        rule: RULE_ID,
        tier: "certain",
      };
    }

    if (problem && !found) {
      found = { problem, shortcut };
    }
  }

  return found
    ? {
        data: { problem: found.problem.problem, shortcut: found.shortcut },
        reason: REASONS[found.problem.problem] ?? "this shortcut may be wrong",
        rule: RULE_ID,
        tier: "review",
      }
    : null;
};

const check = (el: Element): Finding | null => {
  const found = scan(el);

  return found === null || isUnexposed(el) ? null : found;
};

const COUNTS = ["no", "one", "two", "three", "four", "five"];

const ALIAS_NAMES: Record<string, string> = {
  cmd: "Meta",
  command: "Meta",
  ctl: "Control",
  ctrl: "Control",
  opt: "Alt",
  option: "Alt",
  win: "Meta",
  windows: "Meta",
};

const tokensIn = (issue: Issue): string[] =>
  String(issue.data?.shortcut ?? "").split("+");

const keysIn = (tokens: readonly string[]): string[] =>
  tokens.filter((token) => !isModifier(kindOf(token)));

const HEADLINES: Record<string, (issue: Issue) => string> = {
  alias: () => "shortcut uses an unknown modifier",
  case: () => "shortcut key name has the wrong case",
  empty: () => "shortcut has an empty key",
  keys: (issue) => {
    const count = keysIn(tokensIn(issue)).length;

    return `shortcut has ${COUNTS[count] ?? count} non-modifier keys`;
  },
  "modifier-only": () => "shortcut has only modifier keys",
  order: () => "shortcut lists a modifier after the key",
  shifted: () => "shortcut names a shifted character",
};

const headline = (issue: Issue): string =>
  HEADLINES[String(issue.data?.problem)]?.(issue) ??
  "aria-keyshortcuts is malformed";

const canonical = (token: string): string => {
  const lower = token.toLowerCase();
  const kind = kindOf(token);

  if (kind === "alias") {
    return ALIAS_NAMES[lower] ?? token;
  }

  if (kind === "loose-modifier") {
    return [...MODIFIERS].find((name) => name.toLowerCase() === lower) ?? token;
  }

  if (kind === "loose-key") {
    return LOOSE_KEYS.get(lower) ?? token.toUpperCase();
  }

  return token;
};

const corrected = (problem: string, shortcut: string): string => {
  const tokens = shortcut.split("+");
  const modifiers = tokens.filter((token) => isModifier(kindOf(token)));

  if (problem === "empty") {
    return hasSuffix(shortcut, "++")
      ? `${shortcut.slice(0, -1)}Plus`
      : `${tokens.filter((token) => token !== "").join("+")}+…`;
  }

  if (problem === "keys" || problem === "modifier-only") {
    return [...modifiers, "…"].join("+");
  }

  if (problem === "order") {
    return [...modifiers, ...keysIn(tokens)].join("+");
  }

  return tokens.map(canonical).join("+");
};

const CARDS: Record<string, { line: string; note?: string }> = {
  alias: { line: "Screen readers say it as written" },
  case: {
    line: "Key names are case-sensitive",
    note: "fine if readers say it right",
  },
  empty: { line: "Write the plus key as a word" },
  keys: {
    line: "Each shortcut takes a single key",
    note: "a space separates shortcuts",
  },
  "modifier-only": { line: "The key goes last, after these" },
  order: { line: "Read out in the order written" },
  shifted: {
    line: "Most layouts already shift for it",
    note: "fine if your layout types it",
  },
};

const card = (issue: Issue): CardCopy => {
  const problem = String(issue.data?.problem);
  const shortcut = String(issue.data?.shortcut ?? "");
  const copy = CARDS[problem] ?? { line: "Screen readers say it as written" };
  const sheet: SheetRow[] =
    problem === "shifted"
      ? [code("", shortcut)]
      : replaced(shortcut, corrected(problem, shortcut));

  if (copy.note !== undefined) {
    sheet.push(note(copy.note));
  }

  return { line: copy.line, sheet };
};

const value = (): string => "invalid shortcut";

const fix = (): Fix => ({
  text: 'write modifiers first by their exact names, Control, Alt, Shift or Meta, then one key, like "Control+Shift+K", and write + as "Plus"',
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["shortcut", String(issue.data?.shortcut)],
    ["where", describe(issue.el)],
  ],
});

const ariaKeyshortcuts: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Shortcut?",
    family: "aria",
    gate: { attrs: ["aria-keyshortcuts"] },
    help: "screen readers announce aria-keyshortcuts as written, so each shortcut needs exact modifier names first and exactly one key last.",
    id: RULE_ID,
    inputs: "dom",
    label: "aria",
    level: "a",
    local: true,
    shadow: true,
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "aria-keyshortcuts value is invalid",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { ariaKeyshortcuts };
