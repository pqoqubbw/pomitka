# Brief: pomitka bold hero, round 2 (Paper)

You'll draw **one** bold hero concept for pomitka's landing page in Paper.

## Why round 2

Round 1 drew four calm, typographic heroes (rows H1–H4 on page Landing). James rejected all of them: "none of them work". His three reasons:

1. **Too plain at rest:** big Inter on white.
2. **The idea is too small:** tiny rings on a few words can't carry a hero.
3. **The break button is a gimmick** when it's the hero's idea.

He wants it **"much bolder visually"**: scale, colour, motion, or imagery built from the product's own marks. **The hero has to be striking before anyone touches it.** "Break this page" may appear as a small secondary link but must not be the idea.

Research for this round: the notes in this folder (the captures stayed in the session scratchpad)

- Read `context.md` first.
- Then read `real-density.md`, `marks-as-identity.md` and `bold-heroes.md`.
- Look at the `real-crop-*.png` captures. They are the real shipped overlay on our own deliberately broken test page (the playground's "orbit" page).

## Rules that hold

- **Only real components, with their real styling.** These are:
  - the ring: 1px `#E5484D`, 0.5px outside the box, fill `rgba(229,72,77,.04)`
  - the chip: `#C62A2F`, white Paper Mono 500, height = 1.64 × text size, radius = 0.22 × height, padding about 0.55 × text size, carrying a real measured value
  - the dashed review ring: 1px `#9A9A9A`, dash 3/3
  - real CLI output
  - the extension badge

  No cards, panels, dashboards, glow, gradient mesh, 3D, dither or fake UI.

- **Honest imagery.** Every ring hugs a real element and every chip carries its real value. Use pomitka's own test page, never another company's site. Label a captured page as a specimen in small Paper Mono, for example `specimen: pomitka's own test page, level aaa`.
- **Type:** Inter for everything read. Paper Mono for what the product prints.
- **Colour:**
  - Red only on real marks; never a red background fill.
  - Cobalt `#3347E0` is the brand accent.
  - Ink `#111113`, paper `#FFFFFF`.
  - Dark ground `#111113` or the orbit dark theme's own colours.
- **Passes its own checker.**
  - All page text is 4.5:1 or better, large text 3:1.
  - No text over a ground whose lightness varies; give text its own calm field.
  - A focus style on every control.
  - Motion is one event that settles, and its final frame is the reduced-motion frame.
- **Voice:** short and plain. No em dashes, no hype, never "compliant" or "overlay". Use true numbers only: 53 rules, 31 of 55 A and AA criteria, zero runtime dependencies, nothing ships to production. Write a headline that says why a developer should care. Mark new copy as draft.
- **Logo:** duplicate the nav from artboard "S1 nav + hero" (its first child) and keep the wordmark node untouched. On a dark ground you may set the wordmark's ink to `#FAFAFA` and its selection band to cobalt at about 35% opacity; say if you do.
- **Hero contents:** the nav, a headline plus one line of body, the `npx pomitka init` code pill (S1 has it), and optionally a quiet "Break this page" text link.

## Real captures: making new ones is encouraged

The capture scripts are in `.../landing-research-2/real-density-work/` (`cap.mjs`). They drive Playwright against the playground at http://localhost:4510:

- the orbit page; `?level=aaa` for AAA
- the page's own dark toggle
- a 10,000-block stress mode; see how `cap.mjs` reached it

Run node from `~/Downloads/DEV-ENG/pomitka`. Check the server first with `curl -s -o /dev/null -w '%{http_code}' http://localhost:4510`. If it's down, start `pnpm dev` from the repo root in the background, and stop it when you're done.

The shipped chips fall back to a system mono font because the page doesn't load Paper Mono. **Before capturing, inject an `@font-face` for Paper Mono into the page** so the chips render in the exact font:

- The installed file is the locally installed `Paper Mono 0.3.ttf` (the version Paper uses). Load it into the page as a data URL in an injected `@font-face`.
- If you can't find it, capture anyway and note the fallback.

Capture at DPR 2, or 3 when you'll enlarge. Save files in your own subfolder of the research folder. Insert them into Paper with `<img src="paper-asset:///absolute/path.png">`.

## Tools

Use only the Paper desktop MCP (`mcp__paper__*`, loaded via ToolSearch), with fileId `01M7SW5JC2ZMYDAR2M5YW93Y10` and page `p-3-0`. Read `get_guide({topic:"paper-mcp-instructions"})` once, and call `get_font_family_info` before styling text.

- Create your artboards at the positions in your assignment, each 1440 × 900.
- Write small: one visual group per write_html.
- Paper sometimes drops `position:absolute`. Check a node with get_node_info and re-apply its position with update_styles if needed.
- Touch only your own nodes. Three other agents share this page.

## Review and finish

`get_screenshot` at 1 after each step and critique honestly:

- Is it bold at rest, at first glance and at a thumbnail size of 0.25?
- Is every mark real and at its real anchor?
- Does any text fail contrast?
- Does red dominate so much that it reads as "the brand is red"?
- Is it clearly not round 1's typographic white page?

Fix what you find. Below your first artboard, put a 1440-wide Paper Mono 12/18 `#71717A` critique strip covering:

- the concept phrase
- the strongest and weakest points
- the draft copy
- how motion works and what the reduced-motion frame is

Then `finish_working_on_nodes`.

## Report (under 10 lines)

- your artboard names
- the phrase
- which captures you used, and how you made them
- the strongest and weakest points
- anything not real or not exact
