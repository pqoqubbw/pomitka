# pomitka

An accessibility checker that runs inside your web app while you develop it. It checks the live page, outlines problems over it, and keeps checking as you click, type and scroll. Coding agents read the same findings from the command line, from the tab you have open, and in CI.

Docs: [pomitka.com/docs](https://pomitka.com/docs). What changed in each version: [changelog](https://pomitka.com/docs/changelog).

> **Work in progress.** pomitka is still `0.x`, so options and APIs can change between minor versions, and some checks will still get things wrong. If one does, please [open an issue](#reporting-problems). The JSON report (`pomitka/1`) only ever gains fields.

## Three tiers

- `certain`: a WCAG failure pomitka has proven. Fix it.
- `review`: pomitka can't decide, so a person has to look.
- `improve`: advice beyond WCAG, such as a video that opens full screen on iPhone. It never counts toward WCAG or the CLI exit code.

pomitka never reports a `certain` finding it isn't sure of. Anything it can't prove is `review`.

## Quick start

```sh
npx pomitka init
```

`init` finds your framework, shows what it will change and asks before it writes. Then add one line to your app:

- Next.js and React: `<Pomitka />` from `pomitka/react` in the root layout ([guide](https://pomitka.com/docs/react-and-next-js)).
- Vite: `start()` from `pomitka` in the client entry, or `<Pomitka />` in a React app. The optional `pomitka()` plugin from `pomitka/vite` lets `pomitka now` read your open tab ([guide](https://pomitka.com/docs/vite)).
- Any other page: a `<script>` tag that loads `node_modules/pomitka/dist/pomitka.iife.js` ([guide](https://pomitka.com/docs/script-tag)).

Start your dev server and open the page. A badge in the bottom-right corner counts the problems, and each one gets a ring on the page. The [quick start](https://pomitka.com/docs/quick-start) walks through it.

## CLI

```sh
npx pomitka check http://localhost:3000   # check pages in headless Chrome
npx pomitka verify                        # after a fix: what is fixed, still there or new
npx pomitka now                           # read the findings of the tab you have open
```

Every command, flag, exit code and environment variable is in the [command reference](https://pomitka.com/docs/command-reference). Agents get a skill from `init`; see [coding agents](https://pomitka.com/docs/coding-agents).

## More

- [All checks](https://pomitka.com/docs/checks)
- [Options](https://pomitka.com/docs/options) and [production builds](https://pomitka.com/docs/production-builds)
- [Pages behind a sign-in](https://pomitka.com/docs/pages-behind-a-sign-in)
- [`createPomitka()`](https://pomitka.com/docs/create-pomitka), the headless core
- [Chrome extension](https://pomitka.com/docs/chrome-extension), for pages you don't control
- [Data and security](https://pomitka.com/docs/data-and-security)

## Security

To report a vulnerability, see [SECURITY.md](https://github.com/pqoqubbw/pomitka/blob/main/SECURITY.md).

## Reporting problems

If pomitka flags something that is fine, misses a real problem, or gets a number wrong, [open an issue](https://github.com/pqoqubbw/pomitka/issues/new/choose). Include a link where I can see it, a screenshot, and what the card should say. The card's `Copy prompt` button copies everything else I need.

pomitka takes issues, not pull requests. [CONTRIBUTING.md](https://github.com/pqoqubbw/pomitka/blob/main/.github/CONTRIBUTING.md) explains why, and how to run the project locally.

## License

[PolyForm Shield 1.0.0](https://github.com/pqoqubbw/pomitka/blob/main/LICENSE). You can use pomitka for free in any project, commercial ones included, and you can change it and ship it with your app. You can't use it to build a product or service that competes with pomitka. Versions 0.0.2 and earlier stay under MIT.

The embedded Inter and Paper Mono subsets are under the SIL Open Font License 1.1, and their license texts ship in `fonts/`.
