# Logo research ledger (survives compaction)

Baseline [M]: current wordmark = "pomitka", Inter 600, 18px, -0.014em, --color-text, no mark (kit 1 nav, node 8PB-0). Kit 2 used Newsreader wordmark. Bar plan: "later the gear becomes the logo". Round 1 agents (5): name+letters, marking craft, landscape, constraints, personality+type. Notes in this folder. Decisions: pomitka-decisions.md in session folder. Memory: pomitka-rebrand.md. James 2026-11-19: "Lets do a deep research. We will start this project with the logo explorations and build from there, the final version will definitely live on the canvas" (Paper canvas).

## REAL BASELINE (James, 2026-11-19): Paper node 8RS-0 on Brand Explorations, "Bold letter Pomitka"

Raster image 1054x320. Custom heavy geometric wordmark "Pomitka" — CAPITAL P, black, monoline very bold.

- Letters packed with negative space: P's bowl overlaps the o; i, t, k fused into one block (t's crossbar joins k's arm; i stem butts t); k's diagonal leg cuts into the a's bowl.
- Big circular tittle on the i, sitting above x-height, slightly offset.
- Geometric circles for o, a, p bowl; flat terminals; stencil-like joins.
- Silhouette: P ascender + i dot + t + k ascenders cluster in the middle-right. Supersedes the Inter 600 18px nav wordmark as "the baseline logo".

## Repo (James 2026-11-19): https://github.com/jmsbaduor/Pomitka-Marketing (private, was empty)

Cloned to ~/Downloads/DEV-ENG/pomitka-marketing; docs/brief.md + docs/decisions.md copied, uncommitted. Session moving there.

## Personality agent (done)

- Baseline: has weight/drawn; keep round i-dot (rhymes w/ product's 8px dot). Lacks: link to marking, separate mark, colour, clearance (letters crash = what a checker flags), capital P clashes w/ lowercase everywhere.
- Avoid also orange (Unsure badge) and green (pass dots, + diff).
- Territories: A proof desk (violet), B inspection bench (layout blue #1E3FAE, Dykem), C field survey (drop), D signage (yellow, caution risk), E tailor's chalk (chalk blue+buff), F NON-PHOTO BLUE (pale cyan fill under black ink; "marks for the maker, not the audience" = dev-only). Verdict: F answers all four; safest B.
- Wordmark: draw it, lowercase, unfuse, keep dot, draw помітка too.

## Name agent (done)

- помі́тка [S СУМ/goroh]: "a written mark, inscription, notation"; Wiktionary "note". помітити = to notice/note; мітка = mark. Stress po-MEET-ka. Russian поме́тка "notes in the margin". Polish near-homophone pomyłka = "mistake".
- Baseline: keep big tittle + heavy weight + maybe t->k join as arrow to dot. Question overlaps (read as obscured content = a11y failure) and capital P (product writes lowercase everywhere).
- Silhouette lowercase: p descender left, 3 peaks (t, k, i-dot) right of centre.
- Cyrillic: only і dot rises; shared in same position. Bilingual lockup primary = gimmick.
- Availability: npm/GitHub pomitka 404; GitHub repo etuhvatullin/pomitka "Помітка" macOS screenshot markup app (2026-11-10, 0 stars); pomitka.com registered 2026-11-13 on Vercel DNS, owner unknown (maybe product's own); .dev/.app/.io likely free.
- Top ideas: noticed dot (dot in offset ring = product's mark), margin chip (dot outside letters; icon = p + separate dot), pointer join.

## Marking-craft agent (done)

- Proofreading rule: mark in text = where, mark in margin = what -> exactly ring + chip.
- Focus ring: 1px ring 2px off reads as focus ring (unownable; may read "focus" not "fault").
- APWA lesson: your own work in white, colour reserved for what's found -> ink mark, red only findings.
- 15 concepts; top 4: R2 broken ring (rounded square ring, 4u gap top-right, chip docks in gap; neutral; forced-colours via shape), L3 fused i-t-k with live tittle (state light), M2 OS cut benchmark (bar + broad arrow; "measured against a datum" = WCAG; check UK arrow connotation), M1 value box on a dimension line.
- Rule out: hallmark/seal (says certified), crop marks, registration target, caret ^, P-in-ring, k-leg slash.
- States: checking hollow, to fix red, review grey, clean = ink only (decide vs green check). Favicon/toolbar ship neutral; Chrome badge carries red.

## REPO CHANGE (James 2026-11-19): work in Dmytro's repo https://github.com/pqoqubbw/pomitka (private, James has WRITE). "we are working with Dmytro on this, our focus is the branding". Cloned to ~/Downloads/DEV-ENG/pomitka. pomitka-marketing repo (jmsbaduor) still exists with docs — not deleted.

Repo facts [M]: pnpm monorepo; packages/pomitka (engine, rules, CLI, UI, React adapter), apps/extension (MV3, icons = white lowercase "p" on dark rounded square; off icons), apps/playground (planted problems, localhost:4510). 66 commits, all dmytro. MIT (c) 2026 Dmytro. README: 53 rules across WCAG 2.2 A/AA/AAA (NOT 23 rules / 12 criteria), families contrast, names, forms, focus, aria, structure, page, text/targets/motion/media. Detects Next.js/Vite/plain HTML; React adapter + start() + global script. Not on Chrome Web Store; Alt+Shift+P. -> "honest numbers" in designs are STALE vs code. Repo readers running: UI, CLI, rules, extension.

## Constraints agent (done)

- Chrome badge (14px high, bottom edge, cutout) erases bottom 9 of 16 rows -> identity in TOP half, ideally top-left; icon not red.
- 3 masters: 16 (1-2px strokes hand-hinted), 32/48, 128/SVG (96 art in 128). SVG favicon w/ dark + 32 ICO.
- Heavy overlapping wordmark min ~100-120px wide; below -> mark.
- GitHub: square avatar = org/bot; keep art in inscribed circle.
- Terminal: Vercel uses ▲; prefer Neutral-width glyphs (◉ ▢ ◒ ⌾) — ▲●◆■ are Ambiguous width; NO_COLOR; never ANSI red.
- Bar mark is a button: name, focus, 24x24, 3:1; never shows pass/fail; forced colours -> one colour, real holes.
- COLOUR: reserved hues red, grey, orange (Unsure), green (pass). Avoid 350-60, brown/gold, 140-175, teal ~180 (=grey under deut), pink 320-350, chroma <0.08. SAFE BAND: OKLCH hue 250-290 (blue-violet), chroma >= 0.15; dark mode needs step-11-ish.
- Motion: only first full check, <=5s, never on re-checks; reduced motion static.
- 14-point spec checklist in constraints.md.

## Landscape agent (done)

- A11y category saturated with BLUE and violet/magenta gradients (Stark #381FD0, UserWay, accessiBe #2254CB, AudioEye #8055F7, Siteimprove, Level Access, Silktide lavender). Overused motifs: access figure, wheelchair, check, eye/lens, magnifier, shield, heart, braille dots, slash.
- Dev default: white glyph in black rounded square (11/24 brands) — = current extension icon. Escapes: character (Bun, Deno, Ghostty) or product object (Notion Cal "31", Warp panes).
- Analogues: Perplexity asterisk = citation behaviour (closest). Pattern: one product gesture, 1–2 strokes, one flat colour.
- OPEN: offset ring w/ gap (nobody uses), chip beside a shape, proofreading marks (avoid red pen/check), INK BLACK + off-white identity (a11y owns blue/violet; status owns red/amber/green), CLI glyph.
- COLLIDES: heavy black geometric wordmarks — baseline "Pomitka" sits near Remote (Collins Oct 2026), accessiBe (heavy geometric, mid-word cap), Fable. Capital P lands in consumer-fintech default. 16px fails. Extract i-dot or P-over-o join only.
- Verdict: wordmark can lead but needs derived square glyph; baseline needs lighter, more open forms. !! TENSION: constraints says safe colour band = blue–violet (hue 250–290); landscape says a11y category owns blue/violet. -> Resolve in synthesis: ink-led identity, brand accent used sparingly, or distinct blue-violet hue+usage.
