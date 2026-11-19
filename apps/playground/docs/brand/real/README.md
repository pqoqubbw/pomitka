# Real product captures

These are what the landing page shows the product with. They were captured from the shipped code on 2026-11-19, not drawn.

- **`overlay-top.png` and `overlay-top-dark.png`:** the real pomitka overlay running on the playground's orbit page. 1440×900 at 2×, captured with Playwright against `pnpm dev` after `await pomitka.settled()`, one viewport screenshot each (light, and dark via `colorScheme: "dark"`).
- **`cli-check.txt`:** real stdout of `pomitka check http://localhost:4510/ --limit 8`, with colour off. Exit 1: 30 certain, 11 to review.

The shipped overlay draws only rings and chips:

- **certain:** a 1px `#e5484d` ring, 0.5px outside the box, filled with `rgba(229,72,77,.04)`.
- **certain chip:** `#c62a2f`, white Paper Mono 500 11px, 18 tall, padding 6, radius 4, 3px above-left of the ring.
- **review:** a dashed `#9a9a9a` ring with no chip unless it's focused.

There is no card, list, bar or "Copy prompt" in the product, so the landing page doesn't show one.
