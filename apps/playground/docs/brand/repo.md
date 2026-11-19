# What the code says, for the branding work

Read on 2026-11-19 at commit `92b3902` on `main`. Where a fact differs from the old Paper designs or from `brief.md`, the code wins.

## The product today

- **What it is:** a pnpm monorepo with three parts:
  - `packages/pomitka`: the engine, rules, CLI, React adapter and in-page overlay
  - `apps/extension`: a Chrome MV3 extension
  - `apps/playground`: this app, a fake SaaS page called "orbit" with planted problems
- **History and licence:** 66 commits, all by Dmytro, from 9 to 19 Nov 2026. MIT licence, "Copyright (c) 2026 Dmytro".
- **Not shipped yet:**
  - npm version is `0.0.0`, so it was never published
  - the extension is `0.1.0` and not on the Chrome Web Store
  - `homepage` is `https://pomitka.dev`, the domain for the marketing site
- **Frameworks:** React only (`<Pomitka />`). Everything else uses `start()` or the `pomitka/global` script tag.
  - `init` detects Next.js, Vite and plain HTML.
  - There are no Vue or Svelte adapters, so the old site's "React, Vue, Svelte" line is wrong.
- **Where it runs:** `start()` runs only on local hosts unless you pass `{ force: true }`. Production builds get a no-op.

## Honest numbers (from the code)

|  | Old designs | Code |
| --- | --- | --- |
| Rules | 23 | **53** |
| WCAG 2.2 A+AA criteria covered | 12 of 55 | **31 of 55** |
| Including AAA | n/a | **41 of 86** |
| Families | 7 | **11**: contrast, names, forms, focus, aria, structure, page, text, targets, motion, media |
| "22 always need a person" | claimed | **nothing in the code backs it**. 24 A+AA criteria have no rule. |

"Covers" means at least one rule checks part of the criterion, not that the criterion is fully tested. Rules per level: A 37, AA 13, AAA 3. Tiers: 22 rules emit both, 18 review only, 13 certain only.

## The look that ships

The overlay draws on canvas with a hard-coded sRGB palette. There are no dark-mode, forced-colours or reduced-motion variants.

| Role | Ring | Chip |
| --- | --- | --- |
| **certain** | `#e5484d` solid 1px, 0.5px outside the box | `#c62a2f`, white text |
| **review** | `#9a9a9a` dashed | **orange** `#f76b15`, dark text (shown only on focus or in clusters) |
| **accent** (focus, active) | `#151515` | `#151515` |

- **Chips:** 18px high, radius 4, `500 11px "Paper Mono"`, with a fallback to SF Mono or Menlo because no font file ships.
- **Chip text:** lowercase short labels such as "no name", "no alt", "2.08:1", "16×16", " +N".
- **What isn't built:** the bar, list, card and settings from the old designs. The UI is rings and chips only, and everything ignores the mouse.
  - The logo has no slot in the product until someone builds the bar.
- **Extension badge:** red `#B23232` when there are certain findings, otherwise grey `#5C5C5C`. It shows "…" while checking and caps at "999+".

## Current identity (the inventory the rebrand replaces)

- **Extension icons** in `apps/extension/static/icons/`:
  - `16`, `32`, `48`, `128`: a white lowercase bold "p" on a near-black rounded square. This is the dev-tool default.
  - `off-16`, `off-32`: a grey "p" on light grey.
- **Extension strings:**
  - manifest name "pomitka"
  - description "Checks the open page for WCAG 2.2 problems and outlines them."
  - title "Check this page with pomitka"
  - context menu items "Check WCAG A and AA" and "Also check AAA"
- **Package:** name "pomitka", description "Accessibility checker that runs inside your app in development and outlines WCAG problems on the live page."
  - The `repository`, `author` and `bugs` fields are missing, and there is no logo in the README.
- **Terminal:** no logo, banner or mark.
  - The `--help` line is "pomitka, an accessibility checker for agents".
  - Glyphs: `✓ ✗ ! ? …`, with the ASCII fallback `+ x ! ? ...`.
  - The spinner is braille in cyan.
  - ANSI colours: red for certain, failed, new and hidden; green for fixed; yellow for warn and unstable; cyan for the `next:` command.
- **Voice:** terse, all lowercase, no exclamation marks.
  - "can't check without a url."
  - "hiding does not count as a fix."
  - SKILL.md: "Fix the source, not the DOM."
- **Casing:** always lowercase `pomitka`. The only capital is the React component `Pomitka`.
- **API names (leave these alone):** `<Pomitka />`, `createPomitka`, `data-pomitka-ignore`, `<pomitka-root>`, `pomitka.config.json`, `.pomitka/`, schema `pomitka/1`. Renaming any of them would break users.

## What this means for the brand

1. **Colour:** the product already reserves red, grey, **orange** (review chip) and green (CLI "fixed"), plus cyan in the terminal. The brand colour has to sit outside all of these. The constraints research found blue to violet, OKLCH hue 250–290, as the only safe band, and the accessibility category already crowds that band (see `research/logo-round-1/`).
2. **Mark slots that exist today:**
   - the Chrome toolbar icon, where the badge covers the bottom half, so the mark must read from its top half
   - the favicon at pomitka.dev
   - npm and GitHub avatars
   - the README header
   - a CLI glyph next to "pomitka" in `--help`
   - **The in-page "gear becomes the logo" slot needs the bar built first.** That's a product decision for Dmytro, not a brand decision.
3. **Wordmark:** lowercase matches every product surface. The baseline's capital P doesn't.
4. **"Break this page" demo:** the playground's planted problems are most of that demo already.
   - The site needs the published package with `start({ force: true })` and a break/restore toggle.
   - It must leave this page and its visual goldens (`apps/playground/visual/`) alone.
5. **Copy:** use the code's numbers above, and its plain lowercase voice. Rule headlines are literal, e.g. "contrast 2.08:1, needs 4.5:1".
