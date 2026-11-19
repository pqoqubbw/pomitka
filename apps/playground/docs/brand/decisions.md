# pomitka rebrand: decisions record

This record outranks the exploration method. Each entry gives the rule, James's words, and the date. When a decision is superseded, its entry is replaced rather than a new one added beside it.

## Scope (2026-11-19)

- **Goal:** rebrand pomitka, meaning the logo and the marketing website, and rethink how both look and work. James: "our work here is to rebrand this product, ie the logo and marketing website. We must rethink what the brand and landing page will look like and work like."
- **What changes:** the logo and the site. The name "pomitka" stays.
- **What stays fixed:** the product UI as designed (rings, chips, bar, card, list, settings). The site shows it as it is. Only rings and chips ship today (see `repo.md`).
- **Where the work lives (2026-11-19):** Dmytro's repo, github.com/pqoqubbw/pomitka, on branch `brand/playground-canvas`. James: "we are working with Dmytro on this, our focus is the branding" and "lets use the Playground app in dmytros repo for this entire work, it should also include our work and docs". The brand canvas and these docs live in `apps/playground`. The playground's own test page and its visual goldens stay as they are. The old jmsbaduor/Pomitka-Marketing repo is superseded, and its local folder was removed at James's request.
- **Canvas:** the playground app in the repo. The Paper file "Pomitka Marketing" keeps the old designs (Archives) and the baseline wordmark (Brand Explorations).

## Keep (2026-11-19)

- **The "Break this page" demo:** the site runs pomitka on itself, finds 12 problems, and Restore puts the page back.
- **Red means only a real, measured failure.** The brand's own colour therefore cannot be red.
- **Honest numbers up front:** the numbers come from the code, not the old designs. Today that's 53 rules covering 31 of the 55 WCAG 2.2 A+AA criteria (41 of 86 with AAA). The old line "22 always need a person" has no source and isn't used. See `repo.md`.
- **Not kept as a rule:** the "three equal ways in" structure (app, Chrome, agent). James didn't select it as a keep, so it is open.

## Why rebrand (2026-11-19, James's picks)

- The current look is too generic, a dev-tool default.
- There is no real logo. A mark has to work as the Chrome toolbar icon, the favicon and npm, and in the bar, where "later the gear becomes the logo".
- The page doesn't sell the idea fast enough.
- He wants a stronger personality.

## The canvas (2026-11-19)

- **Location:** the brand canvas lives in the playground at `/canvas/<page>`, beside the orbit test page and never on it. It follows the Critlabs pattern: one canvas per page, rows of 1440×900 frames, each frame also alone at `/canvas/<page>/<frame>`, and every page readable as one long page at `/canvas/<page>/page`. James: "build the canvas and ensure the components respects Dmys design system, stack frameowrk etc just that we have the concdept of the playground with the pages in there as we did for critlabs".
- **Stack:** it uses Dmytro's stack and tokens: React, Vite, plain CSS on `demo.css`'s variables, his lint rules. There are no new dependencies.
- **No Archives page.** James: "remove htre archive". The old Paper directions stay in the Paper file.
- **Chrome:** no link back to the orbit page in the canvas chrome (James: "remove").
- **Page menu:** each page has an icon on its left (James: "icon on left"). The menu is one shared component, the same on the canvas and the long page (James: "ensure top left menu is consistent of the canvas").
- **Frame bar:** each frame bar has back, forward and reload controls. James: "we need to navigationa nd reolaod controls".
- **Logo work starts in Paper:** logo explorations happen in Paper first and reach the canvas only when solid. James: "as for the initial logo exlorations, we will do it in paper first before moving to interactive canvas when its solid".

## Baseline (2026-11-19)

- The baseline logo is the heavy custom "Pomitka" wordmark in the Paper file (Brand Explorations, layer "Bold letter Pomitka"). James: "baseline logo is here".

## The wordmark's construction (2026-11-19)

- **The o and the a share one true circle.** The a's bowl is the same circle as the o, set tangent to its stem. James: "lets make the a at the end, the circle in the ao geometric".
- **The wordmark sits on a grid (2026-11-19).** Every item shares its heights, and the k's top aligns with the P's top on the cap line. James: "we need to align the word mark to a grid and align the items in height etc, also hte t top will cut halfway of the dot on i , and the k should align top of the P. Again this needs pixel perfection, and critical creative exploration". The master is `wordmark/grid.py`:
  - stroke 40, x-height 150, cap height 210
  - the t's top at the dot's centre
- **The letters exist separately.** The wordmark is eight separate letters (P, o, m, i, dot, t, k, a), and the overlaps come from placement. James: "we should have the alphabelts individually, then overlap the ones that need overlaps". The geometry is in `wordmark/build.py`, and the Paper artboard is "W00 baseline, vector".

## Landing page (2026-11-19)

- **Sketched in Paper first.** It lives on the page "Landing", which sits first in the page list. James: "Paper first".
- **Inter for everything people read, headings included; Paper Mono for what the product prints.** James: "why are we not using inter on the landing page?" Instrument Sans is dropped from the page.
- **Structure:** a live hero where the page is the demo, then the loop (mark, fix, verify), honest coverage, where it runs with the install, and a footer. The F05 wordmark is the placeholder.
- **Only the product's real components, exactly as they ship (2026-11-19).** The page may show the ring, the chip, the dashed review ring, the extension badge and real CLI output, using the values from the code. It never shows cards, panels, lists, dashboards or a "Copy prompt" button, because the product has none. James: "can we not invent any components of the actual product, lets use the exactl components and their styling when showcasing on the landing page".
- **The first hero was too standard (2026-11-19).** It was copy on the left and a browser window on the right, the dev-tool default. James: "the landing page already feels pretty vibe coded or standard, we need something innovative, expecially the hero". Research round 1 is in `research/landing-round-1/`. Four hero concepts were drawn in Paper as rows H1–H4.
- **Hero round 1 rejected; the hero must be bold at rest (2026-11-19).** All four concepts (the headline as test subject, the result as headline, the terminal as page, 31 of 55 as cells) were rejected. James: "none of them work". His reasons: they are too plain at rest (big Inter on white), the idea is too small (tiny rings on a few words can't carry a hero), and leading with "Break this page" is a gimmick. He wants it "much bolder visually": scale, colour, motion or imagery built from the product's own marks. "Break this page" may stay on the page, but it is no longer the hero's idea. The other rules stand: only real components, Inter, red only for real failures, true numbers. Round 2 (research in `research/landing-round-2/`) drew four bold concepts in Paper, as rows B1–B4. They await James's pick.

## Picks

- **Logo explorations paused; F05 "selected" is the placeholder (2026-11-19).** James: "Stop the logo explorations for now … for now, we temporarily use F05 / wordmark - selected as placeholder". F05 is the grid wordmark shown as selected text: a light cobalt selection band (#D7DCFA) behind the word, with a cobalt caret after it. It is a placeholder, not a pick. Explorations stopped at E02–E07, F01–F06; F07–F09 were not finished. The landing page work comes next.
- **Logo round 1, separate marks: rejected (2026-11-19).** The eight marks were noticed dot, berth, margin note, benchmark, value box, p and chip, the dot kept, and the chip as the logo. James: "I don't like the current directions, dots, box, whatever … I don't like them." Their artboards were deleted from Paper at James's request: "I said remove the previous dots etc explorations".
- **The baseline wordmark leads (2026-11-19).** James: "I really like the baseline word mark, and so I think we should work around that, something around that, even if it means custom word marks. … explore around the current word mark, and in a way add some elements to that word mark as a way to explore." Every logo direction now starts from the heavy "Pomitka" wordmark: its capital P, its packed and interlocking letters, its round dot. Directions add to it or redraw it; none replace it. **No dot-based ideas:** no rings around the dot and no dot as a status light (James, 2026-11-19). The round-1 research flagged risks with it, and they're kept here as things to test, not reasons to drop it: the capital P against the lowercase product, overlaps that read like hidden content, closeness to Remote and accessiBe, and legibility below about 100 px.
