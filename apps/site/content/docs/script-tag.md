---
title: Script tag
description: Load pomitka from one file when your app has no bundler.
---

## Add the tag

```html title="index.html"
<script src="node_modules/pomitka/dist/pomitka.iife.js"></script>
```

Put it at the end of `<body>`. pomitka starts once the HTML is parsed. The package exports the same file as `pomitka/global`.

## Settings

The tag reads these attributes:

:::fields
- `data-level` `aa|aaa`

  Check at this level. The level in Settings is then locked.

- `data-wcag` `2.1`

  Check against WCAG 2.1.

- `data-target-size` `44|48`

  Also review targets smaller than 44 or 48 px.

- `data-force`

  Run on a page that isn't [local](/docs/options#where-it-runs).

- `data-live` `off`

  Don't let coding agents read this tab.

- `data-live-port` `port` default 7457

  The port of the local service that coding agents read tabs through.
:::

[Options](/docs/options) explains what each setting does.

## Set them from a script

```html title="index.html"
<script>
  window.__POMITKA__ = { level: "aaa", overlay: false };
</script>
<script src="node_modules/pomitka/dist/pomitka.iife.js"></script>
```

`window.__POMITKA__` takes `level`, `wcag`, `targetSize`, `force` and `overlay`. Set it before the tag loads. Its `level`, `wcag` and `targetSize` win over the same attributes on the tag, and `force` in either place is enough. The two `data-live` settings work only on the tag.

## Where it runs

On a page that isn't [local](/docs/options#where-it-runs) the tag stays off unless you set `data-force` or `force: true` in `window.__POMITKA__`. It has no production switch, so leave it out of the pages you ship.
