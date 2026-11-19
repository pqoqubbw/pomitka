# Landing research, round 2: a bold hero (2026-11-19)

James rejected every round-1 hero: "none of them work". His reasons: too plain at rest, the idea is too small, and the break button is a gimmick. He wants it "much bolder visually".

Three research axes. The captures are real Playwright shots of the shipped overlay on pomitka's own test page, with Paper Mono loaded. They stayed in the session scratchpad and aren't committed.

| File | Axis |
| --- | --- |
| `bold-heroes.md` | Software heroes that are bold at rest: what each is made from, colour numbers, motion, and accessibility cost |
| `marks-as-identity.md` | How a mark becomes an identity, from Kruger, Holzer, Experimental Jetset, Studio Dumbar, Crouwel and Figma's measurement lines |
| `real-density.md` | Whether pomitka's real overlay at full density makes a bold image |
| `hero-brief.md` | The brief the four bold concepts were drawn from |

## What it settled

- **The marks can only carry a hero when the capture is cropped hard and enlarged.** At normal size, real density reads as a page with notes on it; at most about 1.4% of it is red. Cropped and shown at 2–4×, the chips become the subject.
- **How to scale a mark.** One agent says scale the label and keep the line a hairline (Kruger). Another says scale the field and keep the mark at true size (Geist). The concepts test both.
- **Be honest about the image under the marks.** Use only pomitka's own test page, labelled as a specimen. Never another company's site.
- **Nothing in the overlay moves.** Every mark lands in one frame, so any motion has to be a camera move over a capture, and its final frame doubles as the reduced-motion frame.
- **Load Paper Mono on the site.** Without it, the overlay's chips fall back to a system mono font.
- **Possible overlay bug, reported by the B2 agent and not yet reproduced.** The canvas is one viewport wide from the document's left edge, so on a page scrolled sideways, marks past that width get squashed.

## The four bold concepts (Paper, page Landing, rows B1–B4)

|  | One phrase | Strongest | Weakest |
| --- | --- | --- | --- |
| B1 | The specimen, zoomed: a dark, fully marked capture of our own page at 2.25×, bleeding off the edges | Bold at rest; every mark is real | As a thumbnail it reads as a dark form with red labels |
| B2 | Two in ten thousand: true-size marks on a huge field of identical blocks | Scarce red; every pixel is real | Quiet as a thumbnail. Honestly it's 2 in 306: the stress page fails every 97th block |
| B3 | One verdict, wall-sized: one real `2.08:1` chip at 200px | The loudest, and bold even as a thumbnail | About 22% red, so it reads as "the brand is red" |
| B4 | Pull back from one failure to all of them: one 1.8 s camera move | The macro first frame is the boldest image in either round | The final frame, which is also the reduced-motion frame, is a weaker B1 |
