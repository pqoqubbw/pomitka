# e. Wordmarks that flex: notes

Sheet: `sheet.png`. Sources in `img/`, `pages/`. [S] sourced, [M] seen/measured by me, [I] inferred.

## 1. References

| Name | Year | Studio | URL | What they did to the letters |
| --- | --- | --- | --- | --- |
| Whitney "Responsive W" | 2013 | Experimental Jetset | jetset.nl/archive/whitney-museum-identity | The W is a 5-sentence drawing rule that refolds to any format; the name is locked in the top-left corner [S][M] |
| MIT Media Lab | 2011 | E Roon Kang, Richard The (TheGreenEyl) | eroonkang.com/feature/mit-media-lab-identity | 40,000 algorithmic shapes, one per person; replaced [S][M] |
| MIT Media Lab | 2014 | Pentagram (Bierut, Fay) | pentagram.com/work/mit-media-lab | One 7×7 grid rule makes a glyph per research group; kept the 2011 grid [S][M] |
| Casa da Música | 2007 | Sagmeister Inc. | sagmeister.com/work/casa-da-musica | Building silhouette fixed; facets and colours change [S][M] |
| City of Melbourne | 2009 | Landor (not Wolff Olins) | luc.devroye.org/fonts-63712.html | M outline fixed, fills change [S][M] |
| Google | 2015 | Google in-house | design.google/library/evolving-google-identity | Three states: logotype, motion state, and a G drawn heavier for small sizes [S][M] |
| Dropbox | 2017 | Dropbox Brand Studio, Collins, Sharp Type | sharptype.co/case-studies/dropbox | Logo fixed at one custom weight between two masters; the 259-font family does the flexing [S][M] |
| INTO | c.2024 [I] | Studio Dumbar/DEPT, New Glyph | studiodumbar.com/work/into | Letters widen left to right and go heavy to light, showing a change of state [S][M] |
| SF Symphony | 2022 | Collins, Dinamo | wearecollins.com/case-studies/san-francisco-symphony | Fixed canonical form; letters grow, shrink and slant with sound [S][M] |
| Mozilla | 2024 | JKR | blog.mozilla.org/en/mozilla/mozilla-brand-next-era-of-tech | Flag symbol built from the M; the pole extends into a frame [S][M] |
| Uber | 2016 → 2018 | in-house → Wolff Olins | grapheine.com/en/magazine/new-logo-uber-2018 | An abstract "bits and atoms" icon was dropped; the word became the symbol [S][M] |
| Responsive Logos | 2014 | Joe Harrison | responsivelogos.co.uk | Four size steps; the smallest is a piece of the logo [S][M] |
| Chantelle Pulp | 2025 | Monotype | creativeboom.com (Jan 2026 article) | Variable logo with 2 axes, deliberately kept static at first [S][M] |
| Kunsthalle Basel | 2026 | Porto Rocha | bpando.org/2026/01/27/kunsthalle-basel… | K and B fused into one ligature that stretches, squeezes and rotates and stays legible [S][M] |
| Church | 2025 | Porto Rocha, Chloe Corriveau | bpando.org/2025/06/03/…church… | Wordmark cropped, angled and abstracted [S][M] |
| Kanal | 2026 | Base Design (Kanal Edge, from Charlotte Rohde's NewEdge) | bpando.org/2026/02/10/kanal… | Variable font stretched almost to illegibility; strict duotone rule [S][M] |

## 2. Principles

1. **Something must stay still.** Jetset: movement needs a fixed element; the Whitney name never moves [S]. Melbourne and Casa keep the outline, Kunsthalle Basel the ligature's structure [M]. MIT 2011 fixed nothing and was replaced; Pentagram kept only its grid [S].
2. **Recognition first, variation second.** SF Symphony shows its canonical form most often; Chantelle Pulp stays static to build recognition; Dropbox flexes only the type [S].
   - **Q1:** fixed outline and rule-built geometry hold best; width works if the structure holds (Kunsthalle Basel, INTO); weight needs a canonical form (SF Symphony); cropping needs strange letters (Church); permutation is weakest (MIT 2011) [I].
3. **Q3: the small icon is fixed and comes from the letters.** Google's heavier small G, Mozilla's flag from the M [S]; MIT's fixed group glyph, Harrison's smallest step a fragment ("Coke", the swoosh) [M]; Uber's abstract icon lost to the word [S]. The flex never reaches the favicon [I].
4. **Rules, not pictures.** Whitney is 5 sentences, MIT a 7×7 grid, Mozilla a pixel grid [S]. Our master is already a rule: `grid.py` sets stroke as one constant, `S = 40`, and derives the circle from the x-height [M], so a stroke or width axis is cheap.
5. **Flex must mean something.** INTO widens to show a change of state, SF Symphony follows the music [S]. **Q2, roll-backs:** MIT 2011 (too many forms), Uber 2016 (icon cut off from the word) [S]; Chantelle Pulp's restraint admits the same risk [I].
6. **Use the coincidence:** Jetset call the W "the notation as an object" [S]; pomitka means notation.

## 3. Moves for pomitka (Q4)

1. **The elastic t-bar: width flex on the straight strokes only, circles never stretch.** The t-bar and k arm lengthen; P bowl, o/a circle and m arches stay fixed. In the in-page bar the crossbar runs its full width, so the bar _is_ the wordmark, with controls along it. Says: the mark reaches to what it annotates. Icon: the fixed t–k junction. Risk: reads as overline or strikethrough; packing loosens. (Kunsthalle Basel, INTO, Whitney)

2. **Stroke weight carries state: hairline while checking, full weight when done.** Same grid: S ≈ 8 while auditing (drawn in stroke order), S = 40 when clean; optionally S = 56 when failures are found (letters press harder, no colour; red stays with chips and badge). Says: firms up once measured. Icon: always full weight; state shows only in bar and hero. Risk: hairline reads as a loading skeleton; weight needs copy to decode. (INTO, SF Symphony; Google's states as principle only, no dots)

3. **Optical masters per size, all from `grid.py`.** Hero = master; 24px nav = P/o overlap 20 → 0, k leg clears the a, stroke ≈ 48 so joins don't fill; 16px = a fragment (see 4). Says: pixel precision, like the chips' measured values. Risk: drift, so generate, never hand-edit. (Google's heavier G, Responsive Logos)

4. **The icon is a hard crop of the wordmark, not a new symbol.** A square window on the t-foot/k-stem junction, cut by the frame. Says: you see part of the page, as the in-page ring does. Icon: that crop. Risk: the k leg runs bottom-right under the red badge, so keep that corner quiet; a generic crop reads as "some letters". (Church, Responsive Logos)

5. **The logo as a written rule.** About 6 sentences: stroke = x-height ÷ 3.75; o and a are one circle; P overlaps o by half a stroke; t-bar and t-foot end on the k stem; k leg cuts the a. Run it in any box: condensed toolbar, extended bar, tall social. Says: the name is the method, a notation. Risk: academic; the rule must forbid ellipses and hold minimum gaps. (Whitney, MIT 2014)

6. **"Po" locked, "mitka" flexes.** P bowl over o is the fixed element, like Whitney's name corner; the rest compresses or extends. Icon option: "Po". Risk: ambiguous, and a lone o nears the rejected ring ideas; letter only, never status. (Whitney)

**Strongest:** 1 (solves the bar and the gear-becomes-logo), 5 + 3 (the rule generates the size masters; best fit for a grid monoline), 2 (state without colour).

## 4. Avoid

- Endless generative permutations (MIT 2011): dated 2010–13 "dynamic identity", replaced.
- Fixed outline filled with colour or images (Melbourne, Casa): 2009-era; colour fills collide with red = failure.
- Cursor-following variable-font wobble (DEMO, Symphosizer): searches swamped by After Effects tutorials for it [M], trendy 2024–26.
- Near-illegible stretching (Kanal), and the "bubbly, goblin-ish" letter trend BP&O notes [S]: wrong for a 16px dev tool.
- Status dots or lights (Google owns its dots; James banned them); green/amber/red states.
- Abstract icon unrelated to the word (Uber 2016). Non-uniform scaling that turns circles into ellipses.

## Couldn't reach or verify

Koto, DixonBaxi, Base's other work, Dinamo/Grilli beyond SF Symphony: snippets only, not cited. Brand New 2023–26 kinetic posts: no usable text. DEMO: no clear logo still, dropped. Whether Whitney and Casa still use their systems. Jetset's images 404. INTO year inferred from upload dates.
