# Brief: draw one pomitka logo direction, round 3 (Paper)

You'll draw **one** logo direction for pomitka in Paper. Read `context.md` in this folder first (product, the wordmark we start from, hard rules, taste). Then read `synthesis.md` (what the research settled) and the research note named in your assignment.

## What James asked

"explore more creative logos using the current type structure as base, but not set in stone." Earlier rounds (E02–F07 on the Brand Explorations page) only added a chip, a highlight or a cut to the wordmark, or polished it. They were timid. This round redraws the letters. Your direction must be visibly bolder than W01 "on the grid", and still clearly its child.

## Build the letters exactly, in code

- The master is `apps/playground/docs/brand/wordmark/grid.py` (47 lines; stroke 40, x-height 150, cap 210, one SVG path per letter). **Copy it into your own folder** and change the copy. Never edit the repo file.
- Generate SVG paths with Python, render a PNG to check (e.g. `qlmanage -t -s 1600 -o . file.svg`, or `cairosvg` if present), and only then put the paths into Paper as inline `<svg>` inside `write_html`.
- Every edge on whole units where you can. Note any deviation from the grid and why.
- Keep your generator script and the final SVG in your folder: `<yourfolder>/<code>.py` and `<code>.svg`.

## The artboard (Paper desktop MCP only)

- Tools: `mcp__paper__*` (load via ToolSearch). File `01M7SW5JC2ZMYDAR2M5YW93Y10`, page `p-2-0` ("Brand Explorations"). Read `get_guide({topic:"paper-mcp-instructions"})` once and call `get_font_family_info` before styling text.
- Create one artboard, 1440 × 900, at the position in your assignment, named `<code> <phrase>` (e.g. `G03 the stencil cut`).
- Follow the layout of the existing E/F artboards so the page reads as one set (look at "F02 cut clean" with get_screenshot and get_jsx first): top-left Paper Mono 13 `#71717A` label `<code> / wordmark`, Inter 600 44px heading (the phrase, lowercase), one Inter 17/26 `#52525B` line saying what the logo says; top-right a Paper Mono 12/18 `#A1A1AA` critique (strong / weak / verdict vs W01); a big `#FAFAFA` plate with the wordmark large; and a bottom row: the wordmark on `#111113` dark, at 0.25 and 0.13 scale, **and the 16px icon** shown at 128, 32 and 16 px on a light toolbar strip (#F1F1F1) and a dark one (#202124), with a red count badge (`#B71827`, white 9px text "12", bottom-right) on the 16 px versions.
- Write small: one visual group per write_html. Paper sometimes drops `position:absolute`; check with get_node_info and re-apply with update_styles.
- Touch only your own artboard. Other agents share this page.

## Rules

- Inter for anything read; Paper Mono for labels. Ink `#111113`, paper `#FFFFFF`. You may use one brand colour if your direction needs it: cobalt `#3347E0` is the current accent; anything else, justify. **Never red** except the badge.
- No dot ideas (ring around the dot, dot as status light, dot-in-ring), no symbols of dots or boxes, no a11y clichés.
- Don't use the product's ring or chip in the logo; earlier rounds tried that.

## Review and finish

`get_screenshot` at scale 1 after each step, and critique honestly:

- Is it bolder and more distinctive than W01 at first glance and as a thumbnail?
- Does it still read "pomitka" at 0.13 (about 120px wide)?
- Does the 16px icon read on both toolbars, with the badge?
- Is anything off-grid, uneven or wobbly? Zoom in (scale 2 on a child node) and fix it.
- Does it look like a font, a trend from 2024–2025, or someone else's logo? Name it if so. Fix what you find. Then `finish_working_on_nodes`.

## Report (under 10 lines)

Artboard name, the phrase, what you changed in the letters (numbers), the icon, strongest and weakest point, and anything not exact.
