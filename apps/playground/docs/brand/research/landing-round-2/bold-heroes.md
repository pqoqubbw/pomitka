# Bold heroes: one image that holds the first screen

**Method [M]:** Playwright, 1440×900. Each site loaded twice: normal, then with `reducedMotion: 'reduce'`. Transfer is CDP `encodedDataLength` summed over 8 s. "Settle" means hero screenshots compared byte-for-byte every 1 s for 20–24 s. Contrast comes from pixels sampled in the shots, using the WCAG formula. Shots are `bold-<site>.png`, plus `-rm.png` (reduced motion) and `-20s.png`.

**Dropped after looking:** these heroes are app screenshots, the pattern we're escaping:

- Linear home
- Framer
- Railway
- Polar
- Mobbin (the same chip-in-headline idea as Cal, done weaker)

Also dropped:

- Config 2027 (a venue video)
- Vercel Ship 26 (a video player)
- Nothing (a geo modal covers the hero)
- arc.net/max (redirects to "A farewell to Arc")

## The table

| Site | Visual (scale) | Made from | Colour numbers | Motion, end state | A11y / cost |
| --- | --- | --- | --- | --- | --- |
| **Geist** vercel.com/font | "Geist." ~300px tall. Four hairlines run full-bleed, each ending in a tiny black chip: `710`, `530`, `0`, `-150` | **The font's own vertical metrics** (product primitive) | #171717 on #FAFAFA; chips white on black | Changes stop within 1 s [M] | Static; ~0.8 MB (round 1) |
| **Detail** detail.dev | Black field with a white wedge (sorted bug distribution) and **one red bar** = "top 1%" | **Product data** | Red #FF1809 only on the marker: 5.39:1 vs black. Body 21:1 | Loops: changes every second for 23 s | Bar still moves under reduce (round 1 + `-rm`) |
| **Cal.com** cal.com | 80px h1 with a real booking chip ("Intro call 30m ✓ Booked") and a clock set inline at word height | **Real product component**, scaled to type | #242424 on #FFF; chip's orange check is the only colour | Inline images change; still under reduce | 1.39 MB |
| **Tailwind** tailwindcss.com | 96px h1 on a visible hairline grid. Each block is labelled with its own classes in grey mono (`text-8xl text-gray-950 tracking-tighter…`) | **The product's syntax** annotating the page | Ink ~#030712; labels are faint grey (decorative) | Code caret blinks; not still under reduce | 6.5 MB |
| **Raycast** raycast.com | Full-bleed red diagonal light bars behind a centred 64px h1 | **Logo's diagonal stripes** at 50× (brand primitive) | Ground #07080A; bars #D0152B → #AB0C1C. White text on bars **5.49–7.50:1** | Three.js canvas 1200×967. Changed every ~3 s for 64 s: **loops** | **Moves under reduce**; 3.9 MB |
| **Stripe** stripe.com | Wave gradient bleeding off the top right. Live ticker "global GDP on Stripe: 1.75227732%" | Brand gradient (decorative); **ticker is a true number** | Body copy #425466-ish on white 7.8:1; where it crosses the pink #EB9AF2, ~3.9:1 [I] | Three.js 1393×761, `aria-hidden`, webp fallback. Loops past 32 s | **No reduced-motion CSS; moves under reduce**; 2.26 MB |
| **Stripe Sessions** stripe.com/sessions | 104px h1 above a 1408×515 3D ribbon in violet/magenta/yellow | Decorative 3D | h1 #20033C on #F9F7F7; ribbon #6344ED / #7166F7 | Loops: changed every 2–3 s for 51 s | **Still under reduce**; 1.37 MB |
| **Rive** rive.app | Cinematic 3D game console; Orbitron 48px h1 | **Made in the product**: "every menu panel is a live Rive artboard" (page caption) | Black ground, amber accents | 9 looping 1440px MP4s, one autoplaying; carousel 01/09 | Still under reduce; 4.9 MB |
| **GitHub Universe '26** githubuniverse.com | Full-bleed ~150px wordmark, then a field of repeated mascot silhouettes | Brand character, repeated as pattern | #AE85FF, #5FED83, #F7357F on #E9EDEC; white on lilac only 2.76:1 (no text sits there) | **One entrance, settles at 4 s** | Still under reduce; 2.08 MB |
| **Supabase LW15** supabase.com/launch-week | "LW [dithered galaxy strip] 15" set as one 96px-tall band | Decorative dither | Pure B/W | Video loops | Moves under reduce; 3.9 MB |
| **Modal** modal.com | Stacked dot-matrix logo, 1440×1080 canvas | Logo rebuilt from dots (decorative) | Green #3F873C on #040804, 4.74:1 vs black | Loops for 36 s+ | Still under reduce; **canvas not aria-hidden**; 1.12 MB |
| **Teenage Engineering EP-133** | Full-bleed archival photo with an outline "K.O. II" | Pun on the product name, not a primitive | Orange katakana on photo | Static | 6.5 MB (photo) |

**Slop for contrast: Replicate**

- **Visual:** pink-to-yellow halftone gradient.
- **Contrast:** white subhead on #EB46DD measures **3.25:1** (fails AA at 22px).
- **Cost:** **47.8 MB** in 8 s, mostly autoplaying videos.

## What the evidence says

**Colour without losing contrast [M]**

Two methods hold up:

- **Saturated shapes behind light text, on a near-black ground.** Raycast's mid-red #AB0C1C–#D0152B still gives white 5.5–7.5:1. Red that dark works as a ground for text.
- **One saturated mark on a neutral field.** Detail uses one red bar; Cal uses one orange check.

The failures all come from text crossing a gradient whose lightness varies:

- Stripe's copy over pink
- Replicate's white over magenta

Universe gets around it by never putting text on its colour field.

**Motion [M]**

- **Loops forever:** Raycast, Stripe, Sessions, Detail, Modal and Rive were all still changing at 20–60 s.
- **Settle:** only Universe (one entrance, done at 4 s) and Geist (static after 1 s).
- **Under reduced motion:**
  - Stop: Sessions, Rive, Modal, Universe, Cal
  - Keep moving: Raycast, Stripe, Detail, Supabase. Stripe ships no `prefers-reduced-motion` rule at all.
- **Cost:** three.js heroes run 1.1–3.9 MB. Video heroes run 4.9–47.8 MB. Geist, with no canvas, is ~0.8 MB.

**Tiny detail scaled to hero [M/I]**

Two strategies:

1. **Keep the mark native and scale the field.** Geist keeps 11px chips and 1px rules but runs the rules 1440px wide. Detail's red bar is one data column, but it carries the whole page. The mark stays exactly the component; the composition supplies the scale.
2. **Scale the mark to type size.** Cal renders a real booking chip at h1 height. It reads as the product. But it's one chip among words, so it decorates the sentence rather than carrying it.

Raycast is a third route: the **brand** primitive at 50×, not a product one.

For pomitka, strategy 1 is the one that keeps "the exact component" honest [I]: a 1px ring stays 1px and an 18px chip stays 18px, and boldness comes from count, crop and field.

**Fake vs true**

True:

- Geist's metrics
- Detail's distribution
- Tailwind's classes
- Cal's chip
- Rive's artboards
- Stripe's GDP ticker

Bold but fake: Sessions' ribbon, Supabase's galaxy, Modal's dot logo, Replicate's halftone.

Slop patterns seen:

- gradient meshes and halftone gradients behind text
- 3D ribbons and blobs
- dot-matrix logo renders
- glow edges (Rive's prompt box)
- app screenshots dressed as heroes (Linear, Framer, Railway, Polar)

## Principles for a bold hero

1. **One image, one primitive.** Every strong entry has a single visual idea, built from one thing the product actually draws. Geist uses metrics, Detail one bar, Raycast its stripes.
2. **Scale the field, not the mark.** A 1px line running 1440px wide, or one bar in a 1440px chart, reads bolder than an inflated component, and it stays the real component.
3. **Colour by scarcity.** Saturation sits on one mark (Detail's red, Cal's orange check) or on one large ground with text kept off its light parts (Raycast). Red as the brand plus red as the signal would erase the signal.
4. **Never set text on varying lightness.** Every measured failure was copy crossing a gradient. Put text on a flat ground, or on a ground whose lightest point still clears 4.5:1.
5. **One event, then rest.** Only Universe and Geist settle, and they're the calmest to read. A loop costs CPU and attention, and usually breaks reduced motion.
6. **The reduced-motion frame is the hero.** Design the still frame first; motion only arrives at it. Sessions and Rive stop cleanly; Raycast and Stripe don't.
7. **Bold doesn't need weight.** Geist (~0.8 MB) and Detail are as striking as the 4–48 MB video heroes.
8. **Truth is part of the boldness.** Stripe's ticking GDP figure and Detail's real distribution persuade because they're data, not mood.

## For pomitka

**Must do**

- Build the hero from **real rings, chips and dashed review rings at native size** (1px, 18px, Paper Mono 11px). Get scale from **quantity, crop or field**: many true findings, or one chip cropped hard.
- Make the image **true data**: real measured values (`2.08:1`, `no name`, `16×16`) from a real audit.
- Keep red **only on failures**. Use a strong neutral ground (near-black, where #E5484D reaches 5.37:1, or white with the chip's white-on-#C62A2F at 5.57:1). Let cobalt #3347E0 (6.73:1 on white) carry the brand.
- Have **one settling event** (the audit lands), ending in a still frame that is the reduced-motion frame.
- Ship it as DOM or SVG under 1 MB. Keep decorative repeats `aria-hidden`, and give the h1 a flat ground.

**Must avoid**

- Gradient meshes, 3D ribbons and blobs, glow, halftone or dither fields, dot-matrix renders
- App screenshots or invented dashboards as the hero
- Scaling the chip or ring itself into a logo-sized object, which stops being the component [I]
- Text over the ring field where the review ring #9A9A9A (2.81:1 on white) or red edges cross it
- Infinite loops, and motion that ignores `prefers-reduced-motion` (Raycast, Stripe, Detail)
- Video heroes. Replicate's 47.8 MB is the warning.

## Limits

- I didn't decline cookie banners, so they overlap some shots. They're excluded from the settle clip (the top 620px only).
- "Changes under reduce" was measured on the full viewport, so marquees can trigger it, not only the hero.
- Contrast was sampled at single pixels; the Stripe figure is estimated.
- Not reached: Linear feature or launch pages beyond home, Figma Config past editions, Warp, Zed, Arc Max (gone).
- No gallery deep-dive beyond a1.gallery's Detail and Interfaces.
