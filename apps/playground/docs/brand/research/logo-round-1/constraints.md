# Axis: where the mark lives (technical and perceptual constraints)

Tags: [S] sourced with URL · [M] measured/checked by me this run · [I] inferred. "S, not re-fetched" = well-known spec text cited by URL but not fetched this run.

Working files from this run (same folder):

- `radix/index.js` — @radix-ui/colors 3.0.0 from unpkg, used to verify the product's scale values.
- `wordmark-test/` — renders of a heavy, overlapping proxy wordmark at 200→32px wide (x4 nearest-neighbour zooms + `contact_sheet_1x.png`).

---

## 1. Chrome extension icon

### What the docs say

- Manifest sizes and uses [S https://developer.chrome.com/docs/extensions/develop/ui/configure-icons]:
  - 16: "Favicon on the extension's pages and context menu icon."
  - 32: "Windows computers often require this size."
  - 48: "Displays on the extension management page."
  - 128: "Displays on installation and in the Chrome Web Store."
  - "SVG files are not supported for any icons declared in the manifest." PNG preferred. "All icons should be square or they may be distorted."
- Toolbar icon: "Icons must be 16 device-independent pixels (DIPs) wide and tall." Manifest example lists 16, 24, 32 [S https://developer.chrome.com/docs/extensions/reference/api/action]. So on a 2x screen the toolbar draws the 32px asset; on a 1.5x screen the 24px one [I from the listed sizes].
- Store 128 [S https://developer.chrome.com/docs/webstore/images]:
  - "The actual icon size should be 96x96 (for square icons)"; "an additional 16 pixels per side should be transparent padding".
  - "A circular icon should have a diameter of approximately 112 pixels, or 85% to 90% of the image width."
  - "The image should work well on both light and dark backgrounds." "If your icon is mostly dark, consider adding a subtle white outer glow".
  - "Don't put an edge around the 128x128 image"; "Avoid large drop shadows"; "extension icons should be front-facing."
  - If the PNG has no alpha it is "placed in a frame with rounded corners (12-pixel corner radius)".
- Badge [S action API]: "a bit of text layered over the icon"; "we recommend that badge text use four or fewer characters"; "The badge is displayed on top of the icon." setBadgeBackgroundColor / setBadgeTextColor exist; if no text colour is given, one is chosen automatically to contrast.

### Where the badge lands (from Chromium source)

[S https://chromium.googlesource.com/chromium/src/+/HEAD/chrome/browser/ui/extensions/icon_with_badge_image_source.cc]

- `kDefaultIconAreaSize(28, 28)`; the 16-DIP icon is drawn centred in it.
- `badge_height = 14`, `kPadding = 2`, `kMaxTextWidth = 23`, `kCenterAlignThreshold = 20`.
- `badge_offset_y = icon_area.height() - badge_height` → always bottom-aligned.
- `badge_offset_x` = right-aligned, but centred once `badge_width >= 20`.
- A cutout 1px larger than the badge (corner radius 3) is cleared out of the icon with `SkBlendMode::kClear`.

[M] arithmetic from those constants: the icon occupies rows 6–22 of the 28 area; the badge occupies rows 14–28, plus the 1px cutout from row 13. So **the badge and its cutout erase the bottom 9 of the icon's 16 rows (rows 7–15 of the icon)**, i.e. a bit more than the bottom half. [I] Horizontally: a 1–2 digit badge (narrower than 20 DIP) sits right-aligned and eats roughly the bottom-right quadrant; 3–4 characters ("123", "999+") reach the 20-DIP threshold, centre, and eat the whole bottom half. Exact badge widths depend on the platform badge font, not verified.

**Consequence for the mark [I]:** at 16 DIP with a count, only the top ~7 rows and the bottom-left corner survive. The identifying feature must live in the top half (ideally top-left). A mark whose identity is a bottom-right detail (a tail, a dot, a corner flag) is hidden whenever pomitka has findings, which is most of the time.

pomitka's badge is red (count of failures) [I from brief: "A red count chip"; the brief only says "The toolbar icon carries a count badge"]. So the icon must not be red either, or the badge merges into it.

### Light/dark toolbar

- Chrome draws the extension's PNG as-is on whatever toolbar colour the theme gives (light, dark, or a custom theme) [I; docs only say "should work well on both light and dark backgrounds", and the old MV2 page says "your icon should look nice on a variety of background colors" (S https://developer.chrome.com/docs/extensions/mv2/user-interface, via search summary)].
- A pure-black heavy mark vanishes on dark toolbars; a pure-white one vanishes on light. Either a mid-tone brand colour that clears 3:1 on both, a tile, or a 1px contrasting keyline [I]. Microsoft's icon guidance: "Make sure at least half of your icon passes a 3.0:1 contrast ratio on light and dark theme." [S https://learn.microsoft.com/en-us/windows/apps/design/style/iconography/app-icon-design]
- `chrome.action.setIcon({imageData})` can swap the icon at runtime [S action API], e.g. for checking/idle states. Detecting the toolbar theme from an MV3 service worker isn't direct (no matchMedia in workers) [I, not verified].

---

## 2. Favicon and small-size drawing

### Current minimal set

Evil Martians, "How to Favicon in Six Files…" (published 2026-01-21 per the page) [S https://evilmartians.com/chronicles/how-to-favicon-in-six-files-that-fit-most-needs]:

```html
<link rel="icon" href="/favicon.ico" sizes="32x32" />
<link rel="icon" href="/icon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" /><!-- 180×180 -->
<link rel="manifest" href="/manifest.webmanifest" />
```

- `icon.svg` can hold `<style>@media (prefers-color-scheme: dark){…}</style>` to switch light/dark.
- apple-touch-icon 180×180: "place 20px padding around the icon and add some background color."
- Manifest: icon-192, icon-512, icon-mask (512, `"purpose": "maskable"`). "The safe zone is a central circle of 409×409." (= 80% of 512 [M]).
- Safari and `prefers-color-scheme` inside SVG favicons: secondary sources disagree (some say unsupported) [S, search summary; not verified]. Keep a PNG/ICO fallback that works on both themes.
- [I] The SVG favicon's dark-mode switch follows the OS theme, not the browser tab strip colour, so the favicon still has to survive a mismatch (light OS, dark Chrome theme). Design the favicon for both regardless of the media query.

### Drawing for 16px

- Type designers' size-specific adjustments: "Characters intended for use in small sizes typically show an increased width and x-height, reduced stroke contrast and looser spacing." — Tim Ahrens & Shoko Mugikura [S https://justanotherfoundry.com/size-specific-adjustments-to-type-designs]. Small cuts also use more open counters and ink traps so joints don't clog [S via search summaries of https://typenetwork.com/articles/inside-the-fonts-optical-sizes and https://creativepro.com/?p=103342; not read in full].
- Material Symbols: "Optical sizes range from 20dp to 48dp." "For the image to look the same at different sizes, the stroke weight (thickness) changes as the icon size scales." Grade: "To reduce glare for a light symbol on a dark background, use a low grade." [S https://developers.google.com/fonts/docs/material_symbols]
- Joe Harrison, Responsive Logos: logos lose layers as they shrink (Disney: castle, then "Walt", then the wordmark, leaving the D) [S https://www.marketingmag.com.au/news/intricacies-of-responsive-design-the-scalable-logo-study/]. His responsive-icons piece argues one drawing loses legibility at very small sizes and each size should be tuned [S https://uxmag.com/articles/responsive-icons-and-logos-for-the-responsive-web].
- Microsoft: "A visually balanced silhouette allows good icon scalability and also avoids extremes of thick and thin shapes." "Use as few shapes with as few corners as possible". [S MS app-icon-design, above]
- Lucide: 24 grid, 2px stroke, 2px spacing between elements, "Don't place geometry off the pixel grid without a visual reason", off-grid elements "may become blurry on low-density displays." [S https://lucide.dev/contribute/icons/specification via search summary]

### Pixel snapping [I, standard rasterisation behaviour]

- A 1px stroke is crisp at 1x only when centred on a half-pixel; a 2px stroke when centred on a whole pixel.
- **The product's 1.5px stroke cannot be crisp at 1x** (it always covers one full and one half pixel, giving a grey fringe). It is crisp at 2x (3 device px). The 16px PNG for 1x therefore needs its own hand-drawn master with 1px or 2px strokes, not a scaled 1.5px vector.
- Gaps between shapes need ≥1 device px at 1x, ≥2px to survive anti-aliasing reliably. Counters < ~2px fill in.

Plan: draw three masters, not one: 16 (1x, hinted), 32/48 (medium), 128+/SVG (full). [I, follows from Harrison and Ahrens]

---

## Heavy overlapping wordmark below ~100px (lead's question)

Baseline (per lead): custom heavy geometric wordmark "Pomitka", capital P, black, very bold, overlapping letters, big round i dot. I don't have the file, so I tested a proxy: Arial Black, "Pomitka", tracking 0 / −10% / −15% em so letters overlap, rendered large then Lanczos-downsampled to width (approximates browser downscaling at 1x DPR) [M]. Files in `wordmark-test/`.

Results for the −10% em (overlapping) proxy, aspect ≈ 5.2:1 [M]:

| width | height | "o" counter height | counter-centre lightness | read |
| --- | --- | --- | --- | --- |
| 200 | 38 | 10.8 px | 255/255 | open |
| 120 | 23 | 6.5 px | 248 | open |
| 100 | 19 | 5.4 px | 215 | open, joins start to fuse |
| 80 | 15 | 4.3 px | 156 | greying |
| 64 | 12 | 3.5 px | 114 | greying, "mi" and "ka" fuse |
| 48 | 9 | 2.6 px | 72 | closed |
| 32 | 6 | 1.7 px | 28 | closed, a blob |

Visual check of the x4 zooms [M]: at 100px wide the word reads but the overlaps already form solid black bridges; at 64px the P bowl, o and a counters are grey dots and "mit" reads as one shape. The i dot stays visible longest because it sits apart from the stem.

What this means [I]:

- Overlaps are the first thing to go: where two heavy letters overlap there is no white between them, so at small sizes the overlap reads as a single fused glyph. Counters go next, at roughly 4px tall (≈80px wide for this aspect).
- **Minimum use for the full wordmark ≈ 100–120px wide on screen at 1x (cap height ≈ 14px or more).** Below that a separate mark takes over. A 2x screen moves the limit to about half in CSS px, but the 1x case is the one to design for (Windows laptops, external monitors).
- Brand guidelines in the wild set digital wordmark minimums between ~48 and 120px wide (Dartmouth 100px, Berkeley 120px, Xello wordmark 48px / symbol 16px, UK gov crown 16px / wordmark 50px) [S via search summary: https://communications.dartmouth.edu/node/69211, https://identity.berkeley.edu/visual-identity/campaign-logos/, https://xello.world/en/brand-center/, https://brand.design-system.service.gov.uk/logo-system/logo-elements]. A heavy overlapping word sits at the top of that range because it has less white to lose.
- Fixes if it must go smaller: a small-size cut with no overlaps, looser tracking, opened counters, ink traps at the joins, slightly lighter weight (per Ahrens/Mugikura above).
- Dark mode: white heavy letters on a dark ground look heavier (light spreads; cf. Material's "low grade" advice), so the reversed wordmark wants a slightly lighter or more open cut [I with S support from Material Symbols GRAD].
- None of the toolbar, favicon or bar placements can carry the wordmark at all (16–32px). The mark must stand alone there. The big round i dot is the obvious seed for a stand-alone mark [I], but check it against the badge: a dot at the top survives the badge, a dot at the bottom-right does not.

---

## 3. GitHub, npm, terminal

### Avatars

- GitHub Primer: "Circle Avatars represent individual people." "Square Avatars represent non-human entities, such as bots, AI agents, teams, or organizations." Sizes start at 16px and go to 64px in the UI scale. [S https://primer.style/components/avatar]
- So: a pomitka GitHub **org** shows square (rounded); a personal account (e.g. the maker's) is cut to a circle [S Primer]. A Go issue documents a square bot avatar being clipped when GitHub moved to circles [S https://golang.org/issue/39921, search summary].
- Design rule [I]: keep artwork inside the inscribed circle (the maskable 80% safe circle is a good reference) so the same file works in both crops. The avatar is shown at 16–20px in lists, so the 16px master applies here too.
- npm: an old npm/www issue says profile pictures come only from Gravatar [S https://github.com/npm/www/issues/12]. I couldn't verify the current npm avatar shape or source. Treat as square, shown small [I].

### Terminal

- NO_COLOR: CLIs that add ANSI colour by default "should check for a `NO_COLOR` environment variable" and not add colour when it is set [S https://no-color.org/].
- GitHub Copilot CLI's ASCII banner (2026-01-28) [S https://github.blog/engineering/from-pixels-to-characters-the-engineering-behind-github-copilot-clis-animated-ascii-banner/]:
  - "ANSI color consistency simply doesn't exist" — terminals remap colours by theme; they mapped "semantic roles" to ANSI slots instead of fixed brand colours.
  - "Color-based meaning must degrade safely".
  - "Animations must be opt-in, not automatic."; in screen-reader mode "the banner is automatically skipped".
  - The block-letter logo "functions as a graphical object" (treated as non-text content for contrast).
  - Banner was 11×78 cells, lines truncated at 80.
- Vercel CLI: `LOGO = "▲"` (▲), used as the gutter character on deploy output [M, grep of local install `/usr/local/lib/node_modules/vercel/dist`, Vercel CLI 54.13.0]. Proof a one-character glyph can carry a brand in the terminal.
- East Asian width [M, Python unicodedata]: ▲ ● ◆ ■ ○ ◎ □ ◯ ⊙ • · are **Ambiguous (A)** width: they render double-width in CJK-locale terminals and can break alignment. Neutral (N) alternatives: ◉ ▢ ⬤ ◒ ◓ ⦿ ∘ ⌾ ⊚ ✓. Font coverage of the N glyphs in Menlo/Consolas/Cascadia/SF Mono not verified; ⬤ and ⦿ are often missing [I].
- Rules [I]:
  - The terminal form of the mark is one or two characters, used as a prefix/gutter (like ▲), plus the word "pomitka" in bold default foreground.
  - Brand colour via truecolor only when `COLORTERM=truecolor`, else no colour; never use ANSI red for the brand (red = failure in `verify` output).
  - No ASCII-art banner on `check`/`verify` (agents read this output; banners waste tokens and screen-reader time); maybe on `init` only, skipped when not a TTY.

---

## 4. Inside the product bar (gear → logo)

Product facts [S brief]: bar 36px high; red count chip 18px high; 16px gear; icons on a 16 grid with 1.5px rounded stroke; rings 1px. "nothing to fix: no chip, gear only … later the gear becomes the logo". Grey chip = review-only. Rings appear with no animation. Hovering a problem makes rings pulse. Edges: "an alpha ring first, then a layered shadow". Counts cap at 999+. Tab moves chip → gear.

Requirements [I unless tagged]:

- **Weight:** the mark must sit with 1.5px-stroke icons at 16px (stroke ≈ 9.4% of the box [M]). A filled heavy mark next to a 1.5px gear-family would look like a different system; either draw the bar mark as a 1.5px line drawing, or as a solid shape whose optical weight equals a 1.5px outline icon (roughly: fill area ≈ the ink area of a 16px outline icon).
- **It is a button:** today the gear opens settings. A logo in that slot still needs an accessible name ("pomitka settings"), a visible focus indicator, and a target ≥24×24 CSS px (WCAG 2.5.8) [S, not re-fetched: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html]. The 36px bar allows this.
- **Non-text contrast:** as a UI control it needs 3:1 against the bar surface (WCAG 1.4.11) [S, not re-fetched: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html]. Logotypes are exempt from 1.4.3 text contrast [S, not re-fetched: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html], but this one is a control, so no exemption.
- **States** the mark must survive without changing its own colour:
  - idle / nothing to fix: mark alone.
  - checking (first full check, "Checking the page, 1,204 elements so far"): optional motion, see §6.
  - N to fix: red 18px chip beside the mark. The mark must not turn red and must not be close in hue to it.
  - review only: grey chip beside the mark. The mark must not be grey-on-grey.
  - The mark should not encode pass/fail itself (no green tick, no red cross). State lives in the chip; identity lives in the mark. Otherwise it competes with "red means only a measured failure".
- **Hue/settings gear meaning:** if the mark replaces the gear, settings lose their icon. Keep a gear inside the panel or on hover; don't try to make the mark look like a gear [I].

### Windows forced colours

- MDN [S https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors]: in forced colours, `color`, `background-color`, `border-color`, `outline-color`, "SVG fill attribute", "SVG stroke attribute" and others are forced to system colours; "`box-shadow` is forced to 'none'"; non-url `background-image` is forced to none; normal text becomes `CanvasText`, buttons `ButtonText`. `forced-color-adjust: none` opts out. "web authors should **not** be using the `forced-colors` media feature to create a separate design".
- Chrome icon guide: masked icons drawn with `currentColor` keep following the forced text colour; background-colour-based icons disappear [S https://developer.chrome.com/docs/modern-web-guidance/guides/ui-atoms/icons].
- Chromium changed `currentColor` handling in forced colours and some SVG icons broke; WWU's guide styles SVGs with system colours by purpose (e.g. `LinkText`, `ButtonText`) inside `@media (forced-colors: active)` [S https://marcom.wwu.edu/accessibility/guide/support-forced-colors; https://lists.w3.org/Archives/Public/public-css-archive/2021Jun/0354.html].
- Harvard HUIT (May 2026): contrast themes can make a dark transparent image disappear; suggested fix is a `CanvasText`-coloured background on the img itself [S via search summary; page returned 403 to me: https://accessibility.huit.harvard.edu/news/2026/05/deep-dive-contrast-themes]. Wagtail proposed `forced-color-adjust: none` for a logo invisible in a dark contrast theme [S https://www.github.com/wagtail/wagtail.org/issues/463].
- Microsoft: high-contrast icons "are black and white and should be a direct representation of your app icon… created from the color version using a solid fill and line." [S MS app-icon-design]

How brands handle it, distilled [I]:

1. Inline SVG with `fill="currentColor"` (or explicit `ButtonText` in the forced-colors query) so the mark becomes one system colour. This is the default and what MDN wants.
2. Keep brand colours with `forced-color-adjust: none` only for a full-colour logo where the colours are the identity, and then guarantee its own backplate. Not appropriate for a control in the bar.
3. Raster logos: give them a `Canvas`/`CanvasText` backplate or swap to SVG.

Consequences for the mark [I]:

- It becomes **one colour**. Any two-tone idea (brand colour + grey, or a tinted tile with a white glyph) collapses. Identity must come from silhouette and holes.
- **Knockouts must be real holes, not white fills.** A white shape painted over a coloured tile turns into CanvasText-on-CanvasText and vanishes.
- The bar's alpha ring + shadow disappear (box-shadow none), so the bar needs a 1px border in forced colours; the mark must still read without its surface.
- Thin 1px internal details may be fine (system colours are high contrast) but the 1.5px stroke must stay ≥1 device px.

---

## 5. Brand colour next to failure red and review grey

### Reserved colours in the product [S brief]

- red "certain" (Radix red, display-p3) — failure chip, ring, − diff line, toolbar badge.
- grey "neutral" (Radix gray) — review chip and ring.
- orange — the "Unsure" badge on review cards.
- green — "nothing to fix: seven green dots", + diff line. So the brand colour must stay off four hues, not one.

### Verified values [M, @radix-ui/colors 3.0.0 from unpkg]

- red9 `#e5484d` / `color(display-p3 0.83 0.329 0.324)`; red11 light `#ce2c31`, dark `#ff9592`.
- gray9 light `#8d8d8d`, dark `#6e6e6e`.
- orange9 `#f76b15`; green9 `#30a46c`; amber9 `#ffc53d`.

### Measurement [M]

Script: OKLCH from sRGB step-9 hex; WCAG contrast vs `#ffffff` and `#191919`; colour-vision simulation with Machado et al. 2009 matrices at severity 1.0 (linear RGB), then OKLab distance (ΔEok) to red9 / gray9. ΔEok ≈ 0.02 is roughly a just-noticeable difference [I, rule of thumb]; I treat < 0.06 as "confusable at 16px" and > 0.20 as "safe" [I].

| Radix 9 | OKLCH h | C | CR white | CR #191919 | ΔE vs red (normal) | deut vs red | prot vs red | deut vs gray |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| crimson | 1 | .213 | 3.85 | 4.57 | .079 | .068 | .085 | .110 |
| ruby | 13 | .195 | 3.89 | 4.52 | .034 | .030 | .038 | .120 |
| red | 23 | .193 | 3.91 | 4.49 | 0 | 0 | 0 | .137 |
| tomato | 33 | .194 | 3.87 | 4.55 | .035 | .029 | .041 | .159 |
| orange | 45 | .191 | 2.97 | 5.92 | .098 | .086 | .109 | .223 |
| brown | 61 | .078 | 3.53 | 4.98 | .140 | **.019** | .080 | .124 |
| gold | 78 | .049 | 3.65 | 4.81 | .170 | **.045** | .081 | .099 |
| amber | 84 | .157 | 1.58 | 11.14 | .291 | .234 | .314 | .363 |
| lime | 126 | .175 | 1.35 | 13.04 | .390 | .257 | .390 | .380 |
| grass | 147 | .147 | 3.03 | 5.80 | .303 | **.024** | .161 | .135 |
| green | 158 | .133 | 3.16 | 5.57 | .302 | **.049** | .149 | .111 |
| jade | 171 | .115 | 3.15 | 5.58 | .297 | .080 | .151 | .103 |
| teal | 182 | .114 | 3.07 | 5.72 | .303 | .103 | .164 | **.012** (vs gray9 light) |
| cyan | 222 | .122 | 3.00 | 5.85 | .313 | .180 | .207 | .090 |
| blue | 252 | .193 | 3.26 | 5.39 | .353 | .286 | .264 | .200 |
| indigo | 267 | .191 | 5.21 | 3.38 | .336 | .303 | .236 | .225 |
| iris | 278 | .184 | 5.37 | 3.28 | .311 | .297 | .230 | .221 |
| violet | 288 | .179 | 5.39 | 3.26 | .287 | .287 | .223 | .213 |
| purple | 306 | .183 | 5.18 | 3.40 | .245 | .254 | .212 | .147 |
| plum | 322 | .188 | 4.75 | 3.70 | .199 | .207 | .187 | .112 |
| pink | 346 | .208 | 4.12 | 4.26 | .128 | .125 | .136 | .090 |

(Last column for teal–violet is vs light gray9 `#8d8d8d` from the second run; the first-run column used dark gray9 and gave similar ordering.)

Step 11 checks [M]: blue11 `#0d74ce` 4.77:1 on white / blueDark11 `#70b8ff` 8.36:1 on #191919; indigo11 `#3a5bc7` 6.00 / `#9eb1ff` 8.53; iris11 `#5753c6` 6.07 / `#b1a9ff` 8.36; violet11 `#6550b9` 6.17 / `#baa7ff` 8.42. Red9 itself: 3.91:1 on white, 4.49:1 on #191919; gray9 3.32:1 on white.

### Hue ranges to avoid (OKLCH hue) and why

1. **h ≈ 350–60° (crimson → red → tomato → orange).** Within ΔEok 0.03–0.10 of the failure red in normal vision [M]. Orange is also the "Unsure" badge. Off limits.
2. **h ≈ 60–90° at low chroma (brown, gold, bronze).** Under deuteranopia they collapse onto red (ΔE 0.02–0.06) [M]. Red/brown confusion is a documented dichromat confusion [S via search summary: https://www.studiomatrx.org/students/colour-theory-and-application/colour-blindness-and-inclusive-colour]; the EC data-viz guide warns palettes with "red, orange, brown and green colours are inaccessible to a significant part of your audience" [S https://data.europa.eu/apps/data-visualisation-guide/accessible-colour-palettes].
3. **h ≈ 140–175° (grass, green, jade).** The classic red–green confusion: deut ΔE 0.02–0.08 [M]. Also green already means "nothing to fix" and the + line.
4. **h ≈ 175–225° mid-lightness (teal, cyan).** Not red-confusable, but teal9 under deuteranopia is ΔE 0.012 from the review grey [M] — it would read as a review mark.
5. **h ≈ 320–350° (plum, pink).** Close to red in normal vision (pink ΔE 0.13) and close to grey under deuteranopia (0.09–0.11) [M].
6. **Any chroma below ≈ 0.08** reads as the review grey. Near-black/near-white neutrals are fine as the _mark_ colour (ink) but cannot be the brand _accent_ [I].

**Safe band: h ≈ 250–290 (blue → indigo → iris → violet), C ≥ 0.15.** ΔE vs red ≥ 0.29 normal, 0.28–0.30 deuteranopia, 0.22–0.26 protanopia; ≥ 0.20 from grey [M]. Caveat: blue-violet is the axis tritanopes confuse (and protanopes confuse blue with violet [S studiomatrx summary]), which matters only if the brand had to be told apart from another blue; it doesn't [I]. Yellow/lime (h 85–130) are also far from red and grey under all simulations [M] but fail contrast on white (1.3–1.6:1), so they only work as a large fill behind a dark mark [I].

### Contrast rule

- Indigo/iris/violet step 9 pass on white (5.2–5.4:1) but fail on #191919 (3.3:1) [M] → dark mode needs a lighter step (dark step 11 ≈ 8.4:1). Blue9 is the reverse (3.26 on white, 5.39 dark). No single step-9 value clears 4.5:1 on both; one value clearing 3:1 on both is possible (e.g. blue9 3.26 / 5.39) [M].
- For the 16px icon, aim ≥3:1 on white and on #191919 for the main shape (MS: at least half the icon ≥3:1 on light and dark) [S MS].
- Display-p3: define the brand in OKLCH or p3 with an sRGB fallback; out-of-sRGB chroma is invisible on sRGB screens and in PNGs, which are sRGB unless tagged [I]. Toolbar/favicon PNGs should be authored in sRGB.

---

## 6. Motion

- WCAG 2.2.2: moving content that "starts automatically", lasts "more than five seconds" and "is presented in parallel with other content" needs a way to pause, stop or hide it. Note 4: a preload animation can count as essential "if interaction cannot occur during that phase for all users and if not indicating progress could confuse users" [S https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html].
  - [I] pomitka's page stays interactive during a check, so the "essential" exception does **not** cover a looping logo; a checking animation must end within 5 s or stop itself, with the text count carrying progress.
- prefers-reduced-motion: users ask for an interface that "removes, reduces, or replaces motion-based animations"; MDN's example swaps a scaling pulse for an opacity "dissolve" as "a more muted animation that is not a vestibular motion trigger" [S https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion].
- Copilot CLI: "Animations must be opt-in, not automatic." [S GitHub blog above]
- Product precedent: "Rings appear with no animation"; rings pulse only on hover of a problem [S brief].

When the logo should animate [I]:

- Only during the first full check (and `npx pomitka check` if a TTY spinner is used). Not on every incremental re-check: pomitka re-checks on every click, keystroke and scroll, so a re-check animation would flicker constantly.
- Never at idle, never as a "nothing to fix" celebration loop.
- Movement inside the 16px box only (rotate/sweep/fill), no scale-up beyond the box, ≤5 s, then hold still.
- Reduced motion: no movement; either a static "checking" variant (e.g. partial fill) or opacity change only; the text "Checking the page, N elements so far" carries the state.
- Forced colours: motion is unaffected, but colour-based progress (fill in brand colour vs grey track) collapses to one colour; progress must be shape-based [I].
- Chrome toolbar: animating via repeated `setIcon` is possible but costly and distracting; use a static "checking" frame or none [I].

---

## Spec every concept must pass (testable)

1. 16px 1x PNG, hand-hinted, identifiable in a squint test next to 5 other extension icons, on white and on #202124-ish dark toolbar.
2. Identity survives with the bottom 9 rows erased (badge 14 + cutout): mask rows 7–15 and it still reads.
3. No red, orange, brown/gold or green as identity hue; brand accent OKLCH h 250–290, C ≥ 0.15 (or justify another with ΔEok ≥ 0.20 vs red9 and gray9 under deut/prot simulation).
4. Main shape ≥3:1 against #ffffff and #191919 (separate light/dark values allowed).
5. One-colour version (CanvasText only) still reads; knockouts are true holes; no meaning in tone or tint.
6. Fits inside the inscribed circle (GitHub person crop) and inside the 409/512 maskable circle; 96/128 artwork for the Web Store.
7. At 16px in the bar it matches 1.5px-stroke icon weight and sits in a 16 box with the 18px red chip beside it without looking like a second chip.
8. Works as a button: has a name, a focus ring, a ≥24×24 target.
9. Encodes no pass/fail state; chips carry state.
10. Wordmark is never used below ~100–120px wide (≈14px cap height) at 1x; a small-size cut without overlaps exists if needed.
11. Terminal form: one Neutral-width glyph (or plain ASCII fallback) + bold "pomitka"; no colour when NO_COLOR is set; brand never in ANSI red.
12. Motion: only on first full check, ≤5 s, stops itself; reduced-motion variant has no movement; state also given as text.
13. SVG favicon with light/dark media query plus a 32px ICO/PNG that works on both themes without it.
14. Not a person-in-circle, not a universal-access figure, not a shield/badge "compliant" seal.

## Couldn't verify

- Exact badge pixel width per digit count (depends on platform badge font).
- Safari support for prefers-color-scheme inside SVG favicons (sources disagree).
- npm's current avatar source/shape.
- Font coverage of Neutral-width geometric glyphs across Menlo, Consolas, Cascadia, SF Mono.
- The real baseline wordmark: tested with an Arial Black proxy only.
- Harvard HUIT article text (403); used the search summary.
