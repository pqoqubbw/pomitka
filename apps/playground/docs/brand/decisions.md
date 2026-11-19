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

## Picks

(none yet)
