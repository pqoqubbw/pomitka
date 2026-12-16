---
title: Quick start
description: Add pomitka to your app and see accessibility problems outlined on the page while you work.
---

::::::steps
## Run init in your project

```sh
npx pomitka init
```

It finds Next.js, Vite or a plain HTML app, shows what it will change and asks before it writes anything. It installs pomitka as a dev dependency, writes `pomitka.config.json`, the skill for coding agents and a pomitka block in `AGENTS.md`, and prints the line to add to your app. In a monorepo, run it in the app folder, such as `apps/web`.

## Add the line it prints

::::tabs
:::tab{label="Next.js"}
```tsx title="app/layout.tsx"
import { Pomitka } from "pomitka/react";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Pomitka />
      </body>
    </html>
  );
}
```

It works in a server component, no `"use client"` needed. With the Pages Router, put it in `pages/_app.tsx`, next to `<Component />`.
:::

:::tab{label="Vite"}
```ts title="src/main.tsx"
import { start } from "pomitka";

start();
```

Put it at the top of the entry. The plugin below is optional, and `init` suggests it. With it, coding agents read the tab you have open through the dev server, with no pairing link.

```ts title="vite.config.ts"
import { pomitka } from "pomitka/vite";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [pomitka()] });
```

Keep your other plugins in the list. [Vite](/docs/vite) explains what the plugin adds.
:::

:::tab{label="Script tag"}
```html title="index.html"
<script src="node_modules/pomitka/dist/pomitka.iife.js"></script>
```

Put it at the end of `<body>`. See [Script tag](/docs/script-tag).
:::
::::

In a production build, `pomitka` and `pomitka/react` become an empty module, so nothing ships to your users. See [Production builds](/docs/production-builds).

## Open your app

Start the dev server and open the page. Each problem gets a ring and a chip with what was measured. A badge in the bottom-right corner counts them.

::figure{name="page-mock" alt="A pricing page titled Plans for every team, with a ring and a chip over each of two problems. One chip reads 2.4:1, the other asks Contrast?"}

pomitka runs only on local pages, such as `localhost`. [Where it runs](/docs/options#where-it-runs) lists them and shows how to run it elsewhere.
::::::

## What the colors mean

:::tiers
- `certain` A proven failure of WCAG 2.2 or the ARIA specs. Fix it.
- `review` pomitka can't decide on its own. Look at it, and press Ignore on its card if it's fine.
- `improve` A provable problem outside WCAG, such as a video that opens full screen on iPhone. It never counts toward WCAG.
:::

Next, see what a ring's card tells you in [Rings and cards](/docs/rings-and-cards).
