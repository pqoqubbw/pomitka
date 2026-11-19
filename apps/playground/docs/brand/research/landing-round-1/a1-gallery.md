# a1.gallery axis: pomitka hero research

Method: Firecrawl CLI not installed and no API key, so no map/scrape. Used Playwright (Chromium, 1440×900) for the map, the listings and all screenshots; screenshots taken 6 s after `load`, first viewport only. Contrast was computed in-page (colours converted through canvas, alpha flattened onto the nearest opaque background). For motion I compared two screenshots 2 s apart, once with `reducedMotion: 'reduce'` and once with `'no-preference'`. Focus styles were not checked. Cookie banners are left in the shots (I declined nothing and clicked nothing).

## 1. What a1.gallery is

- A hand-picked gallery of live websites. Its FAQ says picks are judged on "design & build quality, creativity, and usability" [S https://www.a1.gallery/]. Free submissions are reviewed in 3–4 weeks, or $49 skips the queue; Pro costs $9/mo [S same]. It also sells an MCP server and a Chrome extension [S].
- Angle [I]: polished commercial marketing sites, mostly Framer, Webflow and Next.js, rather than experimental art sites like Awwwards' fringe. Its "Latest" feed is a mix of law firms, agencies and SaaS.
- Taxonomy [M, from the homepage footer counts]:
  - **Type:** Landing 753, Agency 246, Portfolio 219, Template 90, Shop 82, One page 64, Waitlist 41, Blog 20, Directory 18.
  - **Category (top):** Design 488, AI 237, Software 235, Development 158, Marketing 109, Technology 109, Productivity 97, Business 89, Finance 84, Health 47, Data 40, Security 21. There are also about 40 smaller ones (Typography, Science, Hardware and so on).
  - **Style:** Animated 442, Minimal 381, Big type 324, Photography 289, Video 287, Typographic 272, Serif 261, Dark 208, Pattern 200, Gradients 176, 3D 105, Skeuomorphic 19.
  - **Tech:** Next.js 329, Webflow 296, Framer 290, then WordPress, Astro, Shopify and Nuxt.
  - **Colour:** White 804, Black 592, Blue 200, and others.
  - **Other sections:** Pages, Sections, OG images, Fonts, Font pairings, Collections, Boards, Templates.
- Sampled: Development (68), Security (21), Data (35), Typographic (67), Software (59). I picked 20 to visit; 15 are in the table below.

## 2. Entries

Rel. = relevance to pomitka, 1–5. Contrast figures are [M] unless noted.

| # | Name | URL | What's not standard (the one idea) | a11y [M] | Rel. |
| --- | --- | --- | --- | --- | --- |
| 1 | Detail | detail.dev | The hero is one chart: a sorted distribution of thousands of bugs drawn as a white wedge on black, with a single red bar sweeping along it. That bar is "the top 1%". Body copy is restrained at 32px. | Body 21:1. Bar moved x≈913→1048 in 2 s, **and keeps moving under reduce** (fail). | 5 |
| 2 | Interfaces | interfaces.dev | The headline is annotated like a selected design-tool layer: selection box, `294 × 58`, an x-height rule, `oklch(...)`, the font name, a `32 px` spacing tag, a "Call to action" label. The page measures itself. | Callouts are 12px at 5.04:1 (one at 3.49:1), all `aria-hidden`. Static. Good. | 5 |
| 3 | Blacksmith | blacksmith.sh | A full-bleed pixel wordmark, and the pitch is a two-line YAML diff. The `+` line types itself in with a block caret. | Static under reduce (pass). Acid yellow with dark ink reads high-contrast [I]. | 5 |
| 4 | XBOW | xbow.com | A mono display headline (60px avenueMono) as a thesis: "Every finding is a working exploit." Proof sits beside it as a real finding report. | Static. h1 20:1. Layout is the rejected "screenshot right" pattern. | 3 |
| 5 | TypeSafe AI | typesafe.ai | A 150px/120px headline that overflows the fold, with a vertical base64 string running in the left margin as texture. | h1 16.5:1. Static. | 3 |
| 6 | Vite+ | viteplus.dev | Real CLI output (`vp create`, `✓ Dependencies installed in 1.1s`) is the hero centrepiece, framed by a blue grain burst. | Grey small print 3.90:1 at 14px (fail). Motion stops under reduce. | 3 |
| 7 | Firecrawl | firecrawl.dev | A visible cell grid with bracketed mono corner labels (`[ .JSON ]`, `[ SCRAPE ]`), crosshair glyphs, and an ASCII-dither field behind the CTA. | Corner labels 1.60:1. Motion **continues under reduce**. | 3 |
| 8 | Unkey | unkey.com | ASCII art and branch labels (`main`, `dev-branch`) spill out of a grain photo, with mono "Deploy in minutes." set in black slugs. | Subhead 6.78:1. A video **plays under reduce**. | 3 |
| 9 | Tracebit | tracebit.com | The mark becomes a giant crosshair with hairlines running off-canvas. Body copy is set in mono. | Body 9.63:1. Motion stops under reduce. | 3 |
| 10 | xmcp | xmcp.dev | A blackletter-pixel h1 on a docs-style layout, then an invented dashboard. | Grey copy 3.18:1 at 14px (fail). | 2 |
| 11 | The Content Architecture | contentarchitecture.dev | A split screen: the brand name set as a spiral of mono text on the dark half. | Body 5.96:1. Stops under reduce. | 2 |
| 12 | PostHog | posthog.com | The whole site is a desktop OS, with icons, windows and a trash can. | Tab carousel **moves under reduce**. | 2 |
| 13 | Galaxy | getgalaxy.io | Cardo serif at 64px, with a second sentence in grey; data "filaments" fan out. | Grey line 5.13:1. Stops under reduce. | 2 |
| 14 | Etched | etched.com | A hardware photo on a hairline column grid; the h1 is only 16px in the DOM (the big text is something else). | Static after load. | 2 |
| 15 | Inertia.js | inertiajs.com | ASCII-dither icons scattered on saturated blue. | Subhead 3.69:1 at 20px (fail). | 1 |

Visited and judged standard (shot saved, left out of the table): Cursor, Factory, WorkOS Atlas, Evervault, Tines. All five follow the centered-claim, CTA pair, logo-row or app-screenshot template [M by viewing].

Screenshots are `a1-<name>.png` in this folder. Extras: `a1-detail-t2.png` shows the bar's movement, `a1-blacksmith-t0.png` catches the diff mid-type, `a1-interfaces-hover.png`, and `a1-gallery-home.png`.

## 3. Principles: authored, not templated [I, drawn from the table]

1. **One artefact per viewport.** Detail's chart, Blacksmith's diff, Interfaces' annotated headline: the hero is a single object, not a collage.
2. **The product's own grammar is the decoration.** Interfaces uses design-tool callouts because it is about design engineering. Blacksmith uses a diff because the product is a one-line change.
3. **Proof over claim.** XBOW shows a real finding, Vite+ real CLI output. The object makes the argument, and the headline only names it.
4. **One accent that means one thing.** Detail's lone red bar is the 1%. Nothing else on the page is red.
5. **Extreme type scale, or extreme restraint; never the middle.** Compare TypeSafe at 150px, Blacksmith's edge-to-edge wordmark, and Detail's quiet 32px.
6. **Visible precision.** Hairline grids, rules and crosshairs (Etched, Firecrawl, Tracebit) say "measured".
7. **Margins carry machine metadata in mono.** TypeSafe's base64, Firecrawl's `[ .JSON ]`, Unkey's branch tags.
8. **Motion is one causal event, not ambient.** Blacksmith types one line, then stops. The best sites also stop under reduced motion; Detail, Firecrawl, PostHog and Unkey don't.
9. **The headline is a thesis sentence.** "Every finding is a working exploit." is short and falsifiable.
10. **Decoration is `aria-hidden`; the real text stays real.** Interfaces does this.

## 4. Three hero ideas for pomitka (real components only)

**A. "The headline is the test subject"** (from Interfaces and Detail)

- A heavy Inter headline, clean, with zero marks. A clean page is the default claim.
- "Break this page" degrades the headline itself, for example its ink drops to 2.08:1. pomitka rings it, a red chip reads `2.08:1`, and the CLI line appears in Paper Mono beneath.
- Restore removes the ring. Under reduced motion the swap is instant, and red appears only while something really fails.

**B. "One line of output"** (from Blacksmith)

- The hero object is a single real line: `✗ contrast  contrast 2.08:1, needs 4.5:1  Button in Header`, set very large in Paper Mono.
- Below it, `npx pomitka verify` resolves the line, and "hiding does not count as a fix." is the thesis.
- The wordmark's cobalt caret is the only cursor. It types once, then holds still; under reduced motion it holds still from the start.

**C. "55 ticks"** (from Detail's single chart)

- 55 hairline columns, one per WCAG 2.2 A/AA criterion. 31 are solid ink (covered); 24 are drawn as plain outlines, labelled "not automated".
- They must not be dashed, because dashed means "review" in the product. No red either: nothing has failed.
- A single click on Break throws the real red rings onto the page around the chart. The chart's honesty is the brag.

## 5. Must avoid

- An app screenshot or window to the right of or below the claim (Cursor, Factory, XBOW, Atlas, Evervault). That is the rejected dev-tool default.
- Invented product UI: dashboards, cards, metric panels (as on xmcp and Evervault).
- Logo marquees, announcement bars, and gradient bursts as filler.
- Ambient loops that ignore `prefers-reduced-motion` (Detail, Firecrawl, PostHog, Unkey).
- Grey secondary copy under 4.5:1. Inertia (3.69 at 20px), xmcp (3.18 at 14px) and Vite+ (3.90 at 14px) all fail, and pomitka's own checker would flag them.
- An orange-red brand accent (Firecrawl). It would read as a failure mark.
- Using the dashed review ring or a red chip as decoration.
- Full-bleed type that overflows the fold behind a banner (TypeSafe). It hides the thesis.

## Not reached / limits

- Firecrawl map/scrape: no CLI and no key.
- Contrast was checked only on the elements named above. Headline figures from my first pass, for colours in lab or P3, were re-measured with the canvas method.
- I didn't check focus states or keyboard paths, didn't scroll past the first viewport, and didn't look at mobile.
