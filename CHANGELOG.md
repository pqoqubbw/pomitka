# Changelog

Every release of pomitka, newest first. The npm package and the Chrome extension share one version. The `/release` skill adds each entry, and the GitHub release copies it. The extension zip of each version is under GitHub releases as `extension-v*`. The site shows the same list at https://pomitka.com/changelog.

## 0.0.2 (2026-12-09)

- `contrast` reports `certain` only when it can prove the failure and passes text only when it can prove it is readable. Everything in between is `review`, with a reason that says what could not be decided.
- `contrast` judges text in sticky and fixed headers where they rest at scroll 0, so verdicts are the same at load, after scrolling and after scrolling back.
- `contrast` reads the canvases, background images and SVG strokes under text, judges text under an animated opacity over the whole animation, and no longer flickers on carousels and fade-ins.
- `contrast` no longer tests lines hidden by `-webkit-line-clamp` for cover, and text a scroll fade still covers at the end of its scroll is `review` instead of `certain`.
- The contrast card shows the current and suggested colors in the page's own color format: hex, display-p3, oklch, lab, lch or oklab.
- `settled()` also waits for loading images, finite animations, canvas reads and fades driven by a script, so it takes longer on pages with animated text.
- The `layout-animation` improve rule is removed, because it flagged every collapsible that animates `height`.
- `placeholder-contrast` skips fields inside `aria-hidden` content, and `user-select` no longer flags clipped or visually hidden text.
- `label-for` no longer throws on pages where `customElements` is missing.
- Checks skip the overlays that dev tools add to the page, such as the Next.js dev indicator, the Vercel toolbar, TanStack devtools, React Scan and Sentry Spotlight, the same way they skip `data-pomitka-ignore`.
- The first check blocks the page for much shorter stretches, and `pomitka check --scheme both` checks light and dark at the same time.
- `pomitka check` exits with 5 when a rule fails while checking a page, and `--json` lists those errors under `faults`.
- `pomitka check` checks the page a URL lands on when it reloads or redirects during the check, and exits with 3 when the page never stops reloading.
- Chips no longer land under sticky or fixed headers and stay inside rows that scroll sideways.
- Rings and chips of items in a scrolling list inside a popover or modal dialog are clipped to the list.
- The badge shows the new logo tile.
- Extension: the toolbar and Chrome Web Store icons use the new logo tile.

## 0.0.1 (2026-12-01)

- The first version.
