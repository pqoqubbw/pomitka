# Landscape: who owns which look (pomitka logo research, round 1)

Tags: [S] sourced with URL, [M] measured/checked myself (downloaded the live favicon/logo file on 2026-11-19 and looked at it, or pulled hex values out of the SVG/PNG), [I] inferred.

Evidence on disk (downloaded icons, contact sheets): `.../scratchpad/logo-research/landscape-dl/`

- `sheet-a11y.png`: accessibility brands
- `sheet-dev.png`: dev-tool brands
- `sheet-wm.png`: wordmark-led brands and gallery examples
- `sheet-x.png`: EqualWeb, Lighthouse
- `wordmark-16px-sim.png`: a heavy geometric "Pomitka" proxy at 16/32/48/128 and in a 36px bar

Method: I fetched each homepage, read its `<link rel=icon|apple-touch-icon>` and header logo, downloaded the files, rendered SVGs with qlmanage, and pulled the most common opaque colours with PIL. Where a site blocked me, I say so.

---

## 1. Accessibility brands

| Brand | Mark (what's actually on the live site) | Wordmark | Colour | Idea / note |
| --- | --- | --- | --- | --- |
| Deque / axe | Ring of 8 dots/petals in alternating plum and slate on a cream tile (favicon.svg, uploaded 2025-10) [M] | lowercase bold geometric "deque" [M] | plum #B25295, slate #2E5F7A, cream #F5F2EC [M] | New brand teased 11 Dec 2025: "new logo, colours and font", community-driven [S] https://www.deque.com/de/blog/get-a-sneak-peek-of-deque-in-2026/ . axe is the product brand (2020 unification) [S] https://www.deque.com/blog/deque-unifies-accessibility-software-under-axe/ |
| Stark | White slashed circle (ø / "null") inside an indigo disc [M] | (not captured) | #381FD0 (theme-color #381FD1) [M] | Rebranded Oct 2020 with funding [S] https://www.getstark.co/blog/announcing-funding/ . Reading of the glyph as "null/blocked" is [I] |
| Polypane | Circle split into panes, green-to-teal [M] | n/a | #16C58D → #1BA9A9; theme #107DB5 [M] | Product behaviour (several panes side by side) [I] |
| WAVE / WebAIM | WAVE: blue "W" drawn as a wave plus grey "WAVE" [M]. WebAIM: thin "WebAIM" in grey and red with a grey head-in-profile holding a gear [M] | thin sans | WAVE #4877B5 + #4A4A4A [M]; WebAIM grey + red [M] | Literal: wave, mind/head [I] |
| Lighthouse | Small lighthouse, orange stripes and a yellow lamp (lh_favicon.svg in the repo) [M] | "Lighthouse" | #FF6633, #FFA385, #FFFF33 [M] | Literal beacon. Its score colours (green/orange/red) also train users' colour semantics [I] |
| Accessibility Insights (Microsoft) | Heart with a magnifier lens in the middle, white and light blue on navy [M] | n/a | #004880, #003064 [M] | Care + inspection [I] |
| Siteimprove | White heavy "S" on a magenta→blue gradient disc [M] | "Siteimprove.ai" with a purple sparkle [M] | #97027A → #3033BE [M] | AI repositioning (sparkle) [I] |
| Evinced | Six-dot cluster, 2 columns × 3 rows (braille-cell-like) in pink, purple and blue [M] | lowercase "evinced" in navy [M] | #F20587, #966DC0, #2578E0, navy #1B3050 [M] | Braille reading is [I], but the 2×3 dot grid is effectively claimed |
| Level Access | Four angular strokes forming an X/asterisk on a purple→magenta→red gradient tile ("2025 FavIcon Midnight") [M] | 2025 logo svg [M, not rendered: white fill] | #91179B, #8219B3 + red end [M] | Merger brand Jan 2023, full refresh Dec 2023 [S] https://www.levelaccess.com/blog/introducing-the-new-level-access ; https://levelaccess.com/blog/brand-identity-update-from-cmo-ian-lowe |
| Fable | Pink crest/"U" with three vertical bars (reads as a shield or crown) [M] | bold geometric "Fable", capital F [M] | #DD2764, a red-pink [M] | Their accessibility statement calls it a shield logo [S] https://makeitfable.com/accessibility-statement |
| Sa11y | **The universal-access figure** in a white circle on a blue→violet gradient disc [M] | n/a | #60AFD4 → #9A7CE4 [M] | Shows that even a free, practitioner-built checker reaches for the overlay icon [M] |
| Silktide | One slanted slash with a lavender gradient on black (2026 theme) [M] | n/a | #9584FF → #FDFDFF on #050505 [M] | Slash / "cut" [I] |
| TestParty | A literal party-popper emoji 🎉 as the app icon [M] | n/a | emoji colours [M] | Pun on the name [I]. Positions itself against overlays [S] https://testparty.ai/blog/accessibe-alternatives |
| AudioEye | Four violet lens/leaf shapes around an empty centre, like an aperture or eye [M via Google favicon service; site returned 429] | (not captured) | #8055F7 [M] | 2025 website and brand overhaul [S] https://www.audioeye.com/post/audioeye-website-rebrand-accessibility-in-design/ . **Sells an overlay/JS fix product [I]** |
| accessiBe | Blue checkmark (two-tone, italic) + **heavy geometric "accessiBe"** with a mid-word capital B [M] | heavy geometric, black #0B0F2A-ish [M] | #2254CB, #0696FF [M] | **Overlay vendor; FTC final order and $1M, April 2025** [S] https://techcrunch.com/2025/01/03/ftc-orders-ai-accessibility-startup-accessibe-to-pay-1m-for-misleading-advertising/ ; https://silktide.com/blog/ftc-proposes-1-million-fine-against-accessibe-over-misleading-ai-accessibility-claims/ |
| UserWay | **The universal-access figure** in a white ring on a blue disc [M] | n/a | #2D68FF [M] | Overlay widget [I, widely documented] |
| EqualWeb | A teal abstract wheelchair user whose wheel becomes a magnifier/"Q", on a near-black gradient app tile [M] | blocked (Cloudflare) | teal on #07191C [M] | Overlay vendor [I] |

### Overused motifs in accessibility

- **Universal-access figure / person in a circle**: UserWay, Sa11y; it is the overlay widget button itself [M]. Avoid entirely.
- **Wheelchair**: EqualWeb [M]; Deque blogged about the redrawn wheelchair symbol back in 2013 [S] https://www.deque.com/blog/accessibility-logo-receives-21st-century-makeover . Avoid: it reads as "physical access", not web.
- **Checkmark**: accessiBe (overlay) [M]; also generic "compliance". Avoid.
- **Eye / aperture / lens**: AudioEye (name and mark), Accessibility Insights' lens [M]. Avoid.
- **Magnifier**: Accessibility Insights, EqualWeb [M]. Avoid.
- **Shield / crest**: Fable [M]; plus "compliance shield" badges [I]. Avoid; it also implies legal protection, which is the overlay sales pitch [I].
- **Heart / care**: Accessibility Insights [M].
- **Dots (braille-like)**: Evinced (2×3), Deque (ring of 8) [M].
- **Slash / slashed circle**: Stark (ø), Silktide (/) [M], and in dev tools VoidZero (Ø) [M].
- **Colour**: a11y is saturated with blue (UserWay, accessiBe, Insights, WAVE, Polypane) and violet/magenta gradients (Stark, AudioEye, Level Access, Siteimprove, Silktide, Sa11y, Evinced, Deque plum) [M]. Fable and Level Access already sit close to red [M].

### Tied to overlays: must avoid

Universal-access figure; a checkmark plus "compliance"; a floating round widget button; shield or "protected" badges; a blue-disc app icon [I from M].

---

## 2. Dev-tool brands that set taste (2023–2026)

All [M] from live favicon/touch-icon files unless noted.

| Brand | Mark, in one line |
| --- | --- |
| Vercel | White equilateral triangle on black |
| Linear | White sphere cut by diagonal stripes on near-black (#08090A) |
| Raycast | Coral-red diamond with stripes, on a dark rounded tile |
| Resend | Heavy black "R" with a cut leg, on a white rounded tile |
| Clerk | Concentric ring-in-ring "C" on a black disc |
| Supabase | Green lightning bolt on a dark tile |
| Sentry | Purple tile with a white stroked glyph (the "Sentry" swoosh) |
| Warp | Two offset white panes on a black rounded tile |
| Cursor | Isometric cube (dark faces + white facet) on an off-white rounded tile |
| Zed | Z in a square with hatch lines (black or white) |
| Biome | Blue triangle with a swoosh cut |
| Bun | Character: a smiling bao bun |
| Deno | Character: a dinosaur head silhouette in a black disc |
| Astro | Pink-magenta gradient "A"/flame shape |
| Tailwind | Two cyan waves |
| Arc | Multicoloured rainbow "A" (32px png) |
| Granola | Thick black spiral on olive-lime (#B2C248) |
| Notion Calendar (ex-Cron) | Black outlined calendar page reading "31" |
| Graphite | White hexagon outline on black |
| Turso | Teal horned creature (bull/sea-beast) |
| Neon | Green (#34D59A) open-square "N" on black |
| PlanetScale | Small black disc with diagonal cut lines |
| Railway | White disc with horizontal speed lines (a train) on black |
| Fly.io | Purple hot-air balloon on lavender (#AD80EF) |

### The "dev-tool default" to escape

1. **One white geometric glyph inside a black rounded square**: Vercel, Linear, Warp, Cursor, Raycast, Graphite, Neon, Railway, PlanetScale, Zed, Supabase [M]. At 16px they all collapse to the same dark tile with a light blob [I].
2. **A single-letter monogram**: Resend R, Neon N, Zed Z, Clerk C, Biome, Astro A [M]. Also fintech: Klarna K, Gumroad G, Netflix N, Notion N [M].
3. **A lowercase geometric-grotesk wordmark set in Inter/Geist, grey UI, a hairline border** [I; pomitka's own UI is Inter + Radix gray per context.md].
4. **Gradient spheres or blobs** (Linear sphere, Astro, and in a11y Level Access and Siteimprove) [M].
5. **Neon green or lime on black**: Supabase, Neon, Mozilla 2024; lime is now also fintech/consumer (Remote #A2EB00, GoFundMe #CCF88E, Granola) [M].

The ones that escape it use **a character** (Bun, Deno, Fly, Turso, Ghostty, Mailchimp) or **an object from the product's world** (Notion Calendar's "31", Railway's train, Warp's panes) [M/I].

---

## 3. Marks from galleries and agencies (behaviour or craft)

Gallery access: logosystem.co loaded, but its grid has no dates or categories; recent tech entries include Perplexity (Smith & Diction), Deezer and Lyft (Koto), Uniqode, Gather [S] https://logosystem.co . **Brand New's 2025 year-in-review and most reviews are paywalled**, so I read titles only [S] https://www.underconsideration.com/brandnew/archives/tag/2025_year_in_review . Fonts In Use turned up nothing relevant. **I did not reach catalog.design or recent.design.** Pentagram, Collins and Koto came via press coverage.

1. **Perplexity** (Smith & Diction, about 2022–23): an asterisk, because citing sources is the product's distinctive behaviour; it also reads as an open book and a cursor [S] https://www.ebaqdesign.com/news/perplexity-rebrand ; https://1000logos.net/news/ai-tech-company-perplexity-gets-multi-meaning-logo/amp/ . Live icon: a white geometric asterisk-book on black [M]. **The closest analogue: the behaviour becomes the mark.**
2. **Mozilla** (JKR, Sept 2024): a flag built from the M plus one pixel (the T-rex nod), RGB green on black; pixel-built type with blinking cursors [S] https://itsnicethat.com/articles/jkr-mozilla-rebrand-graphic-design-project-240924 . Live favicon: a green flag on black, still clear at 16px [M].
3. **Ghostty** (PixelResort, Dec 2024): a ghost character in a terminal window. The ghost was redrawn so it would stop resembling Pac-Man, a lesson in checking for collisions [S] https://alternativeto.net/news/2025/9/ghostty-1-2-adds-command-palette-new-app-icons-quick-terminal-size-and-ssh-improvements ; commit notes via mirror https://git.uoc.run.place/Applied-Software/ghostty/src/tag/v1.0.0/dist/windows
4. **Speakeasy** (Basement Studio, July 2025): stacked layers (the "tech stack" plus S), turned into 3D and then ASCII for terminal-native motion [S] https://www.speakeasy.com/blog/rebranding-speakeasy
5. **VoidZero** (Together, Feb 2026): "(Ø)", code syntax (parentheses + slashed zero) as a portal; each toolchain product gets its own icon/colour inside one lock-up [S] https://designcompass.org/en/2026/02/23/voidzero-open-source-development-tool-branding/ . Note: the slashed circle also belongs to Stark [M].
6. **GoFundMe** (Koto): the "Progress Circle", lifted from the product's own progress meter into the logo and product language [S] https://www.printmag.com/branding-identity-design/koto-rebrands-gofundme-around-a-simple-truth-help-adds-up/ . Live icon: a dark-green half disc with three rays on lime [M]. Date unverified.
7. **Notion Calendar** (ex-Cron, 2024): the product's own object, a page reading "31". Legible at 32px; at 16px the digits blur but the silhouette survives [M].
8. **Polypane**: the circle is cut into panes, which is literally what the product does [M]. Older than 2023 [I].
9. **Warp**: two offset panes, a window in motion [M].
10. **Zed**: Z plus hatch lines, an engraving/drafting texture [M].
11. **Deezer** (Koto, 2023): a heart that pulses to musical rhythm [S] https://www.creativeboom.com/work/kotos-refreshed-identity-for-music-platform-deezer-is-built-on-a-beating-heart/
12. **Appy** (Brand New, Nov 2026): a pixelated flame [S] https://www.underconsideration.com/brandnew/archives/new_logo_and_identity_for_appy_by_lotipa.php
13. **Remote** (Collins, Oct 2026): a heavy custom wordmark, no monogram, yet the favicon is an extracted "r" stem on lime [S][M]; see section 5.
14. **Franki** (Koto): the logo becomes a character that reacts inside the product [S] https://www.brandinginasia.com/koto-makes-time-dance-with-new-identity-for-franki/

Pattern [I]: the strongest small marks take **one gesture the product actually performs** (cite, progress, split panes, a calendar page, a terminal cursor) and draw it with one or two strokes, **in a single flat colour**.

---

## 4. White space for pomitka

### Open (unclaimed in a11y and dev tools) [I unless noted]

- **The offset outline (a 1px ring 2px off)**: the product's own annotation gesture. No a11y brand uses an outline-with-gap [M across sheet-a11y]. Watch out: it resembles a focus indicator and Tailwind's `ring-offset` convention, which is apt for a11y but must not become a generic rounded square.
- **The marginal tag/chip**: a small solid tab sitting outside a shape (the chip). No competitor draws "a note beside a thing" [M]. It must not be red; brand colour or ink only.
- **Proofreading and editorial marks** (caret ‸, margin tick, a circled correction, a leader line to a note): craft reference; not used by any brand in either table [M]. Risk: generic "proofreading" logos use a red pen and checkmarks [S] https://zarla.com/guides/proofreading-logos , so avoid both.
- **Printer's crop/registration marks**: corner brackets that "frame the element". Unclaimed in a11y [M], but print-industry logos have worn them out [S] https://www.brandsoftheworld.com/node/341885 . Corner brackets alone are close to VoidZero's parentheses [I].
- **Ink and paper colour**: black, off-white and one non-traffic-light accent. A11y owns blue and violet; status semantics own red (fail), amber/orange (warn) and green (pass), as in Lighthouse [M]. Open hues are narrow: **ink black/grey as identity** (fits "Review is grey"), or an unusual accent such as deep ochre/olive or cobalt-ink. Blue-ink still collides with UserWay and accessiBe [M].
- **Terminal-native rendering**: a mark that also exists as a glyph or ASCII (Speakeasy and Mozilla do this) [S]; for the CLI.

### Would collide

Universal-access figure, wheelchair, eye, magnifier, checkmark, shield, heart, braille dots (Evinced), slashed circle (Stark/VoidZero), plain slash (Silktide), gradient disc (Siteimprove, Stark, Sa11y, UserWay), black rounded square + white glyph (all of dev tools), lime-on-black (Neon/Supabase/Remote), heavy geometric black wordmark (Remote, accessiBe, Fable; see below), a red-pink brand (Fable, Level Access, and pomitka's own "failure" red) [M].

---

## 5. The case against a new mark

### Wordmark-led brands and what made them work

- **Stripe**: the wordmark carries the brand, but the favicon is a white skewed parallelogram on a blue-violet tile, a shape drawn from the system, not the S [M].
- **Remote** (Collins, Oct 2026): "heavy, custom-drawn wordmark built from blocky geometric shapes", interlocked into one unit, and the monogram was dropped [S] https://www.creativeboom.com/work/collins-centres-a-new-identity-for-a-payroll-platform-on-banknote-colours-and-building-blocks/ ; https://ffnews.com/news/news-remote-announces-new-brand-identity-for-the-next-chapter-of-global-workforc-0bce48fb . **Yet `remote-symbol.svg` and the favicon are a single heavy "r" stem on lime** [M]. Even a "no monogram" rebrand ships one for square slots.
- **Mailchimp** (Collins, 2018): a chunky, off-kilter wordmark, but Freddie the mascot does the 16px work (favicon = Freddie on yellow) [S] https://www.dexigner.com/news/31385 [M].
- **Klarna / Netflix / Notion / Gumroad**: their favicons are always the first letter, K, N, N, G [M].
- What made them work [I]: a wordmark with **one idiosyncratic letter** (Mailchimp's wobble, Remote's half-circles), a **single owned colour**, and a **derived square glyph** for icons.

### Where wordmark-only fails (measured)

Using Futura Bold "Pomitka" as a proxy, **7 letters in a 16px square = about 16×3px, a grey smear; at 32px about 32×6px, barely legible** [M: wordmark-16px-sim.png]. In the 36px bar at an 11px cap height it is about 55px wide and readable, so a wordmark can live in the bar's wide state. But the designs put the logo _in the gear's 16px square slot_, along with the Chrome toolbar at 16/32, the favicon, and npm/GitHub avatars (square, shown at about 20–40px). All of these need a square glyph [I from M].

### Judging the baseline "Pomitka" wordmark (lead's description; I have not seen the file)

- **Collisions** [I, from M/S above]:
  - **Remote (Collins, Oct 2026)** is the closest: a heavy, custom, geometric, interlocking, monoline-ish black wordmark, one month old and widely covered.
  - **accessiBe**: a heavy black geometric wordmark with a mid-word capital (B). It is the in-category look-alike, and the worst one to resemble.
  - **Fable**: a bold geometric wordmark with a capital first letter, in a11y.
  - **Mailchimp/Klarna**: the chunky consumer-fintech wordmark genre.
  - The capital P does escape the lowercase dev-tool default; but "heavy geometric with fused letters" is now a consumer-fintech default (Remote, Klarna, Lyft-style), not a dev or a11y tool look.
- **16px**: no. Overlaps and fused i-t-k reduce counters, which is worse than the proxy, which already fails. **The round i-dot and the P-over-o join are the only features that could survive extraction** [I]. A dot alone is generic (Silktide's slash, Evinced's dots); a dot with an offset ring, or a P whose bowl carries the ring-gap, would tie back to the product's annotation gesture [I].
- **Personality**: heavy and loud reads as confident consumer brand. pomitka's product voice is precise and measured ("3.32:1", "hiding is not fixing"), and a heavy, blobby wordmark fights the 1px-ring precision of the UI [I].

Verdict [I]: a wordmark can be the primary identity, but pomitka still needs a derived square glyph for at least 6 of its 7 placements. The baseline as described would need lighter, more open forms and a deliberate extracted glyph, and it should move away from the Remote/accessiBe heavy-geometric genre.

### Not verified

catalog.design, recent.design, Brand New full text (paywall), Smith & Diction's own post (403), EqualWeb/AudioEye wordmarks (blocked), Level Access wordmark render, GoFundMe Koto date, Polypane/Granola rationale, and the actual baseline pomitka wordmark file (none found in /Users/jmsbaduor/Downloads/DEV-ENG/pomitka-marketing; only `docs/`).
