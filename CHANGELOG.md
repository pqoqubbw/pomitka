# Changelog

Every release of pomitka, newest first. The npm package and the Chrome extension share one version. The `/release` skill adds each entry, and the GitHub release copies it. The extension zip of each version is under GitHub releases as `extension-v*`. The site shows the same list at https://pomitka.com/docs/changelog.

## Unreleased

- pomitka no longer makes a page scroll sideways. Rings in a carousel or a tab strip at the edge of the page used to widen it, for example by 42 px on tailwindcss.com. Its layers are now cut at the page's own size.
- `contrast` asks fewer needless questions: 4 instead of 22 on tailwindcss.com, and 1 instead of 7 on an MDN reference page. It now judges a dot pattern or a gradient together with a thin ring drawn over it, puts a highlight behind a word under that word, and leaves out a border that stays clear of the letters.
- `contrast` no longer asks about text in an opaque sticky bar because a sticky sidebar passes under the bar. 0.0.4 did.
- `contrast` finds unreadable text on a `::before` or `::after` that has a picture over a fill. It used to compare the text with the fill, which the picture hides, and reported nothing.
- The first check of a page uses 20% to 33% less CPU than in 0.0.4 on MDN, Base UI, Wikipedia and Supabase, and about the same on react.dev. When a background picture loads late, only the texts near it are checked again, not the whole page.
- New check `label-in-name` (WCAG 2.5.3) finds a button or link whose accessible name leaves out the words people see on it, such as "Shop now" named "Last minute gifting". It reports only what it can prove and never asks.
- `contrast` no longer fails a heading over a picture that a script loads later, while a stretched one-pixel image holds its place. Older versions of `next/image` do this, as on backtrace.io. It asks until the picture arrives.
- `contrast` asks about text over a blank placeholder picture while `data-src` or `data-srcset` names another picture. On honor.com white card titles over an empty `placeholder.png` failed at 1:1 until the script loaded the photo.
- A check that a scroll interrupts no longer mixes positions from before and after the scroll. White text over a dark photo on att.com failed at 1:1 for about two seconds, because the check looked for the photo in the wrong place.
- `contrast` no longer fails text on cards that a script moves in every frame. The text and the card behind it could be measured in different frames, and a row of 400 moving cards gave up to 245 failures at 1:1 for a moment. A wall of cards that a CSS animation moves kept such failures for good.
- `contrast` counts a page dimmed by a pseudo-element, such as `body::after`, as one finding. The cookie bar on intentiq.com darkens the page this way, and 73 texts behind it failed.
- `name` reports a `<button role="combobox">` that has text and no label. Its text is the chosen value, and a combobox takes its name only from a label. The language picker on snap.com passed.
- `contrast` no longer judges text that a mask hides completely. On jfrog.com lines that fade in on scroll failed at 1:1 before they showed.
- `name` asks instead of failing a link whose only picture is hidden, lazy and still without a source, as on refero.design. The picture has an `alt`, and it names the link once it loads.
- `contrast` no longer shows a ratio against the wrong background in a section the browser has not laid out yet, when a layer next to the section paints its background. doughguy.co showed 1:1 for a footer heading that is 2.9:1. It asks until the section is laid out, then fails with the right numbers.
- Checks on controls in a sticky bar no longer change their answer while the page scrolls when a `<noscript>` or another element without a box stands before the bar, as on ae.studio.
- `contrast` checks the text of a submit or reset button without a `value`, where the browser writes "Submit" or "Reset" itself. endpointdev.com and quovadisglobal.com have white on a light accent color there, and it reported nothing.
- `non-text-contrast` asks instead of failing an icon in a control that a class such as `is-disabled` marks as inactive, as `contrast` already does for text. WCAG exempts inactive controls. The carousel arrows on code27.co are an example.
- `zoom`, `lang` and `title` no longer wait forever on a page that never finishes loading, for example because an ad request hangs. Once the HTML is parsed, they wait at most 10 seconds. On championat.com they reported nothing.
- `non-text-contrast` stays quiet about an icon in a section that waits at 1% opacity until it scrolls into view, as on trustz.app, and asks while a section is almost faded out. It failed such icons at 1.01:1.
- Pages with many animations check faster. On a page with 400 animated lines the longest task went from 284 to 68 ms.
- `non-text-contrast` checks an icon button again when something appears or changes behind it. It used to keep its first answer, so white window dots over a dark picture that arrived late stayed a failure on birdie.so.
- `contrast` no longer fails a testimonial wall or a ticker that waits on pause at the faded edge of its box, when the copies in it stand a little off the length of the loop. pulumi.com showed it.
- `contrast` judges text in a table with scroll shadows, in a header cell with an ellipsis next to a column divider, and in a mockup scaled by a transform that has a thin ring on top. The Ant Design table page went from 337 questions to 6.
- `contrast` checks every card of a ticker or a testimonial wall that moves by itself. Each one gets its answer when it reaches the middle of the box. Until now only the cards in view during the first check were read.
- `contrast` says so when an inner shadow of a button is what it can't read. It used to blame a pseudo-element.
- `clipped-text` stays quiet when the rest of the text can be seen: in a ticker or a slider that carries the text through its box, in a box that opens on click or animates its height, and in a picture made of text with `role="img"`.
- `target` finds a small target next to one that sits in a clipped box, such as the 14 by 10 px vote arrows on Hacker News. It used to stay silent.
- `link-in-text` compares links with see-through text colors, such as `rgba(33, 37, 41, .75)` in Bootstrap, when it knows the background.
- `aria-prohibited` fails `aria-label` on `legend`, `figcaption`, `abbr`, `kbd`, `cite`, `mark` and `var`, as ARIA in HTML asks.
- `aria-allowed` fails `aria-expanded`, `aria-level`, `aria-posinset` and `aria-setsize` on a row outside a treegrid.
- `role-allowed` knows the roles that `dl`, `audio`, `video`, `object`, `search`, `area` and a `figure` with a caption can take, and accepts the book roles such as `doc-chapter` on `section`. It asks once per table when a row, a cell or a header has a role such as `button` or `checkbox`, because the role takes that part out of the table.
- `contrast` reads the text of a closed `<select>`, such as a gray "Choose a country" on a light field. It used to skip selects.
- pomitka checks again when someone picks an option or ticks a radio or a checkbox. Tabs, accordions and themes that CSS switches with `:checked` change nothing in the DOM, so their content stayed unchecked. A form reset is checked too.
- `contrast` holds its answer while the page scrolls by half pixels or grows far below the text. On long pages some findings used to change between `certain` and `review`.
- `contrast` no longer asks about a skip link that waits above the screen when the page scrolls under a frosted header, as on hypersolutions.co. It compares a fixed link with a fixed header where both rest.
- `contrast` asks about text over a photo that a script loads on scroll. Until it loads, the browser draws the alt text in a small box, and white titles on hyundai.com were reported as 1:1.
- Selectors in reports start from a `data-testid` only when it is unique on the page. A repeated one used to point at the wrong element and give two findings the same id.
- `target` no longer fails a link in a sentence when the whole card around it is a link too. It asks about a small target that sits inside a larger one, where a near miss presses the larger one.
- `target` is certain about small carousel dots that sit on top of a picture or under a closed backdrop with `pointer-events: none`. It used to ask whether something covers them.
- `empty-heading` asks about a heading that holds only an icon font character.
- `target` finds small links in a footer or a menu that sits outside a wrapper with hidden overflow. It used to take them for cut off, as on valvesoftware.com. It no longer fails links in a closed drawer beside a page that hides its overflow, or links slotted into a closed box of a web component.
- `flashes` no longer takes a block that fades in with the scroll for a flash. A script that moves `opacity` on every frame restarts the transition each time, and the rule counted end values the page never showed. The same goes for a delayed transition that is canceled before it starts. An overlay that fades and hides at once counts as one change, not two.
- `hidden-focus`, `positive-tabindex` and `keyboard-trap` skip an element with `display: contents`, because browsers never move focus to it. Framer puts such wrappers around links, and `hidden-focus` failed them on whereby.com.
- Rings stay on their elements when the page or a scrolling box uses CSS `zoom`. Tilda sites scale their blocks this way, and a ring in such a slider was cut off. On a zoomed `html` every ring was away from its element.
- `label-in-name` reads a label that sits next to an icon marked `role="presentation"`, and a label that is the only thing in a flex or block box. A link "Member Login" named "Opens in a new tab" used to pass. It also reads a label with an article in it: "Find a Service" named "Search services" is a failure.
- Rings stay on a card with `position: sticky` that never sticks because `html` and `body` both hide their overflow. They used to slide off the card and disappear while the page scrolled.
- `contrast` reads a tall round background by its real outline. It used the square that fits inside the circle, so white text near the end of a red ellipse on pulse.red was reported as 1:1.
- `contrast` asks about text over a picture that stays hidden until a script loads it, as on geotab.com. It used to fail the text on the empty card.
- `contrast` keeps the answer it gave while a text was on screen when a scroll script restyles it off screen. The header of pulse.red changed between a pass and a failure as the page moved. The text is checked again when it comes back.
- `contrast` asks less about text in a box that can scroll sideways. It now reads pictures and the page's own background under such a box, and pictures that repeat at a fractional size. On affinipay.com 12 questions are left of 42, on margex.com 25 of 54.
- `contrast` judges text over a background picture that takes longer than 3 seconds to load when the server sends the picture without a date. The question used to stay even after the picture arrived.
- `label-in-name` checks a control that has a small icon without a name next to its words, and leaves code samples out.
- `target` no longer fails a skip link that `clip: rect(1px, 1px, 1px, 1px)` hides until it gets focus, as on aftershoot.co.
- `label-in-name` also checks a link with `overflow: hidden` that sits in a line of text, and a control whose icon is an SVG with `role="img"` and no name. devfolio.co has a "Contact us" link named "Copy email address".
- `contrast` shows the right ratio for text over a moving, blurred glow. A see-through end of the gradient counted as if it were solid, so white on white on dealmaker.tech read 2.11:1.
- `label-in-name` reads two more kinds of labels. The "Privacy policy" link in cookie notices like the one on husqvarna-motorcycles.com starts with a line break from CSS, which was taken for a letter. The "Explore now" buttons on cohere.ai set their only words in larger type.
- `contrast` asks when text shares a gradient with a `content-visibility: auto` section the browser has not laid out yet. The section stretches the gradient once it is laid out, so light text could fail on the light part and end up on the dark one. The text is checked again when the section is ready. The same goes for a gradient on a layer or a pseudo-element behind both, for a mask around both, and for a sidebar, a table cell or a pinned panel that grows with the section.
- `label-in-name` checks a link in a line of text that is one whole sentence, up to 20 words. The cookie notice on applitools.com has "Please read our cookie policy for a more detailed description." named "More information about your privacy".
- `label-in-name` reads labels with a contraction, such as the "Let's talk" link on scoutnetwork.io named "Email ScoutNetwork partnerships". It no longer fails "We're hiring" named "We are hiring", and it leaves out links that a box around them cuts off. It also reads a label with its own font weight, as on the cookie buttons of nbank.de, and a label with a sign such as "›" next to it.
- `label-in-name` reads a label next to an icon when it opens with the same word as the name. The "Visit Site" links on nic.design are named "Visit Airbnb.design". Other words beside an icon can be a status or a value, so it leaves them out.
- `zoom` splits the viewport meta tag at spaces, as browsers do. onthemarket.com has `user-scalable=yes width=device-width` without a comma, and it was reported as blocking zoom. When semicolons make browsers read the tag in different ways, as in `width=device-width;user-scalable=no`, it asks instead of failing.
- `link-in-text` counts an arrow at the end of a link, as in "our full range of services →" on websitepulse.com, as a sign other than color.
- `link-in-text` checks links in text with a see-through color on a page that sets no background, and on a see-through box over a known color. qlub.io has one, and it reported nothing.
- `contrast` keeps its answer in a `content-visibility: auto` section that scrolls away when the section holds a style element or a slide wider than itself. On pulsetto.tech and airbus.com a failure turned into a question on the way down.
- `name` fails a link that holds only a video, as on wikifactory.com. The text inside the `<video>` tag for browsers that can't play it used to count as the name. It asks about a link that holds only a no-break space and has a `title`, as on newsman.app, because browsers read that title as a description. It no longer fails a button around a field with a placeholder, because browsers take the placeholder as its name.
- `contrast` asks instead of failing when text can hardly be seen and lies over an empty box with an aspect ratio, which may still get a picture or a video. On huly.io the video arrives on scroll, and until then white text read 1.07:1.
- `contrast` no longer asks about text far from a thin decorative line that has a soft shadow. On gmass.co a dotted line runs down the whole page, and an answer turned into a question once the line appeared.
- `contrast` asks about text that an animated drawing can cross. The answer used to depend on where the drawing stood during the check. A drawing that only pulses, turns in place or moves too little to reach the text changes nothing.
- `contrast` no longer asks about a sticky header whose soft shadow lies under its white fill, as on stand-prive.com. The question came and went with the scroll.
- `contrast` asks about text over a picture that `content: url()` or a gradient in `content` puts into a `::before` or `::after`, also when the picture arrives late. It used to compare the text with the color behind the picture. It also reads the `::before` and `::after` of a wrapper with `display: contents`.
- `contrast` asks instead of failing when light words lie on a light page over an empty layer or a see-through canvas that covers the whole block. On iverify.io a script puts a dark canvas into such a layer on scroll, and white headings were reported as 1.04:1 to 2.24:1.
- `contrast` knows that a modal dialog, a popover and a fullscreen element paint over the page whatever its `z-index` values are. On databank.com blocks that move on scroll turned a failing "Deny" button in the cookie dialog into a question, and words in a popover without a fill over a block with a `z-index` were not checked at all.
- `contrast` asks once about a popup that dims a page whose `body` is `position: fixed`, the usual way to stop scrolling behind it on iOS. On chatplace.io it asked about every text under the popup.
- `contrast` asks instead of failing when a carousel slide waits at 10% opacity to be shown and the carousel itself can take focus, as on hyperice.es. It took the whole carousel for a control and called about 60 texts failures.
- `contrast` asks about text in an open dialog or popover without a fill of its own when another open one paints in the same spot. The one opened last is on top, and the page has no record of the order, so it used to pick one and could be wrong.
- `contrast` keeps its answer for text beside a floated `::before` or `::after`, such as a quote mark or an icon that hangs in the margin. The same goes for a list whose floated icons are taller than its rows.
- `contrast` shows the colors of the page when text fails over a layer it can only bound, such as a glow with a 250px blur. On ipinfo.io it named a dark gray background nobody sees, with 3.86:1 instead of 3.26:1.
- `contrast` reads no gradient on the page while a fixed `body` leaves the page without height, because browsers don't paint it then.
- `contrast` no longer takes a whole page for disabled because of a class on `<html>` or `<body>`. The Google and Adobe font loaders put `wf-montserrat-n4-inactive` there when a font does not load, and failures turned into questions, as on customerlabs.co.
- `contrast` asks about text over an image whose loader keeps the address in `lazy-src` or another attribute without `data-`. On archiproducts.com white headings were reported as 1.06:1 until the photo behind them came.
- `contrast` judges text over a sticky layer along the whole way the layer travels. On interval.com the answer for the header changed with the scroll offset, because the page draws a canvas in such a layer.
- `contrast` asks once about a sentence whose words or letters light up one by one on scroll. indigo.ai wraps each word in its own element, and one sentence got 39 questions. The question stays on the first word that has not lit up yet.
- `target` no longer measures a link against one in a `content-visibility: auto` section that the browser has not laid out yet. On tomorrow.io the footer lay over a picture until the page was scrolled, and the "Blog" link was reported as too small.
- `target` waits for the lazy image in a link before it calls the link too small. On versiti.org the app store badges had no width until they loaded. When the link has words too, it asks.
- `contrast` asks about text on a section whose photo comes from a CSS variable that a script on the page sets later, which is how WP Rocket loads backgrounds. On serveravatar.com white headings were reported as 1:1.
- pomitka looks at the layers of the page again when the page grows in the middle of a check, for example when a late picture pushes the rest down. It used to go on with the old positions, so text over a card could fail against the background beside it. `target` measures two buttons again when they moved apart while it was reading them.
- `contrast` checks text again when a video under it takes its real size. A lazy video grows when its poster or its first frame arrives, and labels over the videos on synthesia.io failed for a moment against the background beside the video.
- `contrast` keeps its answer for sticky text when a looping wall of cards slides inside its own clipped box elsewhere on the page. On onepage.io a failure turned into a question on scroll.
- `target` no longer asks about small links under the backdrop of a closed dialog that is hidden with `visibility: hidden`. Such a layer paints nothing and catches no click. basketball-reference.com went from 304 questions to 187 failures and 46 questions.
- `target` finds small links that stand too close in cells with `overflow: hidden` when the text runs a few pixels past the cell. It used to stay silent there. It no longer fails two links whose centers are 23.98 px apart, because layout rounding alone can make that difference.
- `contrast` no longer says "within rounding of the threshold" about text that is far above it. A heading at 12:1 over a soft shape on billo.app got that reason.
- `placeholder-contrast` stays quiet about a field in a section that waits at 1% opacity until it scrolls into view, and asks while a section is almost faded out. The newsletter field on openelab.io failed at 1:1.
- `name` and `empty-heading` ask about a button, link or heading whose whole name is one letter that an icon font draws as a picture. The carousel arrows on yallakora.com are named "i" and "j".

## 0.0.4 (2026-12-26)

- `contrast` was tried on more than a thousand real sites, and most of this release fixes what they showed: false `certain` findings and needless "Contrast?" questions. On 18 well-known pages it now asks 153 times where 0.0.3 asked 255 times.
- `contrast` compares the ink of each letter with the pixels right beside it when a background is uneven, so text near a dot, an underline, a soft shadow or a faint pattern passes when every letter is readable. When only a part of the text is too faint, the card names the colors and the ratio at the weakest spot.
- `contrast` reads many backgrounds it used to leave for `review`: photos and other background images, still GIFs, inline SVG with `<use>`, patterns and markers, gradients fixed to the screen, frosted glass, `border-image`, noise and grain layers, blurred glows, and drawings in `::before` and `::after`.
- `contrast` adds up every see-through layer over or under a text, with its shadows and the opacity of its wrappers, before it answers. Some text that used to pass now fails or asks, because two layers that were each harmless could hide a failure.
- `contrast` compares text in a fixed or sticky header, a sidebar, a drawer, a carousel or a pinned section only with layers that can really meet it, and gives the same answer at every scroll position.
- `contrast` waits for images, fades and entrance animations for a few seconds before it answers. Chips no longer flicker while something moves over a text, and text that the page has not finished showing no longer fails.
- `contrast` counts a page dimmed by a cookie banner as one finding, and skips text in closed menus, drawers and accordions until they open.
- `contrast` reads colors the way the screen paints them: a ratio close to the threshold is compared after rounding to 8 bits, and `color(rec2020 …)` follows the formula of the browser.
- New improve check `dead-ellipsis` finds text that asks for an ellipsis but still runs past its box, and names the cause.
- New improve check `button-type` finds a button in a form that has no `type` and doesn't look like a submit button.
- New improve check `dialog-scroll` finds an open modal dialog that leaves the page behind it scrollable.
- New improve check `cmd-click` finds links that open the page in the same tab while Cmd or Ctrl is held. It needs a real click, so it doesn't run in `pomitka check`.
- `non-text-contrast` judges checkboxes and radio buttons drawn by a pseudo-element or placed on a gradient, and icons on a button face that a child element paints. It leaves an icon that links to another site's home page to `review`, since logos are exempt.
- `list` and `aria-children` report a certain failure only when the structure is missing as a whole. An item wrapped in a `div` or an extra button beside real tabs is `review`.
- `name`, `empty-heading` and `image-alt` ask instead of failing while the text is hidden for a scroll animation or the image has not started to load. `name` also asks when the only name is an icon font character.
- `hidden-focus` sees a modal dialog inside a shadow root, such as a consent banner. It used to report every link behind the dialog and now asks once.
- `form-group` counts checkboxes as one group only when they have a `value`, `focus-lost` reports a button that disables itself when pressed from the keyboard, `focus-appearance` subtracts the part of the outline that `overflow` cuts off, and `clipped-text` finds text cut by the standard `line-clamp`.
- `target` keeps one answer for a small footer link when a fixed header with a larger link to the same page slides away on scroll, as on magnumphotos.com.
- `target` and the placeholder checks keep one answer while a carousel resizes its dots or a script types a placeholder.
- A native `popover` is checked when it opens, and a check now finishes on pages that restart a video or an animation again and again.
- The first check of a page uses more CPU than in 0.0.3, about 1.5 times as much on six pages we measured, because `contrast` looks at more of what lies under a text.
- Rings follow what you see: the words instead of an empty wide box, each line of a link that wraps, and the box drawn in place of a hidden checkbox.
- `pomitka check` prints an indented `fix:` line under every finding, and with `--all` a `why:` line under what to review. `--limit` now counts findings, not lines.
- `pomitka check` starts its final check no earlier than 2 seconds after load, so data a page fetches after load is in the report. When no server answers, it waits up to 10 seconds instead of 60.
- `pomitka check` fails a URL that lands on another page (`redirected`) or on a sign-in (`auth_required`), both with exit code 2. It used to report the findings of the page it landed on. A redirect to a page inside the requested one is still checked.
- `pomitka check` refuses a local dev server that runs another project (`wrong_server`, exit code 2) when the server uses `pomitka/vite`. `--base` or `POMITKA_BASE` picks another server for one run, and `--insecure-localhost` accepts a self-signed certificate on localhost.
- `pomitka verify` reruns every route in `pomitka.config.json`, not only the pages of the last check. Findings on a page or in a scheme the last check did not cover count as still there, not as new.
- `pomitka.config.json` takes `scheme` (`light`, `dark` or `both`), and `pomitka init` sets `both` when your styles have a dark mode. With `both`, a finding that measures differently in the other scheme shows both results.
- `pomitka now` reads only a tab that is open now, tells a fixed finding from one whose element is gone, and connects your tab with fewer steps. When no tab answers, it says why.
- `pomitka init` adds the static routes of Next.js and TanStack Router to the config and sets up monorepos. Run it again to update the agent skill it wrote; a skill you edited stays. With `--hook`, the hook asks the agent only about issues that are new in its session.
- `error-identification` now reports `kind: "color"` in finding `data` instead of `"colour"`. Rule texts, cards and CLI output use American spelling.
- `import "pomitka"` no longer throws where `process` is undefined, and a script tag with `data-level="aa"` pins AA.
- Confirm fixes in Settings copies `npx pomitka verify`, which runs. It used to copy a command that `verify` refuses.
- The docs live at https://pomitka.com/docs, with a Markdown version of every page and `llms.txt`.
- Extension: the level picked in Settings is saved and updates the toolbar tooltip, like a pick from the right-click menu.
- Extension: `contrast` reads background images that loaded before you turned the extension on.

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
