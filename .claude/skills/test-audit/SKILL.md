---
name: test-audit
description: Audit pomitka tests for value and junk. Checks a test file, a rule's tests or a branch diff against the testing checklist, proves each test can fail, and lists what to delete, tighten or add. Call as /test-audit <file | rule id | branch>.
disable-model-invocation: true
argument-hint: "<test file | rule id | base ref>"
---

# Test audit

The checklist is `.claude/rules/tests.md`; the testing section of `AGENTS.md` says what each kind of test protects. This skill applies both to a target and reports. It changes code only when asked.

A test earns its place when it catches a change no other test catches and fails only when behaviour changes. Every finding below is about that.

## 1. Scope

- A test file: that file.
- A rule id: `src/rules/<id>.ts`, its own test file, its rows in `edges-*` tables, its oracle and invariance coverage.
- A base ref: `git diff --name-only <base>...HEAD`, every added or changed test file and every changed rule.

## 2. Read and classify

For each test or table row, write one line: what it protects (verdict, trap, conformance, invariance, regression from a real site, copy, contract) and the change that should break it. A test with no nameable break is junk. A test whose break another test already catches is a duplicate; say which.

## 3. Prove it can fail

- Rules: `pnpm mutate --rules <id>` (or `--changed <base>`). Each surviving mutant in a `certain` branch needs a case or a written reason it is equivalent. Each killed mutant names the case that killed it.
- Other tests: break the guarded code by hand in a scratch worktree, run the file with `POMITKA_BROWSERS=chromium pnpm vitest run <file>`, revert. A test that still passes is vacuous; the usual cause is an assertion reached before a flush or the rule's window.

## 4. Check the form

- Exact expectations (`data-expect`, `toStrictEqual`, exact counts); no `toBeTruthy`, no `> 0` where the value is known.
- No literal waits; waits use signals or windows imported from `src`; no clock reads; no fake timers in browser tests.
- No UI copy in verdict expectations.
- Skips and accepted cases carry a reason and a link; accepted oracle cases are keyed by case, selector and `rule:tier`.
- The test is in the cheapest layer that can catch its break: a table row before a new file, a transform before a hand-written structural variant, one integration test per contract.

## 5. Report

A table: test, protects, break, verdict (keep, tighten, merge into, delete, add case), evidence (mutant, hand break, duplicate of). Then the gaps: surviving mutants and missing traps, each with the case to add. Keep it short. Don't rewrite tests unless asked.
