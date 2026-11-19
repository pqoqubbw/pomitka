# Craft: a hero for a tool that marks things and talks in a terminal

Screenshots: `craft-*.png` here (Playwright, 1440×900, one viewport, 3 s settle). [S] sourced, [M] seen/measured by me, [I] inferred.

## (a) Annotation as layout

| Ref | What I saw | Why it reads as design |
| --- | --- | --- |
| Tufte CSS `craft-tufte.png` | Notes sit in a fixed right margin, level with their reference marks. | **The margin is reserved before any note exists**. [M] |
| Ink & Switch, _Local-first_ `craft-inkswitch.png` | A grey map with thin red arcs, each labelled in small red type ("84 ms", "301 ms"). | **Red is only ever a measurement:** a hairline plus a number, on a calm grey base. Closest match to ring + chip. [M] |
| Hemingway Editor `craft-hemingway.png` | Hero = the product's own highlights on real text, counts in a right column ("1 of 13 sentences is very hard to read"). | **The marks are the product, and the legend counts them.** Five highlight colours is where it tips into clutter. [M] |
| Devouring Details `craft-rauno-details.png` | One orange hairline crosses the page, with a ruler of ticks down the left edge and a mono tag pinned to the line. | **One measuring line in a single colour,** on an otherwise plain page. [M] |
| The Met object page `craft-met.png` | Museum label: title, maker, date, gallery on short lines. | **Fixed order, short lines;** explains the image without touching it. [M] |
| Practical UI `craft-practicalui.png` | Headline strikes through "is hard"; wordmark wears selection handles. | **Warning:** selection-handle logos are a known move. Marking up the headline itself works. [M] |

Design, not clutter, when [I]:

1. **The space is reserved** (a margin or lane), notes stay off the text.
2. **One mark colour, one meaning,** drawn as a hairline.
3. **A value hangs on the mark:** a number, not a sentence.
4. **The mark sits exactly on the thing.**
5. **The base is calm:** greyscale, real text.

Not reached: a teenage.engineering callout diagram (no callouts in my viewports, guide URL 404); Cooper Hewitt, MoMA and Rijksmuseum (bot checks, cookie walls).

## (b) The terminal as the hero, without the fake-typing box

| Site | What it does | Type and colour [M, computed styles] |
| --- | --- | --- |
| Bun `craft-term-bun.png` | Puts **real benchmark output** in the hero (0.21s against 1.76s, 1.92s and 3.17s), footnoted "medians of 3" with a "reproduce" link. | Martian Mono, 9.5–18.4 px. The pink #FF1F8F appears only on the winning value and the `$`. |
| Atuin `craft-term-atuin.png` | A real TUI frame: version, key hints, history rows with durations. | DM Mono at 13 px on dark teal, muted Solarized, one meaning per colour. |
| Ghostty `craft-term-ghostty.png` | Hero is the terminal's own rendering: an animated text-character ghost. | JetBrains Mono at 10 px, grey with blue #3551F3, a near twin of pomitka's cobalt #3347E0. |
| opencode `craft-term-opencode.png` | Sets the headline in its own TUI mono at 57.9 px. The terminal card shows only a few real lines: `Build · Claude Opus 5.5` and `esc interrupt`. | OpenTUI Mono, used at 15, 17, 22.5 and 57.9 px. |
| Warp `craft-term-warp.png` | 54 px mono headline; "[ fig. 1 ]" captions; a legend that counts states. | azeretSemiMono; blue #2A1EFF only on active cells. |

Lessons [I]:

- Show a few real lines, not a scrolling wall.
- Colour only the glyph or value that matters.
- Output lines at 13–15 px; display-size mono only when the terminal is the brand voice.
- Footnote where the output came from.

Charm.sh now opens on an inference ad; Claude Code docs lead with prose. Neither shows a terminal hero [M].

## (c) Motion that passes the checks

- **WCAG 2.2.2 Pause, Stop, Hide** [S] w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html. Applies only if motion "starts automatically", "lasts more than five seconds" and runs alongside other content. **A self-starting ring sequence still within ~1 s is outside it; looping or >5 s needs a pause control.**
- **WCAG 2.3.3 Animation from Interactions** (AAA) [S] w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html. Motion "triggered by interaction can be disabled".
- **MDN `prefers-reduced-motion`** [S] developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion. It names "scaling or panning large objects" as vestibular triggers, and its own example swaps the motion for a dissolve.
- **Val Head, A List Apart, 2015** [S] alistapart.com/article/designing-safer-web-animation-for-motion-sensitivity. Large-area motion, parallax and scrolljacking are the risky kinds. She calls opacity and colour changes "unlikely to be problematic".
- **NN/g, Laubheimer 2020** [S] nngroup.com/articles/animation-duration. Most UI motion should take 100–500 ms, and longer than that starts to drag.
- **Emil Kowalski** [S] emilkowal.ski/ui/you-dont-need-animations. UI motion should "generally stay under 300ms".

How to stage it [I]:

- **Rings one by one:** opacity only (at most a 2 px outline-offset settle, no scaling), 120 ms ease-out each, 40–60 ms stagger, whole set ≤600 ms.
- **Final state is in the DOM from the start;** animation only reveals it. Any click, key or scroll jumps to the end.
- **Under `reduce`:** all at once, or one 150 ms fade.
- **"Break this page"** is user-triggered so can be bolder, but still lands within 1 s; focus moves to Restore and an `aria-live` region reads the count.
- **Nothing loops.** The logo's caret is the trap: stop blinking after 5 s, and under `reduce`.

## (d) Large-type heroes built on one idea

- **Swiss Typefaces** `craft-type-swisstypefaces.png`. The single word "star" fills the frame, white on red. [M]
- **Grilli Type** `craft-type-grilli.png`. "Type with an opinion", ranged right, beside a clock. **The only colour is the red second hand.** [M]
- **teenage engineering** `craft-te-op1.png`. One lowercase sentence, centred,, product below. [M]
- **Vercel** `craft-vercel.png`. Two words, left-aligned and huge, with nothing else competing. [M]

Pattern [I]: one sentence, big enough to be the image, one accent at most.

## Four hero concepts for pomitka

Only real pieces: ring, chip, dashed review ring, real CLI lines, extension badge. The resting page must pass its own checker, so marks come from a user action, or a specimen uses `data-pomitka-ignore` [M: it exists in `packages/pomitka/src/watch/engine.ts`]. Even with that attribute, axe or Lighthouse would still flag a deliberately failing specimen [I].

**1. "The proof"** (galley and marginalia)

- The headline is set big in Inter: one sentence, Swiss scale.
- "Break this page" turns two of its words into real failures: one goes pale and gets a ring with the chip `2.08:1`, an icon gets a ring with `no name`.
- A Tufte-style right margin, reserved and empty at rest, fills with the matching `✗ contrast  contrast 2.08:1, needs 4.5:1  …` lines, each level with its mark.
- Restore takes the marks away and leaves the margin empty again.

**2. "Measured"** (spec redline)

- Plain at rest: wordmark, headline, one-line install.
- A single grey dashed review ring sits around one ambiguous element, with no chip, and it is honestly "review".
- Every number on the page comes from the product and is set like a measurement in Paper Mono (`53 rules`, `31 / 55`, `0 deps`).
- The Ink & Switch move: grey page, hairlines, numbers as labels.

**3. "Exit code"** (terminal as hero, Bun/opencode register)

- No window chrome, just four real lines at 15 px on the page background.
- `npx pomitka check` → `3 certain issues, 2 to review (add --all), 1 url`
- `npx pomitka verify` → `hidden 1` / `hiding does not count as a fix.`
- That last line is set as the display headline: the product's own rule becomes the slogan.

**4. "Counted"** (badge and legend)

- The extension's toolbar icon sits in the hero with no count at rest, because the page passes.
- "Break this page" puts the red count on the badge, and it becomes the only red above the fold, like Grilli's second hand. The rings arrive staggered under 600 ms, and the badge number equals the number of rings.
- Beneath it, Hemingway-style, the real summary line: `3 certain issues, 2 to review (add --all), 1 url`.
- Restore clears the badge and the page returns to its still frame.
