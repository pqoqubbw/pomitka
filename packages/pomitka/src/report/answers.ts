import { accessibleName } from "../core/accname";
import { roleOf } from "../core/aria";
import type { Answer, Issue, Rule } from "../types";
import { hash, idOf } from "./json";
import { markupOf } from "./markup";

type StoredAnswer = { rule: string; value: Answer; hash: string };

type AnswerStorage = {
  load: () => Record<string, StoredAnswer>;
  save: (answers: Record<string, StoredAnswer>) => boolean;
};

type AnswerEntry = { id: string; rule: string; value: Answer };

type Answers = {
  annotate: (issue: Issue) => Issue;
  answer: (
    id: string,
    value: Answer | null,
    issues: readonly Issue[]
  ) => boolean;
  list: () => AnswerEntry[];
};

const KEY_PREFIX = "pomitka:answers:";

const memoryAnswers = (): AnswerStorage => {
  let saved: Record<string, StoredAnswer> = {};

  return {
    load: () => ({ ...saved }),
    save: (answers) => {
      saved = { ...answers };

      return true;
    },
  };
};

const isStored = (value: unknown): value is StoredAnswer => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const answer: unknown = Reflect.get(value, "value");

  return (
    typeof Reflect.get(value, "rule") === "string" &&
    typeof Reflect.get(value, "hash") === "string" &&
    (answer === "fine" || answer === "bug")
  );
};

const localAnswers = (
  key = `${KEY_PREFIX}${location.origin}${location.pathname}`
): AnswerStorage => ({
  load: () => {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "{}");

      if (typeof parsed !== "object" || parsed === null) {
        return {};
      }

      return Object.fromEntries(
        Object.entries(parsed).filter(([, value]) => isStored(value))
      );
    } catch {
      return {};
    }
  },
  save: (answers) => {
    try {
      if (Object.keys(answers).length === 0) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(answers));
      }

      return true;
    } catch {
      return false;
    }
  },
});

const dataOf = (issue: Issue): string =>
  Object.entries(issue.data ?? {})
    .toSorted(([a], [b]) => (a < b ? -1 : 1))
    .map(([key, value]) => `${key}=${value}`)
    .join("|");

const judgedOf = (issue: Issue, rule: Rule | undefined): string => {
  const own = rule?.judged?.(issue);

  if (own !== undefined) {
    return `${issue.tier}|${own}`;
  }

  return [
    issue.tier,
    issue.wcag ?? "",
    dataOf(issue),
    roleOf(issue.el),
    accessibleName(issue.el).name,
    markupOf(issue.el),
  ].join("|");
};

const contentHash = (issue: Issue, rule: Rule | undefined): string =>
  hash(judgedOf(issue, rule));

const answerable = (issue: Issue, value: Answer): boolean =>
  issue.tier === "review" || (issue.tier === "improve" && value === "fine");

const plain = (issue: Issue): Issue => {
  if (issue.answered === undefined) {
    return issue;
  }

  const { answered: _answered, ...rest } = issue;

  return rest;
};

const createAnswers = (
  storage: AnswerStorage,
  ruleOf: (id: string) => Rule | undefined
): Answers => {
  const entries = new Map(Object.entries(storage.load()));
  const rules = new Map<string, number>();

  const count = (rule: string, by: number): void => {
    const next = (rules.get(rule) ?? 0) + by;

    if (next > 0) {
      rules.set(rule, next);
    } else {
      rules.delete(rule);
    }
  };

  for (const entry of entries.values()) {
    count(entry.rule, 1);
  }

  const save = (): void => {
    storage.save(Object.fromEntries(entries));
  };

  const drop = (id: string, rule: string): void => {
    entries.delete(id);
    count(rule, -1);
    save();
  };

  const annotate = (issue: Issue): Issue => {
    if (rules.size === 0 && issue.answered === undefined) {
      return issue;
    }

    if (!rules.has(issue.rule)) {
      return plain(issue);
    }

    const id = idOf(issue);
    const entry = entries.get(id);

    if (entry === undefined) {
      return plain(issue);
    }

    if (entry.hash !== contentHash(issue, ruleOf(issue.rule))) {
      drop(id, entry.rule);

      return plain(issue);
    }

    return issue.answered === entry.value
      ? issue
      : { ...issue, answered: entry.value };
  };

  const answer = (
    id: string,
    value: Answer | null,
    issues: readonly Issue[]
  ): boolean => {
    const before = entries.get(id);

    if (value === null) {
      if (before === undefined) {
        return false;
      }

      drop(id, before.rule);

      return true;
    }

    const steps = new Map<Element, string>();
    const issue = issues.find(
      (candidate) =>
        answerable(candidate, value) &&
        candidate.el.isConnected &&
        idOf(candidate, steps) === id
    );

    if (issue === undefined) {
      return false;
    }

    if (before !== undefined) {
      count(before.rule, -1);
    }

    entries.set(id, {
      hash: contentHash(issue, ruleOf(issue.rule)),
      rule: issue.rule,
      value,
    });

    count(issue.rule, 1);
    save();

    return true;
  };

  const list = (): AnswerEntry[] =>
    [...entries].map(([id, entry]) => ({
      id,
      rule: entry.rule,
      value: entry.value,
    }));

  return { annotate, answer, list };
};

export type { AnswerEntry, AnswerStorage, StoredAnswer };
export { createAnswers, localAnswers, memoryAnswers };
