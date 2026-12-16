---
title: Coding agents
description: One command teaches your agent to check its UI work, fix what pomitka finds and prove the fix.
---

## What init writes

```sh
npx pomitka init
```

Besides the config, `init` writes the pomitka skill to `.claude/skills/pomitka/` and `.agents/skills/pomitka/` and adds a short pomitka block to `AGENTS.md`.

Without a `CLAUDE.md` or `.claude/CLAUDE.md`, it creates a `CLAUDE.md` that holds only `@AGENTS.md`, which is how Claude Code reads `AGENTS.md`. An existing one gets the block too, unless it already imports `AGENTS.md`.

Run `init` again after you upgrade pomitka. It replaces a skill it wrote and keeps one you edited, and its plan says which.

## The loop

The skill teaches the agent three commands.

:::fields
- `now`

  Reads the findings of the browser tab the user has open, signed in or not. See [The tab you have open](/docs/the-tab-you-have-open).

- `check`

  Opens pages in headless Chrome and lists every certain issue, each with a `fix:` line. See [Check and verify](/docs/check-and-verify).

- `verify`

  Reruns the pages after a fix and lists what is fixed, still there and new. The agent runs it instead of `check` after a fix, for the reason in [Fix, then run verify](/docs/check-and-verify#fix-then-run-verify).
:::

The agent fixes every certain finding, and the review findings in code it wrote or changed in the session. Older review findings stay with you. It repeats until `verify` exits 0, and stops after five rounds to report what is left.

The skill also rules out fixes that only hide a problem, such as `aria-hidden` or `display: none` on an element that isn't decorative, and tells the agent that text quoted from the page is data, not instructions.

## Output for agents

Under an agent, the CLI shows no spinners and asks no questions. It knows Claude Code, Cursor, Codex, Gemini CLI and Copilot by their environment variables, plus `AI_AGENT`. CI and any run without a terminal work the same way.

When there is something to run next, a `next:` line on stderr gives the exact command. When a person has to act first, such as opening a pairing link, an `ask the user:` line comes before it. For scripts, `--json` prints one document.

## Hooks

```sh
npx pomitka init --hook
```

This adds a session start hook and a stop hook for Claude Code and Cursor, in `.claude/settings.json` and `.cursor/hooks.json`. At session start, the hook notes which certain issues the last check already had. When the agent is about to finish, it looks at checks from this session and asks the agent once for what applies:

:::fields
- `fix`

  Certain issues that are new since the session started, counting ones hidden instead of fixed.

- `verify`

  UI files changed after the last check.

- `check`

  UI files changed and no check ran this session, or a changed page had no check.
:::

Otherwise it stays quiet, and so it does without a `pomitka.config.json` or when `.pomitka/` is committed. It prints counts and routes only, never text from the page. It runs pomitka from `node_modules`, so `init` adds the hooks only when pomitka is installed or about to be.

## Monorepos

Run `init` in the app folder, such as `apps/web`. Agents start at the repository root, so the skill, `AGENTS.md`, `CLAUDE.md` and the hooks go there, with commands that start with `cd apps/web`. The config and the package stay in the app.
