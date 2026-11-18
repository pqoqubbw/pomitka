---
name: pomitka
description: Find and fix accessibility problems in a web app with the pomitka CLI. Use when asked to fix accessibility, a11y, contrast, ARIA, focus or target size issues, or to make a page pass WCAG AA or AAA, in a project that has pomitka installed or a running dev server.
---

# pomitka

pomitka checks the running app in headless Chrome and reports problems in two tiers. `certain` is a real failure. `review` means pomitka could not decide and a person has to look. Fix every certain issue. Leave review issues to the user unless they ask.

## Loop

1. Start the dev server if it isn't running. If the project has `pomitka.config.json`, the URLs come from there. Otherwise pass them: `npx pomitka check http://localhost:3000/ http://localhost:3000/settings`.
2. Run `npx pomitka check` and read each line: the rule, what is wrong, the component or element, and a CSS selector that finds the element. Issues inside an iframe end with `in frame <url>`; the selector is relative to that frame's document.
3. Fix the source, not the DOM. Find the component with the selector and the component name, then change the JSX, template or stylesheet.
4. Run `npx pomitka verify`. It reruns the same pages and lists what is fixed, what is still there and what is new.
5. Repeat until `verify` exits 0. Stop after five rounds and report what is left and why.

`check` and `verify` list a finding under `hidden` when it went away only because its element was hidden: aria-hidden, inert, display, visibility, opacity, a 1px size or clip, a position off the page, font-size 0, transparent text, or a new `role="presentation"` or `tabindex="-1"`. That is not a fix, and both commands keep failing until the hiding is undone. If the element really is decorative, say so to the user; only they clear the list by deleting `.pomitka/hidden.json`. Findings under `removed` went away with their element; make sure the element was meant to go.

Add `--level aaa` when the user asks for AAA. `--json` prints the full report, with the fix text and code for each issue.

## How to fix

- Contrast: change the colour token or variable the text uses, not one element, and list the other places that use it. The fix line suggests an oklch colour that reaches the ratio. Keep the hue.
- Missing names: give the control visible text, or `aria-label` when it is icon-only. Fields need a `<label>`.
- Images: write real alt text. Use `alt=""` only for decoration.
- Target size: make the control at least 24 by 24 CSS px at AA (44 at AAA), or add space around it.
- ARIA: use the role or attribute the fix line suggests. Prefer the native element (`<button>`, `<a href>`) over a role.
- Focus: give `:focus-visible` a visible outline or ring on the element itself. Keep focused elements out from under sticky headers with `scroll-padding-top`.
- Links in text: a link inside a sentence needs an underline (or another non-colour cue) unless its colour differs from the text by 3:1.
- Visible label and name: when a control has `aria-label`, it must contain the words the user sees, in the same order.
- Autocomplete: use the exact token the fix line suggests (`given-name`, `email`, `postal-code`).
- Pasting passwords: never block paste in login password fields.
- Build errors: when `check` prints a Vite or Next.js error overlay, fix that error first. The file and line are in the printed text.

## Never

- Never hide a problem to make it pass: no `aria-hidden`, `display: none`, `opacity: 0`, `role="presentation"`, `tabindex="-1"` or removing the element, unless the element really is decorative or unused.
- Never remove routes from `pomitka.config.json` or lower the level to make the check pass.
- Never patch the page at runtime or inject styles to beat the check.

## Exit codes

- 0: no certain issues.
- 1: certain issues remain.
- 2: wrong arguments or no URLs.
- 3: the page or the build failed. Fix the error it prints first.
- 4: no Chrome found. It prints how to install one.
- 5: the check didn't finish. Run it again.
