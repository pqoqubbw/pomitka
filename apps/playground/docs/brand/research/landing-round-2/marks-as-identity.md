# Marks as identity: scaling pomitka's ring and chip

Axis: graphic design where marks, annotation and measurement became a bold identity. Tags: [S] sourced, [M] I saw it in a screenshot saved here, [I] inferred.

Screenshots: `marks-kruger-broad.png`, `marks-whitney-w.png`, `marks-dumbar-police.png`, `marks-mit-medialab.png`, `marks-crouwel-vormgevers.png`. `marks-mellier-specimen.png` captured a Cloudflare check page, not the poster, so don't use it.

## References

| # | Work | Mark | How it's scaled, cropped and composed | Colour discipline | Why it reads as identity |
| --- | --- | --- | --- | --- | --- |
| 1 | Barbara Kruger, _Untitled (Your body is a battleground)_, 1989. [Broad](https://www.thebroad.org/art/barbara-kruger/untitled-your-body-battleground) | White sans on a red bar, over a found photo | 112×112 in. [S]. Three bars, each as wide as its words; the top and bottom bars sit on the frame edge and crop the face [M] | Red is only the bar and frame. The photo is greyscale [M] | Fixed grammar (bar hugs words, white on red) over changing images |
| 2 | Kruger, _Belief+Doubt_, Hirshhorn 2012. [Hirshhorn](https://hirshhorn.si.edu/exhibitions/barbara-kruger-beliefdoubt) | The same text device, sized to a room | About 6,700 sq ft of vinyl over walls, floor and escalators; letters floor to ceiling [S] | Red, black and white only [S] | The device survives a jump from print to architecture with no new parts |
| 3 | Kruger at MoMA, 2022. [MoMA](https://www.moma.org/calendar/exhibitions/5394) | Text fields | The atrium's walls and floor; lettering two storeys tall [S] | Same palette | Density: a whole room of verdicts reads as one image |
| 4 | Supreme box logo. [Wikipedia](<https://en.wikipedia.org/wiki/Supreme_(brand)>), [Grapheine](https://old.grapheine.com/en/history-of-graphic-design/barbara-kruger-supreme-who-is-hijacking-whom) | Kruger's bar with no message | One fixed word, always the same [S] | Red became the brand | **Cautionary case.** Once the bar stops carrying a verdict, "red" turns into "brand" |
| 5 | Jenny Holzer, _Redaction Paintings_, 2006 onward. [Art21](https://art21.org/read/jenny-holzer-for-7-world-trade-and-redaction-paintings/), [NGA](https://www.nga.gov/artworks/provenance/31331-jenny-holzer) | Black redaction bars on declassified pages | Real FOIA pages enlarged to painting size [S] | Every bar is one real censor's act | Density is earned: each mark is evidence, so a full page reads as indictment, not noise |
| 6 | Experimental Jetset, Whitney "Responsive W", 2013. [Whitney](https://whitney.org/media/296), [Dezeen](https://www.dezeen.com/2013/05/21/whitney-graphic-identity-by-experimental-jetset/) | A thin zigzag | The W stretches to fit text and images and acts as a grid [S]. At about 800px wide the stroke stays about 3px [M] | Black only | The proportions vary; the stroke weight and the zigzag rule don't. Hairline scaled by geometry, not weight |
| 7 | Studio Dumbar, Dutch Police striping, 1993. [Studio Dumbar](https://studiodumbar.com/work/dutch-police), [Print](https://www.printmag.com/branding-identity-design/design-classics-the-dutch-police-identity-and-striping/) | Angled stripes | Cropped by every vehicle's body; never shown whole [M]. All Dutch emergency services adopted it [S] | Red, white and blue, set by angle [M] | A fixed angle and rhythm; the crop changes with each vehicle |
| 8 | Wim Crouwel, _Vormgevers_, 1968. [SFMOMA](https://www.sfmoma.org/artwork/2015.658/), [Cooper Hewitt](https://www.cooperhewitt.org/2013/11/26/gridnik/) | A visible 57×41 grid with letters built from its cells [S] | The grid is printed across the whole sheet [M] | Black and white | The measuring device becomes the image: the precision is the aesthetic |
| 9 | Pentagram, MIT Media Lab, 2014. [Pentagram](https://www.pentagram.com/work/mit-media-lab/story) | A 7×7 grid glyph | One grid makes 23 group glyphs plus the ML mark [S] | Black and white | One generator with many outputs, so it reads as a system |
| 10 | Karl Gerstner, _Designing Programmes_, 1964. [Eye](https://www.eyemagazine.com/review/article/the-designer-as-programmer) | A rule set instead of a layout | The _Capital_ grid had 58 modules [S] | n/a | The theory behind 6 and 9: constants plus variables |
| 11 | Fanette Mellier, _Specimen_, 2008. [Walker](https://walkerart.org/magazine/gdnip-8-fanette-mellier-specimen-and-bastard-battle), [Pompidou](https://www.centrepompidou.fr/en/ressources/oeuvre/7Czz2KL) | Printers' colour bars | Fills a 175×118.6 cm poster [S] | Process colours, used as found | Real control marks repeated until they become a field |
| 12 | Figma measurement guides. [Figma Help](https://help.figma.com/hc/en-us/articles/360039956974) | A red line plus a value label | Always 1px, at any zoom [S, I] | Red means "measurement" only | The direct ancestor of pomitka's chip: a hairline and a number. Developers already read it |
| 13 | Spotify Wrapped, 2022–23. [It's Nice That](https://www.itsnicethat.com/features/spotify-wrapped-campaign-identity-2022-graphic-design-301122) | Shapes that hold your own data | Cropped full-bleed in story formats [S] | Changes each year | The "found image" is the viewer's own data. That's why it's personal |

Couldn't reach or confirm: the Mellier object page (blocked by a Cloudflare check), Oxide's "FIG." pages (no source found), the Gerstner _Boîte à Musique_ details, and the Kruger "clusterf" quote.

## Principles for scaling and composing the ring and chip

**1. Scale the label; never the line.**

- The Whitney W keeps its hairline at billboard width [M].
- Kruger's bars grow only because their type grows [M].
- So the ring stays 1px, or 2px at most on very large displays: it's the instrument's precision. A thick red ring becomes a highlighter, not a measurement [I].
- The chip scales as type, with its ratios locked:
  - height ≈ 1.64× the text size (18/11)
  - corner radius ≈ 0.22× the height (4/18)
  - width hugs the value
  - text stays white Paper Mono.

**2. These are the "exact component" rules.**

- Evidence [S/M] that scale is allowed:
  - Kruger's device ran from print to two-storey walls unchanged.
  - Dumbar's stripes are never seen whole.
- Changes that break the identity [I]:
  - a different font
  - a different radius ratio
  - a chip with no measured value
  - a ring that doesn't hug a real box.

**3. Crop the ring, never the value.**

- Rings and dashed rings may run off any edge, as Kruger's bars and Dumbar's stripes do.
- The chip's text is data, so it must stay whole and readable.
- A ring cropped by the viewport also says "the element is bigger than this screen", which adds scale for free [I].

**4. Density must be earned by real findings.**

- Holzer's pages and Mellier's colour bars work because every mark is a real event in a single grammar [S].
- Clutter starts when marks are decorative, vary in style, or ignore the layout under them [I].
- So a field of marks is powerful only when:
  - each ring hugs a real element
  - each chip carries its real measurement
  - the marks inherit the page's own grid, the way Crouwel's letters inherit his [I].
- The count is the image. True numbers only.

**5. The found image is evidence, so pick one that's honest.** Kruger used found photos. pomitka's equivalent is a real DOM. Options, ranked:

- **(a) A fixture pomitka owns** (the playground or a deliberately broken demo), labelled as a specimen. Honest, legal and repeatable.
- **(b) The visitor's own page.** The most powerful, Wrapped-style option. A landing page can't audit another origin without the extension or an install, so it can only be an invitation [I].
- **(c) Real third-party sites.** Avoid them:
  - The marks would publicly assert that a named company fails WCAG, which raises defamation and trademark exposure [I].
  - Screenshots carry the site's own copyright [I].
  - Results go stale as soon as the site changes [I].
  - Supreme shows how quickly a lifted look becomes contested [S].

**6. One colour, one meaning.**

- Kruger's red always carries a verdict.
- Figma's red always carries a measurement.
- Supreme is what happens when it stops: red without a message became the brand [S].
- Rules [I]:
  - A red chip never appears without a measured value.
  - A red ring never appears without a real failing element.
  - Red never fills a background or a section.
  - Large-scale boldness goes to the **dashed grey ring**, which is colour-safe at any size, and to cobalt for the brand.
- Because the site must pass its own checker, every red mark on it has to sit on a labelled specimen [I].

**7. Program, not picture.**

- Gerstner, the MIT 7×7 grid and the Whitney W all fix the rules and let the content vary [S].
- pomitka's constants: the hairline hugs the box, the chip sits at its real anchor, Paper Mono.
- pomitka's variables: the element and the value (`2.08:1`, `no name`, `16×16`).
- A hero that shows several different values in the same grammar reads as a system; one mark repeated reads as a motif [I].

## Three hero ideas (only the ring, chip and dashed ring)

1. **"One verdict, wall-sized."** A single chip, `2.08:1`, set at display size with its ratios locked and cropped by the right edge of the viewport. Its 1px ring runs off-canvas around a labelled grey-on-grey specimen. Kruger's crop with Figma's precision.
2. **"The redline field."** A full-bleed capture of pomitka's own broken fixture, with every real finding marked at true size (1px rings, 18px chips) and dozens of different values. The image is the count; a slow zoom from the whole field down to one `no name` chip gives the motion.
3. **"Doubt, at page scale."** One dashed grey review ring the size of the viewport, cropped by all four edges, around the visitor's page itself, with no red anywhere: pomitka hasn't run here yet. The only filled mark is the extension badge's honest grey `0`, because this site passes its own checker.
