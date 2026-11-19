# Competitors, the 5-second test, and the case against a clever hero

Axis: competitor landing pages, what developers need in 5 seconds, when innovation hurts, and whether a11y tools pass their own checks.

Tags: [S] sourced (URL), [M] measured or observed by me (method given), [I] inferred.

## Method

- Screenshots: Playwright, 1440×900, DPR 1, after networkidle + 4 s, one viewport. Files: `comp-<name>.png` in this folder. Script: `comp-script/shoot.mjs`; fold text, CTAs and code-above-fold in `comp-script/batch1.jsonl`.
- Self-check: I ran pomitka's own CLI on the competitors (`packages/pomitka/dist/cli.js check <10 urls> --json`, level AA, light scheme). Raw output is in `comp-script/pomitka-competitors.json`. Only "certain" findings count below. "Review" findings were not triaged.
- Firecrawl CLI isn't installed (`firecrawl not found`), so I used WebSearch, WebFetch and the HN Algolia API instead.

## 1. Competitor heroes

| Tool | Hero claim (paraphrased) | Proof above fold | Visual | Primary CTA | Tone |
| --- | --- | --- | --- | --- | --- |
| Axe DevTools (deque.com/axe/devtools) | "The ultimate" a11y testing solution; reduce cost and risk | Gartner MQ banner | Illustrated UI collage (score chart, "37" issues, GitHub bot comment) on pastel blobs | Schedule a Demo | Enterprise, procurement |
| Axe Platform (deque.com/axe) | All your testing and monitoring tools in one place | Gartner banner | Same collage | Schedule a Demo / Free Trial | Enterprise |
| Axe MCP Server (deque.com/axe/mcp-server) | "One-click accessibility fixes" from your IDE agent | none | Mock "AI Suggested Remediation" diff with Accept and Reject buttons | Schedule a Demo, though the product is an MCP server | Enterprise wearing AI |
| Vercel Toolbar a11y audit (docs) | No marketing hero. A docs page: WCAG 2.0 A/AA checks via axe, on all plans | "available on all plans" | Plain docs | none | Neutral reference |
| Polypane | See every screen, device and user preference while you build | "110th release since 2019", a release cadence | Real app screenshot below the fold line; feature tab strip | Start Free Trial + Watch video | Confident dev tool, a little busy |
| Stark | Accessibility compliance "on autopilot", 110 px centred | "50,000 companies" | Floating dashboard fragments, bar chart, avatars | Sign up for free | Bold SaaS, violet |
| WAVE (WebAIM) | Names itself (WAVE evaluation tools) | none | A URL input is the hero; a dense paragraph; three cards | the URL field | Utilitarian, academic |
| Sa11y | Gradient wordmark + "accessibility quality assurance assistant" | jsDelivr "956k hits/month" badge | Two audience cards; illustration | none above fold (docs site) | Friendly OSS docs |
| Accessibility Insights (Microsoft) | Solve a11y issues before they reach customers | none | Laptop + monitor product screenshots | Get Accessibility Insights | Corporate, dated |
| Evinced | "AI for accessibility" | "the only solution that…" | 3D skewed dashboard + phone | Book a Demo | Enterprise AI |
| Evinced MCP Tools | MCP power "in the place you want" | none | A real `mcp.json` snippet showing `npx @evinced/mcp@latest` | Get Started | The most developer-facing hero in the set |
| Siteimprove | "Agentic content intelligence platform": a11y meets performance | logo wall (5,000+ orgs) | URL input "Score my website" | Request a demo | Martech |
| TestParty | "Test. Fix. Party." / a11y "on autopilot" | 200+ brands, $4B+ revenue, 1B+ sessions | Dashboard mock + play button; confetti | Get a Free Remediation Audit | Upbeat e-commerce compliance |
| Accessibility Agents (GitHub, 449 stars) | README is the landing page: WCAG 2.2 AA review skills for coding agents | star count | GitHub chrome | none | Community OSS |

Patterns [M from the screenshots and fold data]:

1. **Nobody shows an install command as text above the fold.** `codeAboveFold` came back empty on all 14 pages. The only code in any hero is Evinced MCP's `mcp.json`, and it's a picture of an editor. A copyable install line in the hero is unclaimed ground.
2. **Demos gate the commercial tools.** Five of the 14 lead with "Schedule/Book a Demo", including Axe MCP, a developer install.
3. **The visuals are invented dashboard collages.** Axe, Stark, TestParty and Evinced all use fake scores, charts and "37 issues" tiles. That is exactly the "invented components" pomitka has banned.
4. **"Compliance on autopilot" is a category cliché.** Stark and TestParty both use "autopilot". Siteimprove says "agentic". This is the language accessiBe used before the FTC ordered a $1M payment over unsubstantiated WCAG-compliance claims (final order April 2025) [S: https://adrianroselli.com/2025/01/ftc-catches-up-to-accessibe.html]. Sa11y says outright that it isn't an overlay [M]. Developers who know accessibility read "autopilot" as overlay [I].
5. **Cookie banners cover the hero on 5 of 14 pages** at 1440×900 (three Deque pages, Stark, Siteimprove). Siteimprove's is a blocking modal. Stark's first layer has only "Customize" and "Accept all", with no reject [M]. Deque's text says you agree "regardless of your cookie preferences" [M]. pomitka has no reason to set cookies, so it can skip the banner entirely [I].
6. **Product-on-page is rare and never the headline.** WAVE and Siteimprove put the action (a URL field) in the hero. Sa11y is the only one that runs its own checker live on its own site: a floating Sa11y button with a "25" badge sits bottom right of `comp-sa11y.png` [M; I didn't check whether those 25 are real issues or demo content]. **Nobody makes "the checker marking this very page" the hero.** "Break this page" is unclaimed, and Sa11y shows the dogfooding instinct is credible.

**What pomitka must not look like:** a pastel blob with a UI collage (Deque); a centred 110 px "compliance" headline on violet (Stark); a skewed 3D dashboard (Evinced); confetti and a remediation upsell (TestParty); a laptop-and-monitor mockup (Microsoft). It also mustn't use "autopilot", "compliance", "AI fixes" or "one click", or put a demo button where an install line belongs.

## 2. What developers need in 5 seconds

Evidence:

- People decide in 10–20 s whether to stay; to hold attention you must state the value proposition within about 10 s [S: https://www.nngroup.com/articles/how-long-do-users-stay-on-web-pages/ (Nielsen 2011, from Liu/White/Dumais 2010)].
- Recurring HN complaints are "can't tell what it does, show me". Examples: "doesn't tell me what the product does" (coffeemug, HN 9149863); "ignore any site that can't show me what it does" (mrchumbastic, Show HN Micasa, 2026, HN 47108243); "just show me a picture" (RangerScience, Show HN Bearer SAST, HN 35074384) [S: hn.algolia.com search, ids as listed]. Accessibility tools draw a specific worry about false positives and negatives (thbrunet, HN 23272976) [S].
- Evil Martians reviewed 100+ devtool pages. They found a large centred headline, one visual (code snippet for UI-light tools; live embed "a power move" for narrow tools), one specific primary CTA plus a lighter docs/GitHub CTA, "no salesy BS", and flashy interactions kept for later in the page [S: https://evilmartians.com/chronicles/we-studied-100-devtool-landing-pages-here-is-what-actually-works-in-2025].

The 5-second needs for pomitka, in priority order [I, built from the above]:

1. **What is it?** "Accessibility checker" in plain words.
2. **Where does it run?** In my app, in dev, on the live page.
3. **What does it look like?** A real ring and chip on a real element.
4. **How do I start?** One copyable command.
5. **Is it honest?** No production footprint; real scope (31 of 55 criteria) and no "compliance" claim.
6. **Does it work with my agent?** The `check`/`verify` line.

## 3. The case against a clever hero

- **Familiarity drives first-impression appeal within 17–50 ms.** Tuch et al. 2012 (Basel + Google): sites with low visual complexity and high prototypicality were rated most appealing. Google's write-up says unfamiliar designs are judged uglier even when simple [S: https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/].
- **Jakob's Law:** users spend most of their time on other sites and expect yours to work the same way [S: https://jakobnielsenphd.substack.com/p/jakobs-law].
- **Scrolljacking** hurt control, discoverability and task success in NN/g testing. Some users thought their mouse was broken. Task-focused users tolerated it least. It was tolerated only when it progressively disclosed relevant information [S: https://www.nngroup.com/articles/scrolljacking-101/].
- **Plain headlines win.** In 30,000+ news headline A/B tests, simpler headlines got more clicks and engagement. Professional writers weren't swayed by simplicity, so the people writing the page aren't good judges of it [S: https://shorensteincenter.org/reading-dies-complexity/]. That's news headlines, not landing pages: adjacent evidence.
- **Counterweight:** Resend's founder credits a waitlist page that was "extremely simple" with unique branding, against template sameness [S: https://resend.com/blog/lessons-learned-from-growing-a-waitlist]. Distinctive styling helps. Unfamiliar structure is what costs.
- **Gap:** I found no controlled study of "innovative hero → lower devtool conversion". Most developer-marketing writing is opinion.

**The minimum that must stay standard [I, from the above]:**

1. A real `<h1>` stating what it is in one plain line, readable with JS off and reduced motion on.
2. The real install command visible as text above the fold and copyable. It's free differentiation, since nobody else does it.
3. One sentence on where it runs: dev only, nothing ships to production.
4. Logo top left, a short nav with Docs and GitHub, and native scroll everywhere.
5. Primary CTA = install/docs, secondary = GitHub. No demo or signup.
6. A static first frame that explains itself, for link previews, OG images and people who never click "Break".

**Where innovation is safe:** the hero's _visual_ and _interaction_. The page itself is the demo: real rings and chips on real elements, "Break this page" and Restore. The text skeleton around it stays standard.

## 4. Do a11y tools' own sites pass? (pomitka check, AA, certain only) [M]

| Page | Certain | What |
| --- | --- | --- |
| Polypane | 4 | Contrast 3.68:1 on the "Polypane 32" link **in the hero** (y≈504); 4.28:1 on "Get started" ×2; placeholder 2.35:1 |
| WAVE | 7 | 5× invalid `role="text"`, aria-label on generic, a 526×13 target. Mostly inside an embedded YouTube iframe at the bottom (third-party), plus the WebAIM link |
| Siteimprove | 6 | `aria-label` ignored on a generic element ×6 (FAQ section) |
| Vercel docs | 1 | Viewport blocks zoom (`maximum-scale=1`), WCAG 1.4.4 |
| Deque, Stark, Sa11y, Accessibility Insights, TestParty | 0 | 8–36 review items each, not triaged |
| Evinced | 0 certain, 0 review | Zero of both is suspicious: possibly an incomplete scan or bot handling. Not trusted |

By eye [M]: no images missing `alt` above the fold on any page (script check: `noAltImgsAboveFold` = 0 everywhere). Accessibility Insights and WAVE ship no `prefers-reduced-motion` rules. Polypane autoplays 7 videos but shows a pause control; Siteimprove has a "Pause logo animation" button. Both are good patterns for any looping hero. Caveat: pomitka is ours and partial (31 of 55 criteria), and review items weren't triaged. This is a sanity check, not an audit.

## Risks for pomitka's hero

1. **A pre-broken hero reads as a broken site.** First impressions form in tens of milliseconds (Tuch). Start clean and make breaking the user's action, or label the broken state before any ring appears [I].
2. **Self-check paradox.** The broken state fails on purpose, so CI must run `pomitka check` on the restored state. Break and Restore need a live-region announcement, a sensible focus target and a reduced-motion jump to the final state [I].
3. **"Why not the Vercel toolbar or the axe extension?"** Vercel's audit is free on all plans and uses axe [S: https://vercel.com/docs/vercel-toolbar/accessibility-audit-tool]. The hero has to show what they don't: the measured value printed on the element (the chip), an agent CLI, and `verify` ("hiding does not count as a fix") [I].
4. **Category language contamination.** Any "fix automatically", "compliant" or "AI" in the hero puts pomitka in the overlay bucket [I, plus the FTC precedent above].
5. **The innovation budget gets spent on structure.** Scroll-driven, canvas-only or text-as-image heroes fail Jakob's Law and pomitka's own checks. Spend novelty on the marks, not the layout [I].

## Couldn't reach / didn't check

- Firecrawl (no CLI). No Reddit threads read directly. The NN/g article text came from the search summary, not the full page.
- Didn't triage the review items or verify Sa11y's "25". The Evinced scan looks incomplete.
- Didn't capture mobile viewports.
