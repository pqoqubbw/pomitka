# The wordmark, letter by letter

## The master: `grid.py` (on the grid)

`grid.py` is the master. It sets the wordmark on a unit grid where every edge sits on a whole unit. The y axis grows downwards: the cap line is y=0 and the baseline is y=210. It writes `grid.json` and `pomitka-grid.svg`.

| Metric | Value |
| --- | --- |
| stroke | 40 |
| x-height | 150, from y=60 to y=210 |
| cap height | 210 |
| dot | 50 across, its top at y=-10 and its centre at y=15 |
| t | its top at y=15, the dot's centre |
| k | its top on the cap line, with the P |
| o and a | one circle, 150 across (radius 75, counter radius 35). The rounds sit exactly on the lines, with no overshoot. |
| P | bowl 140 tall (radius 70); overlaps the o by 20 |
| spacing | o to m 10, m to i 10 |
| t's crossbar | overlaps the i by 10 and meets the k's stem at x=670 |
| t's foot | radius 50, also meeting the k's stem |
| a | its counter's right edge is its stem's left edge |

The Paper artboard is "W01 on the grid", drawn at 1 unit = 1 px.

## The first rebuild: `build.py`

`build.py` rebuilds James's baseline "Pomitka" from geometric parts. Each letter is its own shape: P, o, m, i, the dot, t, k and a. The overlaps come from where each letter sits. All values are in the traced image's 4x pixel space.

- **Stroke:** 170.
- **Heights:** cap 268, x-height 523, baseline 1166. Rounds overshoot by 8.
- **o and a:** they share one true circle, radius 329.5 on the line y 844.5. The a's circle is tangent to its stem.
- **P's bowl:** a half-round of radius 290.5.
- **m:** two arches of radius 289.5.
- **The dot:** radius 113.
- **t:** a quarter-round foot of radius 201. Its crossbar overlaps the i once placed.
- **k:** an arm out towards the a, and a leg at a slope of 0.84.

`baseline-trace.svg` is the potrace outline of the original image. It's the reference the rebuild was measured against, not something to use.

Run `python3 build.py <dir>` to write `letters.json`, `pomitka-geo.svg` and `letters-paper.html` into `<dir>`. The Paper file holds the same letters on the artboard "W00 baseline, vector" (Brand Explorations).
