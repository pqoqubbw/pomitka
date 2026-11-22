# Brief: draw one pomitka logo direction, round 4, from scratch (Paper)

You'll draw **one** logo direction for pomitka in Paper. Read, in order: `context.md` (product, everything rejected, what the logo must do), `synthesis.md` (what the research settled and the eight directions), and the research notes named in your assignment, with their `sheet.png`.

## The bar

James rejected the old logo for four reasons at once: the wordmark itself, too timid, says nothing, too generic. Your direction must be **bold**, **say something a viewer can get** (write that sentence on the artboard), and fit no other startup. It must break none of the rejections in `context.md`: no dot ideas, no symbols built from dots or boxes, no a11y clichés, not red, not the dev-tool default (white glyph on a black rounded tile).

## Draw it exactly, in code

- Build the mark with Python that writes SVG paths (geometric construction: circles, arcs, straight strokes, on a unit grid). Render a PNG to check (`qlmanage -t -s 1600 -o . file.svg`, or `cairosvg` if present), then put the paths into Paper as inline `<svg>` inside `write_html`.
- **Draw the 16 px icon separately on a 16 × 16 pixel grid** (as Susan Kare did): an SVG of whole-pixel rects is fine as a _rendering_ technique, but the concept must not be "made of boxes". Check it at 1× on a light toolbar (#F1F1F1) and a dark one (#202124) with Chrome's red count badge (`#B71827`, about 7 × 6 px, white "3") over the bottom-right. The identifying shape sits top-left.
- Keep your script, SVGs and renders in your folder.

## The wordmark

Pair the mark with "pomitka", always lowercase, unless your direction _is_ a wordmark (H06, H08). Choose the typeface from what Paper offers (call `get_font_family_info` on candidates; Inter, Instrument Sans, Newsreader and Paper Mono are already used in the file) or draw the letters in code. Justify the choice in one line. Don't redraw the old heavy geometric "Pomitka" or anything that resembles it.

## Colour

Ink `#111113` and paper `#FFFFFF` always. One brand colour at most: cobalt `#3347E0` (the current accent) or non-photo blue (`#A4DDED`, with a deep partner such as `#1F5F8B` for light backgrounds; check contrast). **Never red**, except the badge.

## The artboard (Paper desktop MCP only)

- Tools: `mcp__paper__*` (load via ToolSearch). File `01M7SW5JC2ZMYDAR2M5YW93Y10`, page `p-2-0` ("Brand Explorations"). Read `get_guide({topic:"paper-mcp-instructions"})` once; call `get_font_family_info` before styling text.
- One artboard, 1440 × 900, at the position in your assignment, named `<code> <phrase>`.
- Layout, matching the existing E/F/G artboards (look at "G06 the letter that points" with get_screenshot and get_jsx first): top-left Paper Mono 13 `#71717A` label `<code> / logo`; Inter 600 44px heading (the phrase, lowercase); one Inter 17/26 `#52525B` line: **what the logo says about pomitka**. Top-right a Paper Mono 12/18 `#A1A1AA` critique (strong / weak / risk / verdict). A big `#FAFAFA` plate with the mark large and the lockup (mark + wordmark). A bottom row: the lockup on `#111113`; the lockup in a 24 px-tall nav; the 16 px icon at 128, 32 and 16 px on both toolbars with the badge; and a terminal line (Paper Mono 13 on `#111113`) showing how the mark appears in pomitka's CLI output (a glyph, a fallback, or a 3–5 row block sprite).
- Write small: one visual group per write_html. Paper sometimes drops `position:absolute`; check with get_node_info and re-apply with update_styles.
- Touch only your own artboard. Seven other agents share this page.

## Review and finish

`get_screenshot` at scale 1 after each step; critique honestly:

- Is it bold at first glance and as a thumbnail? Does it say what the heading line claims, without the line?
- Does the 16 px icon read on both toolbars with the badge?
- Is anything uneven, wobbly or off-grid? Zoom in (scale 2 on a child node) and fix it.
- Does it look like stock, clip art, a trend from 2024–2026, or someone else's logo? Name it if so. Fix what you find. Then `finish_working_on_nodes`.

## Report (under 10 lines)

Artboard name, the phrase, what you drew (shapes, numbers), the typeface and colour with reasons, the icon, the CLI form, the strongest and weakest point, and anything not exact.
