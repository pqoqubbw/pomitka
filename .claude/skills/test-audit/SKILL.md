---
name: test-audit
description: Audit pomitka tests for value and junk. Checks a test file, a rule's tests or a branch diff against the testing checklist, proves each test can fail, and lists what to delete, tighten or add. Call as /test-audit <file | rule id | branch>.
disable-model-invocation: true
argument-hint: "<test file | rule id | base ref>"
---

# Test audit

This skill applies the checklist below to a target and reports. It changes code only when asked.

A test earns its place when it catches a change no other test catches and fails only when behaviour changes. Every finding below is about that.

## What each kind of test protects

| kind | protects | where it lives |
| --- | --- | --- |
| rule tests (`audit(level, [rule])`, `data-expect`, `mismatches`) | exact verdicts and false-positive traps | `test/<rule>.browser.test.ts`, rows in `test/edges/*.ts` |
| oracles (ACT, APG, axe, WPT, IBM, GDS, pixel) | conformance, zero false `certain` on known-good pages | `pnpm oracle`, one file at a time |
| invariance | the same verdicts under wrappers, `display: contents`, shadow roots, attribute order, classes, iframes, scrolling and color scheme | `invariance-*` (fast, per PR) and `invariance-all-*` (every edge row, nightly and `pnpm test:invariance`) |
| real-page fixtures | regressions seen on real sites, hand-minimized | `contrast-real-pages*` or the rule's test, named after the site |
| live and focus tests | rules that react to real input | `focus*`, `live*` |
| card copy | card text only, never verdicts | `card-copy*` |
| CLI, extension, live service | one test per contract | `cli*`, `apps/extension/test` |
| visual | overlay pixels | `pnpm visual` |

## 1. Scope

- A test file: that file.
- A rule id: `src/rules/<id>.ts`, its own test file, its rows in the edge tables, its oracle and invariance coverage.
- A base ref: `git diff --name-only <base>...HEAD`, every added or changed test file and every changed rule.

## 2. Read and classify

For each test or table row, write one line: what it protects (verdict, trap, conformance, invariance, regression from a real site, copy, contract) and the change to production code that should break it. A test with no nameable break is junk. A test whose break another test already catches is a duplicate; say which.

Check the layer. A rule's verdict belongs in the rule's test or an edge-table row. Conformance belongs in an oracle fixture, never a hand copy of one. Structure independence (wrappers, shadow, iframe, scroll, color scheme) belongs to the invariance transforms, not to one more hand-written variant. The exception is a row that is the only guard for something the transform derives from the code it checks, such as a rule's `meta.shadow` flag. A real-site regression is a hand-minimized fixture named after the site, never a saved full page. Card text lives only in `card-copy*`. CLI, extension and live service get one integration test per contract, not one per rule.

A rule change needs a fail case and a false-positive trap. A review rule also needs pass fixtures for common design-system markup (Tailwind, shadcn, Radix, MUI). A new `certain` branch needs a case that fails when that branch is removed.

## 3. Prove it can fail

- Rules: `pnpm mutate --rules <id>` (or `--changed <base>`). Each surviving mutant in a `certain` branch needs a case or a written reason it is equivalent. Each killed mutant names the case that killed it.
- Other tests: break the guarded code by hand in a scratch worktree, run the file with `POMITKA_BROWSERS=chromium pnpm vitest run --project browser <file>`, then revert. A test that still passes is vacuous; the usual cause is an assertion reached before a flush or before the rule's window.

## 4. Check the form

- Exact expectations: `rule:tier` through `data-expect`, `toStrictEqual`, exact counts. No `>`, `<`, `toBeTruthy` or "more than half ran" where the value is known.
- No UI copy in verdict expectations; only `card-copy*` reads text.
- No literal waits. Waits use a real signal: `settled()`, the rule's own window imported from `src` followed by `engine.flushNow()`, or `expect.poll` on observable state. A test that asserts nothing happened flushes, then checks an exact count. No clock reads.
- No fake timers in engine browser tests; they don't fake rendering, observers or WAAPI.
- An assertion is never weakened to make a test pass. A failure means the code or the fixture is wrong.
- Every skipped, accepted or parked case carries a reason and a link. Accepted oracle cases are keyed by case, selector and `rule:tier`.
- Tests are never selected with `--changed`, `vitest related` or `--sinceLastRun`; those skip every oracle. `isolate: true` stays on. A test that passed only on retry is a bug.

## 5. Report

A table: test, protects, break, verdict (keep, tighten, merge into, delete, add case), evidence (mutant, hand break, duplicate of). Then the gaps: surviving mutants and missing traps, each with the case to add. Keep it short. Don't rewrite tests unless asked.
