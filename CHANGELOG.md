# Changelog

Every release of pomitka, newest first. The npm package and the Chrome extension share one version. The `/release` skill adds each entry, and the GitHub release copies it. The extension zip of each version is under GitHub releases as `extension-v*`. The site shows the same list at https://pomitka.com/docs/changelog.

## Unreleased

- Confirm fixes in Settings copies `npx pomitka verify`, which runs. It used to copy a URL that `verify` refuses.
- The level picked in Settings inside the Chrome extension is saved and updates the toolbar tooltip, like a pick from the right-click menu.
- `import "pomitka"` no longer throws where `process` is undefined, such as a browser module loaded without a bundler.
- A script tag with `data-level="aa"` pins AA, the same way `data-level="aaa"` pins AAA.
- The docs live at https://pomitka.com/docs, with a Markdown version of every page, `llms.txt` and the agent skill for coding agents. The README is now a short overview that links to them.
- `pomitka --help` shows the real defaults of `verify` (the last check's level, WCAG version and scheme) and of `--format` (`github` in GitHub Actions), names every reason behind exit codes 1 and 2, and says that `now --timeout` stops at 120 seconds.
- Rule texts, cards, CLI output and docs use American spelling: color, center, behavior, neighbor, labeled, canceled. `error-identification` now reports `kind: "color"` in finding `data` instead of `"colour"`.
- `contrast` keeps the verdict of text that passed while a drawing or an animation runs over it for a moment, so a "Contrast?" chip no longer appears and goes away by itself. Failures still show at once.
- `contrast` ignores a sprite from another file when its strokes and text can't reach the text it checks, and reads `prefers-color-scheme` in SVG images from the element's own `color-scheme`.
- `non-text-contrast` matches `:empty`, `:nth-child()`, `:has()` and similar selectors exactly and skips `@media` and `@supports` rules that don't apply, so fewer sprite icons are left to `review`.
- `contrast` takes a second, closer look at text over an uneven background. It draws the scene at twice the size and compares the ink with the pixels right beside each letter, not with the whole line box. Text near a dot, an underline, a soft shadow or a faint pattern now passes when every letter clears the threshold there.
- When only part of a text is too faint, its `review` card names the colors and the ratio measured at the weakest spot.
- `contrast` judges links in a see-through sticky header over what lies under the header at the top of the page, and reads an image that leaves empty bars in its box.
- `contrast` waits up to 3 seconds for an image that is still loading under a text before it asks "Contrast?", and checks the text again once the image can be read.
- New improve check `dead-ellipsis` finds text that asks for an ellipsis but still runs past its box, and names the cause: an inline element, a missing `overflow: hidden`, a flex box, or a flex or grid item that can't shrink.
- New improve check `button-type` finds a button in a form that has no `type` and doesn't look like a submit button, such as a menu trigger, a toggle, or a button next to an explicit `type="submit"`.
- New improve check `dialog-scroll` finds an open modal dialog that leaves the page behind it scrollable.
- New improve check `cmd-click` finds links whose click handler opens the page in the same tab while Cmd or Ctrl is held. It needs a real click, so it doesn't run in `pomitka check`.
- `non-text-contrast` judges checkboxes and radio buttons drawn by a pseudo-element or placed on a gradient, where it used to answer `review`. A box on a gradient fails only when it is too faint over every color under it.
- `contrast` passes text beside a line drawn by a pseudo-element that fills the rest of the row, and reads curved SVG strokes near a text more closely.
- `form-group` counts checkboxes as one group only when they have a `value`, so separate checkboxes that happen to share a `name` are no longer reported.
- `focus-lost` also reports a button that disables itself when pressed from the keyboard, which drops focus to the page in Chrome and Safari.
- `focus-appearance` subtracts the part of the outline that `overflow` cuts off.
- `color-scheme` reads the background of a wrapper that fills the page, not only of `html` and `body`.
- `motion-reduced` adds `opacity: 1` or `visibility: visible` to its fix when the element has content and is hidden without its animation.
- `contrast` says nothing about text over a CSS background image until the image has been read, for at most 3 seconds, and keeps a "Contrast?" chip in place while it checks the text again.
- `contrast` keeps its last answer while a part of a fixed or sticky layer moves, for at most 3 seconds, so a "Contrast?" chip no longer blinks when a header or a pinned section animates.
- `contrast` compares text in a fixed or sticky header with other pinned layers where they sit at the top of the page. A pinned section further down or a skip link parked off screen no longer turns the whole header into `review`.
- An animation inside a pinned layer no longer makes `contrast`, `non-text-contrast` and `target` treat that layer as if it covered the whole page.
- `name`, `non-text-contrast` and other checks look at a button again when only something inside it is shown, hidden or restyled.
- The placeholder checks and `name` keep one answer while a script types and deletes a placeholder, or clears it while the field has focus.
- `contrast` leaves text over a looping or autoplay video for `review` while the video is paused off the screen, because another frame follows.
- `contrast` judges a text that fades in as it scrolls into view (`animation-timeline: view()`) at the end of the fade, when the fade ends in the lower two thirds of the screen. It used to answer `review` for every such text.
- `contrast` ignores a page background that changes on scroll when an opaque section lies between it and the text.
- `contrast` judges a text over or inside a gradient that slides (`background-position` in an endless animation) over all the colors of the gradient. A gradient tile smaller than its box no longer counts as see-through when it repeats.
- `contrast` places a gradient stop with a negative position, such as `-60%`, where the browser does. It used to move the stop to 0%, so text on such a gradient or under such a mask could pass or fail by mistake.
- `contrast` shows the painted colors and ratio of a failing text that lies under a translucent layer. The card used to show the page background, sometimes as 1:1.
- `contrast` clips what a sticky or fixed layer holds by the `overflow` of that layer, so content that slides inside a sticky stage no longer counts as a cover for text far above it.
- `contrast` keeps one answer for text on a card that a marquee carries, also while the card is off the page. A fixed dialog, a pinned section or the avatar next to the text no longer count as possible covers there.
- `contrast` reads text beside a scroll box that has nothing to scroll and paints nothing.
- `contrast` follows a page gradient that repeats below the first screen, which happens when `html` is only as tall as the window.
- `contrast` gives text that scrolls over a sticky full-screen layer the same `review` at every scroll position. It used to measure the layer where it stood at that moment and could report a failure or a pass that the next scroll changed.
- `contrast` reads a photo with no date only when it matches the copy on screen or a second load, so an address that answers with another photo each time gives `review`.
- `list` reports a certain failure only when an item has no list around it or a list has no items. An item wrapped in a `div` and a stray element beside real items are `review`, and an empty divider in a list is not reported.
- `aria-children` reports a certain failure only when the container has none of the children its role needs. An extra button beside real tabs is `review`.
- `non-text-contrast` reads the button face that a child element paints under the icon, and leaves an icon that links to another site's home page to `review`, since logos are exempt.
- `non-text-contrast` leaves a radio or checkbox to `review` when its label also draws an icon.
- `placeholder-contrast` skips a placeholder without letters or digits, such as "○".
- `name` asks for a look when the only name is an icon font character, or an svg title that browsers disagree on. `image-alt` asks instead of failing when the image has no source yet.
- `contrast` judges text beside a small caret drawn after it and lifted a few pixels, as in Docusaurus menus.
- A check now finishes on pages that restart a video or an animation again and again.
- `contrast` looks at what lies under a text with a `text-shadow` even when the shadow already makes it readable on its own background. White text with a dark shadow over a bright photo used to pass without a look, and is now `review`.
- `contrast` waits up to 3 seconds for a layer near the text to finish its entrance animation, such as a heading that sharpens out of a blur, before it asks for a look.
- `contrast` reads a page whose `body` sets `overflow` the same way as any other page, so its fixed header is no longer compared with layers further down.
- `contrast` reads background images from another site when that site allows it, and trusts such an image without a date when its server lets browsers keep it for a month or longer. It no longer trusts one that the server forbids to store or redirects to, since each load may show another picture.
- `contrast` reads an image whose shape differs from its box by a fraction of a pixel, and text that crosses the edge of a picture.
- `contrast` ignores what lies under an opaque layer below the text, fully transparent shadows, side lines that a fixed pseudo-element draws down the page, and a neighbor that overlaps the text's box but not its words.
- `contrast` compares a ratio close to the threshold on the colors a screen paints, after rounding to 8 bits per channel, so colors in `oklch` or `lab` get the same answer as their hex twins.
- `contrast` no longer passes a fixed text over a fixed layer that covers it only on one side, or over what a small pinned element paints outside its own box.
- `contrast` decides text over a wide soft glow, such as a colored blob with `blur(80px)` behind a hero, by the lightest and the darkest color the glow can leave there. It used to answer `review` when the glow shared the page with a see-through button or card.
- `contrast` reads an inline `svg` with `overflow: visible` whose shapes run past its box. It used to answer `review` for every text on the page that such a drawing could reach.
- `contrast` decides text over a layer with `opacity` below 1 when nothing inside that layer could change the answer, for example photos that keep moving behind a page at 30% opacity.
- `contrast` counts a `::before` or `::after` that is moved away from its element where it is drawn, and no longer reads a gradient that `background-position` shifts to the side as if it lay under the text.
- `clipped-text` ignores text that waits below its box for a reveal animation.
- `user-select` gives the same answer for a slide at any scale.
- Improve checks finish on pages that never stop changing, and a stylesheet that is still loading no longer hides their findings.
- `contrast` adds up every see-through layer over or under a text, with its shadows, photos and pseudo-elements, before it answers. It used to check them one by one, so two layers that were each harmless could hide a failure.
- `contrast` sees a fixed layer inside a wrapper with `clip-path`, `isolation` or `z-index` as the background of a fixed header. It used to pass such a header over a light photo.
- `aria-ref` no longer turns itself off when a shadow root points at an id with a colon in it, like the ids from React's `useId`.
- `contrast` counts `background-blend-mode`, the strokes and markers an inline SVG draws outside its box, and the full range of a layer whose opacity loops or follows the scroll.
- `contrast` counts the inner shadow of a layer beside the text (`box-shadow: inset`), such as a vignette. It used to ignore it, so dark text under a dark inner shadow passed.
- `contrast` judges text over a `::before` or `::after` whose opacity loops or follows the scroll by its strongest moment, so the answer no longer depends on when the check ran.
- `contrast` weighs a shadow by how far it is from the text, and each layer of a stack by its own strength, so fewer texts near soft shadows are left for `review`.
- `contrast` judges a button over a photo in a pseudo-element it can't copy when the button's fill is strong enough to hold the answer, and ignores an underline collapsed with `scale: 0 1` until hover.
- `contrast` compares header text with a sticky sidebar only over the width the sidebar has, and no longer treats a full-screen background that fades with the scroll as an open dialog's backdrop.
- `contrast` leaves text for `review` while a script keeps the section behind it at `opacity: 0` until you scroll there. It used to compare white text with the page under the dark section that had not faded in yet.
- `contrast` gives the same answer below the first screen and after you scroll there on pages with an empty full-screen canvas, such as confetti or a custom cursor.
- `contrast` sees a `::before` or `::after` of a neighboring element when it is an ordinary block, or when it paints over the text, and measures an inner shadow from the inside of the border, along round corners and at the size `zoom` or `scale` gives it.
- `contrast` no longer applies the opacity loop of a `::before` or `::after` to the text next to it. A pulsing dot or glow used to make readable text fail.
- `contrast` passes text inside a card that an SVG rectangle outlines, such as a light that runs around the border. It used to treat the whole inside of the rectangle as drawn.
- `contrast` ignores the focus ring of a link or button next to the text, so its answer stays the same while focus moves.
- `contrast` reads a drawing part by part. An icon reused with `use`, a photo or a pattern inside an SVG gives `review` only to the text it can reach, not to every text over the drawing.
- `contrast` reads a page background made of gradients that stay in place while the page scrolls (`background-attachment: fixed`) by the range of its colors.
- `contrast` knows where a pseudo-element paints when its host is stretched or turned, and asks for a look when a neighbor's pseudo-element may land on the text.
- `target` keeps a failure in place while the size of the button changes, for example the dots of a carousel. It used to turn into `review` and back with every step.
- `contrast` finds the fill that a `::before` or `::after` gives a button under `zoom` or `scale()`. White text on such a button could fail at 1:1.
- `contrast` checks what lies between a text and a page gradient that stays in place while the page scrolls. White text on a light card used to pass when the gradient under the card was dark there.
- `contrast` reads diagrams whose lines end in arrowheads or dots (SVG `marker`), and tables with collapsed borders. One arrow used to give `review` to every text the drawing could reach, and one bordered row did the same to its neighbors.
- `contrast` counts a gradient on `body` under a pseudo-element with a negative `z-index`. It used to put the gradient on top, so white text on a dark pill could fail and dark text on the same pill could pass.
- `contrast` sees text that runs out of a box with a gradient over the page beside that box.
- `contrast` compares text with a sticky bar inside a scroll box only where that box is, so the verdict of a fixed header no longer changes when a demo window scrolls by.
- `contrast` asks for a look at text over a photo that a script slides behind its section while the page scrolls (parallax). It used to judge the text at the top of the page, where the photo had not reached it yet.
- `contrast` asks for a look at text whose `opacity` a script drives through a custom property, such as a footer that fades in while the page scrolls. It used to report the faint text in the middle of the fade as a failure.
- `contrast` leaves masks, filters and other templates of an open SVG drawing out of its size, so a drawing no longer reaches text far away from it when the page scrolls.
- `contrast` reads a gradient behind inline text where each word sits on it. White words on the light end of such a gradient used to pass.
- `contrast` skips text for screen readers that is clipped to nothing with `clip: rect(0, 0, 0, 0)`, which used to block a closer look at the words next to it.
- `contrast` copies only the shapes of an inline `svg` that reach the text, so a large illustration or a pattern with hundreds of shapes no longer turns the text next to it into `review`.
- `contrast` asks about text that an animated SVG shape can travel over, also while the shape is far away from it.
- `contrast` follows the browser on what clips a text: `overflow` on an inline element clips nothing, and a query container does not hold absolutely positioned text. Tooltips and badges in such boxes used to pass without a look.
- `contrast` sees a sticky layer under a text of the same section, such as a photo that stays in place while the headline scrolls over it. The section's own background used to hide the layer from the check, so faint text could pass.
- `contrast` checks many texts over one large inline SVG faster. A page with 300 texts over a drawing of 3,000 shapes takes about 0.2 seconds instead of 3.
- `contrast` no longer counts the background of a scroll box under absolutely positioned text that has left the box.
- `contrast` looks inside a scroll area that sits in a sticky or fixed layer under a text. A dark carousel there used to be missed, so dark text passed and light text failed.

## 0.0.3 (2026-12-15)

- pomitka is now licensed under PolyForm Shield 1.0.0 instead of MIT. You can use it for free in any project, commercial ones included, and change it and ship it with your app, but you can't use it to build a product that competes with pomitka. Versions 0.0.2 and earlier stay under MIT.
- `contrast` decides text over layered backgrounds by replaying the paint stack: it copies the layers under the text, lets the browser draw them and reads the pixels behind each line. Text over gradients, tints, shadows, frosted panels, blurred layers, pseudo-elements, canvases, videos and colors outside sRGB now gets a verdict where it used to be `review`. Safari keeps the verdicts from styles alone.
- Contrast findings report the colors and the ratio the browser painted, not the ones the styles suggest.
- `contrast` judges text that scrolls over a fixed background by the part of it the text can reach, and text that a looping marquee carries under a mask along its whole path, so the verdict no longer depends on the scroll position or on when the check ran.
- `contrast` also decides text cut by an edge fade, text filled with a gradient, text behind `blur(0px)`, sidebar items under a fixed header fade, pills filled by a blended pseudo-element and text under a script-driven opacity, and skips text inside `clip-path` screen-reader-only wrappers.
- `placeholder-contrast` compares the background with the line the placeholder paints in, not with the whole input.
- `non-text-contrast` follows `<use>` sprites in the same document, reads white masks, and judges switches and icon segments by their parts.
- `target` measures wrapped inline targets line by line, judges targets in inner scrollers wherever a scroll can bring them, and counts text beside a target only when it sits on the target's line.
- `aria-required` exempts only the attribute an element's native semantics supply, so `<h2 role="checkbox">` without `aria-checked` is now reported.
- `transition-all` explains why `transition: all` is a problem instead of suggesting the same replacement for every element.
- Page rules run again when the page scrolled or changed while they measured, so their findings no longer stay at `review` by chance.
- `createPomitka()` on a document without a `<body>` returns an instance that reports an `error` event instead of throwing, and `pomitka check` exits with 3 on such a page.
- No ring is drawn for a field hidden inside a collapsed box with `overflow: hidden`, chips stay off other rings and raised panels, and every ring keeps its chip.
- Extension: a page without a `<body>` shows a count of 0 instead of failing.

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
