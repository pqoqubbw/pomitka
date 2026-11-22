# d-terminal: marks native to the developer's medium

Sheet: `sheet.png` (references, 13px glyph table, CLI marks, pixel vs vector, seeds on toolbars with the badge, terminal mock). Data: `coverage.txt`.

## 1. References

1. **Susan Kare, Mac icon sketch**, 1982–83, MoMA. https://www.moma.org/collection/works/188393. One square = one pixel. [S][M]
2. **Kare, Mac icon sketchbook "grid"**, 1982, MoMA. https://www.moma.org/collection/works/188382. Pixel letters. [M]
3. **Claude Code spinner** (Anthropic), decoded by Kyle Martinez. https://medium.com/@kyletmartinez/reverse-engineering-claudes-ascii-spinner-animation-eec2804626e0. Typed glyph cycling `· ✢ ✳ ✶ ✻ ✽`. [S][M GIF]
4. **Tailwind v4 CLI** prints `≈ tailwindcss v4.0.12`. https://github.com/tailwindlabs/tailwindcss/discussions/2240. Glyph stand-in for the waves. [S]
5. **Homebrew** 🍺 badge, user-replaceable via `HOMEBREW_INSTALL_BADGE`. https://docs.brew.sh/Manpage. [S]
6. **create-astro "Houston"**, Astro (Nate Moore, changelog #5088). Box-drawing face `╭─────╮ │ ◠ ◡ ◠`. https://bun.com/guides/ecosystem/astro [S]
7. **Ghostty icon**. https://thesvg.org/icon/ghostty. Prompt `>_` as eyes. [M]
8. **Starship** prompt `❯`: green on success, red on error. https://starship.rs/config/ [S]
9. **Vite 5 CLI** prints `VITE v5.2.8 ready in 184 ms`. Bold name, no ⚡. https://stackoverflow.com/questions/70694187 [S]
10. **Charm**, charm.sh. `charm_` cursor wordmark. [M]
11. **Departure Mono**, Helena Zhang, about 2024 [I]. https://departuremono.com. Pixel mono, solid stepped strokes, OFL. [M]
12. **Elm compiler errors**, Evan Czaplicki, 0.15.1. https://elm-lang.org/news/compiler-errors-for-humans. Carets under the offending code. [M]
13. **GitHub favicon at 16px**: silhouette survives. [M]
14. **Linear favicon at 16px**: stripes collapse to grey checker. [M]
15. **Manicule ☞**, from 12th-century manuscripts on (Wikipedia; Cincinnati Type Foundry "Right Index", 1882). https://en.wikipedia.org/wiki/Manicule. Margin hand, "notice this"; ancestor of the link cursor. [S][M]
16. **Reference mark ※** (komejirushi). https://en.wikipedia.org/wiki/Reference_mark. CJK note mark; an X plus four dots. [S][M]
17. **Obelism**, Aristarchus. https://en.wikipedia.org/wiki/Obelism. Margin signs flagging doubtful Homer lines: ancient lint. Variants use dots. [S][M]
18. **pomitka's own CLI**, `packages/pomitka/src/cli/output.ts`. Glyphs `✗ ✓ ? ! …`, with an ASCII set `x + ? ! ...` and a braille spinner `⠋⠙⠹…`. [M]

## 2. Principles

**P1. The terminal character stands in for the drawn mark.** Tailwind prints ≈ for its waves, Claude Code animates ✻ for its spark, Homebrew lets users replace 🍺, Vite prints its name (3, 4, 5, 9). Nobody owns a codepoint; you own the drawing and the habit of printing it.

**P2. Pick old, narrow, boring codepoints.** [M] I checked six fonts: Menlo, Monaco, SF Mono, Courier New, Geist Mono and Google Sans Code.

- `í ^ ≥ ¬ ¶` are in all six.
- `✻ ☞ ☛ ⸮` are only in Menlo. `※ ⁂ ‸ ⁁ ⁜` are only in Monaco. `⌖ ⌗` are in none.
- SF Mono, Terminal's default, has no ✻, so Claude's mark there comes from a fallback font.
- ⚡ and 🍺 default to emoji display and are East Asian Wide: two cells, in colours you don't control.
- `※ ☞ ¶ † í ≥ п` have Ambiguous East Asian width, so terminals set to show ambiguous characters wide give them two cells. Only `^ ¬` are Narrow.
- At 13px, ☞ is an unreadable smudge, ‸ is a speck, and í's acute is about 2px, close to a dot (sheet §2, §6).

**P3. Draw at 16 first, scale up by whole numbers (1, 2).** GitHub holds at 16px; Linear's stripes turn to mush (13, 14). Seed A exported as a vector at 15/16 scale gets grey fringes on every stem [M §4]. Pixel-first buys hard edges, deliberate 2–4px strokes, and meaning that survives.

**P4. Put the meaning in the top left.** The red count badge covers about 40% of the icon at the bottom right [M §5]. The acute, the caret's bar and the hand's finger survive it. The right leg of п and the bar of ≥ lose half.

**P5. Every glyph needs an ASCII twin.** pomitka already ships one (18). Its braille-dot spinner breaks both the no-dots rule and the braille cliché, so the logo can replace it (3).

**P6. Pixel-native isn't mosaic.** At display size keep solid stepped strokes (11); visible cell gaps read as "built from dots or boxes". [I]

## 3. Seeds

**A. The logo is í, a stress mark where the dot should be, because помі́тка is itself a written mark.** In dictionaries the acute shows a reader how to say a word, so it is a reading aid.

- You see: a slab-serif stem with a heavy slash where the dot would be. Top-right weight survives the badge.
- CLI: a `pomítka` banner (U+00ED, in all six fonts).
- Risk: at 13px the acute nearly reads as a dot. It can read as Spanish or as an info "i". Use it as the mark, never as the product's spelling.

**B. The logo is the compiler caret, because pomitka points at the exact element the way Elm points at the column.** Proofreaders also put ‸ where something is missing, and most findings are absences: `no name`, no label.

- You see: a bar (the element) above an open chevron pointing up at it.
- CLI: `^^^^^^ add an accessible name` under the snippet. `^` is plain ASCII, Narrow, and in every font.
- Risk: an up-chevron is generic, close to the Ctrl ⌃ symbol, and the badge eats its right leg.

**C. The logo is the manicule, because pomitka's `review` tier means "a person should look", which is what ☞ meant in the margins.**

- You see: a Kare-style outlined hand with its own white fill, so it is identical on light and dark toolbars. It reads clearly at 1x [M].
- CLI: avoid the glyph. It is missing from five of the six fonts and illegible at 13px. Print `=>` instead.
- Risk: it reads as the link cursor, and it is retro and cute.

**D. The logo is ≥, because every `certain` finding is a measurement against a WCAG threshold (≥ 4.5:1, ≥ 24×24).**

- You see: a crisp stepped ≥. It also echoes the prompt `>` and Aristarchus's diple, a margin sign [I].
- CLI: `≥ 4.5:1 needed, measured 2.08:1`. The ASCII twin is `>=`.
- Risk: it looks like generic maths or a prompt, and it says "pass" more than "notice".

**E. The logo is ¶, the "show invisibles" mark, because pomitka reveals what sighted developers can't see: names, roles, focus order.**

- You see: a heavy pilcrow with its bowl top-left. It survives the badge.
- Risk: word-processor UI; literally "paragraph".

**F. The logo is the glyph that draws itself, because pomitka "keeps checking as you click, type and scroll".**

- You see: in the CLI, the caret slides along the line, `^~~~ ~^~~ ~~^~ ~~~^`, replacing the braille spinner. On the web, the acute or caret draws itself in.
- Risk: motion isn't a mark; pair with A or B.

**G. The logo is п, the Cyrillic p and first letter of помітка, drawn as a doorway.**

- You see: a heavy arch on the grid.
- Risk: weakest. Box-like, reads as n/∩/Π, a door nears a11y cliché.

## 4. Avoid

- **Asterisks and sparks** (`✻ ✳ ✶ ⁂`): Claude Code owns them, and James's own Critlabs brand is an asterisk.
- **Dot-built glyphs** (`※ ⁜ ⸮`) and **⌖**, which is a ring plus crosshair, a target.
- **Marks other tools own**: ⚡ (Vite), ≈ and waves (Tailwind), 🍺 (Homebrew), the `❯` and `>_` prompt (Starship, Ghostty, every CLI), and `name_` cursor wordmarks (Charm, Departure Mono), which are dated.
- **Emoji as the mark**: you don't control their width or colour.
- **Box-drawing frames** like Houston: they read as boxes.
- **✓ and ✗**: the product already uses them, and the checkmark is a cliché.
- **Departure Mono as the identity face**: free, widely used.
- **Pixel mosaics with visible cells.**

Not reached: JetBrains Mono, Fira Code, Cascadia, Consolas (Menlo, from DejaVu, is a proxy [I]); Bun, Deno, npm, Turborepo, Nx, Warp, Zed, oh-my-zsh, Playdate, Teenage Engineering. Renders use FreeType, not CoreText.
