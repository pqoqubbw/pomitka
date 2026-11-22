# b: idea marks vs generic marks (round 4)

Sheet: `sheet.png` (28 references, inherited signs, 16px test); sources in `raw/`, images in `img/`. Couldn't reach: Brand New best-of 2024/2025 (paywalled, titles only); a1.gallery is a website gallery with no logo section; Pittsburgh Zoo designer not found.

## 1. References, by mechanism

**Hidden figure (negative space)**

- FedEx, 1994, Lindon Leader / Landor: an arrow in the E–x gap [S logohistories.com/p/fedex-logo-design-1994-landor-lindon-leader].
- Pittsburgh Zoo & PPG Aquarium: a tree whose trunk hides a gorilla and a lion [M]. Designer unknown.

**Double reading (one form, two true things)**

- Amazon, 2000, Turner Duckworth: the smile is also an arrow from a to z [S phaidon.com].
- Guild of Food Writers, 2006, 300Million: a nib whose slit is a spoon [S logobook.com/logo/guild-of-food-writers].
- Threads, 2023, Meta: an @ drawn as one thread [S threads.com/@mosseri].
- Sun Microsystems, 1982, Vaughan Pratt: "sun" four times, by rotation [S commons.wikimedia.org].

**The name drawn**

- Mitsubishi, 1870s: mitsu (three) + hishi (diamond) [S mitsubishi.com/en/profile/group/mark].
- Windows 8, 2012, Pentagram / Paula Scher: "a window… not a flag" [S blogs.windows.com, 2012-02-17].
- Markdown mark, 2012, Dustin Curtis: an M plus a down arrow, i.e. "mark down" [S dcurt.is/the-markdown-mark].

**The product's behaviour made visible**

- Docker, 2013: a whale carrying containers [M].
- Git, 2012, Jason Long: the branch diagram itself [S git-scm.com/community/logos].
- Wise "fast flag", redrawn by Ragged Edge in 2023: a flag already moving [S raggededge.com/partnerships/wise].

**Written in the medium's own syntax**

- Mozilla, 2017, Johnson Banks: "moz://a", "a logo you could type" [S johnsonbanks.co.uk].
- Slack, 2019, Pentagram / Michael Bierut: the channel # built from speech bubbles [S pentagram.com/work/slack].

**Inherited signs (marks with centuries of meaning)**

- Manicule ☞: from the 12th to the 18th century, readers drew it to say "look here". The same hand became the GUI link cursor [S en.wikipedia.org/wiki/Manicule].
- Aristarchian signs, Alexandria, 3rd–2nd century BCE [S en.wikipedia.org/wiki/Aristarchian_symbols; Schironi 2017, GRBS 57]:
  - obelos (—): placed beside lines judged suspect "but did not want to delete";
  - diple (>): a noteworthy line;
  - ancora (⸔ ⸕): text was omitted here.
- Caret: Latin for "it lacks" [S en.wikipedia.org/wiki/Caret_(proofreading)].

**Counter-examples**

- Chase, 1961, Chermayeff & Geismar: based on a Chinese coin, but viewers see an abstract octagon. Sixty years of spending gave it its meaning [S cghnyc.com].
- OpenAI blossom, 2025, and the current Grammarly icon (a G in a speech bubble) [M].

## 2. Principles

1. **The idea has to be the whole silhouette, not a gap.** In my 16px test [M, sheet bottom], the FedEx arrow, the zoo's animals, the Amazon smile and the engraved manicule all turn to mush. Mitsubishi, Threads, Windows, the Guild nib, Markdown and the pixel hand cursor survive.
2. **The strongest dev marks use notation the audience already reads**: moz://a, Slack's #, Markdown's ↓, Git's branch, the hand cursor. To a developer, a mark they can type is a mark they remember.
3. **Both readings must be visible on the mark.** Amazon, the Guild and Threads show theirs; Chase's coin and OpenAI's "humanity meets technology" exist only in the brief [I].
4. **For a small brand, drawing the name beats abstraction.** Mitsubishi and Windows draw their names. pomitka means "a notation", so draw one specific, historic notation, not "a mark" in general [I].
5. **A generic mark stands for a category's mood, not a fact about the product.** See the Avoid section.

## 3. Logo seeds

**S1. The logo is the manicule, because pomitka points at the exact element.**

- **See:** a chunky pixel hand pointing up-left. It reads as both the reader's ☞ "notice this" and the web's own pointer cursor.
- **Says:** "this one, here", in the browser's own language.
- **16px:** a hand drawn on the pixel grid survives [M]. Keep the finger in the top-left so the badge sits bottom-right. Terminal: ☞.
- **Risk:** reads as "click here", or as a finger of blame.

**S2. The logo is the ancora, because most certain failures are omissions (no name, no alt, no label).**

- **See:** a heavy diagonal stroke with a crescent hook. It is the papyrus sign for "text missing here" [S], and to a web developer, `<a>` is the anchor.
- **Says:** "something is missing right here."
- **16px:** one diagonal plus a solid hook, all in the top half. It needs a heavy stroke: at text weight it's too thin [M]. Terminal: ⸕.
- **Risk:** reads as a pickaxe or a ship's anchor until someone tells the story.

**S3. The wordmark hides "omit": p·omit·ka.**

- **See:** letters 2–5 are o-m-i-t [M]. Draw them as hollow outlines with the fill left out.
- **Says:** pomitka finds what was left out.
- **16px:** none. Pair it with S2.
- **Risk:** close to the rejected selection-highlight wordmarks, and hollow letters could read as "hidden content", itself an accessibility failure.

**S4. The logo is a heavy squiggle, because pomitka does for the rendered page what the editor's underline does for code.**

- **See:** a fat, three-wave zigzag in blue-violet. It is native to CSS (`text-decoration: wavy`).
- **Says:** "checker, marks in place, while you type."
- **16px:** three waves with a stroke of at least 2px. The thin version fails [M]. Terminal: 〰.
- **Risk:** a convention, so hard to own, and in editors a blue squiggle means "info".

**S5. The logo is the stress accent, because the name carries its own помітка.**

- **See:** помі́тка marks the stressed і with an acute. Use a bold wedge, cut like a stencil, that replaces the i's dot (a stroke, not a dot).
- **Says:** a tiny, exact mark on the one place that matters.
- **16px:** a solid wedge, top-left.
- **Risk:** alone it reads as a slash, which LogoLounge 2026 lists as the "Slash Bar" trend.

**S6. The logo is `//`, because a comment is a note that never reaches production.**

- **See:** two heavy slashes. Minifiers strip comments, as production strips pomitka.
- **Says:** "for builders only."
- **16px:** two diagonals. Terminal: //.
- **Risk:** Mozilla's "://" is close, and so is the Slash Bar trend.

**S7. The logo is a wolf with its ears up and its mouth shut, because pomitka never cries wolf.**

- **See:** a sharp, faceted head, alert and silent.
- **Says:** "watching closely, and speaks only when it's real."
- **16px:** two ear triangles, which fit the top half.
- **Risk:** wolf heads are stock for esports and security brands, and a predator is the wrong mood.

**S8. Tiers as notation (a system, not a logo): obelos for review, solid ink for certain.**

- **See:** Aristarchus's obelos meant "suspect, kept" [S], which is exactly the review tier.
- **Says:** "marks, never deletes."
- **Use:** copy, and states in the bar.

## 4. Avoid

- **AI shorthand**:
  - the four-point "dazzle" star, which LogoLounge 2024 calls the leading AI symbol and reads as "trust us, you wouldn't get it" [S logolounge.com/trend/2024-logo-trend-report, "Nova Star"];
  - hexagons: 4.6× likelier in AI logos than in logos overall, per USPTO data [S fastcompany.com/90869029];
  - rotation round a central void (OpenAI, DeepMind, Stability, Synthesia) [S same]; circular gradient, central opening, radiating parts [S velvetshark.com];
  - an aperture with a fading line inside, the "Faders" trend [S LogoLounge 2026].
- **Overused**:
  - asterisks, a "repeat offender" [S LogoLounge 2024, "Center Point"];
  - isometric boxes ("Flat Box");
  - gradient sweeps ("Radar Sweep");
  - rounded-everything ("Smokies", 2025);
  - gradient motion trails ("BlurTails", 2025);
  - V-figures round a centre ("V Balls", 2026).
- **Letter in a shape**: Grammarly's G in a bubble [M], and the white glyph on a black tile.
- **Already explored in round 1**: the caret, non-photo blue, tailor's chalk, crop and registration marks (repo `docs/brand/research/logo-round-1/ledger.md`).
- **Dagger †**: in genealogy it means "deceased".
