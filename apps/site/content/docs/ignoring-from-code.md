---
title: Ignoring from code
description: Answer findings from a script the way the Ignore button does, and skip parts of the page.
---

## Answer a finding

```ts title="ignore.ts"
const first = pomitka.json().find((issue) => issue.tier === "review");

if (first) pomitka.answer(first.id, "fine");
```

`answer(id, "fine")` does what Ignore does on a card. The finding stays in the list with `answered: "fine"` and leaves the counts. `answer(id, null)` undoes it.

`answer(id, "bug")` confirms a review finding. It stays a review finding in counts and JSON, the overlay shows it as certain, and [`pomitka now`](/docs/the-tab-you-have-open) counts it like a certain one.

## What can be answered

:::fields
- `"fine"`

  Review and improve findings.

- `"bug"`

  Review findings.

- `null`

  Any finding with an answer.
:::

`answer()` returns `true` when it saved or removed an answer. It returns `false` when there is nothing to answer or undo, for example for a certain finding or an id that is not on the page. To silence a certain finding, [skip its element](#skip-part-of-the-page).

## When an answer expires

pomitka stores each answer with a fingerprint of what the check judged: the tier, the criterion, the measured values, the element's role, name and markup, or a fingerprint the check defines. When that changes, the answer is dropped and the finding comes back. An answer given to a review finding is also dropped when the finding becomes certain.

## Where answers are kept

```ts title="answers.ts"
import { createPomitka, localAnswers } from "pomitka";

const pomitka = createPomitka({ answers: localAnswers() });
```

`createPomitka()` keeps answers in memory. `start()` keeps them in `localStorage`, per origin and path, through `localAnswers()`. `localAnswers(key)` takes another storage key.

Any object with `load()` and `save()` works as storage. `load()` returns the saved answers keyed by finding id, each as `{ rule, value, hash }`. `save(answers)` gets the same shape back and returns `false` when it could not save. The instance keeps the answer either way, until it is destroyed. The types are exported as `AnswerStorage` and `StoredAnswer`.

`answers()` lists the answers given so far, as `{ id, rule, value }`.

## Skip part of the page

`data-pomitka-ignore` on an element skips it and everything inside it, and the `ignore` option does the same for CSS selectors. These two are the only ways to silence a certain finding. [Ignoring findings](/docs/ignoring-findings#skip-part-of-the-page) shows how to use them.
