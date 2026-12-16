---
title: Ignoring findings
description: Ignore a finding you checked and found fine, or skip parts of the page you can't fix.
---

## Ignore on a card

Review and improve cards have an Ignore button. Press it when you looked at the finding and it's fine. The finding leaves the counts, and the card shows Restore to undo it. When it was the element's only finding, the chip says Ignored and the ring loses its tier color.

Certain findings can't be ignored. Fix them, or skip their part of the page as shown below.

The [list and the badge](/docs/the-badge-and-settings) show ignored findings apart from open ones.

## When it comes back

pomitka remembers the choice for that page in `localStorage`, under the key `pomitka:answers:` followed by the page's origin and path. With the choice it keeps a fingerprint of what the check judged, such as the size, the colors or the element's name. When that changes, the finding comes back.

The [Chrome extension](/docs/chrome-extension) keeps ignored findings only until the page reloads or you turn it off. To ignore findings from your own code, or keep them somewhere else, see [Ignoring from code](/docs/ignoring-from-code).

## Skip part of the page

Add `data-pomitka-ignore` to an element to skip it and everything inside it. Use it for code you can't fix, such as an embedded widget or an ad slot.

```html
<div data-pomitka-ignore>
  <ThirdPartyWidget />
</div>
```

It works in your app, the Chrome extension and the command line. Findings go away as soon as you add the attribute and come back when you remove it. Unlike Ignore, it also silences certain findings.

## Skip by selector

When you can't add an attribute, pass CSS selectors in the `ignore` option. `<Pomitka />` and `start()` both take it.

```tsx
<Pomitka ignore={[".ad-slot", "#chat-widget"]} />
```

The command line doesn't read these selectors. For a part that `check` should skip too, use the attribute.

## Dev tool overlays

You don't need to skip what dev tools and browser extensions add to the page. pomitka already skips the Next.js, Vite, vite-plugin-checker, webpack dev server, React Refresh and Astro dev overlays, the Vercel toolbar, TanStack Query and Router devtools, React Scan, React Grab, agentation, the Svelte inspector and Sentry Spotlight. It also skips Grammarly, 1Password, LastPass, Bitwarden, Dashlane, LanguageTool and DeepL.
