import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import { TESTS, commitOf, sourceArg } from "./shared.ts";

type Literal =
  | string
  | number
  | boolean
  | null
  | Literal[]
  | { [key: string]: Literal };

type Cursor = { text: string; at: number };

type Expected = {
  rule: string;
  reason: string;
  level: string;
  value: string;
  dom: string;
};

type Policy = { level: string; reasons: string[] | null };

type Case = {
  page: string;
  rules: string[];
  results: Expected[];
};

const source = sourceArg(
  "node scripts/ibm.ts <clone of IBMa/equal-access> (writes packages/pomitka/test/ibm)"
);
const TARGET = path.join(TESTS, "ibm");
const FROM = path.join(
  source,
  "accessibility-checker-engine",
  "test",
  "v2",
  "checker",
  "accessibility",
  "rules"
);
const ENGINE_RULES = path.join(
  source,
  "accessibility-checker-engine",
  "src",
  "v4",
  "rules"
);
const RULE_ID = /^\s{0,8}"?id"?\s*:\s*"(?<id>\w+)"/gmu;
const RULESET = /\{[^{}]*?\bid"?\s*:\s*\[(?<sets>[^\]]*)\][^{}]*?\}/gu;
const POLICY = /level"?\s*:\s*eRulePolicy\.(?<level>\w+)/u;
const REASON_CODES = /reasonCodes"?\s*:\s*\[(?<codes>[^\]]*)\]/u;
const QUOTED = /["'](?<text>[^"']*)["']/gu;
const PAGE = /\.html?$/u;
const UNIT_TEST = /\bUnitTest\s*=\s*\{/u;
const REMOTE_TAG =
  /<(?:script|link|img|iframe|frame|embed|object|video|audio|source|track|input|image|use)\b[^>]*?\b(?:src|href|data|poster|srcset|xlink:href)\s*=\s*["']?(?:https?:)?\/\//iu;
const REMOTE_CSS = /(?:url\(\s*["']?|@import\s+["'])(?:https?:)?\/\//iu;
const REFRESH = /<meta\b[^>]*http-equiv\s*=\s*["']?refresh[^>]*>/giu;
const REFRESH_URL = /(?:https?:)?\/\/[^"'\s;]+/giu;
const ROOT_FRAME =
  /<(?:iframe|frame|object|embed)\b[^>]*?\b(?:src|data)\s*=\s*["']\/[^/]?/iu;
const LOCAL_REF =
  /<(?:script|link|img|iframe|frame|embed|object|video|audio|source|track|input)\b[^>]*?\b(?:src|href|data)\s*=\s*["'](?<ref>[^"'#?]+)/giu;
const SCHEME = /^(?:[a-z][a-z0-9+.-]*:|\/)/iu;
const IDENTIFIER = /[\w$]/u;
const SPACE = /\s/u;
const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iu;

const fail = (cursor: Cursor, what: string): never => {
  throw new Error(
    `${what} at ${cursor.at}: ${cursor.text.slice(cursor.at, cursor.at + 40)}`
  );
};

const skip = (cursor: Cursor): void => {
  for (;;) {
    const char = cursor.text[cursor.at];

    if (char !== undefined && SPACE.test(char)) {
      cursor.at += 1;
    } else if (cursor.text.startsWith("//", cursor.at)) {
      const end = cursor.text.indexOf("\n", cursor.at);

      cursor.at = end === -1 ? cursor.text.length : end;
    } else if (cursor.text.startsWith("/*", cursor.at)) {
      cursor.at = cursor.text.indexOf("*/", cursor.at) + 2;
    } else {
      return;
    }
  }
};

const word = (cursor: Cursor): string => {
  const start = cursor.at;

  while (IDENTIFIER.test(cursor.text[cursor.at] ?? "")) {
    cursor.at += 1;
  }

  return cursor.text.slice(start, cursor.at);
};

const quoted = (cursor: Cursor): string => {
  const quote = cursor.text[cursor.at];
  let out = "";

  cursor.at += 1;

  for (;;) {
    const char = cursor.text[cursor.at];

    if (char === undefined) {
      return fail(cursor, "unterminated string");
    }

    cursor.at += 1;

    if (char === quote) {
      return out;
    }

    if (char === "\\") {
      const next = cursor.text[cursor.at] ?? "";

      cursor.at += 1;
      out += next === "n" ? "\n" : next;
    } else {
      out += char;
    }
  }
};

const expect = (cursor: Cursor, char: string): void => {
  skip(cursor);

  if (cursor.text[cursor.at] !== char) {
    fail(cursor, `expected ${char}`);
  }

  cursor.at += 1;
};

const close = (cursor: Cursor, end: string): boolean => {
  skip(cursor);

  if (cursor.text[cursor.at] === ",") {
    cursor.at += 1;
    skip(cursor);
  }

  if (cursor.text[cursor.at] === end) {
    cursor.at += 1;

    return true;
  }

  return false;
};

const literal = (cursor: Cursor): Literal => {
  skip(cursor);

  const char = cursor.text[cursor.at] ?? "";

  if (char === "{") {
    cursor.at += 1;

    const object: Record<string, Literal> = {};

    while (!close(cursor, "}")) {
      skip(cursor);

      const head = cursor.text[cursor.at] ?? "";
      const key = head === '"' || head === "'" ? quoted(cursor) : word(cursor);

      if (key === "") {
        fail(cursor, "expected a key");
      }

      expect(cursor, ":");
      object[key] = literal(cursor);
    }

    return object;
  }

  if (char === "[") {
    cursor.at += 1;

    const list: Literal[] = [];

    while (!close(cursor, "]")) {
      list.push(literal(cursor));
    }

    return list;
  }

  if (char === '"' || char === "'" || char === "`") {
    return quoted(cursor);
  }

  const number = NUMBER.exec(cursor.text.slice(cursor.at))?.[0];

  if (number !== undefined) {
    cursor.at += number.length;

    return Number(number);
  }

  const name = word(cursor);

  if (name === "true" || name === "false") {
    return name === "true";
  }

  if (name === "null" || name === "undefined") {
    return null;
  }

  if (name !== "") {
    expect(cursor, "(");

    const inner = literal(cursor);

    expect(cursor, ")");

    return inner;
  }

  return fail(cursor, "unexpected token");
};

const field = (value: Literal, key: string): Literal =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value[key] ?? null)
    : null;

const textOf = (value: Literal): string =>
  typeof value === "string" ? value : "";

const strings = (value: Literal): string[] =>
  Array.isArray(value) ? value.map(String) : [];

const quotedIn = (text: string): string[] =>
  [...text.matchAll(QUOTED)].map((match) => match.groups?.text ?? "");

const policiesOf = (): Map<string, Policy[]> => {
  const policies = new Map<string, Policy[]>();

  for (const name of readdirSync(ENGINE_RULES).filter((entry) =>
    entry.endsWith(".ts")
  )) {
    const text = readFileSync(path.join(ENGINE_RULES, name), "utf-8");
    const starts = [...text.matchAll(RULE_ID)];

    for (const [index, start] of starts.entries()) {
      const body = text.slice(start.index, starts[index + 1]?.index);
      const list: Policy[] = [];

      for (const set of body.matchAll(RULESET)) {
        if (!quotedIn(set.groups?.sets ?? "").includes("IBM_Accessibility")) {
          continue;
        }

        const level = POLICY.exec(set[0])?.groups?.level ?? "";
        const codes = REASON_CODES.exec(set[0])?.groups?.codes;

        list.push({
          level: level.toLowerCase(),
          reasons: codes === undefined ? null : quotedIn(codes),
        });
      }

      if (list.length > 0) {
        policies.set(start.groups?.id ?? "", list);
      }
    }
  }

  return policies;
};

const POLICIES = policiesOf();

const levelOf = (rule: string, reason: string): string => {
  const list = POLICIES.get(rule) ?? [];
  const policy =
    list.find((item) => item.reasons?.includes(reason) === true) ??
    list.find((item) => item.reasons === null) ??
    (reason === "pass" || reason.startsWith("Pass") ? list[0] : undefined);

  return policy?.level ?? "unknown";
};

const expectationsOf = (text: string): Omit<Case, "page"> => {
  const match = UNIT_TEST.exec(text);

  if (!match) {
    throw new Error("no UnitTest");
  }

  const parsed = literal({ at: match.index + match[0].length - 1, text });
  const results = field(parsed, "results");

  return {
    results: (Array.isArray(results) ? results : []).map((result) => {
      const [, value = ""] = strings(field(result, "value"));
      const rule = textOf(field(result, "ruleId"));
      const reason = textOf(field(result, "reasonId"));

      return {
        dom: textOf(field(field(result, "path"), "dom")),
        level: levelOf(rule, reason),
        reason,
        rule,
        value,
      };
    }),
    rules: strings(field(parsed, "ruleIds")),
  };
};

const reasonToDrop = (text: string): string | null => {
  if (REMOTE_TAG.test(text) || REMOTE_CSS.test(text)) {
    return "loads a remote resource";
  }

  if (ROOT_FRAME.test(text)) {
    return "embeds a root-relative page of the test server";
  }

  return null;
};

const CHANGED =
  "<!-- Modified for pomitka: the refresh URL was replaced with #refresh. -->\n";

const offline = (text: string): string => {
  const changed = text.replaceAll(REFRESH, (tag) =>
    tag.replaceAll(REFRESH_URL, "#refresh")
  );

  return changed === text ? text : `${CHANGED}${changed}`;
};

const localFiles = (file: string, text: string): string[] =>
  [...text.matchAll(LOCAL_REF)]
    .map((match) => match.groups?.ref ?? "")
    .filter((ref) => ref !== "" && !SCHEME.test(ref))
    .map((ref) => path.normalize(path.join(path.dirname(file), ref)))
    .filter(
      (ref) =>
        !ref.startsWith("..") &&
        existsSync(path.join(FROM, ref)) &&
        statSync(path.join(FROM, ref)).isFile()
    );

const commit = commitOf(source);
const cases: Case[] = [];
const dropped: string[] = [];
const rewritten: string[] = [];
const copied = new Set<string>();

rmSync(path.join(TARGET, "rules"), { force: true, recursive: true });

for (const file of readdirSync(FROM, { recursive: true })
  .map(String)
  .filter((entry) => PAGE.test(entry))
  .toSorted((a, b) => a.localeCompare(b))) {
  const text = readFileSync(path.join(FROM, file), "utf-8");

  if (!UNIT_TEST.test(text)) {
    continue;
  }

  const reason = reasonToDrop(text);

  if (reason !== null) {
    dropped.push(`${file}: ${reason}`);
    continue;
  }

  const expectations = expectationsOf(text);

  if (expectations.results.length === 0) {
    continue;
  }

  const page = offline(text);

  mkdirSync(path.dirname(path.join(TARGET, "rules", file)), {
    recursive: true,
  });

  writeFileSync(path.join(TARGET, "rules", file), page);
  copied.add(file);

  if (page !== text) {
    rewritten.push(file);
  }

  for (const item of localFiles(file, text)) {
    if (!copied.has(item)) {
      copied.add(item);

      mkdirSync(path.dirname(path.join(TARGET, "rules", item)), {
        recursive: true,
      });

      cpSync(path.join(FROM, item), path.join(TARGET, "rules", item));
    }
  }

  cases.push({ page: path.join("rules", file), ...expectations });
}

writeFileSync(
  path.join(TARGET, "LICENSE"),
  readFileSync(path.join(source, "LICENSE"), "utf-8")
);

writeFileSync(
  path.join(TARGET, "cases.json"),
  `${JSON.stringify(cases, null, 1)}\n`
);

console.log(`dropped:\n${dropped.join("\n")}`);
console.log(`rewritten:\n${rewritten.join("\n")}`);

console.log(
  `${cases.length} pages, ${cases.reduce((sum, item) => sum + item.results.length, 0)} results, ${dropped.length} dropped, ${copied.size} files, commit ${commit}`
);
