---
title: Options
description: What you can pass when you start pomitka, and where it runs.
---

## Example

```ts title="src/main.ts"
import { start } from "pomitka";

start({
  level: "aaa",
  ignore: [".chat-widget"],
  live: false,
});
```

`<Pomitka />` takes the common options as props. The options in the second list work only when you call `start()`.

## Common options

### Which standard

:::fields
- `level` `"aa" | "aaa"` default the level saved in Settings, else "aa"

  The WCAG level. Setting it in code locks the level in [Settings](/docs/the-badge-and-settings#settings).

- `wcag` `"2.1" | "2.2"` default "2.2"

  With `"2.1"`, findings for criteria added in WCAG 2.2 become review. See [Settings and tiers](/docs/findings#settings-and-tiers).

- `targetSize` `24 | 44 | 48` default 24

  `44` or `48` also reviews targets smaller than that.
:::

### What it checks and shares

:::fields
- `root` `Element` default document.body

  Check only this element and what is inside it. `<Pomitka />` takes a ref.

- `ignore` `string[]` default []

  CSS selectors to skip, on top of `data-pomitka-ignore`. A selector the browser can't parse is left out. See [Skip by selector](/docs/ignoring-findings#skip-by-selector).

- `rules` `readonly Rule[]` default all rules

  The rules to run. Filter the exported `RULES` list by rule id, such as `RULES.filter((rule) => rule.meta.id !== "contrast")`. [All checks](/docs/checks) lists the ids.

- `live` `boolean | { port?: number }` default true

  Let coding agents read this tab with `pomitka now`. `false` turns it off. `{ port }` changes the port of the local service, 7457 by default. See [The tab you have open](/docs/the-tab-you-have-open).
:::

## Only in start()

:::fields
- `force` `boolean` default false

  Run on a page that isn't [local](/docs/options#where-it-runs).

- `overlay` `boolean` default true

  Draw rings, chips and the badge. With `false` the checker runs without them.

- `expose` `boolean` default true

  Put the instance on `globalThis.pomitka`, so you can use it from the browser console.

- `answers` `AnswerStorage` default localAnswers()

  Where ignored findings are kept. See [Where answers are kept](/docs/ignoring-from-code#where-answers-are-kept).

- `id` `string` default "default"

  Names the instance. Calling `start()` again with an id that is already running stops the old instance.
:::

`start()` passes everything else to [`createPomitka()`](/docs/create-pomitka#options), so the options for embedders work here too.

## Where it runs

pomitka runs only on local pages: `localhost`, `*.localhost`, `*.local`, `127.x`, `[::1]`, private IPv4 addresses and `file:`. Pass `force: true` to `start()` to run elsewhere, such as on a preview deploy. On any other host it stays off and logs one line to the console.

It also stays off in a browser without the popover API, and when it starts before the page has a `<body>`. Call `start()` after `DOMContentLoaded` if your script runs in `<head>`.

Some old libraries, such as Prototype 1.6 and MooTools 1.1, replace the browser's own `Element` or `contains`. Checks can't be trusted there, so pomitka stays off and says so in the console. The [Chrome extension](/docs/chrome-extension) and the [CLI](/docs/check-and-verify) still work on such pages, because page scripts can't reach them.
