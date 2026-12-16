---
title: Rings and cards
description: Every finding gets a ring on the page. Its chip opens a card with the problem and the fix.
---

## Rings

A ring goes around each element with a finding, and a chip sits next to it. The ring takes the color of the most serious tier among the element's open findings: certain, then review, then improve. [What the colors mean](/docs/introduction#what-the-colors-mean) explains each tier. An element whose findings are all ignored gets a ring without a tier color. Rings are drawn on canvas layers that the browser scrolls with the page, so they never lag behind it.

To hide rings and chips without turning checks off, turn off Show rings in [settings](/docs/the-badge-and-settings#settings).

::figure{name="page-mock" alt="A pricing page titled Plans for every team, with a ring and a chip over each of two problems. One chip reads 2.4:1, the other asks Contrast?"}

## Chips

A chip starts with the icon of the finding's group, such as Contrast or Focus. A certain or improve chip then shows the measured value when there is one, such as `2.3:1` or `16×16`, and the check's name otherwise. A review chip asks a question, such as Contrast?

When an element has several findings, its chip shows only icons, one for each finding. After four icons, it shows the rest as a number, such as `+2`.

:::fields
- `hover`

  Marks the chip's element on the page.

- `click`

  Opens the card. On a chip with several icons, the icon you click picks the finding.

- `Alt+click`

  Anywhere on the page, opens the card of the smallest element with findings under the pointer. On a Mac, use Option+click.
:::

## The card

The card opens next to the element and scrolls with it. It shows:

- What is wrong, with the measured values. A review card says why pomitka couldn't decide.
- The fix, with a code change when there is one.
- An icon that links to the spec, such as the WCAG Understanding page for the criterion. Improve cards have no link.
- The element as one tag, named after its React component when there is one.
- Copy prompt, which copies the finding as a prompt for a coding agent.

Review and improve cards also have an Ignore button. See [Ignoring findings](/docs/ignoring-findings).

Press Escape or click elsewhere on the page to close the card.

## Findings without a ring

Findings on `<html>` or `<body>` have no ring. Open them from the [list](/docs/the-badge-and-settings#the-list), and their card opens next to the badge. So does the card of an element that leaves less than 160 px for it above and below. A card taller than its space scrolls.
