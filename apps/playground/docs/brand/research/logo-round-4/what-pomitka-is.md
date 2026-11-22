# e-concepts: what pomitka uniquely is

Tags: [S] sourced, [M] seen/measured by me, [I] inferred. Sheet: `sheet.png`. 16px tests: `sketch/seed-sketches.png`.

## 0. True things, ranked (distinctive × visual)

1. It exists only while you build: production gets a no-op (2 KB, no engine). [S README]
2. Hiding is not fixing: a finding hidden instead of fixed keeps `check`/`verify` failing. [S README; `cli/format.ts:317`]
3. Two tiers: it never reports a certain finding it isn't sure of; the rest goes to a person as review (drawn dashed, `ui/icons.ts:203`). [S] [M]
4. Red means only a real, measured failure. [S decisions.md]
5. Its name means "a written mark", from "to notice". [S name-and-letters.md]
6. It marks the live page but touches nothing: shadow roots, no fill, no synthetic input. [S README]
7. It states its coverage honestly (31 of 55) while overlays sell "compliance". [S]
8. Agents are first-class readers; the stop hook asks the agent once to fix. [S `cli/index.ts:1187`]
9. It keeps checking as you type, in 5 ms slices. [S]
10. Many findings are absences: no name, no alt, no label. [M rule headlines]

1–3 are the logo's job. The rest is copy.

## 1. References (all looked at)

1. Blue chalk line on concrete, Commons photo, en.wikipedia.org/wiki/Chalk_line. A mark snapped onto the work.
2. IRWIN Strait-Line chalk range, 2026, irwintools.com. Red is sold as "Permanent", blue as the everyday line. A forum post: "Blue chalk is considered a non-permanent color" (finehomebuilding.com). [S, forum]
3. Sumitsubo (Japanese ink line), Commons. Ink stays, so it's the opposite case.
4. Arch centring, Wikipedia /wiki/Centring. "Until the keystone is inserted an arch has no strength"; the frame is then "struck". [S]
5. Piranesi, Blackfriars Bridge (architect Robert Mylne) under construction, 1764. Arches standing in timber centring.
6. Tailor's tacks and basting, Commons, /wiki/Tack_(sewing). Temporary stitches "that will later be removed"; loose thread tails. [S]
7. Non-photo blue vs pen, Commons. A pencil colour meant only for the maker.
8. Plumb bob, Commons, /wiki/Plumb_bob. A weight that gives a true vertical.
9. Caret (proofreading), Wikipedia. "Additional material needs to be inserted". [S]
10. Prettier icon (designer unverified), prettier.io. The logo is formatted code.
11. Knip, Lars Kappert, knip.dev. Scissors: "knip" is Dutch for "cut".
12. react-scan, Aiden Bai. An atom in viewfinder corner brackets.
13. Deque axe DevTools, new Deque logo (asset dated 2025-12). A ring of dots; "zero false positives". [S deque.com]
14. Overlays: accessiBe (blue V-check, "compliance made simple") and UserWay (blue U). [S]
15. Other neighbours: Lighthouse's beacon, WAVE's W in a circle, Insights' heart and magnifier, Sa11y's access figure, Stark's purple S, Polypane's panes. [M]

## 2. Metaphors checked against the rejections

- Blue chalk line: marks the work, comes off, red stays. Keep; weak at 16px [M].
- Arch centring: holds the work, then struck. Keep; the best 16px silhouette [M].
- Tacking thread with a tail: pulled out before it ships. Keep, but the stitches turn into dashes and dots [M].
- Pencil, then ink: ink only what's certain. Keep; my sketch misread as "r" [M].
- Plumb line: measured truth. Risky; the bob became a dot or a download arrow [M].
- Swept under the rug: hiding isn't fixing. Wordmark only.
- Caret ‸: something missing. Weak, reads as a generic chevron.
- Dropped: tailor's chalk triangle (Vercel's triangle [I]), crop marks (react-scan, boxes), scaffolding (generic grid), painter's tape (rectangle; 3M blue [I]), hallmark (shield), crow's-foot V (checkmark).

## 3. Principles

1. **Show the job, not the category.** Prettier and Knip draw what the tool does; the a11y field draws "accessibility" (heart, figure, check). (10, 11, 15)
2. **Use a real temporary tool at full scale.** Chalk lines, centring and tacking exist to be removed. That beats an abstract symbol. (2, 4, 6)
3. **The logo can have a shipped state.** The extension already has an off icon (`off-16.png`) [M]; give the mark a "struck" version. (4, 5)
4. **Colour carries the rule.** Builders keep red for permanent marks and blue for marks that come off. pomitka's red is the only colour that stays. (2, 3)
5. **Test the silhouette at 16px first.** Three of my five sketches broke there. [M]

## 4. Logo seeds

**A. Struck centring.** The logo is an arch standing in its timber centring, because pomitka is the frame you build on and is struck before the site opens. A heavy black arch, or pomitka's m as two arches like Blackfriars, with light centring ribs in the brand colour. Production lockups show the arch alone. 16px: a bold ∩ with colour inside, clear [M]. Risk: reads as an "n" or a doorway; feels like heritage branding.

**B. Blue chalk line.** The logo is the wordmark sitting on a snapped chalk line, because builders snap blue when the mark must come off and red when it must stay, the same rule pomitka follows. A dead-straight powder-blue line with its snap burst. 16px: an underline, and the burst disappears [M]. Risk: a weak icon. Royal blue is crowded (accessiBe #0047D8, UserWay #0048FF [M Firecrawl branding]), so use chalky blue.

**C. Tacked, not sewn.** The logo is a p held by a tacking thread with a loose tail, because pomitka holds the work while you build and is pulled out before it ships. The tail hangs free: "pull here". 16px: only the tail survives [M]. Risk: the stitches read as dashes or dots, and it can feel crafty. Draw the tail, not the stitches.

**D. Ink only when certain.** The logo is a pencil construction drawing with one inked stroke, because pomitka inks only what it measured and leaves the rest to a person. At 16px only the ink survives, which is the message. Risk: the ink must still read as p (mine read as "r" [M]), and "sketchy" can look unfinished.

**E. Plumb line in the descender.** The p's descender, the only one in "pomitka", becomes a plumb line with a pointed bob, because a plumb line doesn't guess and neither does a certain finding. Risk: high. The bob collapsed into a dot or a download arrow [M]; it only works if the bob stays a long spindle.

**F. Under the rug.** The wordmark sits on a heavy floor rule with one hump, because pomitka notices a problem hidden instead of fixed. It says what no competitor says. No icon. Risk: it can read as a joke.

**G. The missing piece.** A proofreader's caret ‸ (a real terminal character) is set into the wordmark, because most findings are something missing. 16px: a bare chevron. Risk: generic, and close to the proof-desk territory.

## 5. Avoid: what's taken

- Marks: dot rings (Deque), corner brackets (react-scan), beacons (Lighthouse), heart and magnifier (Insights), the access figure (Sa11y, UserWay), V-checks (accessiBe), glyphs in circles (WAVE, Polypane). [M]
- Claims: "zero false positives" (axe), "as/while you build" (Polypane), "will not appear on your published site" (Astro toolbar), "not an overlay" (Sa11y). [S] Still open: "removed before it ships" as an image, two tiers, "hiding isn't fixing".
- Colour: royal blue (overlays, Insights, WAVE) and purple (Stark #7C6CE8, react-scan #7A68E7, Sa11y #8446C2). [M]
- pomitka's current extension icon, a white p on a black rounded tile [M], is the rejected default.

Couldn't reach: Astro's full mark (it rendered clipped) and the WAWAK basting photo. Prettier and Knip designer credits are unverified.
