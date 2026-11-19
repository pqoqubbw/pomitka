# Real density: the overlay as image material

All captures [M]: Playwright, 1440×900, DPR 2, shipped `dist/` against `pnpm dev`, after `pomitka.settled()`. Counts come from `pomitka.issues()`: an issue counts when its element's box intersects the viewport, so a count can include a mark that is clipped and not drawn. To get AAA I used the playground's `?level=aaa`, which passes `level` to `start()`. On public pages I set `__POMITKA__ = { force: true }` and then injected `pomitka.iife.js` (with `bypassCSP`). Red share is the percentage of pixels in the pomitka reds (`#c62a2f`/`#e5484d`).

## Captures

| Capture | Page | Certain / review in view | Red share | Verdict |
| --- | --- | --- | --- | --- |
| `real-orbit-aa-vp1..3`, `-full` | orbit, AA | 14/1, 14/5, 12/6 | 0.5% | Reads as a page with a few notes on it. Not bold. |
| `real-orbit-aaa-vp1..3`, `-full` | orbit, AAA | 28/1, 35/7, 31/7 | 0.9–1.4% | Densest. Nearly every control is ringed. Still calm at viewport size. |
| `real-orbit-aa-dark-vp1` | orbit, `colorScheme: dark` | 14/1 | — | Same as light: neither the page nor the overlay responds to `prefers-color-scheme`. |
| `real-orbit-{aa,aaa}-dark-toggle-vp1/2` | orbit, page's own dark toggle | AA 17/1, 15/8 · AAA 27/1, 35/10 | 1.35% | Strongest at full frame. Red on near-black has real punch. |
| `real-orbit-stress-10k` | orbit, 10,000 blocks, AAA | 10/0 (grid: 2 marked) | 0.4% | Quiet but striking: a sea of identical blocks with two ringed. |
| `real-motion-01..10` (DPR 2), `real-motion-vid-01..10` (25 fps video) | orbit | 0 → 14/1 | — | No arrival motion. Every mark lands in one 40 ms frame (`f006`→`f007`), and frames 4–10 are byte-identical. |
| `real-web-amazon` | amazon.com | 10/61 | 0%* | Dashed grey everywhere and no visible red chips. Amazon's own red/orange dominates. |
| `real-web-cnn` | edition.cnn.com | 3/16 | 0% | Consent wall. The one chip sits under the dialog's backdrop and is dimmed. |
| `real-web-bbc` | bbc.com/news | 3/2 | — | Consent wall. Two `nested` chips. |
| `real-web-irs`, `-mdn`, `-ebay`, `-usagov` | irs.gov, MDN, ebay, usa.gov | 0/10, 0/22, 0/4, 0/0 | — | Only faint review rings, or nothing at all. |
| `real-web-wikipedia` | Wikipedia main | 1/15 | 0.08% | One `label ignored` chip. |

\*The 10.7% measured on Amazon is Amazon's own brand colour, not pomitka's.

Totals drift with scroll position: AA reads 27/14 at the top and 30/15 after a theme toggle. That's because some rules depend on what is on screen. Quote the CLI's 30/11, not overlay counts.

## Is real density bold?

At full viewport, no [M]. Even AAA at its densest is about 1.4% red. The marks are 1px rings and 18px chips spread across a 1440 frame, which reads as an annotated page, not an image. Density turns bold only when you crop tight and enlarge. In crops the red share rises to 4–7% and the chips become the subject. The chips survive enlargement well: they're canvas-drawn at DPR 2, so `real-crop-9-chip-2.08-x4` holds clean edges at 4×.

Red doesn't take over [M]. Even in the densest crops, the page's own greys and type plus the grey dashed review rings make up more than 90% of the frame. On real websites red is close to absent: big sites are mostly grey dashed review marks. So "the brand is red" is a risk only if we crop onto the chip ladders (17–20%).

## The four strongest crops, ranked

1. **`real-crop-2-settings-structure-dark-aaa`** (and its tighter band, `real-crop-7`). Red chips on near-black carry the most contrast. Every kind of mark appears in one frame: ratios (`3.47:1 +1`, `1.42:1`), words (`hidden focus`, `list structure`, `aria-lable +1`), sizes (`65.5×35.3`) and dashed review rings.
2. **`real-crop-1-settings-form-aaa`**. This is the light version and the most legible. The button row, ringed shoulder to shoulder, makes a strong horizontal rhythm. The chips stack along the left edge like margin notes.
3. **`real-crop-4-star-column-aaa`**. Five `28×28` chips step down a column of star buttons, with one `no name +1` breaking the pattern. It's graphic and poster-like, and it's real repetition rather than composed repetition. At 17% red it's the reddest crop, so use it as a secondary image, not the hero field.
4. **`real-crop-6-stress-needle-aaa`**. 10,000 real blocks, two of them failing at `2.08:1`. It makes the point through scale and restraint, and it's honest about how rare real failures are. Better as a second section than as the hero.

Avoid **`real-crop-3-team-cards`** at hero scale. The chips sit on top of the names (`kafor`, `ogel`), which reads as a bug, not a finding.

## Recommendation

A hero built from real captures is viable, but only one way: **our own orbit page at AAA, in its dark theme, fully marked, cropped hard to the settings and structure band, and shown huge.** Scale it 2–3× so it bleeds off the frame edges, and use real pixels or the live overlay, never a redrawing.

The headline can then sit on calm space beside or above the crop. The crop supplies the boldness that round 1 lacked, and that boldness comes from the product's own output. Because the page is ours and deliberately broken, the 30/11 claim stays honest. Label the crop with its level ("aaa"), since an AA run marks about half as much.

The best option is to run the live overlay on a real embedded copy of the orbit page, scaled up with a CSS transform, rather than a screenshot. Each chip is then the exact component in Paper Mono. Paper Mono only renders if the host page loads it, so the captures here show the system mono fallback.

Don't build the hero from other companies' pages. Their real marks are sparse, grey and buried under consent dialogs.

## Limits of the overlay as material

- **No arrival event.** The rings appear in a single frame with no stagger or draw-on. Any cinematic motion would have to come from the camera (a slow zoom or pan across the capture), and reduced motion must turn it off.
- **Chip collisions.** `claimChip` drops any chip that would overlap one already placed. Extra issues on the same element fold into a `+N` suffix (`4.73:1 +2`). That keeps the overlay clean, but it caps density: piled-up chips never really happen.
- **Cluster count rings never appeared.** They only merge past 150 items per viewport band (`DENSE_AT`), and no captured page reached that, so this material doesn't exist yet.
- **Chips cover host text.** They sit 3px above-left of the ring, over the content.
- **The palette is fixed.** The overlay ignores `prefers-color-scheme`. Dark only comes from the page itself.
