# pomitka: product brief

> **Read `repo.md` first.** This brief was written from the old Paper designs, before we had the code. Where they differ, the code wins: 53 rules, 31 of 55 A+AA criteria, React only, and only rings and chips ship in the overlay today.

Built from all 23 frames on the Archives page of the Paper file "Pomitka Marketing", plus web research on the field, both done on 19 Nov 2026.

How each claim is tagged:

- **[S]** means it was seen in a frame, and the frame is named.
- **[W]** means it comes from a web source.
- **[I]** means it is inferred.

No codebase was found on this Mac and no npm package is published, so the frames are the primary source.

## 1. What it is

pomitka is an accessibility checker that works on the live page you are building. [S home 1–4]

It checks the page against WCAG 2.2 A and AA, with AAA available as an option. It marks each failing element on the page itself with:

- a red ring
- the measured value
- the fix

It also writes the fix as a prompt that a coding agent can apply. [S]

- **Hero:** "Find accessibility problems on the page you are building." [S home 1–4]
- **Lead:** "pomitka checks the live page against WCAG 2.2 and marks what fails with a red ring, the measured value and the fix. In your app, in Chrome, or from your coding agent." [S]
- **Credit:** "Made by dmytro". Version 0.1.0. [S home 3, bar settings]
- **Not shown on any frame:** pricing, licence, open-source status, or content for the Docs and Rules pages. [S, by absence]

## 2. The goal

The product's goal is to catch the accessibility failures a machine can measure for certain, while the page is still being built, and to hand the fix to whoever writes the code, which is more and more often an agent.

It is honest about scope. It checks 12 of the 55 A+AA criteria and says that 22 criteria always need a person. [S]

This file's own goal is the marketing site. There are four layout directions for one message, and nothing on the frames records which one was picked. [S kits, homes]

## 3. Three surfaces, one engine

All three surfaces "run the same engine and the same 23 rules". [S home 4]

**In your app** [S home 1–4, kits]

- A component for React, Vue, Svelte, or a plain script tag.
- `npx pomitka init` detects the framework, adds two lines and writes `pomitka.config.json`.
- Usage: `import { Pomitka } from "pomitka/react"`, then `<Pomitka />`.
- It is dev-only. A production build gets a no-op: "your users never download it" and "0 in production".
- It re-checks on every click, keystroke and scroll, including menus, dialogs, hover states and content that loads late.
- Copy for this varies across frames: "re-checks the part of the page that changed" (kit 3).

**In Chrome** [S]

- An extension that works on any tab: staging, previews, production, or someone else's site.
- Nothing is added to the project. It shows the same rings and cards as the app.
- The toolbar icon carries a count badge. One label differs: "Show marks" here, "Show rings" in the app.

**For your agent** [S]

- `npx pomitka init --yes` writes the config and a skill at `.claude/skills/pomitka/SKILL.md`. Claude Code, Cursor and Codex are named.
- `npx pomitka check localhost:3000` opens the real page in a browser and runs every rule.
- `npx pomitka verify` passes only when every mark is cleared. It exits 1 on failure.
- "Hiding is not fixing": an element set to `display: none` counts against the run.

## 4. The interface

**Marks (the "overlay")** [S overlay]

- A 1px ring sits 2px off the element, with no fill so the page keeps its own colours.
- A solid red chip sits outside the element, with white text at 6.63:1.
- **Review** findings use the same mark in grey, and the chip names what a person should check.
- Fifteen states are designed, each in light and dark:
  - findings at rest and on hover
  - the picked element (other marks fade to 35%)
  - several findings on one element (past three, the last becomes a count)
  - neighbours sharing one ring, paragraphs, nested elements
  - "no room" (the chip folds into an 8px dot) and crowded areas (chips merge)
  - chip placement order and the screen edge
  - whole-page findings, AAA, and forced colours
- Rings appear with no animation.
- The demo host app is a fake product called "orbit".

**Bar** [S bar]

- A red count chip plus a gear.
- Hovering the chip shows a tooltip: "12 to fix, 2 to check". A grey chip means there are only review findings. With nothing to fix it shows the gear only ("later the gear becomes the logo"). Counts cap at 999+.
- Tab moves from chip to gear, Enter opens, Esc closes. Only one panel is open at a time.

**List** (opened from the chip) [S list]

- Tabs: **To fix** (certain findings) and **To check** (review findings).
- Problems are sorted by count and the top one starts open.
- Each problem lists its places, for example "span in Badge 4.1:1". A review place gives its reason instead, for example "text shadow".
- Hovering a problem makes all its rings pulse. Hovering a place picks it and scrolls to it, and a click opens its card.
- One **Copy prompt** covers everything in the open tab.
- States:
  - first check: "Checking the page, 1,204 elements so far"
  - nothing to fix: seven green dots and "4,213 elements checked"
  - long list
- Keyboard: arrow keys move through the list, and Enter opens a card.

**Card** (opened from a ring) [S card, on click / every case]

- **Header:** a family chip and a "WCAG 1.4.3" link to the W3C Understanding page. Review findings add an orange "Unsure" badge; certain findings have no badge.
- **Body:** a headline, then a sentence with the measured and required values (for example "4.16:1, needs 4.5:1 for 14px text at weight 400").
- **Code box:** a diff with a red − line and a green + line, a swatch, and a ratio for each line.
  - When there is no code fix, the box becomes a facts table.
  - When the value cannot be measured, there is no box.
- **Footer:** the element and its nearest component ("input in SearchField", with long chains folded into "+2"), or "Whole page".
- **Only action:** **Copy prompt**, which shows "Copied" for 2 seconds. There is no Fix, Hide or Dismiss button.
- **Fixes are computed:**
  - the closest colour that passes (#797979 → #727272 gives 4.58:1)
  - a background change when no text colour can pass
  - a 24px minimum size for targets
  - the closest valid role
  - `showModal()` for dialogs
  - for a focused link under a sticky header: "9 of 9 points hidden"
- **Placement:** 8px under the ring, or above it when there is no room.

**Copied prompt format** [S home 2]

```
### Text is too faint
- wcag 1.4.3 aa, certain
- element: p in Hero
- measured: 3.32:1, needs 4.5:1
- fix: color: #727272; 4.81:1
```

**Settings (v0.1.0)** [S bar, settings]

- Theme: a sun/moon toggle.
- **WCAG level:** "AA - Most laws" or "AAA - Strictest". When the level is set in code, the row shows a lock.
- **Show rings:** a switch.
- **Rules "6 of 7":** turns families on and off as a view filter only. "the cli keeps every rule." With every family off, the chip turns grey and never shows the green check.
- **Agents and CLI:** rows to copy `init`, `check` and `verify` with this page's URL. They add `--level aaa` when AAA is set.
- **Hide pomitka:** gone until the next reload.

## 5. What it checks: 7 families, 23 rules, 12 criteria

| Family | Rules [S icons page] | WCAG criteria [S home tables, cards] |
| --- | --- | --- |
| Contrast | text contrast, placeholder contrast | 1.4.3 (1.4.6 at AAA) |
| Names | name, image alt | 4.1.2, 1.1.1 |
| Targets | target size | 2.5.8 |
| Focus | focus visible, focus not obscured, focus escapes a modal, focus lost | 2.4.7, 2.4.11, 2.4.3 |
| ARIA | role, attribute, value, required, prohibited, parent, hidden focusable | 4.1.2, 1.3.1 |
| Structure | nested interactive, list structure, duplicate id | 4.1.2, 1.3.1 |
| Page | language, language of parts, title, zoom | 3.1.1, 3.1.2, 2.4.2, 1.4.4 |

The rules add up to 2+2+1+4+7+3+4 = 23.

The criteria split by principle, which adds up to 12 checked of 55: [S home 1]

- Perceivable: 4 of 20 (1.1.1, 1.3.1, 1.4.3, 1.4.4)
- Operable: 5 of 20 (2.4.2, 2.4.3, 2.4.7, 2.4.11, 2.5.8)
- Understandable: 2 of 13 (3.1.1, 3.1.2)
- Robust: 1 of 2 (4.1.2)

That is my own mapping from the rule names to the criteria. [I]

Two levels of confidence:

- **"Certain: measured, never a guess."**
- **"Review: pomitka cannot measure it, a person decides."**

The site uses red only where pomitka marks a real failure. [S kit 4]

## 6. The marketing site

- **Nav:** App, Chrome, Agents, Rules, Docs.
- **Buttons:** "Break this page" (primary) and "Get started".
- **Note under them:** "This site runs pomitka. Break it to see what it finds, then restore it."
- **Broken state:** a black strip reads "This page is broken on purpose. pomitka found 12 problems." with a Restore button. The 12 are: faint text ×3, button with no name ×2, target too small ×2, and one each of no focus style, invalid role, list structure, missing alt text, and missing page language. [S broken variants]
- **Section order:**
  - hero
  - ways in
  - how it works: "Add it / It marks what fails / Open the note / Hand it to your agent"
  - app
  - Chrome
  - agent
  - what it checks
  - start with one line

**Four directions.** Kit N and home N go together, and the content is the same in all four. [S]

|  | Direction | Type | Signature |
| --- | --- | --- | --- |
| 1 | Quiet product | Inter + Paper Mono | Plain stacked sections, product panels |
| 2 | Editorial | Newsreader + Inter | "A proofreader's page": § marks, Fig/Table captions, margin notes with leader lines |
| 3 | Instrument | Paper Mono + Inter | "A spec sheet for the page that checks pages": 12-column grid, dimension callouts, a live readout table in the hero |
| 4 | Poster | Inter 700 at 120px | Giant section numerals in rings, key figures ("12 of 55", "2 lines") |

**Brand system** [S foundations]

- **Colour:** two Radix 12-step scales in display-p3, gray ("neutral") and red ("certain").
- **Edges:** an alpha ring first, then a layered shadow, because "our surfaces float over someone else's page".
- **Product type:** 11–14px, weight 500. Measured values are mono at 0.95 of the size, with tabular figures and a slashed zero. Tracking follows the size.

## 7. The field and how pomitka compares [W]

- **"55" is correct.** WCAG 2.2 A+AA has 31 A + 24 AA = 55 criteria (86 at all levels). The EAA and ADA Title II both reference **2.1 AA**.
- **WebAIM Million 2026 failure rates:**
  - low contrast: 83.9%
  - missing alt text: 53.1%
  - missing form labels: 51%
  - empty links: 46.3%
  - empty buttons: 30.6%
  - missing page language: 13.5%
  - pages failing overall: 95.9%
  - pomitka's rules cover all six.
- **"22 always need a person"** can be defended but has no authoritative source. Publish the list.
- **Closest competitors:**
  - Deque's axe MCP Server, free since 16 Nov 2026 (one source), is the closest to the agent loop.
  - The Vercel Toolbar accessibility audit, which runs in the page with hover and focus recording, is the closest to the in-app component.
  - Sa11y (in-page rings, "not an overlay") and the skill-based open-source agents.
- **What only pomitka shows across these frames:**
  - three surfaces on one engine with the same marks everywhere
  - the measured value printed on the ring
  - a prompt for each failure
  - **verify counts hiding as failing**
  - re-checking on every interaction by default
  - an honest statement of coverage
  - a React 18+ component (`@axe-core/react` does not support React 18+)
- **Risks:**
  - Deque's free agent loop could commoditise the agent surface.
  - The word "overlay" carries a stigma: the FTC fined accessiBe $1M in April 2025, and practitioners react to "overlay + script tag".
  - Practitioners will check the "12 / 23 / 22" numbers.

## 8. Inconsistencies to settle before shipping [S]

- **Review naming:** "Review" on the site, a grey chip in the overlay, an orange "Unsure" badge on the card.
- **Card and list titles differ:** "Button has no accessible name" vs "Button has no name".
- **Demo details vary between homes:**
  - the hidden element in verify (`ul` vs ThemeToggle)
  - the faint-text size (20px vs 16px)
  - `p in HowItWorks` vs `p in WaysIn`
  - Chrome mock counts (7/2 vs 7/1) and element counts (1,862 vs 4,213)
  - the mock site's pricing
- **Labels:**
  - "Show marks" vs "Show rings"
  - "bar" vs "pill"
  - "Level" vs "WCAG level"
- **Copy for re-checking comes in three versions** (kits 1, 3 and 4).
- **Fixed on 19 Nov:** the colour-scales frame printed old channel values for both red rows. All 23 labels now match the tokens. Still open: in the light red scale, step 10 (`.594 .134 .149`) is darker than step 11 (`.698 .211 .213`). In Radix, 11 is the darker step, so these two token values may be swapped.
- **Kit 4 is titled just "Kit"**, while the others carry a number.
