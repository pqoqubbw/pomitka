---
title: Production builds
description: pomitka is for development. Production builds get a no-op module, so the checker never ships to your users.
---

## Install it

```sh
npm install -D pomitka
```

`npx pomitka init` does this for you.

## How it drops out

In a production build, Vite, webpack and Next.js (with webpack or Turbopack) read the `production` export condition and pick a no-op entry for `pomitka` and `pomitka/react`. A bundler that ignores the condition gets the full entry. It reads `process.env.NODE_ENV`, so the bundler has to replace that, and when it is `"production"`, `start()`, `createPomitka()`, `attachOverlay()` and `<Pomitka />` do nothing. Without a bundler, as in a browser module that imports `dist/index.js` directly, there is no `process`, and you get the full checker. In React Server Components, `pomitka` resolves to the no-op entry through the `react-server` condition in development too, because the checker runs only in the browser.

## Each entry

:::fields
- `pomitka`

  No-op in production. `start()` and `createPomitka()` return an instance that does nothing.

- `pomitka/react`

  No-op in production. `<Pomitka />` never starts pomitka.

- `pomitka/vite`

  The plugin applies only to the dev server, so `vite build` skips it.

- `pomitka/global`

  No production switch. See [where the tag runs](/docs/script-tag#where-it-runs).

- `pomitka/core`

  No production switch. It is for tools that embed pomitka and decide for themselves.
:::

## The no-op instance

The instance you get in production has the same methods as a real one. It finds nothing: `json()` returns `[]`, `settled()` resolves to `true` at once, `destroyed()` returns `true` and `subscribe()` never calls you. Reading `root` throws. The no-op entry also exports an empty `RULES`, a `coverage()` that lists no criteria and a `localAnswers()` that keeps answers in memory only.

## Preview deploys

```ts
start({ force: true });
```

A preview deploy built for production has no pomitka. A development build on a page that isn't [local](/docs/options#where-it-runs) stays off until you pass `force: true` to `start()`. `<Pomitka />` has no `force` prop, so call `start()` from a client component, as shown in [React and Next.js](/docs/react-and-next-js#props).
