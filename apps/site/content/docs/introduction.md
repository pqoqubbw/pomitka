---
title: Introduction
description: pomitka checks your web app for accessibility problems while you build it, and outlines each one on the page.
---

## What it does

pomitka checks the live page in your browser. Each problem gets a ring around its element and a chip with the measured value or the check's name. It keeps checking as you click, type and scroll, and rechecks only what changed.

Checks run in 4 ms slices, nearest the viewport first, and pause while the page scrolls, so the page keeps its frame rate. A failure stays the same wherever you scroll: text in a sticky or fixed header is judged where the header rests at scroll 0. Some answers come later, once a picture has loaded or a dialog has closed. See [Answers that come later](/docs/findings#answers-that-come-later).

Coding agents read findings from the command line, from the tab you have open, and in CI.

## Where it runs

:::fields
- `app`

  Your app in development, on [local pages](/docs/options#where-it-runs). A production build gets an empty module, so nothing ships to your users. See [Production builds](/docs/production-builds).

- `extension`

  Any page in Chrome, including sites you don't control. See [Chrome extension](/docs/chrome-extension).

- `check`

  Opens your pages in headless Chrome and lists the certain findings, or every tier with `--all`. Made for coding agents and CI. See [Check and verify](/docs/check-and-verify).

- `now`

  Reads the findings of the browser tab you have open. See [The tab you have open](/docs/the-tab-you-have-open).
:::

## What the colors mean

:::tiers
- `certain` A proven failure of WCAG 2.2 or the ARIA specs. Fix it.
- `review` pomitka can't decide on its own. Look at it, and press Ignore on its card if it's fine.
- `improve` A provable problem outside WCAG, such as a video that opens full screen on iPhone. It never counts toward WCAG.
:::

pomitka never reports a certain finding it isn't sure of. Anything it can't prove is review.

## What it checks

136 checks: 110 WCAG checks in seven groups and 26 improve checks in eight. By default it checks WCAG 2.2 A and AA. Pick AAA to add 4 AAA-only checks and the AAA criteria of other checks: contrast must reach `7:1`, or `4.5:1` for large text, and targets must be 44 by 44 px. The full list is in [All 136 checks](/docs/checks).

26 checks watch real input, such as pressing Tab through a form. They never send fake input, so their findings appear once you do it yourself, and they don't run in `check`.

## What it doesn't do

- It doesn't certify a page. Automated checks can't cover every WCAG criterion, so a page with no findings still needs a person to check it.
- It doesn't judge your wording. Apart from clear cases, such as alt text that is a file name, it can't tell whether a label, heading or alt text says the right thing.
- It holds back inside shadow roots and some forms. Inside a shadow root, most certain findings become review, except for text, placeholder and icon contrast, hidden controls that take focus and the checks that read only the element's own attributes. The same happens inside a form where a field's `name` or `id` hides a property pomitka reads, such as `<input name="style">`.
- The command line needs a Chromium browser: Chrome, Chromium, Edge or Brave, version 123 or newer. In your app, pomitka runs in any current browser.
