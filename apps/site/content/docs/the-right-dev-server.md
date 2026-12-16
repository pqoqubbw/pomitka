---
title: The right dev server
description: Before a check loads a page from localhost, pomitka asks the dev server which project it runs. With pomitka/vite, a server from another worktree fails instead of being checked.
---

## How pomitka asks

Before `check` or `verify` loads a URL built from the config's `base`, it asks the server which project it runs, if the server is on a loopback host: `localhost`, `*.localhost`, `127.x` or `[::1]`. `verify` also asks the servers the last check ran on.

```ts title="vite.config.ts"
import { pomitka } from "pomitka/vite";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [pomitka()] });
```

In a Vite app, the [`pomitka/vite` plugin](/docs/vite) answers at `GET /__pomitka/project`. It answers only requests from the same machine that have no `Origin` header and no `Sec-Fetch-Site` other than `none`. On macOS and Linux the request must also come from a process of your user. It sends no CORS headers, so a web page can't read the answer.

The answer is an HMAC of the real path of the folder that holds `pomitka.config.json`, keyed with a random key in your user cache. The path never leaves the machine. A server that is up but gives no answer, such as `next dev`, counts as this project's.

## Another project's server

When the answer belongs to another folder, such as another worktree or an old server still holding the port, the URL fails with `reason: "wrong_server"` and exit code 2. pomitka opens no page there.

It then looks for this project's server: at the address a running `next dev` writes to `.next/dev/lock`, on the 10 ports above the one in `base`, and on the usual dev ports (3000 to 3010, 5173 to 5180, 4321 to 4325, 4173, 4200, 8000, 8080 and 8788). It skips Storybook's 6006 and 6007. It never switches on its own. The `next:` line names the server it found, with `--base`.

```text title="Output"
http://localhost:5173/
✗ can't check http://localhost:5173/: the server at localhost:5173 runs another project.
  pomitka/vite there serves another project folder
  this project's dev server answers at http://localhost:5174

nothing checked: 1 url failed
next: npx pomitka check --base http://localhost:5174
```

When nothing answers at `base` and this project's server runs on another port, the URL fails the same way at once instead of waiting 10 s for a server to start.

## Choose the server yourself

`--base` or `POMITKA_BASE` replaces the config's `base` for one run, and the flag wins. Paths you pass and the config's routes join it.

```sh
npx pomitka check --base http://localhost:5174
```

A full URL you type and any run with `--base` or `POMITKA_BASE` never fail this check. If that server runs another project, pomitka prints a `!` warning and checks it anyway. Use this when the check is wrong, for example when a dev server in a container sees another path.

`verify --base` moves the last check's URLs from the old base onto the new one and compares them as the same pages, so a server that changed port keeps its baseline.

When `.next/dev/lock` names another port and `base` answers without an id, pomitka still checks `base`, since it may be a proxy in front of Next.js. If something answers at the lock's address, the URL's block says where `next dev` runs, so you can pass that address to `--base`. The exit code stays the same.

## Monorepos

Give each app its own `pomitka.config.json`. With one config at the root, every app maps to the same folder, and pomitka can't tell them apart.

## Self-signed certificates

A local server with a certificate Chrome doesn't trust fails with `reason: "untrusted_cert"` and exit code 2. The `next:` line repeats the command with `--insecure-localhost`.

```sh
npx pomitka check --insecure-localhost
```

The flag, or `POMITKA_INSECURE_LOCALHOST=1`, accepts certificate errors only on loopback hosts. Every other host keeps full certificate checks.
