# b-devtools: dev-tool wordmarks and how the icon comes out of the letters

Sheets: `sheet.png` (22 labelled references) and `sixteen.png` (34 live favicons at 16px on Chrome light #FFF and dark #35363A). Sources are in `p/`, `img/` and `fav/`.

## 1. References

| Name | Year | Studio | URL | Transformation |
| --- | --- | --- | --- | --- |
| Resend | 2025 | in-house + Polar, R. Fagundes, M. Nedelka | resend.com/blog/rebranding-resend | stemless one-stroke R replaces the R; the other letters were redrawn to match [S][M] |
| Inngest | 2025 | Focus Lab | inngest.com/blog/reinntroducing-inngest | NN ligature plus ink-trap cut-outs; mark = "nn" as sheared monoline loops with variable weight [S][M] |
| VoidZero | 2026 | Together | together.agency/work/voidzero | customised Rooftop Wide XB; the zero in brackets becomes a slot each product fills [S][M] |
| Anthropic | — | Geist | geist.co/work/anthropic | the I becomes "\\"; icon "A\\" is cut from the word [S][M] |
| Mozilla | 2017 | johnson banks | johnsonbanks.co.uk/news/mozilla-the-chosen-route | "il" replaced by "://", a typeable logo [S][M] |
| Mozilla | 2024 | JKR | blog.mozilla.org (brand-next-era-of-tech) | flag = an M turned on its side, plus a displaced pixel [S][M] |
| Go | 2018 | Within | go.dev/blog/go-brand | heavy italic, G and O circles fused, motion lines [S][M] |
| Perplexity | 2023 | Smith & Diction | medium.com/smith-diction (branding-perplexity-ai) | separate asterisk/cursor symbol; the x is cut to echo it; the cursor draws the asterisk as the loader [S][M] |
| Mux | 2023 | For The People | forthepeople.agency/projects/mux | letters squared, then rounded monoline; favicon is the M [S][M] |
| Neon | 2026 | in-house | neon.com/blog/new-neon-logo | N folded inside its own outline frame [S][M] |
| Zed | — | in-house | zed.dev/brand | Z as a nested square spiral [M] |
| Cursor | 2025 | Kimera (cube: Ben Barry) | the-brandidentity.com (Kimera/Cursor) | lockups built into the font as "logo ligatures"; separate cube [S][M] |
| Linear, Supabase, Clerk | — | — | their /brand pages | control group: plain sans plus a separate abstract symbol [M] |
| Next.js dev badge | 2025 [I] | Vercel | nextjs.org/blog/next-15-2 | an N disc that dims and animates while compiling, then grows into a red "N + Issues" pill [S][M] |
| Astro Dev Audit | 2024 | Astro | docs.astro.build/en/guides/dev-toolbar | in-page a11y outline, chip and panel; red dot on its toolbar [S][M] |
| Claude Code spinner | 2025 | Anthropic | local binary v2.1.325 | the spark rendered as `· ✢ ✳ ✶ ✻ ✽`, played forwards then backwards [M] |
| GitHub Copilot | 2025–26 | GitHub | brand.github.com/brand-identity/copilot | standalone goggles logo dropped, mascot retired [S] |

Not reached: Brand New reviews (paywalled); Warp's new wordmark (no usable image); Raycast, Railway, Fly, Liveblocks, Biome, oxc, Svelte, Nuxt and Expo seen only as favicons.

## 2. Principles

1. **The icon is a changed letter, not a badge parked beside the word.** Resend's R, Anthropic's A\\, Mozilla's sideways M, Mux's M and v0's letters are all the brand's own letters. Linear, Supabase, Clerk, Cursor and Deno put a plain wordmark next to an unrelated symbol, and that pairing is what reads as "dev tool" [M].
2. **Change one place, and make it mean something.** Anthropic swaps one letter for a code character, moz://a swaps two letters for URL syntax, and VoidZero adds one pair of brackets. The word stays readable because only one spot changes.
3. **Redraw everything else to agree with it.** Resend: each letter "carefully designed to match the symbol" [S]. Inngest's mark reuses its ink-trap geometry, and Perplexity cut its x to match the symbol.
4. **At 16px, mass beats detail** [M, sixteen.png]. 22 of 34 favicons sit on a filled tile or disc, 15 of them near-black. Thin or dark free-floating glyphs vanish on the dark toolbar (Inngest, Zed, Coder, Expo), and Astro's white A vanishes on light. Heavy filled letters read on both (Resend, Anthropic, v0). Neon, Astro, v0 and Tailscale ship SVG favicons that switch on `prefers-color-scheme` [M].
5. **The mark behaves, using its own shape.** Next.js animates its N while compiling and then expands it into the error pill. Claude Code grows its spark from a dot to a star. Perplexity's cursor draws the asterisk, and VoidZero picked a solid zero because it rotates well [S].

**What reads as the default:** a white glyph on a black rounded tile; a grotesk wordmark beside an abstract symbol; green or purple gradients; glassy 2.5D/3D app icons; and, as the 2025–26 trend, wide extended capitals (CURSOR, VOID, NEON).

## 3. Moves for pomitka

1. **A one-stroke P that runs into the o.** Drop the stem so the bar and bowl become one 40-unit path continuing into the o's circle. It says the mark is written in one motion, like a handwritten помітка. Icon: the stemless P loop, heavy, on a light tile. Risk: closest to Resend's R, so keep it geometric on our grid; without a stem it may read as "Ро".
2. **The P is the chip.** Extend the stem below the baseline as a leader line, so the bowl is a label on a stick: pomitka's own on-page chip pointing at an element. Mozilla turned its M into a flag; we turn the P into the annotation. Icon: the P marker, which is what the gear becomes in the bar. Risk: map-pin cliché, and the descender breaks the tight baseline.
3. **Swap the i for a proofreader's caret.** Replace the i _and its dot_ with an insertion caret ‸ at stroke 40, fused into the t's crossbar. A caret is a literal помітка ("something goes here"), and most failures are missing things: no name, no alt. It also removes the dot outright. Icon: stays the P, or the caret and t together. Risk: the word reads "Pomtka", and a lone caret looks like Expo's chevron [M].
4. **Redraw the i-t-k block as a true ligature with a weight axis.** Don't crop it, as the earlier round did. Redraw it as one glyph, the way Inngest drew its NN: heavy at 16px, lighter in the bar. Risk: at 16px it can read as a grid, and thin weights vanish on dark toolbars [M].
5. **Push the weight until the joins are the logo.** Take the stroke from 40 to 56–60 at the same x-height. The P sinks into the o and the k's leg into the a, so the word becomes one interlocked slab (Go's fused circles). This answers "much bolder". Icon: the P and o overlapping. Risk: the round counters shrink toward ring-and-dot shapes, so keep each counter at least one stroke wide.
6. **The mark draws itself.** While an audit runs, the one-stroke P traces its own path in the bar and turns solid when done, with no colour change; the red count stays in the badge (unlike Next.js's red logo pill). In the CLI, use a Unicode stand-in for the mark, as Claude Code does with ✻. Risk: motion is noise on someone's dev page, so reduced motion must freeze it.

## 4. Avoid

- A white glyph on a black tile or disc, and a plain sans beside an abstract symbol.
- Wide extended capitals (the 2025–26 look).
- Owned devices: the asterisk or spark (Claude, Perplexity), the backslash (Anthropic), the NAME(icon) bracket slot (VoidZero 2026, which sells to our exact audience), the stemless R (Resend).
- Speed lines, mascots (Copilot's head was retired in 2026), glassy 3D icons.
- Dot grids and pixel letters (old Perplexity, Tailscale, Mistral).
- Nested outline frames (Zed, Neon): they read as boxes and break up at 16px on dark.
- A green or purple brand colour: Astro's audit, the closest competitor, already highlights in purple.
