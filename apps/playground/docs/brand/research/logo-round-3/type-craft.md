# c-type-craft: the type designer's toolbox on pomitka's skeleton

`sheet.png` holds 18 references plus my 16px renders of the transformations on our master. Image URLs are in `img/manifest.tsv` and the render script is `test16/test16.py`.

## 1. References (every image looked at)

| Name | Year | Designer / studio | URL | What it does to the letters |
| --- | --- | --- | --- | --- |
| ABC Whyte Inktrap | 2019 | Dinamo | typographica.org/typeface-reviews/abc-whyte | ink traps that grow with weight |
| GT Flexa | 2020 | Grilli (Huber, Kappeler) | grillitype.com/typeface/gt-flexa | width axis; traps in the heavy narrow cuts |
| Druk | 2013–14 | Commercial Type (Hasebe) | commercialtype.com/catalog/druk | only the extremes of width and weight |
| GT Planar | 2022 | Grilli (Huber) | grillitype.com/typeface/gt-planar | stems slant ±45°, horizontals stay flat |
| GT Maru | 2021 | Grilli (Blancpain) | grillitype.com/typeface/gt-maru | rounded monoline terminals |
| Avant Garde logo | 1968 | Lubalin, drawn with Carnase | lubalin100.com/day-57 | cap ligatures sharing one stroke |
| ITC Avant Garde alternates | 1970 | Lubalin, Carnase | lubalin100.com/day-57 | a general catalogue of ligatures |
| Universal | 1925 | Herbert Bayer | commons.wikimedia.org (Universal-Schrift) | one case, from circle and line |
| New Alphabet | 1967 | Wim Crouwel | productiontype.com (New Alphabet article) | curves deleted, modular, one case |
| Kombinationsschrift | 1928–31 | Josef Albers | luc.devroye.org/fonts-32493.html | letters built from a few stencil parts |
| Futura Black | 1929 | Paul Renner | dailytypespecimen.com/post/19733359395 | strokes split into pieces |
| Bifur | 1928 | A.M. Cassandre | productiontype.com/article/cassandre-bifur-1928 | skeleton solid, the rest hatched |
| ITC Machine | 1970 | Carnase, Bonder | identifont.com/show?O9 | corners cut at 45° |
| Futura early alternates | c.1925 | Paul Renner | grapheine.com (Typorama #06) | constructed a, g and b |
| Studio Feixen Sans Edgy | 2022 | Studio Feixen | fonts.studiofeixen.ch/sans | Latin letters swapped for Cyrillic shapes |
| Monument Grotesk Semi-Mono | — | Dinamo | fontsinuse.com/typefaces/178751 | letter widths pulled toward one width |
| Obviously | 2020 | OH no Type Co | typographica.org/typeface-reviews/obviously | narrow to wide |
| "Italian" reverse contrast | 19th c. | anonymous | en.wikipedia.org/wiki/Reverse-contrast_typefaces | horizontals heavier than stems |

## 2. Principles

1. **A transformation becomes a voice only at weight.** Whyte's light weights show no traps; in Super they become notches [M, sheet]. Grilli's Flexa page says its carved traps counter the clutter of heavy weights [S, grillitype]. Our stroke of 40 on a 150 x-height can carry one transformation.
2. **Share strokes only where the geometry already coincides.** In the Avant Garde logo, A's diagonal _is_ V's, at the same weight [M]. Issue #13 used the ligatures "sparsely but very effectively" [S, fontsinuse.com/uses/21625]. Misuse came when the catalogue went on everything; Lubalin was "amazed at the extent of the misuse" [S, lubalin100].
3. **Build from your own parts.** Albers, Futura Black, Bifur and Crouwel each pick a tiny kit and show the seams [M]. Our wordmark is already a kit: circle 150, stem 40, bar 40.
4. **Pick one axis and push it all the way.** Druk is "only the extremes" [S, commercialtype]. A timid version reads as a mistake [I].
5. **At 16px only mass survives.** In a 16px icon, 1px is about 14 units, so the stroke is about 2.9px and anything under about 28u (2px) turns grey [M, renders].

**What fits the skeleton, and what survives at 16px** [M = rendered in `test16/sheet16.png`]:

| Transformation | On circles + stems | 16px |
| --- | --- | --- |
| Shared strokes | native (P∩o, t–k) | survives [I] |
| Reverse contrast (heavy bar) | native | **best**: a 64u bar becomes a 4–5px band [M] |
| Stencil / split | fits as whole modules | 14u = faint seam, 6u = gone [M] |
| Unicase | fits | silhouette survives [I] |
| Width extremes | fights the true circle | survives [I] |
| Ink traps | decoration only | same as base [M] |
| 45° cuts | fights the circles | blur [M] |
| Rounding, semi-mono | fight flat terminals / overlaps | mush / n.a. |

The red badge (assumed 7×6px) eats the bottom right, so the identifying feature must sit top-left [M].

## 3. Moves for pomitka

1. **One heavy bar.** Use reverse contrast on the one horizontal: the t/k crossbar goes to about 64u (maybe running into the a) while the stems stay 40. It turns into a stroke through the word, a written mark: помітка. Icon: "itk" with a dominant band, the best result in my test [M]. Risk: reads as strikethrough, so keep it at the x-height line.
2. **Lubalin rules, kept orthogonal.** Letters share real strokes: the m's last stem _is_ the i, the o's tangent _is_ the m's first stem. Only vertical or horizontal sharing, at true weight, at most three events. It says precision. Icon: "mi" or "itk" as one solid shape. Risk: the word needs decoding; it has to go further than the earlier "joined line" round.
3. **Bilingual unicase: POMITKA = ПОМІТКА.** In capitals they share O, M, I, T, K, A; only P/П differ [M, letter comparison]. Cyrillic м, т, к are small-cap shapes [I]. Set m, t and k as small caps at x-height and keep the P as the hinge. Icon: a dense block. Risk: м's diagonals replace the arches.
4. **A construction kit, cut wide.** Split every letter into its modules with one constant gap of at least 28u, as Futura Black and Albers do. It says pomitka is assembled from marks. Icon: survives only at that gap [M]. Risk: crate stencil; this is the bold version of the earlier timid cuts.
5. **Druk the circles.** Condense until the o and a are stadiums and the overlaps deepen. Icon: a condensed P fills the height [I]. Risk: it loses the true circle; Druk is 2015–22 editorial.
6. **Flat horizontals, leaning stems (after Planar).** Lean the stems back about 12° and keep the bars flat, like a quick annotation that stays on the grid. Icon: diagonals stair-step at 3px [I]. Risk: the circles turn into ellipses.
7. **Ink traps at display size only.** Hero and print get traps; the icon stays clean. Risk: decoration, and the 2019–24 default.

## 4. Avoid

- Diagonal cap ligatures with overhanging A/V/W, thin-weight ligatures, or ligatures everywhere: the 1970s misuse. Keep any sharing orthogonal.
- Ink traps as the headline (Whyte and Flexa own it) [I]. Rounded terminals (friendly SaaS). 45° chamfers (sports or military). Hairline stencils (invisible at 16px) [M].
- Mono or semi-mono metrics for the wordmark: the dev-tool default, and they break the overlaps.
- New Alphabet look-alikes (retro-computer) and Bifur hatching (Art Deco).

**Couldn't reach:** Dinamo's pages render on canvas, so their screenshots came back blank and I used typographica and fontsinuse images instead. I found no foundry-grade reverse-contrast specimen and no clear image of Söhne Breit or Neue Machina Inktrap. Velvetyne, Typotheque, Kyiv Type, Fontwerk, Swiss Typefaces, Colophon and Lineto are not cited.
