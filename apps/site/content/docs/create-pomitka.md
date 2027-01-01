---
title: createPomitka()
description: The checker without any UI. Use it in tests, in your own panel, or to send findings somewhere else.
---

## Create an instance

```ts title="check.ts"
import { attachOverlay, createPomitka } from "pomitka";

const pomitka = createPomitka({ level: "aa" });

pomitka.subscribe((event) => {
  if (event.type === "settled") {
    console.log(event.counts.certain, "certain issues");
  }
});

await pomitka.settled();
console.log(pomitka.json());

const detach = attachOverlay(pomitka);
```

Unlike `start()`, `createPomitka()` runs on any host and draws nothing until you call `attachOverlay()`. Several instances can run on one page, each with its own `root` and `id`. Creating an instance with an `id` that is already in use stops the old one. In a production build `createPomitka()` returns [an instance that does nothing](/docs/production-builds#the-no-op-instance).

## Options

### Which elements

:::fields
- `root` `Element` default document.body

  Check only this element and what is inside it. It must be in the document this copy of pomitka runs in, or `createPomitka()` throws. Without a `root`, an instance created before the page has a `<body>` is stopped from the start.

- `ignore` `readonly string[]` default []

  CSS selectors to skip, on top of `data-pomitka-ignore`.
:::

### Which checks

:::fields
- `level` `"aa" | "aaa"` default "aa"

  The WCAG level.

- `wcag` `"2.1" | "2.2"` default "2.2"

  The WCAG version. See [Settings and tiers](/docs/findings#settings-and-tiers).

- `targetSize` `24 | 44 | 48` default 24

  The target size to review against. See [Settings and tiers](/docs/findings#settings-and-tiers).

- `rules` `readonly Rule[]` default RULES

  The rules to run.
:::

### Instance

:::fields
- `answers` `AnswerStorage` default memory

  Where answers are kept. See [Where answers are kept](/docs/ignoring-from-code#where-answers-are-kept).

- `id` `string` default pomitka-1, pomitka-2, …

  Names the instance.
:::

### For embedders

:::fields
- `isOwn` `(el: Element) => boolean`

  Marks elements of your own UI, which pomitka skips. By default it skips elements whose tag starts with `pomitka`.

- `sources` `readonly SourceResolver[]`

  Where component names come from. By default pomitka reads them from React's component tree.

- `shadowRootOf` `(el: Element) => ShadowRoot | null`

  Returns shadow roots pomitka can't reach on its own, such as closed ones a browser extension can open.
:::

## Wait for a check

`settled(timeout?)` resolves to `true` once a check has finished and nothing is waiting to start. It also resolves on pages that change every 100 ms. Checks pause while the page scrolls, so it waits until scrolling stops.

Before that it waits for images a contrast check is still loading, for up to 3 s each, and for finite animations near checked text that end within 5 s. Infinite animations don't hold it, and it waits for ending animations 5 s at most.

It resolves to `false` after the timeout, 10 s by default, or when the instance is destroyed.

## Methods

### Findings

:::fields
- `issues()`

  The current findings, each with its element.

- `json(issues?)`

  Findings as plain objects. See [Findings](/docs/findings).

- `markdown(issues?)`

  Findings as Markdown, one block per finding.

- `report()`

  A full report: URL, level, WCAG version, viewport, color scheme, time, stats, counts and findings.
:::

### Settings

:::fields
- `level(), setLevel(level)`

  Read or change the level. A change fires the `level` event.

- `wcag(), targetSize()`

  The current `wcag` and `targetSize` settings.
:::

### Answers

:::fields
- `answer(id, value)`

  Ignore or confirm a finding. See [Ignoring from code](/docs/ignoring-from-code).

- `answers()`

  The answers given so far. See [Where answers are kept](/docs/ignoring-from-code#where-answers-are-kept).
:::

### Checking

:::fields
- `rescan()`

  Check the whole page again.

- `stats()`

  Engine counters: `checking`, `checked`, `ms` and `passes`.

- `settled(timeout?)`

  Wait for the current check.

- `subscribe(fn, { replay? })`

  Listen to events. Returns a function that stops listening.
:::

### Instance

:::fields
- `ruleOf(id)`

  The rule with that rule id, such as `contrast`.

- `destroy(), destroyed()`

  Stop the instance, or ask whether it is stopped.

- `id, version, root`

  The instance id, the pomitka version and the checked root.
:::

## Events

Events are `snapshot`, `checking`, `change`, `pass`, `settled`, `level`, `error` and `destroy`. Each one has a `seq` number that grows with every event. A `snapshot` repeats the number of the event before it.

`change`, `pass` and `settled` carry `counts` with `certain`, `review` and `improve`, which leave out ignored findings. `pass` and `settled` also carry `stats`. `change` also carries `change` with the findings that were `added`, `resolved` and `changed`. `level` carries the new `level`. `error` carries the `message` and the `error`, and the `rule` when a rule failed. A rule that throws is turned off until the page reloads, and the other rules keep running. `start()` and `<Pomitka />` also print that error to the console.

With `replay: true`, `subscribe` first sends a `snapshot` with the current findings, level and stats.

The event type is exported as `PomitkaEvent`.

## Draw the overlay

`attachOverlay(instance)` draws the rings, chips, badge and panels for one instance. It returns a function that removes them again. The overlay also goes away when the instance is destroyed.

## Coverage

```ts title="coverage.ts"
import { coverage, createPomitka, RULES } from "pomitka";

const pomitka = createPomitka();

await pomitka.settled();

const { criteria, totals } = coverage(pomitka.report(), RULES, {
  level: "aa",
});
```

`coverage(report, rules, { level, wcag? })` lists every WCAG criterion at that level and version, with the rules that check it and its certain and review findings. Each criterion is `partly` when some rule checks part of it and `person` when no rule does. A criterion is `checked` only when you list it in the `full` option and a certain rule checks it. pomitka lists none by default, because every criterion has a part only a person can judge. Ignored findings, improve findings and findings that rest on a platform guideline don't count.

## pomitka/core

`pomitka/core` has the same API without the production switch and without `start()`. It adds `memoryAnswers()`, `markdownOf()`, `isOwnElement()`, `VERSION` and `REACT_SOURCE` for tools that embed pomitka.
