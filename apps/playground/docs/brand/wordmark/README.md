# The wordmark, letter by letter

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
