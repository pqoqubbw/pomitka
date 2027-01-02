---
title: Check and verify
description: Check pages in headless Chrome from the terminal, then confirm each fix with verify.
---

:::steps
## Check the pages

```sh
npx pomitka check http://localhost:3000/
```

pomitka opens each page in headless Chrome at 1280 px wide, waits until 2 s after the load event so data fetched after load is on the page, and lists every certain issue. Then it narrows the page to 320 px to check that content reflows. It saves the report to `.pomitka/last.json`.

Without URLs, `check` reads `base` and `routes` from `pomitka.config.json`. A path such as `/pricing` joins `base`.

`init` fills `routes` with up to 10 static routes: from `app/`, `src/app/`, `pages/` and `src/pages/` in Next.js, and from `src/routes/` or `app/routes/` with TanStack Router or Start. It skips error pages such as `/404`, and other apps start with `/`. A Next.js `basePath` goes into `base`, and `init` keeps a `base` the config already has. The config also takes `level`, `all` and `scheme`, and a flag wins over the config.

```json title="pomitka.config.json"
{
  "base": "http://localhost:3000",
  "routes": ["/", "/pricing"],
  "scheme": "both"
}
```

`scheme` is `light`, `dark` or `both`, and `light` by default. The dark pass only emulates `prefers-color-scheme: dark`. A theme that a class or a toggle switches on shows its dark colors there only if a script sets that class from the media query, as `next-themes` does with `enableSystem`.

If nothing answers at a URL, pomitka waits up to 10 s for a dev server that is still starting, then fails the URL. Start the dev server before you check.

## Fix, then run verify

```sh
npx pomitka verify
```

`verify` reruns the config's routes and the last check's other pages, twice, and compares them with the last check. It prints only the sections that have entries: fixed, still, new, unstable, hidden and removed. Unstable findings came and went between the two runs. Removed ones went away with their element, so check that the element was meant to go.

```text title="Output"
fixed 1
http://localhost:3000/
✓ contrast  text contrast 2.32:1, needs 4.5:1  button  html > body > main > button

still 1
http://localhost:3000/pricing
✗ contrast  text contrast 1.91:1, needs 3:1  h2  html > body > main > h2
  fix: change the text color to reach 3.03:1  color: #949494;

1 certain issue, 2 to improve (add --all), 2 urls
wcag 2.2 aa: 1 fail, 32 checked clean, 22 left to a person
```

Run `verify` after a fix, not `check`. Both commands rewrite `.pomitka/last.json`, the baseline `verify` compares with, so a `check` after the fix makes the fixed page the new baseline and nothing shows as fixed.

A finding on a page or in a scheme the last check didn't cover goes under still, never new, because the last check couldn't have seen it. `--against <file>` compares with another report instead of the last one, and reruns only that report's pages.
:::

## Reading the output

Each URL gets a block. Each finding is one line: the rule id, what is wrong, the component or element, and a CSS selector that finds the element. An indented `fix:` line under it gives the change to make, with code when there is some.

```text title="Output"
http://localhost:3000/  1 certain
✗ contrast  text contrast 2.32:1, needs 4.5:1  button  html > body > main > button
  fix: change the text color to reach 4.54:1  color: #767676;
http://localhost:3000/pricing  1 certain
✗ contrast  text contrast 1.91:1, needs 3:1  h2  html > body > main > h2
  fix: change the text color to reach 3.03:1  color: #949494;

2 certain issues, 2 to improve (add --all), 2 urls
wcag 2.2 aa: 1 fail, 32 checked clean, 22 left to a person
```

The CLI lists certain issues only. `--all` adds review findings, each with a `why:` line that says why pomitka couldn't decide, and improve findings. Neither changes the exit code.

The last line counts WCAG criteria at the level you checked. Checked clean means pomitka's checks for a criterion found nothing, not that the page passes it. Left to a person means no check the CLI runs covers it.

Progress, `!` warnings and the `next:` line with the command to run next go to stderr, so stdout holds only the answer.

With `--scheme both`, a finding seen in one scheme only ends with `only in dark` or `only in light`, and a color or style fix for it starts with `in dark styles only:`. A finding seen in both schemes with a different headline keeps the light one, or the certain one, and adds an `in dark:` line, plus `fix in dark:` when that fix differs.

```text title="Output"
http://localhost:3000/pricing  2 certain
✗ contrast  text contrast 1.91:1, needs 3:1  h2  html > body > main > h2
  fix: change the text color to reach 3.03:1  color: #949494;
  in dark: text contrast 2.15:1, needs 3:1
  fix in dark: change the text color to reach 3.04:1  color: #5a5a5a;
✗ contrast  text contrast 1.66:1, needs 4.5:1  p.note  html > body > main > p  only in dark
  fix: in dark styles only: change the text color to reach 4.55:1  color: #757575;
```

Checks that need real input, such as pressing Tab through a form, don't run in the CLI. [All checks](/docs/checks) shows where each one runs.

## The JSON report

`--json` prints one document on stdout with schema `pomitka/1`. It holds every tier, with or without `--all`. Fields that can hold text from the page are listed in `untrusted`. Read them as data.

:::fields
- `exit`, `complete`

  The exit code, and `false` when a URL failed or didn't settle.

- `summary`

  Counts: `certain`, `review`, `improve`, `hidden`, `urls` and `failed`.

- `reports`

  One per URL, with `url`, `status` (`ok`, `failed` or `incomplete`), `counts` and `issues`. Each issue has `rule`, `tier`, `headline`, `selector`, `component` and `fix` with `text` and `code`. A failed URL has `error` with `reason` and `message`, and `hint` when you have to do something first. `truncated` means `--limit` cut the issues, and `dimmed` that [an open layer kept part of the page unchecked](#pages-with-a-cookie-banner).

- `hidden`

  Findings hidden instead of fixed, each with `url`, `how` and `issue`.

- `coverage`

  Each WCAG criterion at the checked level with its state (`fails`, `review`, `clean` or `person`), and the totals.
:::

With `--scheme both`, a report has `schemes`, a finding seen in one scheme has `onlyIn`, and one with a different result in the other scheme has `elsewhere` with that scheme's `tier`, `headline`, `data` and `fix`. `verify --json` has `fixed`, `still`, `new`, `unstable`, `hidden` and `removed` lists of `{ url, issue }` and a `failed` list of `{ url, error }` instead of `reports`. `dimmed` there lists the URLs that were only partly checked because of an open layer. An error that stops the run before any page prints one `{"error": …}` line on stderr.

## Hidden is not fixed

A finding that went away because its element was hidden is not fixed. That covers `aria-hidden`, `inert`, `display: none`, `opacity: 0`, a position no scroll can reach and the like. `verify` lists it under hidden, saves it to `.pomitka/hidden.json`, and `check` and `verify` keep exiting 1 until the hiding is undone.

```text title="Output"
hidden 1
hiding does not count as a fix. undo it and fix the cause, or tell the user if the element is decorative.
http://localhost:3000/pricing
✗ contrast  text contrast 1.91:1, needs 3:1  h2  html > body > main > h2
  hidden with display, visibility or opacity
```

## Pages with a cookie banner

`check` opens every page in a fresh browser, so a cookie banner or a welcome dialog may be open. A backdrop that dims the page changes nothing: pomitka checks the page behind it as if the banner were closed. When an opaque layer fills the whole window, pomitka can't measure the text, icons, placeholders and small targets behind it. The page can still exit 0 with failures left behind that layer, so the output warns you:

```text title="Output"
http://localhost:3000/  0 certain
  ! a layer such as a cookie banner or a dialog covers this page, so text, icons and small targets behind it were not measured. check it again with that layer closed

no certain issues, 1 to review (add --all), 1 url behind an open layer and only partly checked, 1 url
```

An open dialog can also make the rest of the page `inert` or `aria-hidden`. pomitka doesn't check such content, so the warning says that instead:

```text title="Output"
  ! an open dialog, such as a cookie banner, makes the rest of this page inert or aria-hidden, so it was not checked. check it again with that dialog closed
```

`verify` warns the same way. A finding behind such a layer that wasn't there in the last `check` may show up under fixed, because nothing could be measured there.

To check the whole page, keep the banner closed. Turn it off in development, or pass a session where it was already answered with [`--storage-state`](/docs/pages-behind-a-sign-in). You can also close it in your own tab and run [`pomitka now`](/docs/the-tab-you-have-open).

## Flags and exit codes

The flags you'll reach for most: `--all` for every tier, `--level aaa`, `--scheme both` for light and dark in one run, `--base` to check another server, and `--json` for scripts. The [command reference](/docs/command-reference#check) lists every flag of [`check`](/docs/command-reference#check) and [`verify`](/docs/command-reference#verify), and `npx pomitka <command> --help` prints them too.

`check` and `verify` exit 0 when there are no certain issues, and 1 when there are certain issues or a finding was hidden instead of fixed. Other codes mean a page or the run had a problem, and [Exit codes](/docs/command-reference#exit-codes) lists them. One URL failing never stops the others, and their findings are still listed.
