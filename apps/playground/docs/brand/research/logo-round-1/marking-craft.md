# Axis: the craft of marking (full notes)

Tags: [S] sourced with URL, [M] measured/checked myself, [I] inferred. Nothing was rendered to pixels in this round, so every "reads at 16px" verdict below is [I] from geometry, not a tested raster.

Side note on the name: Ukrainian помітка means a brief mark or note you make for yourself [S https://elon.io/learn-hardcore-ukrainian/lexicon/464678/] and the Russian cognate поме́тка gives "mark, note, annotation" [S https://en.openrussian.org/ru/%D0%BF%D0%BE%D0%BC%D0%B5%D1%82%D0%BA%D0%B0]. This is about the word only, not the maker. Every system below is a "pomitka" in the literal sense. [I]

---

## 1. The systems

### 1.1 Proofreaders' marks (ISO 5776, BS 5261, Chicago)

- **Standards.** ISO 5776:2016 covered marks for editing and proofing text, for alphabetic and logographic scripts. It has been withdrawn and replaced by ISO 5776:2022 [S https://www.iso.org/standard/61838.html; https://ecommerce.inn.cl/iso-5776201658193]. BS 5261C:2005 is the British chart. Chicago's chart is the US reference [S https://en.wikipedia.org/wiki/List_of_proofreader%27s_marks; https://www.chicagomanualofstyle.org/help-tools/proofreading-marks]. I could not read the symbol tables of ISO 5776 or BS 5261 because they are paywalled. The descriptions below come from Wikipedia and secondary sources.
- **The two-part rule.** A mark in the text shows where. A matching mark in the margin says what to do [S Wikipedia]. This is pomitka's ring (where) plus chip (what, measured) exactly. [I]
- **Caret.** The correct form is ‸ / ⁁ (U+2038, U+2041), a small inverted V sitting on the baseline. "^" and "v" are "not correct" [S Wikipedia]. Meaning: insert here. Universal across English-language editing and school marking (a caret in the margin means a missing word) [S https://people.wku.edu/sally.kuhlenschmidt/proofread.htm]. At 16px it reads as a chevron-up. [I]
- **Stet.** Latin for "let it stand". It cancels an earlier correction: a dashed or dotted underline under the kept text, with "stet" (often circled) in the margin [S Wikipedia; https://cmosshoptalk.com/2021/06/29/chicago-style-workout-56-editing-lingo/]. Semantically it is the opposite of pomitka: it keeps the original. It works as an anti-motif for "hiding is not fixing". [I]
- **Close up ⁐, pilcrow ¶ (hollow head when handwritten), # space, ] [ centring** [S Wikipedia]. The pilcrow and # are claimed everywhere (Markdown, hashtags). [I]
- **Change bar / margin rule.** A vertical rule in the margin beside changed lines is common practice in legal and technical documents and in editor gutters. I did not find a standards source for it. [I]

### 1.2 Teachers' red-pen marks

Ticks mean correct. A double tick means fully achieved. "Sp" means spelling, ^ means a missing word, // means a new paragraph, and ? means the sentence doesn't make sense. Codes vary by school [S https://people.wku.edu/sally.kuhlenschmidt/proofread.htm; https://wagollteaching.substack.com/p/marking-codes-that-make-a-difference]. The red pen itself is the trope. For pomitka it is a warning: red is reserved for measured failure, and the "teacher grading you" tone is off-brand for a dev tool. [I]

### 1.3 Surveyors' benchmarks (Ordnance Survey cut mark)

A horizontal bar chiselled into masonry, with a broad arrow (three strokes meeting at a point, pointing up to the bar) immediately below the bar's centre. The bar may contain a bolt [S https://www.geograph.org.uk/snippet/795]. It marks a measured height above a fixed datum (mean sea level at Newlyn). It is also called a crow's foot, and the broad arrow denotes government property. About 700,000 were cut, the last traditional one in 1993 [S https://historyshorts.blogspot.com/2026/04/ordnance-survey-benchmarks-britains.html]. Gibraltar has the same mark from 1865 [S https://www.ministryforheritage.gi/heritage-and-antiquities/ordnance-survey-benchmark-724]. Universality: British and colonial, recognised by surveyors and walkers, unknown to most devs [I]. At 16px: 4 strokes, high contrast, should read [I]. Connotation risk: the broad arrow is also the historic UK prison-uniform and government-property mark [I, not sourced in this round].

### 1.4 Tailors' notches and chalk

Notches are small snips or triangles on the seam allowance that match pieces up. A single notch usually means the front, a double the back, and some patterns use a triple. The pattern legend is authoritative [S https://www.thecreativecurator.com/what-are-notches-in-sewing/; https://allfreesewing.com/Basics-and-Tutorials/What-are-Notches-in-Sewing]. Chalk is temporary and rubs off [S same]. Tailor's chalk marks (crosses, lines, tacks) have no standard I could source. The notch is a V cut into an edge: very legible at 16px if 3u+ deep. [I]

### 1.5 Engineering drawing: dimensions, GD&T, inspection

- **Dimension line.** Two extension lines, a dimension line with arrowheads between them, and the value set on or in the line. ISO practice puts the value above the line, ASME often breaks the line for the value [I, from drafting convention, not sourced this round].
- **Basic dimension.** A theoretically exact value enclosed in a box. **Feature control frame.** A rectangle split into compartments (symbol | tolerance | datums), read left to right [S https://www.wevolver.com/article/gdt-explained-symbols-datums-and-tolerances; https://engineersedge.com/gdt.htm]. Standard is ASME Y14.5-2018.
- **Inspection balloons.** Numbered circles with leaders that tie each characteristic to a first-article report (AS9102). My search did not source this. [I]
- At 16px a dimension line (|←→|) reads as a "width" or I-beam icon. Design tools use the same glyph for width. [I]

### 1.6 Hallmarks and assay

Three compulsory UK marks: the sponsor's mark (initials in a shield), the fineness (millesimal number, with the surround shape giving the metal), and the assay office (London's leopard's head). The date letter is optional [S https://www.assayofficelondon.co.uk/media/3227/hallmarking-guidance-leaflet-2022.pdf; https://www.thegoldsmiths.co.uk/hallmarking]. Meaning: independently tested and certified. Risk for pomitka: a seal says "certified compliant". That is the overlay vendors' trust-badge territory, and it contradicts "22 need a person". [I]

### 1.7 Print crop and registration marks

Registration mark: concentric circles with a crosshair running through them. In Adobe's version the centre circle is filled [S https://design.tutsplus.com/articles/a-beginners-guide-to-printers-marks--cms-107932; https://helpx.adobe.com/acrobat/current/printer-marks-hairlines-acrobat-pro.html]. Crop marks: right-angle hairlines at each corner, outside the trim, cut off after printing [S https://www.boxcarpress.com/?p=22257]. Both sit outside the content, like pomitka's ring and chip [I]. Claimed: the registration target is the stock "print / prepress" icon and reads as a gun sight. Corner crop marks are the stock "crop" tool icon in every image editor [I].

### 1.8 Road and building inspection

- **Potholes.** Practice varies by council. One local report says a white circle means repair within 28 days and a white cross means urgent, next working day [S https://pressandjournal.co.uk/fp/news/aberdeenshire/3038497/]. In Shropshire, paint colour means nothing [S https://www.shropshirestar.com/news/transport/2018/09/27/take-it-as-red---colour-conspiracy-idea-is-a-hole-lot-of-nonsense]. A sprayed ring around a fault on the ground is the street version of pomitka's ring. [I]
- **ATC-20 building placards.** Green INSPECTED, yellow RESTRICTED USE, red UNSAFE. Green explicitly "is not intended to mean there is no damage" [S https://atcouncil.org/atc-20; https://www.caloes.ca.gov/wp-content/uploads/Recovery/Documents/ATC-20-Rapid-Evaluation.pdf]. That is the same honesty as "12 of 55 / 22 need a person": passing is not accessible. The idea is useful for copy, but the traffic-light colours are off-limits for the mark. [I]

### 1.9 APWA Uniform Color Code (utility spray marks)

Red is electric, orange is communications, and white is the proposed excavation, which the excavator paints, not the locator [S https://www.apwa.org/wp-content/uploads/Uniform-Color-Code-1.pdf; https://va811.com/what-do-the-markings-mean/]. It is based on ANSI Z535.1 safety colours [S APWA]. The useful principle: **your own intended work is marked in white, and colour is reserved for what was found.** That maps directly onto "brand mark in ink, red only for findings". [I]

### 1.10 The focus ring

WCAG 2.4.7 (AA) requires visible focus. 2.4.13 Focus Appearance (AAA) asks for an indicator at least 2 CSS px thick or at 3:1 contrast, either one [S https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance; https://tetralogical.com/blog/2023/10/05/whats-new-wcag-2.2]. The 2px-offset outline (`outline-offset`) is the web's native "this one" mark. pomitka's ring (1px, 2px off) is visually a focus ring [I]. The upside is that every front-end dev reads it instantly. The downside is that nobody can own it, and practitioners may read a lone ring as "focus", not "fault". [I]

### 1.11 The product's own language

A 1px ring 2px off the element, no fill. A solid red chip outside with white text at 6.63:1 (for example "3.32:1" or "No name"). Grey for Review. An 8px dot when there's no room. Rings appear with no animation. In the bar: a red count chip plus a gear, gear only when there's nothing to fix ("later the gear becomes the logo"), and a green check exists for the all-clear [S pomitka-brief.md §4]. The brief notes Figma-like risk below. [I]

---

## 2. Already claimed?

| Motif | Claimed by / reads as | Tag |
| --- | --- | --- |
| ^ caret | A brand called "Caret" uses a ^-inspired mark (designer case study); ^ is also the generic collapse / chevron-up UI glyph | [S https://contra.com/p/AQ3ggmqq-brand-identity-and-website-design-for-caret]; [I] |
| Registration target | Stock prepress icon; gun sight | [S Adobe]; [I] |
| Corner crop marks | Crop tool icon in every editor; also "scan / fullscreen" icons | [I] |
| Ring + value pill | Figma's selection box shows a W×H pill under the selection (from memory, not verified this round) | [I] |
| Letter in a circle (P) | Product Hunt is a P in a circle (from memory, not verified) | [I] |
| i with a big dot | The universal ⓘ info icon | [I] |
| Shield / seal | Trust badges, overlay "compliance" seals | [I] |
| Person in a circle | accessiBe / UserWay overlays (context.md) | context |
| Broad arrow | UK government property and historic prison marks; no software brand found | [I], not searched exhaustively |
| Tailor's notch | No brand found in a quick look | [I], weak check |
| Benchmark bar + arrow | No software brand found | [I], weak check |
| I could not find logo descriptions for Stark, axe, WAVE or Sa11y. The search returned only tool descriptions [S https://www.rochester.edu/digital-accessibility/testing-tools/]. This is a gap for the competitor axis. |

---

## 3. Concepts (16-unit grid, origin top-left, ink = black or the new brand colour)

Stroke default 1.5u (1.5px at 16, 3px at 32). "Slot" means the place where the product's red or grey chip docks, which is empty in the neutral state.

### Ring / ring + chip

**R1 Ring and chip.** The product mark, verbatim. A solid ink square at (5,6)–(11,12). A ring stroke at a 2u offset, outer box (2.25,3.25)–(13.75,14.75), radius 2. The chip slot is a 5×4 pill at (10,0.5)–(15,4.5), overlapping the ring's top-right. Says: "this is literally what you'll see on your page". Risk: high. It reads as a Figma selection or a generic "frame" icon, and the solid square adds nothing. Bar: the pill is empty or absent when clean, red with a count when there are failures, grey for review-only.

**R2 Broken ring (the chip berth).** Ink rounded-square ring only, outer (1.75,3.75)–(12.25,14.25), r 2.5, stroke 1.5. The ring is broken at its top-right corner for 4u along each edge. A 4u dot sits outside the gap at centre (13,3). Neutral state: the dot is ink, or absent. Says: "the mark has a place reserved for the finding". Risk: medium. The ring alone is focus-ring generic, and the break is what makes it ownable. Bar: the gap is the chip berth. The live chip slides into it. Forced colours: works by shape (chip present or absent).

**R3 Corner and chip.** Two crop-mark corners, an L at top-left (2,6)–(2,2)–(6,2) and an L at bottom-right (14,10)–(14,14)–(10,14), stroke 1.5. A pill (8,7)–(15,10) sits on the right edge outside the implied box. Says: "we mark outside your content, never on it". Risk: high. It reads as crop / scan / fullscreen.

### Annotation / caret / margin

**A1 Leader note.** A ring of diameter 6 at centre (5,11), stroke 1.5. A leader runs from the ring edge (9,7) to (11,4). A bar or pill (11,2.5)–(15,5.5) is the margin note. Says: "mark in the text, note in the margin": the proofreader's two-part rule. Risk: high. At 16px a ring plus a line reads as a key, a magnifier or a map pin. Bar: the pill is the chip slot.

**A2 Proof caret on the line.** A baseline rule (1,12)–(15,12), stroke 1.5. A caret ‸ apex at (8,5), feet at (5,12) and (11,12), stroke 2, so the feet sit on the line, which is correct proofreading form. Says: "something is missing here" (missing name, missing alt). Risk: high. It reads as a chevron-up or "Caret" the brand, and the line makes it a "wedge" icon. Static.

**A3 Change bar.** Three grey text bars (4,3)–(15,4.5), (4,7.25)–(13,8.75), (4,11.5)–(15,13). An ink vertical bar (1,6)–(2.5,10) in the margin beside the middle line. Says: "this line changed / needs you". Risk: high. It reads as align-left / list / text icons. Static.

### Measurement

**M1 Value on a dimension line.** Extension ticks (1.5,5)–(1.5,11) and (14.5,5)–(14.5,11). The dimension line at y8 runs from 1.5 to 4.5 and from 11.5 to 14.5 (broken in the middle). A 7×6 rounded box (4.5,5)–(11.5,11), the value cell, holds 2 ink dots or nothing. Says: "a measured value, not an opinion". Risk: medium. It reads as a width tool or I-beam, and is less so with the box. Bar: the box is the chip, and its state is the chip's state.

**M2 Benchmark.** A horizontal bar (2,4)–(14,4), stroke 2. A broad arrow below it: three strokes from the apex (8,6.5) down to (4,14), (8,14) and (12,14), stroke 2. Says: "measured against a fixed datum": WCAG is the sea level, and pomitka cuts the mark in the wall. Risk: low on generic, medium on connotation (UK government and prison arrow; could read as an up-arrow or trident). Static. State is carried by the separate chip beside it.

**M3 Notched ring.** Ink rounded square, outer (2,2)–(14,14), r 3, stroke 1.5. A V notch is cut into the top edge, 3u wide at (8.5±1.5) and 3u deep, pointing inward at the content. Says: "this is where it joins / where to look", the tailor's match mark. Risk: medium-low. A ring with a notch is unusual and might read as a "speech bubble" if the notch points out, so it must point in. Bar: the chip could ride in the notch.

### Stamp / seal

**S1 Assay punch.** A clipped-corner cartouche (1,4)–(15,12) with chamfered corners of 2u, holding a heavy "p" or the number "55". Says: "assayed". Risk: very high. It says "certified", which is overlay-badge territory and contradicts "22 need a person". It is listed so the team can rule it out. Static.

**S2 Control frame.** A rectangle (1,4)–(15,12) split at x7 into two cells. The left cell holds a ring of diameter 3.5. The right cell is the value field (empty in neutral). Says: "symbol | tolerance": a rule and its measured value. Risk: medium-high. It reads as a toggle, battery or tag. Bar: the right cell fills with a count.

### Letter-based (from the baseline heavy wordmark "Pomitka")

**L1 Tittle as chip (system bridge).** In the wordmark, the i's big round tittle is drawn as the chip: a solid ink dot whose fill switches to red, grey or ink in product contexts. In marketing use a hairline ring 2u off the tittle can show "the mark". Says: "the dot on the i is the finding". Risk: as a standalone glyph the i reads as ⓘ info. Keep it in the wordmark and use it as an animated state on the site. Bar: N/A (wordmark only).

**L2 Ringed P.** The wordmark's heavy capital P (stem 3.5u, bowl to x11, cap height 11u at (3,2.5)–(11,13.5)), with a 1u ring traced 1.5–2u off the P's outline as a rounded rect (1,1)–(14,15). Says: "pomitka marks its own name". Risk: high. A letter in a box or circle is an app-icon cliché, and a P in a circle is Product Hunt [I]. Static.

**L3 Fused itk with a live tittle.** The wordmark's i-t-k ligature as a monogram. Stem x5–8.5, y5–15. The t crossbar (2,7)–(11,9.5) on the same stem. The k arm from (8.5,10) to (14,5) and the leg from (10,10.5) to (14.5,15). The big tittle is a 3.5u dot at centre (6.75,2). Says: "the word's spine is the mark", and the tittle carries state. Risk: medium. It's unusual and ownable, but could read as a rune or a "+k". Bar: the tittle is the state light: ink when clean, red when failing, grey for review, a hollow ring while checking.

**L4 The cut.** From the wordmark's k leg cutting into the a: a heavy round bowl (a/o) of diameter 10 at (2,4)–(12,14), stroke 3. A heavy diagonal leg from (9,2) to (15,15) cuts across the bowl's right edge, overlap knocked out by 1u. Says: "an edit stroke through the letter". Risk: high. A struck circle reads as ⃠ "prohibited" or ø. Static.

---

## 4. Keeping the mark neutral while red stays reserved

Principle, borrowed from APWA: the excavator's own marks are white and the utilities' finds are coloured [S APWA]. pomitka's identity is ink (or the new brand hue), and red appears only as a docked state.

- **Built for this (has a slot):** R2 (gap and dot), M1 (value box), L3 (tittle), M3 (notch), S2 (cell), R1 (pill), A1 (pill).
- **Static (state carried by the product's separate chip):** M2, A2, A3, L2, L4, S1, R3.
- **States for slot marks:** checking means a hollow tittle or slot. The product's rings appear with no animation, so prefer static "hollow" over a spinner, or at most an opacity pulse that respects reduced motion. To fix means a red fill or a red chip with a count. Review-only means grey. Nothing to fix means the ink mark alone. The brief also shows a green check for the all-clear, and the team should decide whether the bare ink mark replaces it.
- **Forced colours:** red disappears, so the state must also change shape (slot filled vs empty, tittle solid vs hollow). R2, L3 and M1 do this. Pure colour swaps don't. [I]
- **Favicon / toolbar:** ship the neutral state only, and let Chrome's count badge carry the red. The brief says the toolbar icon already has a count badge [S brief §2]. [I]

## 5. Top picks

1. **R2 Broken ring.** The product's own grammar with one ownable cut. The gap is the chip berth, so "the gear becomes the logo" happens naturally. Neutral by construction and works in forced colours.
2. **L3 Fused itk + live tittle.** Grows straight out of the baseline wordmark. The tittle as state light gives one system from wordmark to bar.
3. **M2 Benchmark.** The most ownable craft mark, with the right meaning ("measured against a datum", honest numbers). Static and red-free. Needs a connotation check outside the UK.
4. **M1 Value box.** Says "measured value" literally. The box is the chip. Medium generic risk. Rule out: S1 (certification), R3 / registration target (claimed), A2 caret (claimed / chevron), L2 (letter-in-shape cliché), L4 (prohibited sign).

## Gaps

- No raster tests at 16px. Next round should render all 15 at 16/32 in light, dark and forced colours.
- ISO 5776 / BS 5261 symbol tables not read (paywalled).
- Brand-conflict checks are quick and partly from memory (Figma pill, Product Hunt), tagged [I].
- Broad-arrow connotation not sourced.
