# Personality and wordmark type: full notes

Axis: personality territories, brand colour per territory, wordmark typefaces, voice, behaviour. Tags: [S] sourced with URL, [M] measured by me, [I] inferred. Letterform notes on "pomitka" are [I] unless stated: I did not render every face.

## 0. The baseline (corrected by the lead mid-task)

The current logo is a custom, heavy, geometric, monoline wordmark "Pomitka": capital P, black, letters packed so tight they collide (P bowl overlaps o; i, t, k fused into one block; k's leg cuts into a; big circular tittle on the i).

What it already has [I]:

- Confidence and weight. It is not Inter-grey; it is a poster/sticker personality, closer to the "Poster" site direction (Inter 700 at 120px).
- A drawn object, not a set font. That is the right instinct (see section 3).
- One asset worth keeping: the big round tittle. It already rhymes with the product's "no room" state, where a chip folds into an 8px dot [brief, S overlay].

What it lacks [I]:

- Any link to marking, measuring or annotation. It could be a snack brand or a kids' app.
- A separable mark. A fused letter block cannot shrink to 16px; the Chrome icon, favicon and the 16px slot in the 36px bar need a symbol.
- Colour. Black only.
- Clearance. The product's whole look is "a 1px ring 2px off the element, no fill": things that do not touch. The wordmark is things crashing into each other. For an accessibility checker, overlapping, fused glyphs read like the kind of crowding the product exists to flag. Witty if intended, careless if not.
- Case consistency. Product copy, CLI and package name are all lowercase "pomitka"; the capital P disagrees.

Build on vs replace:

- Builds on it: Signage (heavy geometric, public), Tailor's chalk (rounded, friendly; keep the round tittle), Non-photo blue (keep a heavy black "ink" wordmark, add a blue under-drawing layer).
- Replaces it: Proof desk (serif), Inspection bench (mono/precise), Field survey (stamped/condensed).

Note: the earlier site kits already tried "Editorial: a proofreader's page" (Newsreader) and "Instrument: a spec sheet" (Paper Mono) [brief §6]. James still calls the result generic, so those two territories need a sharper object to be worth reopening.

## 1. Territories

### A. Proof desk (warm, editorial)

Scene: a copy editor marking galley proofs. Objects: copying (indelible) pencil in violet; galley proof paper; the proofreader's caret and delete loop. Mark: a caret or a margin loop. Wordmark: lowercase serif, possibly italic. Site: margins, § marks, leader lines (already drafted in kit 2). Gimmick risk: medium. Proof marks are well-worn in editorial brands, and the "proofreader's page" kit has already been tried.

### B. Inspection bench (sharp, instrument)

Scene: a machinist's layout table. Metal is painted with blue layout fluid, then scribed with a sharp line showing where to cut. Dykem Steel Blue is sold to "scribe sharp, clear, precise lines" and its deep blue cuts glare [S https://www.emisupply.com/itw-80000-dykem-80000-steel-bluer-layout-fluid-16-oz]. Objects: layout blue; a scribe/caliper; an engraved brass inspection tag. Mark: a scribed hairline crossing a blue field, or caliper jaws around a dot. Wordmark: grotesk or mono, tight and engineered. Site: dimension callouts, readout tables (kit 3). Story fit: strong. You mark before you cut; the scribe line is not the fix, it tells the next hand where to make it [I]. Gimmick risk: low. The risk is the opposite: it slides back into the dev-tool default.

### C. Field survey (outdoor, practical)

Scene: a survey crew before an excavation. Under the APWA uniform colour code, white marks proposed excavation and pink marks temporary survey markings [S https://www.apwa.org/wp-content/uploads/Uniform-Color-Code-1.pdf]. Objects: flagging tape; inverted marking-paint can; waterproof field book. Mark: a flag on a stake, or a painted spray dot. Wordmark: stamped/condensed. Site: hi-vis, stencil. Gimmick risk: high. Construction cosplay wears thin fast, and survey pink sits close to red (white on #FF4FA3 is only 3.04:1 [M]).

### D. Signage (public, plain-spoken)

Scene: wayfinding and road signs: information for strangers in a hurry. Objects: signal-yellow panel; a sign bracket and rivets; highway lettering. Overpass is an open interpretation of Highway Gothic, the US FHWA road alphabets [S https://en.wikipedia.org/wiki/Overpass_(typeface)]. Mark: a bold pictogram tile. Wordmark: heavy geometric grotesk (closest kin to the baseline). Site: big numerals, arrows. Gimmick risk: medium. Yellow/black reads as "caution", and accessibility plus signage edges towards "compliance poster" [I].

### E. Tailor's chalk (warm, human)

Scene: a tailor marks the cloth on the customer, then someone else cuts. Clay chalk marks "can be easily brushed off of most fabrics or washed out" [S https://www.homequestionsanswered.com/what-is-tailors-chalk.htm]. Objects: a blue chalk triangle; buff pattern paper; a tape measure. Mark: a chalk triangle, or a dotted chalk line. Wordmark: rounded, soft-geometric (keeps the baseline's weight and round tittle). Site: dotted guides, warm paper. Story fit: the marker is not the cutter, and the marks disappear before the garment ships [I]. Gimmick risk: medium. Sewing has a crafty, hobby feel that may confuse engineers.

### F. Non-photo blue (least obvious)

Scene: a comic artist's or draughtsman's page. The light blue pencil sketch "doesn't reproduce" on older black-and-white copiers, so you ink over it and never erase [S https://www.wikiwand.com/en/articles/Non-photo_blue]. Modern scanners do pick it up; the "invisible" claim holds mainly for black line art [S https://jerrysartarama.com/blog/what-is-non-photo-blue-pencil]. Objects: non-photo blue pencil; inked black line; Bristol board. Why it fits: pomitka is dev-only and "0 in production … your users never download it" [brief §3]. Non-photo blue is the colour of marks meant for the maker, not the audience. That is the product's promise turned into a material [I]. Mark: a black form with a blue ring drawn 2px off it (the product's own ring, in the under-drawing colour), or the baseline's round tittle as a blue dot. Wordmark: keep a heavy black ink wordmark (refined baseline, lowercase, letters unfused) with blue construction lines in large sizes only. Site: the page is the "ink"; pomitka's marks and the brand's guides are the "pencil". Break this page = blue pencil everywhere. Gimmick risk: medium-low. Risks: blue reads as a link colour, "blueprint" cliché, and pale blue has no contrast on white (1.48:1 [M]).

## 2. Colour candidates (not red, not grey)

Product conflicts to respect: red = certain failure; grey = review; orange = "Unsure" badge; green = nothing-to-fix dots and the "+" diff line [brief §4]. So avoid orange and green as identity colours too [I].

| Territory | Hue family | Why | Check |
| --- | --- | --- | --- |
| Proof desk | violet / indigo (copying pencil) | annotation ink, far from red and green | white on #5B3FA0 = 7.88:1 [M] |
| Inspection | deep layout blue (cobalt/ultramarine) | Dykem steel blue [S above] | white on #1E3FAE = 8.83:1 [M] |
| Field survey | survey pink / flag chartreuse | APWA pink [S]; chartreuse flagging | pink is red-adjacent; chartreuse close to "pass" green. Weakest. |
| Signage | signal yellow on black | road/wayfinding | black on #FFD400 = 14.67:1 [M]; reads "caution" |
| Tailor's chalk | chalk blue + pattern-paper buff | warm, textile | #111 on #E9DCC0 = 13.9:1 [M] |
| Non-photo blue | pale cyan (commonly given as #A4DDED; hex from memory, verify) + black ink | marks for the maker | black on #A4DDED = 14.14:1, white on it 1.48:1 [M]. Use as a surface/fill behind black, never as text on white. Strong in dark mode. |

Forced colours remove all of these anyway, so the mark must work as shape alone [I].

## 3. Wordmark type

### Custom-drawn or set?

Custom-drawn. The baseline already is, which is right [I]: no logo-licence question, glyphs can be tuned for 16px and Cyrillic (помітка) drawn to match, and it cannot be copied by typing. Use licensed or open fonts only for the site and product. Examples:

- Figma's 2024 identity uses Figma Sans, a custom typeface by Grilli Type, including a mono [S https://figma.com/blog/the-story-of-creating-figma-sans/]; its wordmark is reportedly derived from it with adjusted F and M [S, secondary, unverified against Figma: https://skillbox.ru/media/design/u-figma-poyavilsya-pervyy-firmennyy-shrift/].
- Flinto: custom-drawn letters for the logo and sub-brands [S https://www.dribbble.com/shots/2468569-Flinto].
- Mailchimp: hand-drawn quirky wordmark set against "sleek, techy sans-serifs" [S https://www.sitepoint.com/elevating-wordmarks-power-custom-font].
- HashiCorp's identity with XYZ Type [S https://typenetwork.com/articles/hashicorp-xyz-type-case-study]. Licence note: most retail EULAs allow a desktop licence to outline a wordmark, but terms differ by foundry; check each one [I, not verified per foundry].

### Candidates per territory

Letter notes are inferred from the known designs, not rendered.

| Territory | Typeface (foundry) | "pomitka" character | Sibling for site | Cyrillic | Licence |
| --- | --- | --- | --- | --- | --- |
| Proof desk | Spectral (Production Type) | bracketed serifs on p, k; calm, bookish | serif text; pair with a mono | yes, extension by CSTM [S https://type.today/en/spectral] | OFL [S https://typewolf.com/spectral] |
| Proof desk | GT Alpina (Grilli) | lively serif; Typewriter cut gives a slab "pomitka" | GT Alpina Typewriter, mono, 5 weights [S https://www.typewolf.com/gt-alpina-typewriter] | unverified | retail |
| Inspection | Söhne / Söhne Mono (Klim) | Akzidenz memory filtered through Helvetica and the NYC subway [S https://klim.co.nz/blog/soehne-design-information/]; flat-ended t, sturdy k | Söhne Mono, 16 styles [S https://klim.co.nz/fonts/soehne-mono/] | not stated on Klim page [checked: https://klim.co.nz/fonts/soehne/] | retail |
| Inspection | ABC Diatype (Dinamo) | neutral, tight; Semi-Mono gives a measured rhythm | Diatype Mono, Semi-Mono [S https://abcdinamo.com/typefaces/diatype-extra] | Diatype Cyrillic yes [S https://abcdinamo.com/typefaces/diatype-cyrillic]; Mono unverified | retail |
| Inspection | Martian Mono (Evil Martians) | wide, square mono; width axis 75–112.5 | itself; Martian Grotesk | yes, since Jan 2023 [S https://fonts.google.com/specimen/Martian+Mono/about] | OFL [S same] |
| Field survey | GT Pressura (Grilli) | ink-squeeze corners, inspired by letters stamped on shipping boxes [S https://grillitype.com/typeface/gt-pressura] | GT Pressura Mono | Mono includes Cyrillic [S, via search of grillitype.com; not opened] | retail |
| Field survey | Pitch / Pitch Sans (Klim) | typewriter slab "pomitka", reads like a field report; "a love letter to the typewriter" [S https://klim.co.nz/blog/pitch-design-information/] | Pitch is itself mono | unverified | retail |
| Signage | Overpass (Delve Fonts) | Highway Gothic shapes; open a, simple k | Overpass Mono [S https://fontsource.org/fonts/overpass-mono/about] | yes, added 2021 [S https://en.wikipedia.org/wiki/Overpass_(typeface)] | OFL [S same] |
| Signage | Söhne Breit (Klim) | wide, heavy, closest to the baseline's mass | Söhne Mono | not stated | retail |
| Tailor's chalk | GT Maru (Grilli) | rounded, from rounded Latin on Japanese signage [S https://www.printmag.com/type-tuesday/type-tuesday-finally-a-functional-friendly-typeface-inspired-by-the-latin-and-japanese-character/]; round tittle, soft k | GT Maru Mono, built on the square grid [S https://www.grillitype.com/typeface/gt-maru] | unverified | retail |
| Non-photo blue | custom heavy ink wordmark (refined baseline) | lowercase, unfused, round tittle kept | annotation in Martian Mono or GT America Mono (has Mono Cyrillic [S, via search of gt-america.com]) | draw помітка to match | own |
| Non-photo blue | Pitch (Klim) for annotation labels | typed-note feel next to heavy ink | — | unverified | retail |

Couldn't verify: Cyrillic in GT Alpina, Söhne, Diatype Mono, GT Maru, Pitch; exact Google Fonts weights for Overpass Mono (sources disagree).

## 4. Voice and behaviour

Proof desk

- Nothing to fix: "Clean proof. 4,213 elements read."
- Break this page: "We've marked up our own galley. Twelve corrections."
- Hiding: "Striking it out isn't fixing it."
- Mark interaction: the caret draws itself in once on first finding.

Inspection bench

- Nothing to fix: "Within tolerance. 4,213 elements measured."
- Break this page: "Take this page out of spec."
- Hiding: "Out of sight is still out of spec."
- Mark interaction: on hover, caliper jaws close on the dot and print the count.

Field survey

- Nothing to fix: "No flags. Clear to dig."
- Break this page: "Flag this page."
- Hiding: "Burying it doesn't move it."
- Mark interaction: a flag pops up on the stake when the count goes above 0.

Signage

- Nothing to fix: "All clear."
- Break this page: "Break this page. We'll sign every problem."
- Hiding: "A hidden sign still misleads."
- Mark interaction: the tile flips like a split-flap from gear to count.

Tailor's chalk

- Nothing to fix: "Fits. 4,213 elements checked."
- Break this page: "Let us pin this page. Twelve chalk marks."
- Hiding: "Tucking it in isn't taking it in."
- Mark interaction: Restore brushes the chalk marks away.

Non-photo blue

- Nothing to fix: "Nothing to ink. 4,213 elements checked."
- Break this page: "Break this page. Our blue pencil will find all twelve."
- Hiding: "Erasing the sketch isn't inking the line." (or keep the product's "hiding is not fixing")
- Mark interaction: in the bar, the gear's blue under-drawing traces in under the black; when the count goes to zero, the blue fades and only ink remains. Restore on the site lifts the pencil layer off.

Copy caution: puns should live on the site and in rare moments only. Product strings stay plain ("12 to fix, 2 to check") [I].

## 5. Verdict

- Answers all four complaints: Non-photo blue. Generic → one colour and one story nobody in a11y tooling uses (I found no competitor using it, but did not survey them, [I]). No real logo → a black form with a blue ring 2px off it is the product's own mark, drawn as a symbol that survives 16px. Doesn't sell fast → "marks for you, not your users" says dev-only and on-page at once, and Break this page becomes the blue pencil demo. Personality → a craft with a real history. It builds on the baseline (heavy black ink) rather than discarding it. Conditions: never pale blue text on white (1.48:1 [M]); keep it visually distinct from link blue; avoid blueprint grids.
- Safest: Inspection bench (layout blue, Söhne or Diatype plus mono). Low gimmick risk and high precision, but it is the territory nearest to "dev-tool default", and kit 3 has already gone there.
- Drop: Field survey (red-adjacent pink, construction cosplay).
