# Dev-tool and software landing pages that break the template

Axis: developer-tool and software sites, 2023–2026. Captured 2026-11-19.

## Method

- Screenshots: Playwright Chromium, 1440×900, DPR 1. Waited for DOMContentLoaded, then networkidle (12 s cap), then 3.5 s. One viewport only. Files: `dev-<name>.png` in this folder. Script: `shots-script/shoot.mjs`. Raw metadata (h1 text and font, canvas and video counts, transfer bytes, whether any `prefers-reduced-motion` CSS rule exists): `shots-script/batch*.jsonl`.
- A11y: I ran **pomitka's own CLI** (`packages/pomitka/dist/cli.js check`, version 0.0.0 from the repo) against each shortlisted URL. Output is in `pomitka-runs/*.txt`. These are **whole-page** counts of "certain" findings, not hero-only counts. "Review" findings are not counted. [M]
- Probes (`shots-script/probe.mjs`) checked: how terminal.shop's input is labelled, whether Ghostty's ASCII stops under reduced motion, and whether rauno.me and devouringdetails.com react to the pointer.
- Transfer sizes come from the Resource Timing `transferSize` sum at capture time. They are lower bounds, because cross-origin entries without TAO report 0. [M]

## Could not reach

- **Godly**: godly.website/websites/developer-tools returns a 301 to recent.design. [M]
- **Lapa Ninja**: 403 to WebFetch. [M]
- **siteinspire**: the category I fetched has no dev tools. [M]
- **Awwwards**: search found nothing dev-tool-specific.
- **Berkeley Mono** (usgraphics.com): Cloudflare "Just a moment" challenge, so no capture. [M]
- **Land-book, One Page Love, Minimal Gallery**: not tried for lack of time.
- The shortlist therefore comes from known, authored sites. I verified each one by looking at it.
- Evil Martians studied 100+ dev-tool landing pages and is used as the [S] baseline for the default: https://evilmartians.com/chronicles/we-studied-100-devtool-landing-pages-here-is-what-actually-works-in-2025

## Kept: 15 non-template heroes

### 1. terminal.shop (`dev-terminalshop.png`)

- **Idea:** the page is an editor buffer. There are line numbers 1–7, `#` comments, and the command `ssh terminal.shop`. Line 7 is the email signup: a real `<input>` with an orange block caret on a highlighted current line. [M]
- **Type and space:** one mono face at about 16 px on black. Hierarchy comes only from white vs grey text and the current-line highlight. The whole right two-thirds of the screen is empty. [M]
- **Interaction:** the call to action is a command you copy, not a button. The input is labelled by the comment line through `label#email-label`. [M]
- **Cost:** 215 KB total [M]. pomitka found 4 contrast failures at 4.29:1, all of them the grey comment text, including the h1. [M]

### 2. pierre.computer (`dev-pierre.png`)

- **Idea:** the homepage is raw Markdown, shown unrendered. You see `#`, `##`, `- [Diffs](https://diffs.com)` and a blinking block cursor after the company name. [M]
- **Type:** small mono, left-aligned. The page has no h1 element. The heading is a `#` drawn in grey. [M]
- **Cost:** 169 KB. pomitka found 0 certain issues and 0 to review. Missing semantic headings is a risk pomitka doesn't flag. [M]

### 3. htmx.org (`dev-htmx.png`)

- **Idea:** the README is the landing page. A giant `</> htmx` logotype sits on a dark topographic band, followed by a NEWS box, then "introduction" and "motivation" as lowercase h2s with link-dense prose. [M]
- **Type:** system sans, blue links, no hero visual, no CTAs. [M]
- **Cost:** 70 KB of JS. pomitka found 1 certain issue, and it is inside the GitHub sponsor iframe. The first h1 on the page is "Platinum Sponsor", so the heading order is broken. [M]

### 4. planetscale.com (`dev-planetscale.png`)

- **Idea:** a typewriter memo. The whole page is in monospace, the h1 is 16 px bold with a thin red rule on its left, and prose paragraphs replace the subhead. [M]
- **Logos:** they are in a ruled table, like a spreadsheet, rather than a marquee. [M]
- **Cost:** pomitka found 63 certain issues. 62 are link-in-text, meaning links that differ from the surrounding text only by colour. The austere style removed underlines and created a systemic failure. [M]

### 5. ghostty.org (`dev-ghostty.png`)

- **Idea:** the product's own output is the hero. An animated ASCII ghost renders inside a macOS terminal window, with one line of description and two plain bordered buttons. [M]
- **Motion:** the frames change every ~700 ms. Under `reducedMotion: 'reduce'` they freeze. The art is `aria-hidden`. [M]
- **Cost:** no h1 element [M]. pomitka found 0 certain issues and 109 to review, mostly the ASCII glyphs. [M]
- **Template-ness:** it uses the template's centered layout and two CTAs, but the visual is the product itself working, not a screenshot of it. [I]

### 6. vercel.com/font, Geist (`dev-geist.png`)

- **Idea:** a type specimen as hero. "Geist." is set huge, with hairline metric lines across the full width, each tagged with a small black label: 710, 530, 0, −150 (cap height, x-height, baseline, descender). A Sans/Serif/Mono/Pixel segmented control switches the specimen. [M]
- **Why it matters for pomitka:** measurement chips on the product's own artifact are exactly pomitka's visual grammar: a value in a small solid tag. [I]
- **Cost:** pomitka found 291 certain issues, 283 of them hidden-focus (focusable elements inside aria-hidden regions). The h1 computes to 16 px, so the giant word is probably not the h1 text. [M]

### 7. nova.app, Panic (`dev-nova.png`)

- **Idea:** the editor writes its own pitch. The hero is Nova's window with `README.md` open, and the marketing copy is Markdown in that buffer: line numbers, bold markers, even a git-blame ghost "Cabel, 2d ago". [M]
- **Type:** the editor text runs at about 24 px mono, larger than the tagline. It has one huge Download button. [M]
- **Cost:** pomitka found 0 certain issues and 23 to review. [M]
- **Template-ness:** the panic.com homepage itself is a game promo and was dropped. [M]

### 8. posthog.com (`dev-posthog.png`)

- **Idea:** the site is a desktop OS, with icons down both edges (Home, Docs, Trash…), draggable windows and a taskbar. The landing content is just one window. [M]
- **Template-ness:** the content inside the window is template-ish: H1, subhead, CTA box and tabs. The frame is the idea. [I]
- **Cost:** 2.1 MB of JS. pomitka found 15 certain issues: 13 unnamed buttons and links, a `menubar` role holding links it doesn't allow, and 1 missing alt. The metaphor imports OS ARIA patterns and gets them wrong. [M]

### 9. devouringdetails.com (`dev-devouring.png`)

- **Idea:** the page as a measuring instrument. A tick-mark ruler sits on the left edge with an orange playhead, and a full-width orange hairline runs across. The nav is a plain vertical word list, and the pitch is two columns of large prose. [M]
- **Interaction:** the hairline did not move with the pointer in headless; it is likely scroll-linked. [I]
- **Cost:** the h1 is present but empty. 22 videos below the fold. [M]

### 10. rauno.me (`dev-rauno.png`)

- **Idea:** a sentence set as typography. The bio is the h1, broken across 6 lines with alternating indents, crossed by a flat yellow circle and a crosshair. Further frames sit on a horizontal strip to the right, with a tick-mark pager at the top. [M]
- **Interaction:** pointer movement didn't move the circle in headless. Not verified. [M]
- **Cost:** pomitka found 3 certain issues: contrast at 4.29:1, and `user-scalable=no`, which blocks zoom. [M]
- **Scope:** a portfolio, not a dev tool. Kept because the brief named it.

### 11. basement.studio (`dev-basement.png`)

- **Idea:** a navigable 3D room, the studio itself in WebGL: arcade cabinet, dog, CRT wall. A HUMAN / MACHINE toggle sits at the bottom. [M]
- **Cost:** 15.0 MB transferred and 2.4 MB of JS. The settle took 12.8 s. pomitka found 0 certain issues and 52 to review. The content is invisible to anyone not using the canvas. [M]
- **Scope:** an agency, not a dev tool. The cost benchmark.

### 12. teenage.engineering (`dev-teenage.png`)

- **Idea:** the nav is a row of line pictograms (pinwheel, carton, frame, magnifier), each with its own sub-links listed beneath, plus a block of Japanese text. Below sits one product photo, lit like a museum piece. There is no headline. [M]
- **Cost:** 4.9 KB of JS. pomitka found 2 certain issues: `maximum-scale=1`, which blocks zoom, and a hidden focusable element in the bag overlay. No h1. [M]
- **Scope:** hardware, not dev tooling.

### 13. charm.land (`dev-charm.png`)

- **Idea:** maximal personality. Pastel 3D blobs and sparkles, stat chips styled as jokes ("TPS · On Fire", "TTFT · Oh My"), and a "Buckle Up" CTA. [M]
- **Template-ness:** the layout is media left, H1 right, so it is still a template skeleton under a loud skin. [I]
- **Cost:** 7.3 MB transferred and 14 video elements. pomitka found 17 certain issues: 15 links with no name, and no `lang`. No h1. [M]

### 14. tldraw.dev (`dev-tldraw.png`)

- **Idea:** a live, working product embed. The hero canvas is the real SDK with its toolbar and style panel, next to the `App.tsx` that produces it. [M]
- **Template-ness:** everything around it is the default (H1, subhead, `npm create` copy box, logo marquee). Kept as the live-embed reference for "Break this page". [I]
- **Cost:** 1.35 MB of JS. pomitka found 2 certain issues, both outside the hero. [M]

### 15. oxide.computer (`dev-oxide.png`), borderline

- **Idea:** a technical drawing. A CLI pane types `oxide auth login` and connects by a leader line to a rack render captioned "FIG. 1 OXIDE CLOUD COMPUTER", with a dot-matrix edge. [M]
- **Template-ness:** the skeleton is still H1 bottom-left, product right, logo wall. [M]
- **Cost:** pomitka found 21 certain issues: 13 contrast at 2.99:1 in the footer, and list structure. [M]

## Dropped after looking

- **Resend:** the canonical default. Badge pill, serif H1, grey subhead, 2 CTAs, 3D cube right. pomitka found 62 certain issues, 58 of them contrast. [M]
- **Vercel Ship:** an event video page. [M]
- **Linear changelog:** standard. [M]
- **Arc:** now a sunset notice. [M]
- **Mintlify:** default; the eyebrow is a live "Agent traffic 78.3298%" counter. [M]
- **Mux:** default with a robot. [M]
- **Astral:** centered default over a pixel mark. [M]
- **Bun:** default shell, but its benchmark chart carries a methodology footnote and a "reproduce" link, which is worth stealing. [M]
- **Paper:** default. [M]
- **Ollama:** minimal, but the same anatomy compressed. [M]
- **Cursor, Clerk, Supabase, Warp, Zed:** default references. [M]
- **Dia:** not inspected closely; it shares Arc's Exposure serif.

## The 2026 dev-tool default, as observed

Sources: my captures of Resend, Mintlify, Clerk, Cursor, tldraw, Mux, Astral, Bun, Paper and Ollama [M], plus the Evil Martians study [S].

1. **Announcement bar,** full width, one line plus an arrow ("X has joined Y →"). Seen on Clerk, Astral, Bun, Charm and PlanetScale. [M]
2. **Nav:** logo left. 4–6 centered links, with chevron dropdowns on Products / Solutions / Resources / Developers. On the right, a ghost "Sign in" plus a filled CTA, and often a GitHub-star pill (51.5K, 187.6K…). [M]
3. **Eyebrow pill** above the H1: a rounded chip ("New", an event, a version number, a live stat), with a chevron. [M] [S]
4. **H1:** 2–3 lines, 48–96 px, tight tracking, in the form "X for developers" or "The [adjective] [category] platform". [M] A display serif is now part of the default: Resend uses domaine, Mintlify arizonaFlare, Zed Plex Serif, Dia Exposure. [M]
5. **Subhead:** 1–2 lines in reduced-contrast grey, about 18–20 px, at a ~560 px measure. [M]
6. **CTA pair:** filled "Get started" plus a lighter "Docs" or "Request a demo" [S]. Or an `npm create …` / `curl … | bash` copy box. The 2026 addition is a third, agent CTA: "Copy prompt", "Install with AI", "Set up with agents". [M]
7. **Visual:** either a right-column object (3D cube, benchmark) or a full-width app window below. The window is chrome with traffic-light dots, set on a painted or gradient backdrop, with tabs above it switching product areas. [M] Six visual types appear across the 100 pages [S].
8. **Decorative background:** glow, line waves, grid or noise. [M]
9. **Logo wall** directly under the hero, greyscale, often an auto-scrolling marquee ("Trusted by", "Used by", "Powering the best teams"). [M] [S]
10. **Layout:** centered alignment is the majority [S]. In practice a cookie banner sits over the bottom of the hero. [M]

## Principles

1. **Use the product's own medium as the page.** The page can be an editor buffer (terminal.shop), Markdown (pierre), a README (htmx) or the product's own window (Nova). For pomitka, that medium is a web page under audit.
2. **Annotate, don't illustrate.** Small solid labels carrying values do the ornament: Geist's 710/530/0/−150, Oxide's "FIG. 1", the Devouring Details ruler. For pomitka, that's the chip.
3. **Show live, not a picture.** tldraw's real canvas, terminal.shop's real input and Ghostty's real frames all beat a screenshot. "Break this page" belongs in the hero, not further down.
4. **One idea per viewport, no supporting cast.** The strongest heroes have no badge, no logo wall and often no second CTA.
5. **Build hierarchy without size.** PlanetScale's h1 is 16 px; a red rule and weight carry it. Inter plus Paper Mono can lead with weight, colour and position.
6. **Write in the product's voice.** Terminal comments, a README tone, lowercase CLI copy. Spend no words on "the [adjective] platform".
7. **Spectacle costs bytes and access.** The plain-text sites measured 0 to 4 certain issues and under 220 KB. The spectacle sites measured 15 to 291 issues and 2 to 15 MB. pomitka must sit with the first group.
8. **Reduced motion should land on a meaningful still.** Ghostty freezes on a full frame and marks it aria-hidden. Every new pattern needs real underlines, real names and zoom left on; rauno.me and teenage.engineering block zoom, and PlanetScale leaves links without underlines.
