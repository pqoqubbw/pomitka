# c-mascots: characters as developer-tool logos

Contact sheet: `c-mascots/sheet.png`. The top half is 36 references, each run through a 16px test on Chrome's light and dark toolbar greys. The bottom half is my rough 16×16 seed sprites, with and without the count badge, plus terminal renders. Tags: [S] sourced, [M] seen or measured by me, [I] inferred.

## 1. References

1. **Go gopher**, Renée French, 2009 (go.dev/blog/gopher). Since 2018 the logo has been a "GO" wordmark by the agency Within, with the gopher as mascot [S go.dev/blog/go-brand]. Images CC BY 4.0 [S]. At 16px it's a brown blob [M].
2. **Octocat**: Simon Oxley's stock art, made into a brand by Cameron McEfee, 2011–15 (cameronmcefee.com/work/the-octocat). She must never speak, because of Clippy, and fan art is allowed [S]. Only the silhouette (the GitHub mark) survives 16px [M].
3. **Clippy**: removed in Office 2007. Smithsonian called it one of software's worst design blunders [S en.wikipedia.org/wiki/Office_Assistant].
4. **Ferris**, Karen Rustad Tölva (rustacean.net). Unofficial, copyright waived [S]. Rust's logo is a gear [M].
5. **Docker Moby**, rebranded by Motto on 19 Nov 2026 [S docker.com/blog]. Now a rounded block with a spout notch, no containers. It reads at 16px [M].
6. **Android**, Huge, 2019: the head alone became the logo [S rebrand.gallery]. It survives 16px [M].
7. **Duolingo app icon**: Duo's face fills the tile. At 16px only the two eyes read [M].
8. **Deno 2024**: the dinosaur reduced to one curl, which reads at 16px [M]. Community gallery at deno.com/artwork [S].
9. **Bun**: a face on a plain blob, which survives 16px [M].
10. **Mailchimp Freddie**, redrawn by Collins in 2018 [S creativereview.co.uk].
11. **Postgres Slonik**: the logo since 1999. The name is from the Russian for "little elephant" [S learnsql.com].
12. **Astro Houston**: the mascot, not the logo. Others "must not" use it [S astro.build/press].
13. **PostHog Max**, Lottie Coxon. Strict rules: monoline, never drawn from behind. There were about 18 variants before they went back to the hedgehog [S posthog.com/hogpedia]. An extension puts Max on any website [S github.com/PostHog/hedgehog-mode-anywhere].
14. **Clawd**, Claude Code. A pixel sprite at the start of each session [S starkinsider.com], identical at 16px [M].
15. **Copilot CLI banner**, Cameron Foxly, 2026. 6,000+ lines of TypeScript. Screen readers treat fast-changing characters as noise, so the animation is opt-in [S github.blog].
16. **Testing Library**: an octopus "representing the DOM" [S testing-library.com]. Red, and mush at 16px [M].
17. **Woodpecker CI**: a monoline crested head with a long beak [M woodpecker-ci.org].
18. **Manicule**: the pointing hand readers drew in margins [S Sherman, livesandletters.ac.uk]. At 16px it reads as a gun [M].

Spot checks: Laravel, Replit and Biome have no mascot [M]. Kubernetes is a wheel, with Phippy & Friends as CNCF side characters [S cncf.io/phippy]. Ollama's llama is the logo [M]. I didn't check Warp, Vercel, Raycast, Svelte, Vite, Nx, Storybook or Cypress.

## 2. Principles

1. **(Q1) The full character sits beside the logo. The logo is its silhouette, head or face.** Octocat and GitHub mark, gopher and GO, Android's head, Duo's face, Docker's block. In my 16px test the survivors are one bold shape with at most two inner holes. Full bodies turn to mush: gopher, Octocat, Max, Clippy [M].
2. **(Q2) Silent characters get loved; talking ones get retired.** Clippy was removed, the Octocat was barred from speaking, and Copilot made its animation opt-in [S]. For an accessibility tool this counts double: the character never animates or chats. It marks things, just as pomitka's labels are measurements.
3. **(Q2) Love comes from a named illustrator, a short rulebook and permission.** French, Tölva and Coxon are named artists. Max and Mona have written rules. Ferris is effectively public domain, the gopher is CC BY, and there are fan galleries [S]. Developers love what they can redraw as themselves.
4. **(Q2) A real lineage beats a pun.** The gopher came from WFMU, Bell Labs and Plan 9's Glenda [S go.dev]. pomitka's lineage is its word: помітити, "to notice".
5. **(Q4) Drawn for the grid beats shrunk to fit.** Clawd was born in pixels. My sprites read at 8x but become generic animals at 1x [M]. One Unicode character can't carry a character (`∩` reads as maths, `☞` is tiny in Menlo [M]). A 4–6-row half-block sprite can.
6. **(Q3) Pick the creature for its behaviour, not its looks.** The zoo is taken (see Avoid). What's free is a creature whose habit is the product: it notices, points, measures, and stays quiet until it's sure.

## 3. Logo seeds

**1. The logo is a pointer dog frozen on point, because pomitka points at the exact element and stays silent unless it's certain.** You'd see a profile pointer, tail level, one foreleg raised, nose aimed bottom-right at Chrome's count badge, so the dog has "found 3". A pointing dog freezes instead of barking [S en.wikipedia.org/wiki/Pointing_dog]. Detection dogs are trained to a passive sit or stare, scored against false alerts [S PMC7082225]. Ukrainian echoes: Patron the mine dog [S] (he's the State Emergency Service's mascot, so inspiration only) and the folk-tale dog Сірко as a name [S kazky.org.ua]. At 16px the full-body stance beat a head-only sprite [M]. Risk: dogs are common, and the war association.

**2. The logo is п'ядун, the inchworm, because pomitka measures what it marks (`2.08:1`, `16×16`).** You'd see a bold Ω-loop body whose segments are ruler ticks, with feet on a baseline. Geometridae means "earth-measurers", and п'ядун comes from п'ядь, a hand-span [S uk.wikipedia.org/wiki/П'ядуни]. A larva is a stage, just as pomitka only exists while you build. At 16px the loop survives, and the ticks and feet just about stop it reading as "n" [M]. A 6-row half-block loop holds in the terminal [M]. Risk: worm suggests bug or malware.

**3. The logo is a heron (чапля) that stands still and strikes once, because pomitka never cries wolf.** An S-neck coiled back, a dagger beak aimed at the badge. `certain` is the strike. A bold 16px silhouette [M]. Risks: close to Woodpecker CI's crested head [M]. It may read calm rather than bold.

**4. The logo is a хатник, the house spirit peeking round the page edge, because pomitka lives in your page only while you build.** Half a bearded head round the viewport edge: an unseen helper that's gone when you ship. Not drawn as a sprite. Risks: the домовик is pan-Slavic, with a Russian twin [S uk.wikipedia.org/wiki/Домовик]. Folk kitsch. Eyes must be slits, not dots.

**5. The logo is павучок, the Christmas spider, because pomitka feels every touch and re-checks as you click, type and scroll.** The straw-ornament spider with ruler-straight legs. A lucky creature that lives in the house, on the web [S en.wikipedia.org/wiki/Legend_of_the_Christmas_Spider]. Risks: it reads as an asterisk at 16px [M], plus arachnophobia.

**6. The logo is a manicule with a cuff, because a помітка is a margin note.** `☞` exists in Menlo [M]. Risks: it reads as a gun at 16px [M], it's the pointer cursor, and margin notes were rejected in round 1.

**7. The logo is a bee, because a bee's waggle dance is a measured report [I].** Prokopovych built the first frame beehive in 1814 [S uk.wikipedia]. Risks: generic, and the bug pun.

## 4. Avoid

- **Owned animals:** octopus, crab, gopher, whale, elephant (and "Slonik" is Russian), dinosaur, llama, hedgehog (Max already walks on web pages), fox, penguin, dolphin, cat, blob faces (Bun, Hugging Face).
- **Owl or eyes:** Duolingo at 16px is two eyes [M], eyes are the accessibility cliché, and two-dot eyes break the dot rule.
- **Red animals:** woodpecker (also Woodpecker CI), stork, ladybird.
- **Behaviour:** talking, animated or pop-up mascots (Clippy). Plush or 3D renders as the logo.
