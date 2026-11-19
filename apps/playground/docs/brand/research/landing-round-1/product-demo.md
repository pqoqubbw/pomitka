# Axis: the page is the product demo

Method [M]: Playwright with Chromium at 1440×900. For each site I loaded the page, waited 4 s and screenshotted the first viewport. I took a second shot with `reducedMotion: 'reduce'`, pressed Tab three times and logged what got focus, and counted the readable `prefers-reduced-motion` CSS rules. On the self-demo sites I then did the one thing each page invites (clicked the toggle, hovered, pressed a key, or opened the page as a second visitor) and screenshotted the result. The scripts are `../demo-shots.mjs`, `../demo-interact.mjs` and `../demo-keys.mjs`, and the raw log is `demo-raw.txt`. The Firecrawl CLI isn't installed here, so everything came from Playwright.

**Unreachable [M]:** visbug.web.app returns Firebase "Site Not Found". khan.github.io/tota11y returns 404. pesticide.io doesn't resolve. Figma and Stripe have no live product in the first viewport.

## Table

| Site (screenshot) | First 5 s for the visitor | Value lands | Reduced motion and keyboard [M] | What breaks [M/I] |
| --- | --- | --- | --- | --- |
| **Sa11y** (demo-sa11y, -open, -open-scrolled) | Reads a docs-style page. A round toggle at bottom right carries a yellow **"25"** badge. | One click. Marks plus a "Warnings 25" panel appear within the 1.5 s wait. | 32 RM rules. Skip link is first in the tab order. After the click, focus stays on the toggle, which is named "Check Accessibility". | Only **1 of 25** marks falls inside the viewport after the click; the rest are off-screen on the logo wall. Its own site shows 25 warnings. That's honest, but noisy. |
| **Editoria11y demo** (demo-editoria11y) | The page **arrives broken**. The tip panel opens itself and 6 marks sit in the first viewport. The count reads "7". | 0 s | n/a | The marks cover the words they flag ("filename", "with"). The page reads as a broken page. It fails its own checker. |
| **React Scan** (demo-reactscan, -rerender) | Clean page with a toolbar at bottom right showing "61 FPS". | Only once you act. Clicking tabs drew outlines with **chips like "InstallGuide ×6"**. | 1 RM rule. The logo link has no name (empty `a`) [M]. | Outlines flash and fade, so you have to catch them. Nothing shows if you only read. |
| **Agentation** (demo-agentation, -active) | Clean docs page with one button at bottom right. Its hero is a staged animation of its own toolbar. | Click, then hover. A ring plus a "list item" label follow the cursor. | 4 RM rules. Nav links are the first tab stops. | Hover doesn't exist on touch or keyboard. The staged hero animation runs on loop. |
| **Sentry** (demo-sentry, -marketing-off) | Loud illustrated hero. A "Marketing Mode ON" switch sits at top right. | Flipping it **rewrites the whole page** to "NO MARKETING." plus "marketing.js disabled". | 3 RM rules. Skip link first. | It's a joke you have to find. The toggle is small and sits outside the reading path. |
| **Liveblocks** (demo-liveblocks, -two-visitors, -rm) | A named caret ("Jonathan", then "Stacy") edits a word **inside the headline**. Presence count at the bottom. | 0 s. The H1 is the demo. The count went 1→5 with a second tab [M]. | **Under RM, the caret is gone and the H1 shows its final word.** It lands on the end state. | The carets are scripted personas [I]. A cookie card covers the bottom left. |
| **Excalidraw** (demo-excalidraw, -drawn) | Opens straight into the app. Hand-drawn arrows label the real toolbar. | Under 1 s. Pressing R and dragging drew a box. | 3 RM rules. Every tool shows its key hint. Tab lands on a non-interactive div [M]. | The hint arrows vanish on the first action. That's good, not a break. |
| **tldraw** (demo-tldraw) | Blank canvas with tools. | Instant, but you get an empty page. | 6 RM rules. "Move focus to canvas" button is the 3rd tab stop. | No story. The visitor has to invent the demo. |
| **Linear** (demo-linear, -cmdk) | Headline plus an animated product mock. | **⌘K opens a real command palette** that runs the marketing site ("G F", "G C"). | 52 RM rules. Skip link first. | Nobody finds ⌘K unless they already know Linear. The mock is a picture, not the product. |
| **Raycast** (demo-raycast, -2) | Abstract red light-beam hero. The command bar shows up only in viewport 2, in a mock macOS frame with a **live clock**. | Takes a scroll. | 13 RM rules. The RM shot looked the same as the normal one. | The first viewport shows no product. |
| **Grammarly** (demo-grammarly, -scrolled) | Headline plus a sign-up form. Product cards are videos in a carousel. | Video only. **No live text marking in 2026** [M]. | No readable RM rules (11 sheets blocked). First 3 tabs land on unnamed divs [M]. | The cookie wall covers about 22% of the viewport. |
| **Stripe** (demo-stripe) | Gradient hero plus a **ticking "GDP on Stripe" counter**. | One live number. | n/a | The page was served in Dutch (geo). The counter is the only live thing. |
| **HTML_CodeSniffer** (demo-htmlcs) | A static picture of its panel ("1 Error, 5 Warnings, 14 Notices"). | Never, in viewport 1. | n/a | **Its "Fork me on GitHub" image is broken and shows its alt text**, on an a11y checker's own page. |
| **Deque axe** (demo-deque) | Illustrated dashboard collage plus a cookie modal. | Never. | 12 RM rules. Cookie buttons come first in the tab order. | The product is drawn, not run. |
| _PageSpeed_ (demo-pagespeed) | Shows only a URL field. | After you type a URL and wait. | n/a | Empty until you act. |

## Three patterns compared, for pomitka (real rings and chips only)

**A. Arrive clean, break on click.** Seen on Sa11y, Agentation, React Scan and Sentry's Marketing Mode.

- _For:_ the page passes its own checker on load, so the hard rule holds. Reduced motion is easy: show the final state. The click is a real `<button>` with real focus.
- _Against:_ value waits for a click. Linear's ⌘K shows that a hidden trigger just doesn't get found.
- _What fixes it (observed):_ Sa11y puts a **count on the trigger before you click** ("25"). Editoria11y does the same ("7"). The number is the hook.
- _What to avoid (observed):_ Sa11y scatters 24 of its 25 marks below the fold. A break has to land **inside the viewport the visitor is looking at**.

**B. Arrive broken, fix on click.** Seen on the Editoria11y demo.

- _For:_ fastest of the three, 0 s.
- _Against:_ the page fails its own checker for every first visitor, including screen-reader users who meet real unnamed buttons. It turns the first impression red when the brand isn't red. In Editoria11y the marks cover the copy. It reads as "this site is broken" before it reads as "this tool found things". Ruled out by pomitka's own hard rules.

**C. Mark as you read, scroll or hover.** Seen on React Scan, Agentation and the old Grammarly.

- _For:_ feels alive.
- _Against:_ hover leaves out touch and keyboard. Scroll-triggered breakage means layout shift and motion, which is exactly what pomitka flags. To mark something on scroll, the page has to already be broken there, so it collapses into B. React Scan's flashes fade before you read them. This is the pattern most likely to feel like a gimmick.

## Recommendation

**Use A, scoped to the hero, with a count before the click.** Concretely:

1. The page arrives clean, and pomitka is visibly running on it. Show the honest proof with a real component: the extension badge (or a real CLI line) at **0**. The zero says "this page passes its own checker". Nobody else in this set shows that; Sa11y's own site shows 25.
2. **Break this page** sits in the hero as a real button. One click breaks only elements inside the first viewport: the headline's contrast, an icon button's name, a 16×16 target. Rings and chips land on exactly those, with measured values ("2.08:1", "no name", "16×16"). The badge goes 0 → the real count. Sentry proves that a page-wide flip is the memorable bit, but its switch was buried, so put this one in the reading path.
3. **Restore** is the verify step. The rings clear and the count returns to 0. It must never break itself, its focus ring or its name.
4. Reduced motion follows Liveblocks: no stagger, the final marked state appears at once. Announce the count through `aria-live` ("pomitka found N problems"). Focus stays on the button, which now reads Restore.
5. Skip C as the main mechanic. At most, after the break, keyboard focus moving onto a ringed element is the "as you read" moment, and it needs no new UI.

Why A lands fastest without a gimmick: B is quicker by about a second, but it costs the site's credibility at the exact moment credibility is what's being sold. A with a visible count gets the click in about 2–5 s [I] and keeps every rule.
