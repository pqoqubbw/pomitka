# a-marks: marks people made on pages and things

`sheet.png` has three panels: A shows every glyph rendered at 16 px on a light and a dark toolbar, B shows non-photo blue contrast, and C has the reference photos. The images are in `img/`.

## 1. References (all looked at)

1. **Manicule in a 15th-c. incunable** (anon.), commons.wikimedia.org/wiki/File:Manicule_hand_drawn_from_15th_century.png. A reader's hand meaning "notice this". [M]
2. **First printed manicules**, Milan 1479, shown by John Boardley in _I Love Typography_ (2020): ilovetypography.com/2020/01/27/typographic-manicules-point-dont-point/. The hand became type, one per paragraph. [S][M]
3. **Long-armed manicules** (same article). The finger crosses the margin into the text, like a leader line. [M]
4. **William H. Sherman, "Toward a History of the Manicule"** (2005; _Used Books_, 2008), livesandletters.ac.uk/papers/FOR_2005_04_001.pdf. Possibly the commonest symbol readers drew. [S, snippet only]
5. **"Right Index", Cincinnati Type Foundry, 1882** (Commons). The Victorian printer's fist, i.e. the pastiche. [M]
6. **ISO 5776 proofreading example** (Commons). Every correction is a mark in the line plus its partner in the margin. [M]
7. **Caret (proofreading)**, en.wikipedia.org/wiki/Caret_(proofreading). _Caret_ is Latin for "it lacks". [S]
8. **Clang "Expressive Diagnostics"** (LLVM), clang.llvm.org/diagnostics.html. "^" shows exactly where the problem is. MSVC has `/diagnostics:caret`. [S]
9. **Dele**, en.wikipedia.org/wiki/Dele. A looped Kurrent "d" meaning "delete". It has no Unicode character; Eduardo Marín Silva proposed one in 2021. [S][M]
10. **Aristarchian symbols** (3rd–2nd c. BCE), en.wikipedia.org/wiki/Aristarchian_symbols, after Schironi (2017). The _obelos_ marked a line as suspect but not deleted, the _diple_ `>` a noteworthy line, and the _ancora_ ⸔⸕ text that was omitted. [S]
11. **Non-photo blue** #A4DDED, en.wikipedia.org/wiki/Non-photo_blue. Editors' notes in a colour the camera can't see, so they never reach print. [S][M]
12. **Banker marks**, Warwick History of Art (author "ja", probably Jennifer Alexander [I]), warwick.ac.uk/fac/arts/scapvc/arthistory/people/ja/research/masonsmarks/. Masons were paid by the piece and marked each stone so the paymaster could count the work. [S][M]
13. **Norwich merchants' marks** (Commons; Wikipedia "Merchant's mark"). Owners' signs built from crosses and the "sign of four". [S][M]
14. **Medieval split tallies** (Commons; computerhistory.org). Each party kept one half, and the halves had to match. [S][M]
15. **Dagger.io brand page**, dagger.io/brand/. The name is taken in CI; the mark is an ornament, not a dagger. [M]
16. **Stet**, getstet.app (2026). An AI-edit review editor with a red accent; "stet" is taken in that space. [S][M]
17. **Unicode chart UA640, kavyka ꙾**, unicode.org/charts/PDF/UA640.pdf. An Old Cyrillic mark for an alternative reading. [S]

## 2. Principles

1. **The best marks are verbs.** The manicule means _notice_, the caret _it lacks_, the obelos _doubt_, the dele _remove_. A verb says what pomitka does. (1–4, 7, 9, 10)
2. **Marks come in pairs, one on the thing and one in the margin.** pomitka's ring-plus-label uses the same grammar, so the logo should be able to point. (3, 6, 9)
3. **Working marks are meant to vanish.** They serve the maker, never the reader, which is "nothing ships to your users". (9, 11)
4. **Straight cuts survive 16 px; curls and outlines don't.** In my renders `^ > † ¶` held, while the outlined ☞, the kavyka, the dele and the close-up mark became mush. [M] (12, 14, sheet A)
5. **Owners' marks drift into faith, heraldry and certification.** Merchants' marks are crosses, the Rurikid signs became a national emblem, and a hallmark means "certified". Take the reader's and editor's marks instead. (13)
6. **Developers already use one of these marks.** The compiler `^` points at the error, and ☞ exists in Menlo (not in Monaco). [M] (8)

## 3. Logo seeds

**S1. The logo is the proofreader's caret, because pomitka finds what's missing (_caret_ = "it lacks") and points at the exact spot, as compilers do with `^`.** A heavy caret with uneven legs, as editors write it, cutting a gap in a baseline; the gap is the missing thing. At 16 px it's two thick strokes and a broken line, and plain `^` is the terminal character. Risk: it reads as a generic up-chevron unless the broken baseline and uneven legs stay. CARET Legal and the Caret editor own the name, not the drawing.

**S2. The logo is a manicule whose finger runs out as a leader line, because pomitka's job is _помітити_, to notice, and readers have drawn this hand for "notice this" for six centuries.** A solid fist of 3–4 pixel-snapped blocks, with the index finger as a line that stretches toward the word, the count or an element. At 16 px it needs a solid silhouette, since the outline ☞ fails [M]. ☞ is in Menlo for the CLI. Risk: Victorian pastiche, the macOS link cursor, sign-language icons. Keep it geometric, with no cuff.

**S3. The logo is drawn in non-photo blue, because, like an editor's notes on the print flat, pomitka's marks never reach print: nothing ships to your users.** This is the colour for S1 or S2. #A4DDED measures 10.8:1 on the dark toolbar but only 1.48:1 on white [M], so light backgrounds need a deep "blue pencil" partner tone. Risk: an a11y tool with a low-contrast logo would be mocked, and a timid pale blue looks like SaaS.

**S4. The logo is the ancora, the ancient sign for "text left out here", because pomitka's commonest findings are omissions (no name, no label, no alt).** One diagonal stroke plunging to a hooked fluke. Of the obscure glyphs it was the most distinctive at 16 px [M], and no brand uses it. Risk: nobody knows it, so it reads as an arrow, a "J" or a fish-hook until the story is told.

**S5. The logo is pomitka's banker mark, because masons marked every stone so their work could be counted, and pomitka marks each failing element and counts them on the badge.** Straight V-cut strokes built from п/p and м, which snap to pixels. Risk: Freemasonry or runes. No crosses, no staffs.

**S6. The logo is a split tally, because the tab, the CLI and CI hold matching halves of one record.** A notched bar split lengthwise, with the halves offset. Risk: at 16 px it's a barcode, a comb or a pause icon.

**S7. The logo is a dele, because pomitka strikes itself out of production builds.** The looped dele as one monoline stroke. Risk: it's a squiggle at 16 px [M], it can read as "deletes your code", and there's no Unicode character for the CLI.

**S8. The lockup is a proof pair, a mark in the line with its partner in the margin, because every proof correction and every pomitka finding is two marks.** For the site and the in-page bar: S1's caret in the line, with "pomitka" as the margin note. It's too complex for the 16 px icon.

## 4. Avoid

- **Asterisk, asterism ⁂ and ※**: the asterism and ※ turn to dots at 16 px, and the asterisk is Critlabs' mark [I].
- **Stet**: the name is taken (getstet.app, ArchAstro/stet), and its glyph is a dotted underline.
- **Pilcrow**: used by Pilcrow Digital, Pilcrow Review and pilcrow.design [S], and its meaning doesn't fit.
- **Dagger †**: reads as a cross or "deceased", and the name belongs to Dagger.io.
- **Dotted signs**: the obelus ÷, the dotted diple and sigma, and drilled-end mason's marks are all dots.
- **Merchants' marks, hallmarks and assay marks**: they read as religious or heraldic, or as "certified".
- **Rurikid bident/trident and the tarak tamga**: national symbols, so I skipped them. The kavyka and titlo are liturgical and smudge at 16 px [M]. I found no neutral Slavic "мітка" strong enough.
- **Others**: the cuffed printer's fist, red proofing ink, and `>` (an overused prompt logo [I]).

Not reached: Sherman's full text, potters' marks, printers' devices, hallmarks in depth.
