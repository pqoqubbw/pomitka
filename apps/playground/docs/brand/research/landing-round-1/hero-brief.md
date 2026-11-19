# Brief: pomitka hero concepts, round 1 (Paper)

You are drawing **one** hero concept for pomitka's landing page in Paper, as two artboards: the page **at rest**, and the page **after "Break this page"**.

## Why this round

James on the current hero (artboard "S1 nav + hero" on page Landing):

- "the landing page already feels pretty vibe coded or standard, we need something innovative, expecially the hero"
- "can we not invent any components of the actual product, lets use the exactl components and their styling when showcasing on the landing page"

S1 is the dev-tool default: copy on the left, a fake browser window on the right with traffic-light dots. **Your concept must not have that shape.**

The research notes are in this folder: `dev-sites.md`, `product-demo.md`, `craft.md`, `a1-gallery.md` and `competitors.md`. The screenshots stayed in the session scratchpad.

### What the research settled (all concepts follow this)

1. **The page is the product's medium.** pomitka's medium is a web page under audit, so the marks go on this page's own elements, not on a picture of another app.
2. **Arrive clean, break on click.** The page passes its own checker on load. "Break this page" is a real button in the reading path. One click breaks only things in the first viewport, and the real rings and chips land on them. "Restore" puts it back (the verify step). Arriving broken is out.
3. **Show the count before the click.** A real component reads zero at rest, then the real count after the break.
4. **One artefact per viewport.** No eyebrow pill, no logo wall, no gradient, no glow, no window with traffic-light dots, no second visual.
5. **The chip is the ornament.** Small solid labels carrying measured values are the decoration; nothing else decorates.
6. **Motion is one event that stops.** Rings fade in by opacity only, 120 ms each, staggered 40–60 ms, under 600 ms in total. Reduced motion shows the final state at once. Nothing loops.

## Real components only, with exact values (from the code)

- **Certain ring:** 1px solid `#E5484D`, drawn 0.5px outside the element's box, fill `rgba(229,72,77,0.04)`. No radius beyond the element's own.
- **Certain chip:** `#C62A2F` background, white text, Paper Mono 500 11px, height 18, padding 0 6, radius 4. It sits 3px above the ring's top-left corner. Label text, exactly as the rules write it:
  - contrast: `2.08:1` (or any `N.NN:1`)
  - name: `no name`
  - image alt: `no alt`
  - target size: `16×16` (use the × sign)
- **Review ring:** 1px dashed `#9A9A9A`, dash 3/3. It has no chip unless focused; a focused review chip is `#F76B15` with text `#1F0D00`.
- **Extension badge:** on the toolbar icon (`apps/extension/static/icons/32.png`, under `~/Downloads/DEV-ENG/pomitka`). At rest it is grey `#5C5C5C` with white "0"; with certain findings it is red `#B23232` with the white count. Shape: 14 tall, radius 7, padding 0 4, white 10px bold system sans, overlapping the icon's bottom-right.
- **CLI output:** Paper Mono 14/22. The CLI prints ANSI red, green and cyan only (the terminal theme picks the hex), so render them as: `✗` in red `#E5484D`, `✓` and `fixed` in green `#3BA55D`, the `next:` line in cyan `#2AA8B8`, selectors in faint `#71717A`, everything else `#111113` on light or `#FAFAFA` on dark. Use these real strings:
  ```
  npx pomitka check http://localhost:3000
  http://localhost:3000/  3 certain
  ✗ contrast  contrast 2.08:1, needs 4.5:1  p in Hero  main > p
  ✗ name  button has no accessible name  Header  header > button
  ✗ target  target is 16×16, needs 24×24  Header  header > a
  3 certain issues, 1 to review (add --all), 1 url
  next: npx pomitka verify
  ```
  With nothing found, the summary line is `no certain issues, 1 url`. verify prints `fixed 3` with `✓` lines, and for a hidden element `hidden 1` and then the sentence `hiding does not count as a fix. undo it and fix the cause, or tell the user if the element is decorative.`

**Never draw:** a card, a panel, a list view, a sidebar, a "Copy prompt" button, a dashboard, a score, or a tooltip. The product has none of these.

## The page's own system

Copy exact styles from S1 with `get_jsx` on its nav (S1's nav is the first child of artboard "S1 nav + hero").

- **Grid:** 1440 wide, side padding 96, content 1248, 12 columns of 80 with 24 gutters.
- **Colour:** paper `#FFFFFF`, soft `#FAFAFB`, rule `#E9E9EC`, ink `#111113`, text-2 `#52525B`, faint `#71717A`. Cobalt `#3347E0` sparingly: links and the logo's selection band. Red only where the product marks a real failure.
- **Type:** Inter for everything read; Paper Mono for anything the product prints (chips, CLI, code, file names). Don't use Instrument Sans or Newsreader.
- **Logo:** reuse S1's nav wordmark exactly. Duplicate S1's nav node into your artboard rather than redrawing it. You may restyle the nav's links but keep the wordmark node.
- **Buttons:** primary `#111113`, white Inter 600 15, height 44, padding 0 18, radius 8. Code pill: white, 1px `#E9E9EC`, Paper Mono 14, height 44, radius 8, with S1's copy icon.
- **Voice:** short, plain, true. Product strings stay lowercase and terse. No em dashes, no hype, never "compliant", never "overlay". True numbers only: 53 rules, 31 of 55 A and AA criteria, nothing ships to production, zero runtime dependencies. You may write a new headline in this voice; mark it as draft in your critique.

## How "broken" is drawn

In the broken artboard, the page's own elements actually change and get marked:

- A text element really drops to low contrast (grey `#A1A1AA` on white measures about 2.56:1; `#B4B4BB` about 2.06:1) and gets a ring plus a chip with its ratio. Compute the ratio for the colour you use and put the true number on the chip.
- An icon button really loses its label and gets the `no name` chip.
- A small link really shrinks to 16×16 and gets the `16×16` chip.

Break only what is in view. The "Break this page" button becomes "Restore" in the broken state, and the count component shows the real count of the rings you drew.

## Tools

Paper desktop MCP only (`mcp__paper__*`, loaded with ToolSearch). Always pass fileId `01M7SW5JC2ZMYDAR2M5YW93Y10`. Read `get_guide({topic:"paper-mcp-instructions"})` once and call `get_font_family_info` before styling text.

- Create both artboards on page `p-3-0` at the world positions in your assignment, each 1440 × 900 and white.
- Write small: one visual group per write_html.
- **Paper quirk:** after inserting absolutely positioned nodes, check one with get_node_info. If x/y are wrong, set `position:absolute; left; top` again with update_styles.
- Don't touch any other artboard or page.

## Critique and finish

After each artboard, `get_screenshot` at 1 and critique it like a senior product designer:

- Does it read in 5 seconds?
- Is it clearly not the default shape?
- Do the marks sit exactly on their elements, at the exact spec?
- Check clipping, alignment to the grid, contrast of everything that is meant to pass, and empty thirds.

Fix what you find. Put a critique strip **outside** the artboards: a 1440-wide text node 40px below the rest artboard, Paper Mono 12/18 `#71717A`. It holds the concept's one phrase, the strongest point, the weakest point, and which copy is draft. Then `finish_working_on_nodes`.

## Report (under 10 lines)

The artboard names and the concept phrase; what moves on the break; the strongest and weakest point; anything not pixel-exact; any fact you weren't sure of.
