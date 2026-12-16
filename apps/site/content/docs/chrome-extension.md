---
title: Chrome extension
description: Check any page in Chrome, including sites you don't control, without adding anything to the code.
---

## Install

Add pomitka from the [Chrome Web Store](https://chromewebstore.google.com/detail/pomitka/diijjajdmmfpjlhfnfifgaieinaefpcp). It needs Chrome 123 or newer. It reads a page only after you turn it on for that tab, and sends nothing anywhere. See [Data and security](/docs/data-and-security#chrome-extension).

## Check a page

The extension runs the same checks as your app and draws the same rings, chips and badge. Unlike the app setup, it runs on any site, not only on [local pages](/docs/options#where-it-runs).

:::fields
- `click`

  Click the toolbar icon to check the current tab. Click it again to stop.

- `Alt+Shift+P`

  Does the same as a click on the icon. On a Mac it's Option+Shift+P. Change it at `chrome://extensions/shortcuts`.

- `hover`

  The icon's tooltip shows the level and the counts, such as WCAG 2.2 AA: 3 problems, 5 to review. Improve findings aren't in it.

- `right-click`

  Pick Check WCAG A and AA, or Also check AAA. Chrome remembers the choice, and it applies to every tab. The WCAG level row in pomitka's settings sets the same choice.
:::

The check stays on when the tab reloads or opens another page of the same site. It turns off when the tab moves to another site, and the tooltip says so.

Frames from the same origin as the page get their own check, with their own badge inside the frame. Their cards name the frame's host. Checks that apply only to the whole page, such as the page title and language, run only in the top frame.

## Pages it can't check

Chrome doesn't let extensions check browser pages or the Chrome Web Store. Frames from other origins can't be checked either, and the tooltip says how many there are.

To check local files, open `chrome://extensions` and turn on Allow access to file URLs for pomitka.

## Pages that run pomitka

When the page already runs pomitka, such as your own app in development, the extension shows that copy's rings and badge instead of its own, and the tooltip says so. The counts in the tooltip still come from the extension's own check, never from the page.

## What it keeps

The theme, Show rings, hidden groups and the badge corner go into the site's `localStorage`, as in your app. The extension keeps the level for every site. Switch it in the right-click menu or in pomitka's settings, and every tab and the tooltip follow.

Ignored findings aren't saved. See [Ignoring findings](/docs/ignoring-findings#when-it-comes-back).
