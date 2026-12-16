---
title: Pages behind a sign-in
description: pomitka never reports a sign-in page as your page. Pass a session to check pages that need one.
---

## When a page needs a sign-in

A page that sends the browser to a sign-in, or shows a sign-in form in place of its content, fails with `reason: "auth_required"` and exit code 2. Its findings are unknown, so treat it as not checked.

```text title="Output"
http://localhost:3000/dashboard
✗ couldn't check /dashboard: it sent the browser to /login (sign-in needed)
  pomitka opened it as a signed-out visitor

nothing checked: 1 url failed
```

pomitka counts a 401 answer, a redirect to a login path or to an identity provider's host, and a sign-in form that fills the page. A 403 alone is not a sign-in. Pages on login paths such as `/login` are checked as normal pages.

:::steps
## Pass a session

`--storage-state` takes a [Playwright storage state](https://playwright.dev/docs/auth). The file has to be inside the project. Otherwise pipe it in with `-`:

```sh
npx pomitka check --storage-state playwright/.auth/user.json /dashboard
node login.mjs | npx pomitka check --storage-state - /dashboard
```

A pipe waits 2 minutes for the first byte and fails if nothing arrives or the input is empty. `POMITKA_STDIN_SECONDS` changes the wait for a slow login script.

After a sign-in failure without a session, the `next:` line names a storage state it finds in the project, such as the `storageState` in `playwright.config.*` or a JSON file in `playwright/.auth/`, by path only.

## Verify with the same session

```sh
npx pomitka verify --storage-state playwright/.auth/user.json
```

After a signed-in check, the `next:` line passes the same file or pipe to `verify`. Run it as printed. Without `--storage-state`, `verify` runs signed out, unless `pomitka login` saved a session.

When the session stops working, the error names the file it came from. Make a fresh one the way you made the first.
:::

## SSO, 2FA and CAPTCHA

```sh
npx pomitka login
```

A script can't get past these, so sign in once by hand. `login` opens a Chrome window at the config's `base`, or at the URL you pass. Sign in, then close the tab. pomitka keeps the session for this project in your user cache, outside the repo. `check` and `verify` use it on localhost until `npx pomitka logout`, but never in CI.

If the page is already open in your browser with `<Pomitka />`, [`pomitka now`](/docs/the-tab-you-have-open) reads it as you see it, with no separate session.

## Redirects

When a page sends the browser somewhere else, pomitka decides which page it checked. It never reports one page's findings as another's.

:::fields
- `same page`

  A trailing slash, letter case, a doubled slash, `index.html` or `.html`, http to https, `www.`, `localhost` to `127.0.0.1` or `[::1]`, and an empty `#/` or `#!/` route. A locale segment such as `/en` counts when it matches the page's `<html lang>`, added or dropped, and an added one also counts when the page has no `lang`. The report keeps your URL.

- `inside`

  `/docs` to `/docs/intro`, or `/` to `/dashboard`. pomitka checks the landed page, reports it under your URL and prints `redirected to <url>, findings are from there`.

- `elsewhere`

  Another host or port, a page above (`/admin` to `/`), a sibling (`/admin` to `/dashboard`) or another hash route. Fails with `reason: "redirected"` and exit code 2, signed in or not.
:::

`verify` compares the landed page with the last check's and fails with `redirected` when it opens another page, so a different page never counts as fixed. Landed URLs drop the query and any fragment except a `#/` route, and segments that look like tokens show as `:token`.

## Sign-in forms on other pages

A sign-in form on a page with other content, or in a dialog, does not fail the page. The report gets a `signIn` field, the block prints a warning, and the exit code doesn't change.

:::fields
- `possible`

  The form is in a dialog, or the page has no `<article>` and at most 40 words outside the form. The findings may come from the sign-in, so look before you fix.

- `present`

  A post or a longer page that also shows a sign-in form. Pass a session only if the page needs one.
:::

Sign-up forms, checkouts, newsletter and comment forms without a password, a login box in the header and a password change in settings are not flagged.

## Where a session is sent

:::fields
- `cookies`

  Cookies and local storage go only to loopback hosts, to full URLs and `--base` on the command line, and to hosts in `POMITKA_AUTH_ORIGINS`, each cookie only to its own domain. Never to a host that only the config names. `verify` remembers the hosts `check` signed in to.

- `headers`

  `POMITKA_HEADERS` takes a JSON object and goes only to loopback hosts and hosts in `POMITKA_AUTH_ORIGINS`. For a `*.vercel.app` host in that list, `VERCEL_AUTOMATION_BYPASS_SECRET` becomes Vercel's bypass header.

- `storage`

  Chrome keeps a passed session in an in-memory browser context, and pomitka never writes it to disk. Its values are masked in every output, and the `next:` line repeats only the file path.

- `CI`

  pomitka refuses a session in a `pull_request_target` workflow, and Chrome keeps its sandbox unless `POMITKA_NO_SANDBOX=1`.
:::

In GitHub Actions, pipe the state from your login script and list the preview URL:

```yaml title=".github/workflows/a11y.yml"
- run: node e2e/login.mjs | npx pomitka check --storage-state - ${{ steps.deploy.outputs.url }}/dashboard
  env:
    TEST_EMAIL: ${{ secrets.TEST_EMAIL }}
    TEST_PASSWORD: ${{ secrets.TEST_PASSWORD }}
    VERCEL_AUTOMATION_BYPASS_SECRET: ${{ secrets.VERCEL_AUTOMATION_BYPASS_SECRET }}
    POMITKA_AUTH_ORIGINS: ${{ steps.deploy.outputs.url }}
```
