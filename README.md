# pomitka

An accessibility checker that runs inside your web app while you develop it. It checks the live page, outlines problems over it, and keeps checking as you click, type and scroll. Coding agents read the same findings from the command line, from the tab you have open, and in CI.

> **Work in progress.** pomitka is still `0.x`, so options and APIs can change between minor versions, and some checks will still get things wrong. If one does, please [open an issue](#reporting-problems). The JSON report (`pomitka/1`) only ever gains fields.

What changed in each version: [pomitka.com/changelog](https://pomitka.com/changelog).

## Quick start

```sh
npx pomitka init
```

`init` finds Next.js, Vite or a plain HTML app, shows what it will change, and asks before it writes anything. It lists up to 10 static routes in `pomitka.config.json`: from `app/`, `src/app/`, `pages/` and `src/pages/` in Next.js, and from `src/routes/` or `app/routes/` with TanStack Router or Start. It skips error pages such as `/404` and `/error`, and a Next.js `basePath` goes into `base`. Other apps start with `/`. When an existing `pomitka.config.json` sets `base`, `init` keeps it. When a page that is clearly not a Next.js or Vite dev server answers at `base`, `init` warns. In a monorepo, run it in the app folder, such as `apps/web`. Then add the line it prints to your app. In Next.js that's `<Pomitka />` in the root layout:

```tsx
import { Pomitka } from "pomitka/react";

<Pomitka />; // inside <body> in app/layout.tsx
```

In Vite and other apps it's `start()` in the client entry:

```ts
import { start } from "pomitka";

start(); // in src/main.tsx
```

Start your dev server and open the page. A badge in the bottom-right corner counts the problems, and each one gets a ring on the page.

## What the colors mean

Every finding has one of three tiers:

| ring | tier | what it means | what to do |
| --- | --- | --- | --- |
| red | `certain` | a definite WCAG failure that pomitka has proven | fix it |
| amber | `review` | pomitka can't decide on its own | look at it; if it's fine, press `Ignore` on its card |
| teal | `improve` | a provable problem outside WCAG, such as a video that opens full screen on iPhone or `transition: all` | fix it if you agree; it never counts toward WCAG |

pomitka never reports a `certain` finding it isn't sure of. Anything it can't prove is `review`.

## On the page

Each finding gets a ring around its element and a chip next to it. A red chip shows what was measured, such as `2.3:1` or `16×16`. An amber chip asks what to check, such as `Contrast?`. Hover a chip to mark its element, and click it to open the card. Alt+click opens the card of the smallest element with findings under the pointer.

A card shows:

- what is wrong and the measured values;
- the fix as code;
- the WCAG criterion, with an icon that links to its Understanding page;
- the name of the React component the element belongs to, read from React's component tree (other frameworks show the tag);
- `Copy prompt`, which copies the finding as a prompt for a coding agent.

Findings on `<html>` or `<body>`, and elements too large to leave room for a card above or below them, have no ring. Their card opens next to the badge. A card taller than the screen stops at the edge and scrolls.

Review and improve cards have an `Ignore` button. It takes the finding out of the counts, and the card offers `Restore` instead of `Copy prompt`. pomitka remembers the choice for that page and forgets it when the element changes in a way the rule cares about, so the question comes back after a real change. Certain findings can't be ignored.

### The badge

The badge counts open findings of every tier, in the color of the most serious one: red while anything is left to fix, then amber, then teal. Ignored findings don't count. When only ignored ones are left, it shows their number in gray.

- Click the count to open the list. It has a tab for each tier that has findings (`To fix`, `To check`, `Improve`) and one row per rule. Hover a row to mark its elements on the page. Click it to scroll to the first one and open its card; click again to go to the next one. Ignored rows fold under `N ignored`. `Copy all as a prompt` copies every finding that isn't ignored.
- Click the logo, right-click the badge, or press Shift+F10 while it has focus, to open settings.
- Drag the badge to another corner, or focus it and use the arrow keys.

Settings:

- `WCAG level`: AA or AAA. Locked when your code sets the level.
- `Show rings`: hide rings and chips without turning checks off.
- `WCAG checks` and `Improve checks`: turn each group of rules on or off. A group that is off hides its findings.
- `Agents and CLI`: commands to copy for a coding agent.
- `Hide pomitka`: hide everything until the next reload.
- A light and dark theme switch.

pomitka remembers the theme, the rings switch, hidden groups and the badge corner per site. Your app's CSS can't restyle pomitka's UI, and none of pomitka's CSS reaches your app. The UI brings its own subset of the Inter and Paper Mono fonts, about 30 KB, in development only.

## Setup

Install it as a dev dependency, or let `npx pomitka init` do it:

```sh
npm install -D pomitka
```

**React and Next.js.** Put `<Pomitka />` from `pomitka/react` in your root layout: inside `<body>` in Next.js `app/layout.tsx`, or next to `<App />` in a Vite app. It works in a server component, no `"use client"` needed.

**Anything else.** Call `start()` in your client entry:

```ts
import { start } from "pomitka";

start();
```

**Vite.** Also add the plugin. It lets coding agents read your open tab through the dev server (see [The tab you have open](#the-tab-you-have-open)), and it tells `check` which project the server runs, so a check doesn't audit another worktree's server by mistake (see [The right dev server](#the-right-dev-server)):

```ts
import react from "@vitejs/plugin-react";
import { pomitka } from "pomitka/vite";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [react(), pomitka()] }); // keep your other plugins
```

**Script tag.** `pomitka/global` is a single file you can load with a `<script>` tag.

<details>
<summary>Script tag settings</summary>

The tag reads these attributes:

| attribute               | what it does                           |
| ----------------------- | -------------------------------------- |
| `data-level="aaa"`      | check at AAA                           |
| `data-wcag="2.1"`       | check against WCAG 2.1                 |
| `data-target-size="44"` | also review targets smaller than 44 px |
| `data-force`            | run on a host that isn't local         |
| `data-live="off"`       | don't let agents read this tab         |
| `data-live-port`        | the port of the local service          |

`window.__POMITKA__` takes `level`, `wcag`, `targetSize`, `force` and `overlay` instead. The two `data-live` settings work only on the tag.

</details>

### Where it runs

`start()` and `<Pomitka />` run only on local pages: `localhost`, `*.localhost`, `*.local`, `127.x`, `[::1]`, private IPv4 addresses and `file:`. Pass `force: true` to run elsewhere, such as a preview deploy. pomitka needs the popover API, which every current browser has. `start()` also puts the instance on `globalThis.pomitka`, so you can use it from the console.

### Options

`start()` and `<Pomitka />` take the same options:

| option | default | what it does |
| --- | --- | --- |
| `level` | the level saved in settings, else `"aa"` | `"aa"` or `"aaa"`. Setting it in code locks the level in settings. |
| `wcag` | `"2.2"` | `"2.1"` turns certain failures of criteria added in 2.2 into review |
| `targetSize` | `24` | `44` or `48` also reviews targets smaller than that |
| `root` | `document.body` | check only this element and what's inside it; a ref in React |
| `ignore` | `[]` | CSS selectors to skip, on top of `data-pomitka-ignore` |
| `rules` | all rules | the rules to run |
| `live` | `true` | let coding agents read this tab; `false` turns it off, `{ port }` changes the port |
| `force` | `false` | run on a host that isn't local (`start()` only) |
| `overlay` | `true` | draw rings, chips and the badge (`start()` only) |
| `expose` | `true` | put the instance on `globalThis.pomitka` (`start()` only) |
| `answers` | `localAnswers()` | where ignored findings are kept (`start()` only) |

### Skip part of the page

Add `data-pomitka-ignore` to an element to skip it and everything inside it:

```tsx
<div data-pomitka-ignore>
  <ThirdPartyWidget />
</div>
```

Use it for code you can't fix, such as an embedded widget or an ad slot. It works in the app, the extension and the CLI. Findings disappear as soon as you add the attribute and come back when you remove it. It's the only way to silence a certain finding.

You don't need it for the overlays that dev tools and browser extensions add to the page. pomitka already skips the Next.js, Vite, webpack and Astro dev overlays, the Vercel toolbar, TanStack Query and Router devtools, React Scan, React Grab, agentation, the Svelte inspector and Sentry Spotlight, as well as Grammarly, 1Password, LastPass, Bitwarden, Dashlane, LanguageTool and DeepL.

### Production

In a production build, `pomitka` and `pomitka/react` are replaced by an empty module, so nothing ships to your users. Bundlers that read the `production` export condition, such as Vite, pick the empty entry. Others drop pomitka when `process.env.NODE_ENV === "production"`.

The script tag has no production switch. On a host that isn't local it stays off unless you set `data-force`. `pomitka/core` has no switch either; it's for tools that embed pomitka and decide for themselves.

## CLI

The CLI opens pages in headless Chrome at 1280 px and lists every certain issue. Then it narrows each page to 320 px to check that content reflows. It's built for coding agents and CI as much as for people.

```sh
npx pomitka check http://localhost:3000 https://example.com/pricing
npx pomitka verify
```

| command | what it does |
| --- | --- |
| `check [url...]` | check pages and save the report to `.pomitka/last.json` |
| `verify` | check the config's routes and the last check's pages again, twice, and list what is fixed, still there, new, unstable, hidden or removed |
| `now` | read the findings of the browser tab you have open |
| `live` | run the local service for open tabs in the foreground; `--stop` ends it |
| `init` | set up pomitka in this project |
| `login [url]` | sign in once by hand and keep the session |
| `logout` | forget that session |
| `hook` | the agent hooks that `init --hook` installs |

`check` with no URLs reads `base` and `routes` from `pomitka.config.json`. A path such as `/pricing` joins `base`. The config also takes `level`, `all` and `scheme` (`"light"`, `"dark"` or `"both"`, default `"light"`). A flag wins over the config:

```json
{
  "base": "http://localhost:3000",
  "routes": ["/", "/pricing"],
  "level": "aa",
  "all": false,
  "scheme": "both"
}
```

`init` writes `"scheme": "both"` when your styles have a dark mode: a `prefers-color-scheme: dark` query, Tailwind `dark:` classes, a `darkMode` setting or `@custom-variant dark`, a `.dark` class or `[data-theme="dark"]` selector, or `next-themes` or `mode-watcher`. The dark pass only sets `prefers-color-scheme: dark`. A class-based theme shows its dark colors there only if a script sets the class from that media query, as `next-themes` does with `enableSystem`; otherwise the dark pass checks the light colors again.

`verify` checks every route in the config on the same host as the last check, plus any other page the last `check` covered, so `check /settings` followed by `verify` still covers the whole config. It runs in the config's `scheme` and the last check's scheme together, so if either was dark, the verify includes dark. A finding on a page or in a scheme the last check didn't cover, or on a page that failed to load in it, is listed under `still`, never `new`, because the last check couldn't have seen it. `--against file` compares with that report instead of `.pomitka/last.json`, and then only reruns that report's pages in its scheme.

`check` and `verify` both rewrite `.pomitka/last.json`, so a fix shows under `fixed` once. After a fix, run `verify`, not `check`. A `check` after the fix makes the fixed state the new baseline, and `verify` then has nothing to report as fixed.

Each finding prints on one line, followed by an indented `fix:` line (none in `verify`'s `fixed`, `hidden` and `removed` sections) with the change to make, and code when the fix has some (`fix: change the text color to reach 4.54:1  color: #767676;`). With `--all`, a review finding also gets a `why:` line that says why pomitka couldn't decide.

pomitka loads each page, waits until 2 s after the load event so data that arrives after load is on the page, and then checks it.

The CLI prints certain issues only. `--all` adds review and improve findings; they never fail the run. The CLI runs 106 of the 131 rules. The other 25 watch how a person uses the page, such as pressing Tab through a form, so they only run in the browser.

A finding that went away because its element was hidden (`aria-hidden`, `display: none`, `opacity: 0`, a position off the page and the like) is not fixed. Off the page means no scroll can reach it; an element further down a scrolling panel, such as the main area of an app shell, is on the page. `check` and `verify` save it to `.pomitka/hidden.json` and keep failing until the hiding is undone.

| flag | what it does |
| --- | --- |
| `--base url` | join paths and config routes to this URL instead of the config's `base`, for one run |
| `--level aaa` | check at AAA |
| `--wcag 2.1` | check against WCAG 2.1 |
| `--all` | also list review and improve findings |
| `--limit n` | at most `n` findings per URL (in `verify`, per section and URL) |
| `--scheme dark`, `--scheme both` | check in dark mode, or in light and dark in one run; overrides `scheme` in the config |
| `--storage-state file` | sign in with a Playwright storage state; `-` reads it from stdin |
| `--against file` | let `verify` compare with this report instead of the last one |
| `--insecure-localhost` | load local dev servers with a self-signed or untrusted certificate |
| `--json` | print one JSON document |
| `--format github` | GitHub Actions annotations; on by itself when `GITHUB_ACTIONS=true` |

`pomitka <command> --help` lists every flag.

The text output ends with one line of WCAG coverage for the run, for example:

```
wcag 2.2 aa: 1 fail, 1 to review, 31 checked clean, 22 left to a person
```

`fail` counts criteria with a certain finding, `to review` criteria with only review findings, `checked clean` criteria the CLI checked without finding anything, and `left to a person` criteria no CLI rule covers. Clean doesn't mean conformant: every criterion still needs a person.

| exit code | meaning |
| --- | --- |
| 0 | no certain issues |
| 1 | certain issues, a finding hidden instead of fixed, or in `now` a finding you confirmed as a bug |
| 2 | wrong arguments, no URLs, a broken config, a page that needs a sign-in or sent the browser to another page, a local server that runs another project or has an untrusted certificate, `init` without `--yes` when it can't ask you, or `now` without a connected tab |
| 3 | a page, the build or the install failed |
| 4 | no usable Chrome |
| 5 | a page didn't settle or pomitka failed on it, or `now --after` couldn't prove a fix because findings went away with their element or the tab moved to another page, and no certain or confirmed findings remain |
| 130, 143 | interrupted or terminated |

When several apply, the code is 4, then 3, 2, 1 and 5, in that order. So a run where one URL needs a sign-in exits 2 even when other URLs have certain issues; those issues are still listed, and `summary.certain` counts them. One URL failing never stops the others.

If a page reloads or redirects while pomitka checks it, pomitka checks the new document instead. A page that keeps loading new documents fails with exit code 3.

When nothing answers at a URL's address, pomitka prints `nothing answers at localhost:3000 yet, waiting up to 10 s for the server…` on stderr once per address and waits up to 10 s for a dev server that is still starting. After that the URL fails with exit code 3. On a local address its JSON error gets `hint: "start the dev server"`, and the text output ends with `next: start the dev server, then npx --no-install pomitka check …` with your arguments. Other URLs on the same address fail right away instead of waiting again.

The `next:` line runs pomitka through `npx --no-install pomitka` when the nearest `package.json` above the current folder has pomitka in its `node_modules/.bin`. Otherwise it uses the runner that started it: `npx`, `pnpm dlx`, `yarn dlx` or `bunx`.

The CLI needs Chrome, Chromium, Edge or Brave 123 or newer. It uses the one in `CHROME_PATH` if you set it, then one installed on the machine, then Playwright's, then the Chrome headless shell in pomitka's cache. Without any of them it exits 4 and prints the command that installs the headless shell there:

```sh
npx @puppeteer/browsers@3.2.7 install chrome-headless-shell@stable --path ~/Library/Caches/pomitka/browsers
```

The cache folder is `POMITKA_CACHE_DIR` when you set it. Otherwise it's `~/Library/Caches/pomitka` on macOS, `%LOCALAPPDATA%\pomitka` on Windows, and `$XDG_CACHE_HOME/pomitka` or `~/.cache/pomitka` on Linux. The printed command has the full path.

<details>
<summary>The JSON report</summary>

`--json` prints one document with schema `pomitka/1`. Fields are only ever added.

- In `check`, every report has a `status`: `ok`, `failed` or `incomplete`. A failed one has `error: { reason, message }`, plus `hint` when there is something to do first, such as `start the dev server`. An incomplete one has `faults`, a list of messages, when pomitka itself failed on the page. `verify` lists failed URLs under `failed`.
- `untrusted` names the fields that can contain text from the checked page.
- `counts` has `certain`, `review` and `improve`, without findings answered `fine`.
- With `--scheme both`, the document's `scheme` is `both`, each report has `schemes: ["light", "dark"]`, and a finding seen in only one of them has `onlyIn: "light"` or `"dark"`. A finding seen in both with a different headline in the other scheme, such as another contrast ratio, has `elsewhere: { scheme, tier, headline, data, fix }` for that scheme. The text output adds an `in dark:` line (or `in light:` when the dark finding is the one shown), plus `fix in dark:` when that fix differs.
- `check` and `verify` add `coverage: { wcag, level, criteria, totals }`. Each criterion has `sc`, `title`, `level`, `state` (`fails`, `review`, `clean` or `person`) and its `certain` and `review` counts.

Each finding has the fields listed in [What a finding contains](#what-a-finding-contains).

</details>

### The right dev server

`check` and `verify` ask a local server (`localhost`, `*.localhost`, `127.x`, `[::1]`) which project it runs before they load a URL built from the config's `base`. `verify` asks the same of the servers the last check ran on. The `pomitka/vite` plugin answers at `GET /__pomitka/project`, and only to a process of the same user on the same machine. It turns away requests that carry an `Origin` header or a `Sec-Fetch-Site` other than `none`, and sends no CORS headers, so a web page can't read the answer. The answer is an id: an HMAC of the real path of the folder that holds `pomitka.config.json` (or of the Vite root without one), keyed with a random key that pomitka keeps in your user cache. The folder name and path never leave the machine. When the id belongs to another folder, say another worktree of the repo or an old server still holding the port, the URL fails with `reason: "wrong_server"` and exit code 2, and pomitka opens no page there. A server that doesn't answer counts as this project's, so a server pomitka can't identify is checked as before.

Each app of a monorepo needs its own `pomitka.config.json` for this. With one config at the root, every app maps to the same folder, and pomitka can't tell the docs app from the web app.

To find this project's own server, pomitka reads Next.js's `.next/dev/lock` (written by `next dev` 16 and newer, used only while its process runs) and asks the next 10 ports above the one in `base` plus the usual dev ports (3000 to 3010, 5173 to 5180, 4321 to 4325, 4173, 4200, 8000, 8080, 8788). It skips Storybook's 6006 and 6007. It never switches on its own. The error names the server in `error.server`, and `next:` reruns the same command with `--base`:

```
✗ can't check http://localhost:5173/: the server at localhost:5173 runs another project.
  pomitka/vite there serves another project folder
  this project's dev server answers at http://localhost:5174
next: npx --no-install pomitka check --base http://localhost:5174
```

When nothing answers at `base` and this project's server runs on another port, because the port in the config was taken when it started, the URL fails the same way at once instead of waiting 10 s.

When `.next/dev/lock` names another port and `base` answers without an id, pomitka still checks `base`, since it may be a proxy in front of Next.js. The exit code stays the same. pomitka says so only when something answers at the lock's address, so a stale lock stays quiet. The URL's block says `this project's next dev server runs at <lock>` and how to check it with `--base <lock>` if that is the app, the report gets `server: { "warning": "next_elsewhere", "lock": "<lock>" }`, and the summary counts it.

`--base` and `POMITKA_BASE` replace the config's `base` for one run; the flag wins over the variable. Paths you pass and the config's routes join it. `verify --base` moves the URLs on the last check's base onto the new one, keeping path, query and fragment, and compares them as the same pages, so a server that changed port keeps its baseline.

A full URL you type, such as `check http://localhost:3000/`, and any run with `--base` or `POMITKA_BASE` never fail the project check. When such a server reports another project's id, pomitka prints a `!` warning on stderr and checks it anyway. The report marks those URLs `named: true`, and a later `verify` warns about them the same way instead of failing. Use them when the check is wrong: a dev server in a container sees another path, or you mean to check another local app.

A local dev server with a self-signed certificate (mkcert without its root installed, `@vitejs/plugin-basic-ssl`, `next dev --experimental-https`) fails with `reason: "untrusted_cert"` and exit code 2, and `next:` repeats the command with `--insecure-localhost`. That flag, or `POMITKA_INSECURE_LOCALHOST=1`, starts Chrome with its `--allow-insecure-localhost` switch, which accepts certificate errors only on `localhost`, `*.localhost`, `127.x` and `[::1]`. Every other host keeps full certificate checks.

### The tab you have open

`pomitka now` reads the findings of the browser tab where `<Pomitka />` or `start()` runs, so an agent sees exactly the page you're looking at, signed in or not:

```sh
npx pomitka now
npx pomitka now --after 42
```

The first prints a line with the tab's id, its URL and a revision number, `rev`, then the tab's findings with their fix lines. The second waits until the same tab has checked again after a code change, then prints what was fixed, what was removed, what is new and what is still there, and what is left by tier. `--timeout s` sets how long to wait (15 s, or 20 s with `--after`, at most 120 s), and `--tab id` picks a tab. Otherwise `--after` reads the tab that made that `rev`, and a plain `now` takes a connected tab first, then the focused one, then the one you used last. `now` reads only tabs of its own project. Through the Vite plugin, a tab carries the folder its dev server runs in, so `now` matches it to the folder with `pomitka.config.json` (or, without a config, to the package the current folder belongs to, the nearest folder with `package.json`, and app folders inside it that aren't a separate checkout), even when two projects or worktrees share a port. Other tabs count when they are on the config's address, under any loopback name (`localhost`, `127.0.0.1` or `[::1]`) with the same port. When the only tab on that address belongs to another project folder, `now` says so. When more tabs of the project are open, `now` lists them under the tab it read, and `--tab id` reads another one. When findings remain, the `next:` line names the tab: `pomitka now --tab <id> --after <rev>`.

`now` only reads tabs that are still connected. When the tab was closed or lost its connection, it prints the age and URL of the tab's last check instead of its findings and exits 2 with `reason: "tab_gone"`. Reopen the tab, or check the page headless with `check`. A tab that reloads tells the service first, so `now` waits for it to come back, up to `--timeout`. Pages that `check` opens never count as open tabs.

What `--after` counts:

- The tab tracks each finding by its element, not by its selector. A finding is `fixed` when its element is still on the page and the finding is gone. It is `removed` when its element left the page or stopped rendering, when the element was replaced (a `div` that became a `button`), or when pomitka can't tell, such as after a reload. Removed is not a fix, so `now` exits 5 when nothing else fails, and `next:` is a fresh `now` for that tab. When the element sat in a dialog, popover or menu that is closed now, `now` says so: open it again first.
- When the tab moved to another page (another path, or another `#/` route) since that `rev`, `now` compares nothing and exits 5 when nothing else fails. A different query string or a trailing slash is the same page. It names both URLs, and says when the new page looks like a sign-in.
- A tab that runs an older pomitka can't tell fixed from removed, so `now` counts them as fixed and asks you to reload the tab. A `now` that meets an older service stops it and starts its own.
- A finding you marked `fine` on its card is shown as such and leaves the counts. One you confirmed as a bug counts like a certain finding, so `now` exits 1 until it is fixed.

The tab reaches the CLI through a small local service that `now` starts when it needs it. It keeps findings in memory, answers only processes of your own user, and stops after 30 minutes without tabs.

- With the Vite plugin, the tab talks to the service through Vite's dev server, over the socket Vite already uses for hot reload, so the tab needs no extra port.
- Without it, the tab connects to `127.0.0.1:7457`. When a tab that isn't paired yet has asked to connect, `now` prints a link for it at once. Otherwise it first waits up to `--timeout` for a tab of the project. If the config's address refuses connections, it says so at once instead. When no tab answers and the origin has no paired tab yet, `now` prints a link for the config's first route, says which page it opens, and asks you to open it once in the browser where the app runs. The tab stays paired, so you can go back to your page afterwards. To pair the page you are on instead, click into its tab: an unpaired tab then asks for a link, and the next `now` prints one for that page, such as `http://localhost:3000/settings#pomitka-pair=…`. When the origin already has a paired tab, `now` prints no link and asks for a click, then a reload if the tab still doesn't connect. The link carries the path an unpaired tab was on, never its query, and `now` prints the same link until a tab uses it. Opening it in a tab that is already paired just connects that tab again. The part after `#` never leaves your browser, so only your tabs learn the key, and from then on the service has to prove it knows that key before the tab sends it anything. A tab without a key sends only its path, to ask for a link, and leaves it out when a part of it looks like a token. A paired tab reconnects by itself for two minutes after you leave it. Until a tab is paired, the page logs one hint to the console per tab. While the service isn't running, Chrome DevTools may show a connection error when a page loads.

When the user has to act first, `now` prints `ask the user: …` right before `next:` (JSON `ask`); an agent relays it and runs `next:` only after the user answers. When no tab answers, `now` says why if it can tell, and the JSON error carries it in `cause`:

| `cause` | what `now` saw | what to do |
| --- | --- | --- |
| `server_down` | nothing answers at the config's URL | start the dev server, open the app, then the link |
| `csp` | the page's `Content-Security-Policy` header or meta tag leaves `ws://127.0.0.1:7457` out of `connect-src` | allow it while you develop, or use the Vite plugin |
| `host` | the config's URL is not on `localhost`, `127.0.0.1` or a `.localhost` name, such as a LAN address or `0.0.0.0` | open the app on `localhost`; for an IP address `now` prints that link |
| `unpaired` | a tab asked to connect but has no key yet | open the link |
| `no_tab` | nothing of the above, or the only tab belongs to another project folder | open the link `now` prints once, or click into the app's tab when it was paired before, then run `now` again |

The tab logs the `csp` and `host` cases to its console too. Two cases `now` can't see. Safari blocks a connection from an `https` page to `ws://127.0.0.1`, so for an `https` app `now` mentions it, and the Vite plugin avoids it. A browser on another computer, or a dev server in a container that the browser reaches through a forwarded port, never reaches the service on this computer; `now` mentions it when it runs inside a container.

Set `live={false}` on `<Pomitka />`, `live: false` in `start()`, or `data-live="off"` on the script tag to turn this off.

### Pages behind a sign-in

A page that sends the browser to a sign-in, or shows a sign-in form in place of its content, fails with `reason: "auth_required"` and exit code 2.

When a page sends the browser somewhere else, pomitka decides which page it checked:

- The same page: a trailing slash, a different letter case, a doubled slash, `index.html` or a `.html` suffix, the switch from http to https, a `www.` host, `localhost`, `127.0.0.1` and `[::1]`, a hash route `#/` or `#!/`, an added locale segment (`/pricing` to `/en/pricing`, `/` to `/de`, `xx` or `xx-yy`), and a removed or replaced first segment that matches the primary language of the landed page's `<html lang>`. Removing `/my` or `/it` on a page in another language is not a locale change.
- A page inside the one you asked for: `/docs` to `/docs/getting-started`, `/` to `/dashboard`, `#/docs` to `#/docs/intro`. pomitka checks it and reports it under the URL you asked for. The text output prints `redirected to <url>, findings are from there` in that URL's block, stderr prints `! checked /docs/getting-started (redirected from /docs)`, and JSON keeps the URL you asked for in `url` and the landed page in `landed`.
- Any other page: another host (`app.example.com` to `docs.example.com`) or port, a page above the one you asked for (`/admin` to `/`), a sibling (`/admin` to `/dashboard`), or a different hash route (`#/settings` to `#/billing`). These fail with `reason: "redirected"`, exit code 2, and the landed page in `error.landed`, signed in or not. With a session, the message says the session may not have access to the page. When one URL was checked signed out and landed on the same host, the `next:` line checks the landed URL directly; otherwise it suggests no landed page. With several URLs, `next:` reruns only the ones that failed.

So pomitka never reports one page's findings as another's. `verify` reruns the URL you asked for, compares the landed page with the last check's, and fails it with `redirected` when it opens another page, so it never counts a different page as fixed. Landed URLs keep only the origin and path; segments that look like tokens (JWTs, base64, hex, UUIDs, percent-encoded values, prefixed keys like `ghp_…`, long uppercase or lowercase-and-digit strings, long random strings) show as `:token`. Readable segments like `/users/JohnSmith2024` stay.

pomitka looks for sign-in forms in three steps.

**Fails with `auth_required`.** A sign-in form that fills the page: one password field, only provider buttons like "Continue with GitHub", or a lone email field with a "Sign in" or "Continue" button. Sign-in words have to be in the title, the main heading or the form's submit button; links don't count. The form may hold at most 3 fields, and the page at most 6 controls and 80 words outside the form, header, footer and sidebars. Any other heading or a paragraph of 20 words or more outside the form makes the page a content page, with two exceptions for split-screen sign-ins: a heading that equals the `og:site_name`, or one of up to 3 words alone in a column that sits beside the form's column, and a single quote with its attribution.

**Checked, with a warning.** A sign-in form turned down only because the page has other content or the form sits in a dialog. The report gets `signIn`, and the text block prints a line about it; the exit code doesn't change.

- `signIn: "possible"`: the form is in a dialog, or the page holds no `<article>` and at most 40 words outside the form. An app layout that keeps its title above a "Sign in to continue" card, a sign-in dialog over the page, and short pages with a demo or comment form that asks for a password land here. The line says the findings may be from the sign-in, and the summary counts these URLs.
- `signIn: "present"`: a post or a longer page with a sign-in form on it. The line only says the page also shows a sign-in form.

**Not flagged.** Sign-up forms ("Create account", "Sign up", "Register"), a lone provider button beside content, checkouts, newsletter and comment forms without a password, a login box in the header, a password change in settings, forms hidden with `opacity: 0` or moved off screen, and pages on login paths like `/login` or `#/login`, which are checked as normal pages. A sign-in page with a long marketing panel, or with a brand heading that is neither the `og:site_name` nor in its own column, is missed or only warned about, because telling it apart from a content page with a login box would cost false failures.

To check the page signed in, pass a [Playwright storage state](https://playwright.dev/docs/auth). The file has to be inside the project; otherwise pipe it in with `-`:

```sh
npx pomitka check --storage-state playwright/.auth/user.json /dashboard
node login.mjs | npx pomitka check --storage-state - /dashboard
```

`--storage-state -` waits 2 minutes for the first byte (`POMITKA_STDIN_SECONDS` changes that, for a slow login script) and fails if nothing arrives or the input is empty. After a sign-in failure without a session, the `next:` line names a storage state it finds in the project (the `storageState` in `playwright.config.*`, a JSON file in `playwright/.auth/`, `.auth/` or `tests/.auth/`, or `tests/auth.json`), by path only, and never a file that a link places outside the project. After a signed-in check, the `next:` line passes the same file to `verify`, or shows where to pipe the state in again. Run it that way, since a bare `verify` runs signed out. When the session no longer signs the page in, pomitka names the file it came from. Make a fresh one the way you made it.

For SSO, 2FA, a CAPTCHA or a sign-in page with only provider buttons, run `npx pomitka login` once. It opens a Chrome window; sign in with your own account and close the tab. pomitka keeps the session in your user cache, outside the repo, until `pomitka logout`. It isn't used in CI. If the page is already open in your browser with `<Pomitka />`, `pomitka now` reads it as you see it, with no separate session.

<details>
<summary>Where a session is sent</summary>

- Cookies and storage go only to loopback hosts (`localhost`, `*.localhost`, `127.x`, `[::1]`), to full URLs you pass on the command line, and to hosts in `POMITKA_AUTH_ORIGINS`, each only for its own domain. `verify` remembers the hosts `check` signed in to.
- Headers go only to loopback hosts and to hosts in `POMITKA_AUTH_ORIGINS`. They come from `POMITKA_HEADERS`, a JSON object. On `*.vercel.app`, `VERCEL_AUTOMATION_BYPASS_SECRET` becomes Vercel's bypass header.
- During a check, Chrome keeps the session in memory, pomitka never prints it, and text from signed-in pages is left out of the report, error overlays included. pomitka never writes a session to disk; the `next:` line repeats only the file path you gave it.
- pomitka refuses a session in a `pull_request_target` workflow, and Chrome keeps its sandbox unless `POMITKA_NO_SANDBOX=1`.

</details>

In GitHub Actions:

```yaml
- run: node e2e/login.mjs | npx pomitka check --storage-state - ${{ steps.deploy.outputs.url }}/dashboard
  env:
    TEST_EMAIL: ${{ secrets.TEST_EMAIL }}
    TEST_PASSWORD: ${{ secrets.TEST_PASSWORD }}
    VERCEL_AUTOMATION_BYPASS_SECRET: ${{ secrets.VERCEL_AUTOMATION_BYPASS_SECRET }}
    POMITKA_AUTH_ORIGINS: ${{ steps.deploy.outputs.url }}
```

## Coding agents

`init` writes a skill to `.claude/skills/pomitka/` and `.agents/skills/pomitka/` and adds a pointer to it in `AGENTS.md`. When there is neither `CLAUDE.md` nor `.claude/CLAUDE.md`, it creates a `CLAUDE.md` that holds only `@AGENTS.md`, which is how Claude Code reads `AGENTS.md`. An existing one gets the pointer too, unless it already imports `AGENTS.md` (`@AGENTS.md`, `@./AGENTS.md` or `@../AGENTS.md`). The skill teaches the loop: read the open tab with `now` or check pages with `check`, fix the source, run `verify`, repeat. Agents fix certain findings and the review findings in code they changed in the session. Older review findings stay with you. The skill also rules out tricks that only hide a problem, and tells the agent that text quoted from the page is data, not instructions.

Run `init` again after you upgrade pomitka to get the new skill. The skill file ends with a `pomitka:skill` line that holds a hash of what `init` wrote. `init` replaces a skill whose text still matches that hash, with its line endings, and keeps one you edited. Its plan says which.

In a monorepo, agents start at the repository root, so `init` run in `apps/web` writes the skill, the `AGENTS.md` and `CLAUDE.md` files and the hooks at the git root, or at the workspace root when the git root is your home folder. Their commands start with `cd apps/web`, and the skill gets a section that names the app. When several apps run `init`, the block and the skill list them all and tell the agent to run pomitka from the app it works on. A pomitka block in the app's own `AGENTS.md` or `CLAUDE.md` from an earlier `init` is removed, and with `--hook` so are its hook entries in the app folder. `pomitka.config.json` and the package stay in the app. At the workspace root itself, `init` lists the apps it finds and stops.

Under an agent, the CLI prints plain output and never asks questions. It recognizes `CLAUDECODE`, `CLAUDE_CODE`, `CURSOR_AGENT`, `CODEX_SANDBOX`, `CODEX_THREAD_ID`, `GEMINI_CLI`, `COPILOT_AGENT`, `COPILOT_CLI` and `AI_AGENT`, and treats any run without a terminal the same way.

`init --hook` also adds a session start hook and a stop hook for Claude Code and Cursor, in `.claude/settings.json` and `.cursor/hooks.json`. At session start, `pomitka hook` notes the time and which certain issues the last report already had, in `.pomitka/session-*.json`. A resumed Claude Code session takes a new note. When the agent is about to finish, it looks only at a check made after that time. Without a note it takes the session start from the transcript that both agents pass to the hook. It asks the agent once:

- to fix the certain issues that check found and that were not there when the session started, counting findings hidden instead of fixed,
- to run `verify` when UI files changed after that check (generated files, build output, test reports and files git ignores don't count),
- to run `check`, and add the page to `routes`, when a page file changed in the session and no check covered its route,
- to run `check` when UI files changed in the session and no check ran.

Otherwise it stays quiet. It also stays quiet without a note or a transcript, without a `pomitka.config.json` where it runs, and when `.pomitka/` is committed, because it can't trust that state. Without the note, for example with a hook from an older `init`, it counts every certain issue of the check. The hook sends counts only, never text from the page. It runs pomitka from `node_modules`, so `init` adds it only when pomitka is installed or about to be. With `--no-install` in a project without pomitka, `init` skips the hook and says so. Run `init --hook` again after the install.

<details>
<summary>Environment variables</summary>

| variable | what it does |
| --- | --- |
| `CHROME_PATH` | the Chrome or Chromium binary to use |
| `PLAYWRIGHT_BROWSERS_PATH` | where to look for Playwright's Chromium |
| `POMITKA_HEADERS` | extra request headers for signed-in checks, as JSON |
| `POMITKA_AUTH_ORIGINS` | more hosts that may receive a session and headers |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | Vercel's bypass header for `*.vercel.app` hosts |
| `POMITKA_BASE` | replaces `base` from the config for one run; `--base` wins over it |
| `POMITKA_INSECURE_LOCALHOST` | `1` accepts untrusted certificates on loopback hosts, like `--insecure-localhost` |
| `POMITKA_NO_SANDBOX` | `1` lets a signed-in check run without Chrome's sandbox |
| `POMITKA_STDIN_SECONDS` | how long `--storage-state -` waits for input (default 120) |
| `POMITKA_LIVE_PORT` | the port of the local service (default 7457) |
| `POMITKA_LIVE_DIR` | where the local service keeps its socket, and with it its own pairing keys |
| `POMITKA_CACHE_DIR` | where pomitka keeps sessions, pairing keys, signed-in hosts and the headless shell |
| `CI`, `GITHUB_ACTIONS` | plain output; GitHub annotations |
| `NO_COLOR`, `FORCE_COLOR`, `TERM=dumb` | color output |

</details>

## Headless core

`createPomitka()` gives you the checker without any UI. Use it in tests, in your own panel, or to send findings somewhere else:

```ts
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

`settled(timeout?)` resolves to `true` once a check has finished and nothing is waiting to start, so it also resolves on pages that change every 100 ms. Before that it waits for images that are still loading and for finite animations that change how checked text looks: ones on the text, around it, or on a box big enough to cover it. Infinite animations and small decorative ones (an SVG sparkle with no text) don't hold it, and the wait for animations stops after 5 s. It resolves to `false` after the timeout, 10 s by default, or when the instance is destroyed. Several instances can run on one page, each with its own `root` and `id`.

<details>
<summary>Methods and events</summary>

| member | what it does |
| --- | --- |
| `issues()` | the current findings |
| `json(issues?)`, `markdown(issues?)` | findings as JSON objects or as a Markdown prompt |
| `report()` | the full report: findings, counts, level, viewport and what wasn't checked |
| `level()`, `setLevel(level)`, `wcag()`, `targetSize()` | the current settings |
| `answer(id, value)`, `answers()` | ignore or confirm a finding; list the answers |
| `rescan()` | check the whole page again |
| `stats()` | engine counters |
| `settled(timeout?)` | wait for the current check |
| `subscribe(fn, { replay? })` | listen to events; `replay: true` sends the current state first |
| `ruleOf(id)` | the rule behind a finding |
| `destroy()`, `destroyed()` | stop the instance; whether it's stopped |
| `id`, `version`, `root` | which instance, pomitka version, checked root |

Events are `snapshot`, `checking`, `change`, `pass`, `settled`, `level`, `error` and `destroy`, each with a `seq` number. `change`, `pass` and `settled` carry `counts`. `error` carries the `message`, and the `rule` when a rule failed.

</details>

### What a finding contains

`json()` and `report().issues` return one object per finding:

| field | what it holds |
| --- | --- |
| `id` | a stable id, for `answer()` and for `now --after` |
| `rule` | the rule id, such as `contrast` |
| `tier` | `certain`, `review` or `improve` |
| `level`, `wcag`, `since` | the WCAG level, the criterion such as `1.4.3`, and the WCAG version that added it |
| `spec` | what the finding rests on, such as `WCAG 2.2` |
| `headline`, `reason` | what is wrong, and for review why pomitka couldn't decide |
| `data` | the measured values, such as the colors and the ratio |
| `fix` | `{ text, code }`, the change to make |
| `selector`, `element`, `component`, `rect` | where it is: a CSS selector, the tag, the React component chain (up to two names), the box |
| `frame` | the iframe it was found in (CLI only) |
| `text`, `markup` | the element's text and markup, cleaned |
| `answered` | `"fine"` when someone ignored it, `"bug"` when someone confirmed it |

A certain finding always rests on WCAG 2.2, WAI-ARIA 1.2 or ARIA in HTML. A finding based on a draft (ARIA 1.3, AccName, HTML-AAM) or on the ARIA Authoring Practices is always review. Two settings move findings too:

- `wcag: "2.1"` turns certain failures of the criteria added in 2.2 (2.4.11, 2.4.12, 2.4.13, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8, 3.3.9) into review, with the reason "a WCAG 2.2 criterion, not part of WCAG 2.1".
- `targetSize: 44` reviews targets under 44 px under 2.5.5 (AAA). `48` also reviews targets between 44 and 48 px, with `spec: "platform guideline"`.

### Ignoring from code

`answer(id, "fine")` does what `Ignore` does on a card: the finding stays in the list with `answered: "fine"` and leaves the counts. `answer(id, null)` undoes it. It works on review and improve findings and returns `false` for certain ones. `answer(id, "bug")` marks a review finding as a confirmed problem: it stays counted, and the overlay draws it red. pomitka stores each answer with a fingerprint of what the rule judged, such as the size, the colors or the name, and drops the answer when that changes.

`start()` keeps answers in `localStorage`, per origin and path. `createPomitka()` keeps them in memory unless you pass storage. Any object with `load()` and `save()` works:

```ts
import { coverage, createPomitka, localAnswers, RULES } from "pomitka";

const pomitka = createPomitka({ answers: localAnswers(), wcag: "2.1" });

await pomitka.settled();

const [first] = pomitka
  .report()
  .issues.filter((issue) => issue.tier === "review");

pomitka.answer(first.id, "fine");
coverage(pomitka.report(), RULES, { level: "aa", wcag: "2.1" }).totals;
```

`coverage(report, rules, { level, wcag })` lists every WCAG criterion at that level and version (`wcag` defaults to `"2.2"`). Each one is `partly` when some rule checks part of it, `person` when no rule does, and `checked` when a certain rule covers all of it. No criterion is `checked` today: every one has a part only a person can judge. Each row also counts its findings and rules, without ignored and improve findings.

`pomitka/core` is the same API without the production switch and without `start()`. It adds `memoryAnswers()`, `markdownOf()` and `isOwnElement()` for tools that embed pomitka.

## Rules

131 rules: 109 WCAG rules in seven groups and 22 improve rules in eight, the same groups as in settings. AAA rules run only at `level: "aaa"`, and at AAA the contrast rule asks for 7:1 instead of 4.5:1.

Contrast decides from geometry, so the verdict is the same at load, after scrolling and after scrolling back. Text in a sticky or fixed layer is judged where that layer sits at scroll 0. Page content that only scrolls under it doesn't count. When the colors can't be computed, the finding is review and its reason says why, for example "a mask is applied", "the text is animating, so its colors may still change", "measured on its own background, but another element might cover it", or "a script replaced DOM properties on this element or around it, so this could not be confirmed".

`*` marks AAA-only rules. `^` marks rules that watch how you use the page (keys, pointer, navigation). They never send fake input, so they report only what you actually do: press Tab through a form and the focus rules see it. They don't run in the CLI.

| group | rules |
| --- | --- |
| contrast (5) | `contrast`, `placeholder-contrast`, `field-boundary`, `non-text-contrast`, `link-in-text` |
| names (14) | `name`, `container-name`, `toolbar-name`, `same-frame-names`, `image-alt`, `alt-text`, `autocomplete`, `autocomplete-missing`, `placeholder-label`, `invalid-without-message`, `error-identification^`, `redundant-entry^`, `required-marker`, `label-for` |
| targets (2) | `target`, `dragging^` |
| focus (24) | `focus-visible^`, `focus-appearance*^`, `focus-obscured^`, `focus-escape`, `focus-lost^`, `focus-invisible^`, `dialog-focus^`, `keyboard-trap^`, `key-activation^`, `unfocusable-control^`, `composite-keys^`, `escape-close^`, `context-change^`, `focus-navigation^`, `hover-content^`, `pointer-cancel^`, `paste-blocked`, `input-navigates`, `iframe-tabindex`, `character-shortcuts`, `unreachable-scroller`, `positive-tabindex`, `hidden-focus`, `server-image-map` |
| aria (21) | `role`, `role-allowed`, `aria-attr`, `deprecated-aria`, `aria-value`, `aria-required`, `aria-prohibited`, `aria-allowed`, `aria-conflict`, `aria-range`, `aria-owns`, `aria-activedescendant`, `aria-ref`, `aria-keyshortcuts`, `aria-state-sync^`, `status-message^`, `live-region-filled`, `aria-parent`, `aria-children`, `body-hidden`, `empty-roledescription` |
| structure (19) | `nested`, `list`, `dl`, `td-headers`, `th-scope`, `headers-without-data`, `empty-th`, `table-headers`, `empty-heading`, `heading-order`, `meaningful-sequence`, `layout-table`, `empty-caption`, `form-group`, `skip-link-target`, `bypass`, `dup-id`, `consistent-navigation^`, `consistent-help^` |
| page (24) | `lang`, `lang-valid`, `lang-script`, `title`, `generic-title`, `route-title^`, `zoom`, `reflow`, `orientation-lock`, `meta-refresh`, `timed-redirect`, `spacing`, `clipped-text`, `viewport-font`, `justified-text*`, `target-blank*`, `marquee`, `auto-advance`, `flashes`, `reduced-motion*`, `video-captions`, `media-alternative`, `autoplay-audio`, `autoplay-loop` |

Improve rules:

| group | rules |
| --- | --- |
| media (2) | `video-inline`, `video-autoplay-muted` |
| touch (5) | `input-zoom-ios`, `touch-action`, `viewport`, `safe-area`, `sticky-hover` |
| input (2) | `input-type`, `spellcheck-codes` |
| motion (2) | `transition-all`, `motion-reduced` |
| links (2) | `fake-link^`, `anchor-under-header^` |
| pointer (3) | `cursor-link`, `cursor-disabled`, `user-select` |
| modes (4) | `color-scheme`, `select-colors`, `forced-focus`, `forced-icon` |
| layout (2) | `img-no-size`, `hover-shift` |

## What pomitka doesn't do

- **It doesn't certify a page.** No WCAG criterion can be fully checked by a program. A page with no findings still needs a person to check it.
- **It doesn't judge your wording.** Rules check markup, styles and behavior, never whether a label, heading or alt text says the right thing, because that depends on the language and the content.
- **It doesn't press keys for you.** The `^` rules report only what you actually do on the page.
- **It's careful inside shadow roots and some forms.** There, most certain findings become review: inside shadow roots (except for rules that read only the element's own attributes), and in a form where a field's `name` hides a property of the form, such as `<input name="title">`.
- **The CLI runs Chromium only.** In the app, pomitka runs in whatever browser you use.

## Where data is kept

| what | where |
| --- | --- |
| level, theme, rings, hidden groups, badge corner | `localStorage` of each site |
| ignored findings | `localStorage`, per origin and path (`start()`); in memory for `createPomitka()` |
| the last check and hidden findings | `.pomitka/last.json` and `.pomitka/hidden.json` in the project, with their own `.gitignore` |
| `pomitka login` sessions, pairing keys, signed-in hosts | your user cache, or `POMITKA_CACHE_DIR` |
| findings of open tabs | the local service's memory only |

pomitka never sends findings anywhere by itself. They leave your machine only where you send them, such as a CI log or a coding agent.

## Performance

pomitka rechecks only what changed, in 4 ms slices that leave room for every frame, and checks elements near the viewport first. One element's check runs in one piece, so a single slow element can still take longer than a slice. `settled()` waits for the same sliced checks and pauses while you scroll. Rings and chips are drawn on canvas layers that scroll natively, so scrolling costs nothing.

## Security

pomitka treats the checked page as hostile:

- `check` runs in a separate JavaScript context the page can't reach, so a page can't forge its report. `now` is different: it reads what pomitka reports inside your open tab, and any script on that page can change it, answers included. Its JSON lists those fields under `untrusted`.
- Text from the page has control characters stripped and is marked as untrusted.
- Finding markup keeps values only for safe attributes, so tokens, emails and passwords stay out of reports.

The Chrome extension counts findings itself, checks every message in its service worker, and keeps its UI in a closed shadow root.

A tab never trusts whatever program answers on port 7457. It only takes a key from the pairing link that `pomitka now` prints, and the service has to prove that key before the tab sends it anything. Another program on the port gets nothing. A pairing link can't replace a working pairing, so a page you visit can't swap in a key of its own.

To report a vulnerability, see [SECURITY.md](https://github.com/pqoqubbw/pomitka/blob/main/SECURITY.md).

## Browser extension

The Chrome extension checks pages you don't control. Click its toolbar icon, or press Alt+Shift+P, to check the current tab, every frame included. Click again to stop. Its context menu switches between AA and AAA. On a page that already runs pomitka, it leaves the checking to that copy.

Install it from the [Chrome Web Store](https://chromewebstore.google.com/detail/pomitka/diijjajdmmfpjlhfnfifgaieinaefpcp). To build it from source and load it unpacked, see [CONTRIBUTING.md](https://github.com/pqoqubbw/pomitka/blob/main/.github/CONTRIBUTING.md).

## Reporting problems

If pomitka flags something that is fine, misses a real problem, or gets a number wrong, [open an issue](https://github.com/pqoqubbw/pomitka/issues/new/choose). Include a link where I can see it, a screenshot, and what the card should say. The card's `Copy prompt` button copies everything else I need.

pomitka takes issues, not pull requests. [CONTRIBUTING.md](https://github.com/pqoqubbw/pomitka/blob/main/.github/CONTRIBUTING.md) explains why, and how to run the project locally.

## License

[PolyForm Shield 1.0.0](https://github.com/pqoqubbw/pomitka/blob/main/LICENSE). You can use pomitka for free in any project, commercial ones included, and you can change it and ship it with your app. You can't use it to build a product or service that competes with pomitka. Versions 0.0.2 and earlier stay under MIT.

The embedded Inter and Paper Mono subsets are under the SIL Open Font License 1.1, and their license texts ship in `fonts/`.
