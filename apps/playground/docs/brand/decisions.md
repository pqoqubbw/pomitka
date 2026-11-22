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

## Baseline: dropped (2026-11-20)

- **The heavy geometric "Pomitka" wordmark is no longer the base.** After round 3 (bending its letters, rows G01–G08 in Paper), James said "ok rethink the logo entirely". Asked what was wrong, he chose all four reasons: the wordmark itself, too timid, says nothing, too generic. Asked what the new logo may be, he chose "anything goes": a symbol, a wordmark or both, built from scratch.
- The grid wordmark's files stay in `wordmark/` as a record. Its construction rules (one circle for o and a, the grid with stroke 40, separate letters) no longer bind anything.

## Landing page (2026-11-19)

- **Sketched in Paper first.** It lives on the page "Landing", which sits first in the page list. James: "Paper first".
- **Inter for everything people read, headings included; Paper Mono for what the product prints.** James: "why are we not using inter on the landing page?" Instrument Sans is dropped from the page.
- **Structure:** a live hero where the page is the demo, then the loop (mark, fix, verify), honest coverage, where it runs with the install, and a footer. The F05 wordmark is the placeholder.
- **Only the product's real components, exactly as they ship (2026-11-19).** The page may show the ring, the chip, the dashed review ring, the extension badge and real CLI output, using the values from the code. It never shows cards, panels, lists, dashboards or a "Copy prompt" button, because the product has none. James: "can we not invent any components of the actual product, lets use the exactl components and their styling when showcasing on the landing page".
- **The first hero was too standard (2026-11-19).** It was copy on the left and a browser window on the right, the dev-tool default. James: "the landing page already feels pretty vibe coded or standard, we need something innovative, expecially the hero". Research round 1 is in `research/landing-round-1/`. Four hero concepts were drawn in Paper as rows H1–H4.
- **Hero round 1 rejected; the hero must be bold at rest (2026-11-19).** All four concepts (the headline as test subject, the result as headline, the terminal as page, 31 of 55 as cells) were rejected. James: "none of them work". His reasons: they are too plain at rest (big Inter on white), the idea is too small (tiny rings on a few words can't carry a hero), and leading with "Break this page" is a gimmick. He wants it "much bolder visually": scale, colour, motion or imagery built from the product's own marks. "Break this page" may stay on the page, but it is no longer the hero's idea. The other rules stand: only real components, Inter, red only for real failures, true numbers. Round 2 (research in `research/landing-round-2/`) drew four bold concepts in Paper, as rows B1–B4. They await James's pick.

## Picks

- **Logo restarted from scratch; F05 "selected" stays the placeholder until a new pick (2026-11-20).** The logo work was paused on 2026-11-19 with F05 as a placeholder (the grid wordmark shown as selected text, a light cobalt band #D7DCFA behind the word and a cobalt caret after it). On 2026-11-20 James asked for "more creative logos using the current type structure as base, but not set in stone". Round 3 researched that (`research/logo-round-3/`) and began drawing G01–G08. He then said "ok rethink the logo entirely", so the drawing was stopped part-way. G06 is finished; the other G rows are half-built.
- **Three round-8 variations go into development (2026-11-22).** From the round-8 boards I recommended one variation per reference, and James said: "Develop your picks". The three are:
  - **V1-04:** the bud, with the stress acute in place of the four-point diamond.
  - **V2-02:** the pointer, with its tip sliced on the acute's slant and no dot or tile.
  - **V3-11:** the p written in one stroke, the speech tail straightened into a descender.

  Round 9 develops each one on the Paper "Logo" page (R9-D1 to R9-D3). First it moves the mark clearly away from the reference it came from, which matters most for V2, since Superhuman's mark is live. Then it covers construction, six refinements with one recommended, the 16 px icon, the lowercase wordmark and lockups, the mark in context, and colour.

- **Rounds 6 and 7 rejected; build from James's three references (2026-11-22).** Round 7 searched Pinterest, Dribbble, Behance, the logo galleries and brand sites for pomitka's keywords (`research/logo-round-7/`; boards R7-K1 to R7-K6 on Brand Explorations). It began a new set of sketches on six gaps (R7-S1 to R7-S6 on the Logo page). James: "okay all your options suck, sorry". He then sent three marks from the round-7 contact sheets:
  - a black bud, a concave four-point diamond over two parting leaves;
  - a dot over an upward arrowhead on a lavender tile, an "i" that is also a pointer;
  - a red speech-bubble p.

  His instruction: "Lets try to build on these images as ideas, and first replicate them, then create variations". Round 8 replicates each one exactly, proving it with a pixel diff, then draws twelve variations of each (R8-V1 to R8-V3 on the Logo page). The pointer "i" turned out to be Superhuman's live "Hero" symbol (formerly Grammarly, by Smith & Diction, 2025), a writing checker in pomitka's own category. Its variations therefore steer away from Superhuman's dot over a pointer. He chose these knowing they include a dot, a tile and red. The variations keep those in some marks and show alternatives in others, so he can decide whether the old rules still hold.

- **Logo first, many ideas: sixty sketches from round 5's ten strongest (2026-11-22).** Round 5 (`research/logo-round-5/`) catalogued what signifies a written mark and built six moodboards in Paper. From its themes, eight directions were started as J01–J08 on Brand Explorations: the hallmark, the marking gauge, the stilus, the tie mark, the notch, the wedge, the highlighter and the errata slip. James stopped them part-way: "I dont like any of the new idirections being explores, also, lets focus mainly onthe logo first, so we can fan out many ideas". He then asked for "those top 10 areas for each of the directions" to be explored. So the work is now marks only, with no lockups or mockups. Each research board's ten strongest becomes ten logo sketches (A01–F10), on the Paper page "Logo", which sits first in the page list. The J artboards are still on Brand Explorations.
- **Logo round 1, separate marks: rejected (2026-11-19).** The eight marks were noticed dot, berth, margin note, benchmark, value box, p and chip, the dot kept, and the chip as the logo. James: "I don't like the current directions, dots, box, whatever … I don't like them." Their artboards were deleted from Paper at James's request: "I said remove the previous dots etc explorations".
- **No dot-based ideas (2026-11-19, still holds).** No rings around a dot, no dot as a status light, no dot-in-ring mark. James rejected these twice. (The rule that every direction starts from the baseline wordmark was dropped on 2026-11-20; see "Baseline: dropped".)
