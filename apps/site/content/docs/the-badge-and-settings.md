---
title: The badge and settings
description: The badge in the corner counts open findings. It opens the list and the settings.
---

## The count

The badge counts open findings of every tier. It takes the color of the most serious tier left: certain, then review, then improve. Ignored findings don't count. When only ignored ones are left, the badge shows their number without a tier color. When nothing is left, it shows only the logo.

## The list

Click the count to open the list. It has a tab for each tier with findings: To fix, To check and Improve. Each check gets one row, with the number of elements it found.

:::fields
- `hover`

  Marks the check's elements on the page.

- `click`

  Scrolls to the first element and opens its card.

- `click again`

  Goes to the next element. The row shows which one comes next, such as Next 2 of 5.
:::

Ignored rows fold under N ignored. Copy all as a prompt copies every finding in the list that isn't ignored, from every tab.

## Moving the badge

The badge starts in the bottom-right corner. Drag it to another corner, or focus it and press the arrow keys. Escape during a drag puts it back. The list and settings open on the badge's side of the screen.

## Settings

To open settings, click the logo on the badge, right-click the badge, or press Shift+F10 or the context menu key while it has focus. Escape closes the card first, then the list or settings.

- WCAG level switches between AA and AAA. It's locked when your code sets the level. See [Options](/docs/options).
- Show rings hides rings and chips without turning checks off.
- WCAG checks and Improve checks have a switch for each group: 7 WCAG groups and 8 improve groups. A group that is off hides its findings from the page, the list and the count.
- Agents and CLI has commands to copy for a coding agent. Set up for agents copies `npx pomitka init`, Check this page copies `npx pomitka check` with the page's URL (and `--level aaa` at AAA), and Confirm fixes copies `npx pomitka verify`, which reruns the pages of the last check. See [Coding agents](/docs/coding-agents).
- Hide pomitka hides everything until the next reload.
- The theme button switches pomitka between light and dark. On its first run on a site, pomitka picks the opposite of the page's background, so it stands out, and keeps that theme until you switch.

## What it remembers

pomitka keeps the level, the theme, the rings switch, hidden groups and the badge corner in `localStorage`, separately for each origin. The [Chrome extension](/docs/chrome-extension#what-it-keeps) keeps the level itself, for every site.

Your app's CSS can't restyle the badge, the list or the cards, and none of pomitka's CSS reaches your app.
