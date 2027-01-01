---
title: Data and security
description: What pomitka reads, where it keeps it and what leaves your machine.
---

## What leaves your machine

pomitka never sends findings anywhere by itself. They leave your machine only where you send them, such as a CI log or a coding agent. It has no analytics on any surface.

The checks run in your browser, or in a Chrome that the CLI starts on your machine.

## Where data is kept

| What | Where |
| --- | --- |
| Level, theme, rings, hidden groups, badge corner, the tab's pairing key | `localStorage`, per origin |
| Ignored findings | `localStorage`, per origin and path, with `start()` or `<Pomitka />`. In memory with `createPomitka()`, unless you pass `answers` |
| The last check, hidden findings, agent hook notes | `.pomitka/` in the project: a `0700` folder with `0600` files and its own `.gitignore` |
| `pomitka login` sessions, the service's pairing keys, hosts `check` signed in to, the project key, the Chrome headless shell that the exit 4 `next:` command installs | Your user cache. Never the repo |
| Findings of open tabs | Memory of the local service behind `pomitka now`. Never on disk |

The user cache is `~/Library/Caches/pomitka` on macOS, `%LOCALAPPDATA%\pomitka` on Windows, and `$XDG_CACHE_HOME/pomitka` or `~/.cache/pomitka` on Linux. `POMITKA_CACHE_DIR` moves it.

## Pages behind a sign-in

A session you pass stays in memory and goes only to hosts you allow. [Where a session is sent](/docs/pages-behind-a-sign-in#where-a-session-is-sent) has the rules. When a signed-in page shows a Vite or Next.js error overlay, the overlay text stays out of the report.

## The checked page

pomitka treats the page it checks as hostile.

- `check` runs in a separate JavaScript context the page can't reach, so a page can't forge its report. Component names are read from the page afterwards and kept only when they are plain identifiers.
- `now` reads what pomitka reports inside your open tab, and any script on that page can change it, answers included.
- pomitka strips control and invisible characters from page text, and the JSON output lists every field that can hold page text under `untrusted`.
- Finding markup keeps values only for attributes like `id`, `class`, `role` and `type`. Field values, link targets, inline styles, data attributes and text ARIA attributes such as `aria-label` are dropped.

## The local service

`pomitka now` reads your open tab through a small service it starts when it needs it.

- It listens on `127.0.0.1` only and checks the `Host` and `Origin` headers. On macOS and Linux it also accepts connections only from processes of your own user. The CLI talks to it over a Unix socket that only your user can open, or a named pipe on Windows.
- Each tab is paired with a key from a link that `now` prints. The key sits after the `#`, so it never reaches your dev server.
- A tab sends nothing until the service proves it knows that key, so another program on the port gets nothing. A pairing link can't replace a working pairing, so a page you visit can't swap in a key of its own.

Tabs that go through the [Vite plugin](/docs/vite) skip the port: they talk to the service over Vite's own dev server socket, and the plugin relays only its own origin.

## Chrome extension

- It checks a tab only after you click its toolbar icon or press its shortcut. The check runs in your browser.
- It stores two things in Chrome: the level you picked, and which tabs are being checked, cleared when the browser closes. The theme, Show rings, hidden groups and the badge corner go into the checked site's `localStorage`, as [Chrome extension](/docs/chrome-extension#what-it-keeps) explains.
- It sends no findings and no page content anywhere, has no analytics, sets no cookies and loads no remote code. To check colors and icons, it may load an image, an icon file or a video of the page once more, from the address the page uses.
- It counts findings with its own engine, never from the page. Its service worker accepts connections only from its own scripts, and its overlay sits in a closed shadow root.

The extension's [privacy policy](/privacy) says the same in policy form.

## Report a vulnerability

Report it privately through [GitHub security advisories](https://github.com/pqoqubbw/pomitka/security/advisories/new), not in a public issue. Include the version, what an attacker can do, and the smallest page, command or steps that show it. You get a reply within 7 days.

Only the latest npm release and the latest extension version get fixes, and fixes land in the next release. The full policy is in [SECURITY.md](https://github.com/pqoqubbw/pomitka/blob/main/SECURITY.md).
