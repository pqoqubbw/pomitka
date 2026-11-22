# K5: developer tools and code quality (logo round 7)

Contact sheet: `sheet.png` (24 marks, each labelled with the keyword that surfaced it). Tags: [S] sourced URL, [M] seen by me, [I] inferred.

**What worked.** Dribbble search pages (scraped, 8 queries). Pinterest "ideas" pages via plain `curl` with a browser UA (20 thumbnails each; firecrawl scrape of Pinterest failed, individual pins did not load). Real tool sites and simple-icons CDN for the actual marks of 30+ tools. **Blocked or empty:** Behance (scrape returned no project images), LogoArchive and logosystem.co (searches returned 0 results), Brand New (only stale 2010s technology archive pages came back), BP&O (one irrelevant hit). So: no curated-gallery evidence; I say so rather than guess. Designers are mostly unattributed on these marks; I credit only where the source names them.

## 1. What came up, per keyword

- **linter logo.** Dribbble: 0 dev-tool logos in the first 12 (Lyft's private Figma "LPL Linter" plugin, French "l'..." posters, a lighting brand). Pinterest: a TV character and "Linter Miami". Real marks: ESLint is a hexagon inside a hexagon, Stylelint a tuxedo [M, sheet 01-02]. The category has almost no visual vocabulary.
- **debugger logo.** Dribbble `debug-icon`, first 12: 7 are bugs (ladybug, beetle, bug+magnifier, bug in a shield), 2 are CodeBrig's marks (cuffs, a bridge or ship), 1 is a letter-tile set [M]. Pinterest: pest-control logos and a "debug" stock mark. The category's answer is the bug, every time.
- **devtools logo.** Dribbble `developer-tools-logo`, first 8: 6 are the same stock move, a geometric gradient lettermark (C, C, G, X, D), mostly the "Unused" concept series by LOGOHAUS [S dribbble.com/shots/27707919]. Pinterest: Chrome DevTools screenshots and an "aperture eye monogram".
- **code review logo.** Dribbble: UI dashboards (AI review SaaS, thread badges); 0 marks in the first 12. Pinterest: 10 of 10 hits are QR-code "leave a review" cards.
- **compiler logo.** Pinterest: GCC, Gopher, PHP; template vector logos.
- **terminal / CLI logo.** Dribbble `terminal-icon`, first 12: 9 sit on a rounded tile or squircle, 5 are mascots (ghost, flame, chameleon-like blobs), 3 or 4 carry `>_` [M]. Pinterest: Linux penguin.
- **QA testing logo.** Pinterest "software testing logo", 16 thumbs: 0 test-tool marks; stock illustration, infographics, one infinity-loop "technology" mark [M]. Dribbble `testing-tool`: landing pages and dashboards.
- **browser extension logo.** Pinterest, 16 thumbs: 7 are the Chrome logo in skeuomorphic variants, 4 are anime or pink-aesthetic extension packs [M]. Dribbble: popup UI shots; 0 marks in the first 8.
- **accessibility tool logo.** Dribbble `accessibility-tool`, first 5: 5 UI widgets or preference kits, 0 logos. Pinterest "wave accessibility tool logo": about 11 of 16 are ocean or sound waves, 0 are tools (WAVE's name collides with the sea) [M].

## 2. Patterns

1. **Heavy container glyph: hexagon, circle badge, tile.** ESLint, Graphite, Cursor (hexagons); Cypress, Chromatic, Stark, Insomnia, Postman, Polypane, Sonar (circles, 7 of 30); terminal tiles 9 of 12 on Dribbble [M]. **Saturated.**
2. **Mascot or creature.** Bun, Deno, Ghostty, Snyk, Playwright's masks, 5 of 12 Dribbble terminal icons [M]. **Saturated** and wrong for a precise tool.
3. **The bug.** 7 of 12 Dribbble debug results [M]. **Saturated, cliché.**
4. **The check.** Vitest, accessiBe's V [M]. **Saturated and banned for us.**
5. **Prompt `>_` on a dark tile.** Ghostty, three Dribbble terminal icons [M]. **Saturated; our no-white-glyph-on-black-tile rule bans the default.**
6. **Parallel diagonal cuts.** Linear, Raycast, Sentry's nested arcs [M]. **Fine but crowded**; Vite, Rolldown, Warp use slanted slabs.
7. **Gradient geometric lettermark** (C, G, X, D). 6 of 8 Dribbble dev-tool logos. **Saturated stock.**
8. **Viewfinder or frame.** react-scan [M]. **Owned.**
9. **Accessibility tools: anonymous blue badge or wave.** Deque's ring (owned), WAVE's "w" wave, accessiBe V, Stark's circle with a slash. **Saturated; this is what pomitka must not look like.** None says "a developer tool that measures".

## 3. Standouts

- **Graphite**, graphite.dev [M]: a polygon sitting inside a larger one with an even gap between them. The offset-contour idea.
- **Turborepo**, turborepo.dev [M]: a ring broken into segments around a solid core. Gap as the idea.
- **Insomnia**, insomnia.rest [M]: a ring around a solid disc with a bite out of it. Ring plus core.
- **Zed**, zed.dev [M]: a Z made of nested 1-line outlines. The only dev mark built from hairline offsets.
- **Pa11y**, pa11y.org [M]: "a11y" numeronym played as two numeral 1s joined by a ribbon. Wordplay from the field's own shorthand.
- **Sentry glyph**, sentry.io/branding [S]: nested arcs forming a pointed shape. One confident silhouette.
- **Linear**, linear.app/brand [S]: a circle cut by diagonals. Restraint and a single colour.
- **Raycast**, raycast.com [M]: diagonal stripes forming a square-ish emblem. Pattern as logo.
- **Stark**, getstark.co [M]: a solid circle with a diagonal gap. Contrast tool that draws contrast. (A slash mark; trend.)
- **Cursor**, cursor.com [M]: a cube with a single wedge cut. One cut, nothing else.
- **react-scan**, react-scan.com [M]: viewfinder brackets round a React atom. Owned, listed to avoid.
- **accessiBe**, accessibe.com [M]: gradient V-check. The thing not to resemble.

## 4. Gaps (nobody does these)

1. **No mark shows measuring or annotating.** All 30 real marks are objects, mascots or letters. None uses a dimension line, a leader, a ring held off a host shape, or a label. pomitka's own imagery is unclaimed.
2. **No hairline marks.** Every dev mark is a heavy flat fill. A 1px line mark on a 2px grid is absent. (Zed's nested lines are the only near neighbour.)
3. **No two-tier mark.** Nothing shows solid versus hollow or grey; `certain` and `review` have no precedent.
4. **No lowercase.** Every tool name is capitalised or a glyph; CLI marks lean on `>_`. A mark plus a lowercase wordmark that behaves like the product is open.
5. **No handwriting.** The name means "inscription", yet all dev marks are machine-geometric. A written stroke snapped to a pixel grid is unoccupied.
6. **Colour.** Dev marks are purple, blue, orange, pink or mint. Black or white with one warm ink (amber, ochre) is rare; only Prettier is yellow. The accessibility category is blue and teal almost entirely.

## 5. Seeds for the new set

1. A mark that **nests one outline inside another with an even gap (Graphite, ESLint)**, but the inner shape is a lowercase "p" bowl and the outline is a 1px line held exactly 2px off it: the product's ring.
2. A mark that **draws one glyph in two states (Chromatic's solid disc vs a ring)**, but solid = `certain` and a lagging hairline = `review` in one figure, hairline 2px off the solid.
3. A mark that **hugs a shape with a ring (Insomnia, Turborepo)**, but the ring follows the silhouette of a lowercase "m", counters included, like an offset path rather than a circle.
4. A mark that **uses nested lines as its whole construction (Zed)**, but it is a lowercase letter drawn as a single hairline contour on the 2px grid, no fills.
5. A mark that **borrows engineering-drawing furniture** (nothing in the category does): a stem with a dimension line and end ticks 2px off, reading as "p measured".
6. A wordmark that **keeps the name plain (Linear's restraint)**, but one letter (the "t" crossbar) wears the hairline ring: the product audits its own name.
7. A mark that **is a single confident silhouette (Sentry, Cursor)**, but written in one pen stroke like an inscription and then snapped to the 2px grid, so hand and pixel meet.
8. A mark that **sits in one colour like Vercel or Cursor**, but the ink is an unclaimed warm amber or ochre, with the grey `review` tier as the only second colour; legible at the extension's 16px favicon size.

## Check

All seeds avoid dots, tiles, checks, eyes, magnifiers, figures, red, viewfinder brackets, asterisks and slashes. Seed 3's "ring" is not a circle of dots; the offset line is continuous.
