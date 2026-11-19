# Shared context: pomitka logo research, round 1

Read-only research. Don't edit any project files or Paper files. Write long notes to `/private/tmp/claude-501/-Users-jmsbaduor-Library-Application-Support-Claude-scratch-workspaces-e3771e36-2553-4629-a21d-fbf3e3a30ac6-a37eae4c-28ee-4ef4-a22f-a6abfe7da883-scratch-2026-11-19-6c0bf3/45408188-9f81-4fcc-8a3b-1cfa1b03eb34/scratchpad/logo-research/` as `<your-axis>.md`.

This is an unattended run. Don't run commands that raise prompts, and don't delete anything. Web tools: load `WebSearch` and `WebFetch` via ToolSearch (`select:WebSearch,WebFetch`). Firecrawl skills may also be available.

## The product

pomitka is an accessibility checker for the live page you are building. It checks against WCAG 2.2 A and AA, with AAA as an option. Each failing element gets:

- a **1px ring 2px off the element**, with no fill
- a **solid red chip** outside the element, carrying the measured value ("3.32:1") or a short name ("No name")

**Review** findings use the same mark in grey. A card shows the fix as a code diff, and "Copy prompt" hands it to a coding agent.

There are three surfaces:

- a dev-only in-app component (React, Vue, Svelte, script tag)
- a Chrome extension
- an agent CLI (`npx pomitka init / check / verify`; "hiding is not fixing")

It checks 12 of the 55 WCAG 2.2 A+AA criteria with 23 rules, and says 22 criteria always need a person. Version 0.1.0. The site credits "Made by dmytro". Nothing is known about the maker beyond that name, so do not invent a nationality or a story.

The full product brief is in the working folder at `pomitka-brief.md`, under: `/Users/jmsbaduor/Library/Application Support/Claude/scratch-workspaces/e3771e36-2553-4629-a21d-fbf3e3a30ac6/a37eae4c-28ee-4ef4-a22f-a6abfe7da883/scratch-2026-11-19-6c0bf3/`

## The job

We are rebranding pomitka: the logo first, then the marketing site. This round is about the **logo**: the mark, the wordmark and how they work together.

## Keep

- **The name "pomitka".**
- **The product UI.** The rings, chips, bar, card and list are fixed. The current product palette is a Radix gray scale plus a Radix red scale (called "certain") in display-p3, and the product uses Inter at 11–14px.
- **Red means only a real, measured failure.** The brand's own colour cannot be red, and the mark cannot use red as its identity colour.
- **The "Break this page" demo.**
- **Honest numbers:** 12 of 55, 23 rules, 22 need a person.

## May change

Mark, wordmark, brand colour, brand type and personality.

## Hard constraints

The mark must work in all of these places:

- the Chrome toolbar icon at 16, 32, 48 and 128px
- the favicon at 16 and 32px
- npm and GitHub avatars
- the terminal
- inside the product's bar, a small floating chip plus gear. The designs say: "nothing to fix: no chip, gear only … later the gear becomes the logo". So at some point the mark sits at roughly 16px in a bar 36px high.
- light and dark, and Windows forced colours

It must not look like an accessibility overlay. The universal-access "person in a circle" icon belongs to overlay vendors such as accessiBe and UserWay, and the FTC fined accessiBe $1M in April 2025. Practitioners distrust anything that looks like that.

## Why James wants to rebrand (his words, as picked)

- "Too generic / dev-tool default"
- "No real logo"
- "Page doesn't sell the idea fast"
- "Want a stronger personality"

## Already decided

- The name stays. Don't propose renames.
- Don't propose a red brand.

## Honesty

Tag every claim:

- **[S]** sourced, with a URL
- **[M]** measured or checked yourself
- **[I]** inferred

Never fill a gap from memory without a tag. Say what you couldn't verify.
