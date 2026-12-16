---
title: Vite
description: Start pomitka in your client entry. The plugin is optional. It passes the open tab to coding agents and tells the command line which project the dev server runs.
---

## Start it in the entry

```ts title="src/main.ts"
import { start } from "pomitka";

start();
```

Put these lines at the top of your entry. In a React app you can render [`<Pomitka />`](/docs/react-and-next-js#other-react-apps) next to `<App />` instead. `start()` takes the settings listed in [Options](/docs/options).

## Add the plugin

```ts title="vite.config.ts"
import react from "@vitejs/plugin-react";
import { pomitka } from "pomitka/vite";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [react(), pomitka()] });
```

Keep your other plugins. `pomitka()` takes no options. It runs only with the dev server, never in `vite build`. `init` suggests it, but pomitka checks and draws the same without it.

## What the plugin does

:::fields
- `now`

  Lets `pomitka now` read the tab you have open. The tab talks to the local service over the socket Vite already uses for hot reload, so it needs no extra port and no pairing link, and `now` finds the tab by its project folder. The plugin starts the service when a tab connects. See [The tab you have open](/docs/the-tab-you-have-open).

- `check`

  Tells `check` and `verify` which project folder the server runs, so a check of your config's routes refuses another worktree's server. See [The right dev server](/docs/the-right-dev-server).
:::

## In production

`vite build` reads the `production` export condition, so `pomitka` and `pomitka/react` resolve to a no-op entry and the checker never ships to your users. See [Production builds](/docs/production-builds).
