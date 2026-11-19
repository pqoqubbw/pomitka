# Landing research, round 1 (2026-11-19)

James on the first landing draft: "the landing page already feels pretty vibe coded or standard, we need something innovative, expecially the hero", and "do /research and firecrawl inpso pages also cehck https://www.a1.gallery/".

Five agents each covered one axis. Firecrawl wasn't installed, so every site was opened in Playwright at 1440×900 and looked at one screen at a time. The screenshots stayed in the session scratchpad and aren't committed.

| File | Axis |
| --- | --- |
| `competitors.md` | Accessibility tools and how their heroes sell |
| `a1-gallery.md` | a1.gallery: the strongest heroes and the principles behind them |
| `dev-sites.md` | Dev-tool sites that break the template, the default hero broken down part by part, and pomitka's own CLI run on each site |
| `product-demo.md` | Sites that demo the product on their own page: when the value lands, reduced motion, and keyboard use |
| `craft.md` | Annotation as layout, terminal heroes, motion rules, and large-type heroes |
| `hero-brief.md` | The brief the four hero concepts were drawn from |

## What it settled

1. **The page is the product's medium.** pomitka's medium is a web page under audit, so the marks go on this page's own elements, not on a picture of another app (terminal.shop, htmx, Nova, Ghostty).
2. **Arrive clean, break on click.** A page that arrives already broken fails its own checker for every first visitor. Marks that appear on scroll or hover leave out touch and keyboard users. Sa11y and Editoria11y both show a count on the trigger before the click.
3. **Show a zero before the click.** No accessibility tool reviewed shows its own page passing; Sa11y's own page shows 25 warnings.
4. **One artefact per screen; the chip is the ornament.** Labels carrying values work as decoration (Geist's metric hairlines, Oxide's "FIG. 1", Ink & Switch's red arcs).
5. **Spectacle fails the checker.** Plain-text sites measured 0–4 certain issues and under 220 KB. Spectacle sites measured 15–291 issues and 2–15 MB.
6. **Motion is one event that stops.** Rings fade in by opacity only, each about 120 ms, staggered 40–60 ms, under 600 ms in total. Reduced motion shows the final state.

## The four hero concepts (Paper, page Landing, rows H1–H4)

Each concept is drawn twice: the page at rest, and after "Break this page".

|  | One phrase | Strongest | Weakest |
| --- | --- | --- | --- |
| H1 | The headline is the test subject. "This page passes its own checker." | The break disproves the headline's own words. | Two of the three margin notes sit far from their marks in the nav. |
| H2 | The result is the headline: `no certain issues` → `3 certain issues`. | The string, the badge and the rings agree. | At rest it reads as a status, not a pitch. |
| H3 | The terminal is the page, on dark. | Every `✗` line names an element ringed on the same page. | The headline "hiding does not count as a fix." is cryptic to a first visitor; the wordmark has no dark version yet. |
| H4 | The honest limit is the pitch: 31 of 55 criteria as cells. | True coverage data, drawn with the product's own rings. | At rest it is a chart, not a demo. The review ring's `#9A9A9A` measures 2.81:1, below the 3:1 graphics minimum. |
