---
title: React and Next.js
description: Put one component in your root layout. It works in Next.js and in any other React app.
---

## Next.js

```tsx title="app/layout.tsx"
import { Pomitka } from "pomitka/react";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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

Put `<Pomitka />` inside `<body>`. The component is a client component already, so a server layout can render it without a `"use client"` of its own. With the Pages Router, put it next to `<Component />` in `pages/_app.tsx`.

## Other React apps

```tsx title="src/main.tsx"
import { Pomitka } from "pomitka/react";
import { createRoot } from "react-dom/client";

import App from "./App";

createRoot(document.getElementById("root")!).render(
  <>
    <App />
    <Pomitka />
  </>
);
```

Render it next to `<App />` in your entry.

## Props

```tsx
<Pomitka level="aaa" ignore={[".chat-widget"]} />
```

`<Pomitka />` takes `level`, `wcag`, `targetSize`, `root`, `ignore`, `rules` and `live` as props. [Options](/docs/options#common-options) explains each one. `root` takes a ref, such as one from `useRef<HTMLElement>(null)`.

A new `level` applies to the running checker. When any other prop changes, pomitka stops and starts again with the new props.

The component has no `force`, `overlay`, `expose`, `answers` or `id` prop. To set one of those, call `start()` from a client component of your own:

```tsx title="app/checker.tsx"
"use client";

import { start } from "pomitka";
import { useEffect } from "react";

export function Checker() {
  useEffect(() => {
    const pomitka = start({ force: true });

    return () => pomitka.destroy();
  }, []);

  return null;
}
```

## In production

In a production build `pomitka/react` resolves to a component that renders nothing, and pomitka never starts. During development it runs only on [local pages](/docs/options#where-it-runs). [Production builds](/docs/production-builds) explains how it drops out.
