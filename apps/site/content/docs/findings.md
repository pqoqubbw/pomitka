---
title: Findings
description: Each problem pomitka finds is one object. This page lists its fields and how its tier is decided.
---

## Read findings

```ts title="log.ts"
await pomitka.settled();

for (const finding of pomitka.json()) {
  console.log(finding.tier, finding.rule, finding.selector);
}
```

`json()` and `report().issues` return one object per finding, of the exported type `IssueJson`. The command line's `--json` output uses the same fields. `issues()` returns the live findings with their elements.

## Fields

### Check and verdict

:::fields
- `id` `string`

  Built from the rule, the element's selector and, for rules that report one, the attribute, so it stays the same between checks while the selector does. Pass it to `answer()`.

- `rule` `string`

  The rule id, such as `contrast`.

- `tier` `"certain" | "review" | "improve"`

  How sure pomitka is. See [Tiers](#tiers).

- `answered` `"fine" | "bug"` optional

  `"fine"` when someone ignored the finding, `"bug"` when someone confirmed it. See [Ignoring from code](/docs/ignoring-from-code).
:::

### Which criterion

:::fields
- `level` `"a" | "aa" | "aaa"`

  The WCAG level of the criterion.

- `wcag` `string`

  The criterion, such as `1.4.3`. Empty for improve findings.

- `since` `"2.0" | "2.1" | "2.2"` optional

  The WCAG version that added the criterion.

- `spec` `Source`

  What the finding rests on: `"WCAG 2.2"`, `"WAI-ARIA 1.2"`, `"ARIA in HTML"`, `"ARIA 1.3 ED"`, `"AccName ED"`, `"HTML-AAM WD"`, `"APG"` or `"platform guideline"`.
:::

### What to change

:::fields
- `headline` `string`

  What is wrong.

- `reason` `string` optional

  For review, why pomitka could not decide.

- `data` `Record<string, string | number>`

  The measured values, such as the colors and the ratio.

- `fix` `{ text, code? }`

  The change to make, and the code for it when there is one.
:::

### Which element

:::fields
- `selector` `string`

  A CSS selector for the element. It starts at the element or the nearest ancestor with a unique `data-testid` or `id`, so adding one keeps the selector and the `id` stable when the page around it changes. `>>>` marks a step into a shadow root, as in `shop-card >>> button`: find the part before it, then look for the rest in that element's `shadowRoot`.

- `element` `string`

  The tag with its id and first two classes, such as `button#save.btn`.

- `component` `string[]`

  Up to two React component names around the element, nearest first. Empty outside React.

- `rect` `{ x, y, width, height }`

  The element's box in page coordinates, in whole pixels.

- `text` `string`

  The element's text, up to 60 characters. Empty for inputs and text areas.

- `markup` `string`

  The element's opening tag followed by its text, up to 300 characters. Attribute values are kept only for safe attributes, such as `id`, `class` and `role`.

- `frame` `string` optional

  The URL of the iframe it was found in. Only `check` and `verify` set it.
:::

## Tiers

:::tiers
- `certain`

  A definite failure. It always rests on WCAG 2.2, WAI-ARIA 1.2 or ARIA in HTML.

- `review`

  pomitka could not decide. Findings based on a draft, such as ARIA 1.3, AccName or HTML-AAM, or on the ARIA Authoring Practices are always review.

- `improve`

  A provable problem outside WCAG. It never counts as a WCAG failure or toward the command line's exit code.
:::

## Answers that come later

pomitka can't judge some elements until the page is ready. It checks them again by itself, so a finding can change its tier or go away without an edit:

- A picture under the text hasn't loaded. The text is review, or has no finding yet, until the picture arrives.
- Text in almost the color of its background hasn't scrolled into view. It is review until it has been on screen for 1.5 seconds, because pages often load a picture once such a section scrolls into view. Text in exactly the color of the plain fill it lies on stays review, because pages also hide words this way on purpose.
- An opaque layer fills the whole window, such as a full-screen menu or a welcome screen. Text, icons, placeholders and small targets behind it are checked after it closes. In `check` nobody closes it, so see [Pages with a cookie banner](/docs/check-and-verify#pages-with-a-cookie-banner).

## The page behind an open dialog

The backdrop of a dialog, a cookie banner or a menu changes no finding of the page. pomitka judges the page behind a layer that dims or blurs it as if the layer were closed. A layer counts as a backdrop when it holds a dialog, or when it catches the clicks meant for the links and controls behind it.

The exception is content the dialog makes `inert` or `aria-hidden`. Screen readers can't reach it, so text there isn't checked until the dialog closes, and controls that Tab can still reach there get one `hidden-focus` question.

A tint that blocks no control may be part of the page, like the shade over a hero photo. Text behind it gets one question.

## One finding for many elements

When one cause keeps pomitka from deciding about many texts, `contrast` gives one review finding instead of one per line. This happens with a layer that hides the page or tints it without blocking a control, a block under a blur, a list or code block that fades at its edge, a card that looks disabled, a long section the browser has not laid out yet, and a sentence whose words light up one by one. Look at all the text it covers before you ignore it.

## Settings and tiers

`wcag: "2.1"` turns findings for the nine criteria added in 2.2 into review, with the reason "a WCAG 2.2 criterion, not part of WCAG 2.1". Those criteria are 2.4.11, 2.4.12, 2.4.13, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8 and 3.3.9.

`targetSize: 44` reviews targets under 44 px against 2.5.5, an AAA criterion, even at level AA. `48` also reviews targets between 44 and 48 px, with `spec: "platform guideline"`.
