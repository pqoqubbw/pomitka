import { describe } from "vitest";

import { edgeSuite } from "./edges";
import type { EdgeCase } from "./edges";

const MEDIA_ALTERNATIVE: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<article><h2>Episode 12</h2><audio id="a" controls src="/e12.mp3"></audio><p>Listen to the whole episode.</p></article>',
    name: "podcast player alone",
    why: "1.2.1 asks for a transcript of prerecorded audio",
  },
  {
    expect: { "#a": "none" },
    html: '<article><h2>Episode 12</h2><audio id="a" controls src="/e12.mp3"></audio><a href="/e12">Episode notes and transcript</a></article>',
    name: "podcast with a transcript link",
    why: "the alternative sits next to the player",
  },
  {
    expect: { "#a": "none" },
    html: '<div class="relative aspect-video"><video id="a" class="absolute inset-0 h-full w-full object-cover" autoplay muted loop playsinline src="/hero.mp4"></video></div>',
    name: "tailwind hero background video",
    why: "a muted decorative loop carries no content",
  },
  {
    expect: { "#a": "review" },
    html: '<figure><video id="a" controls preload="metadata" src="/demo.mp4"><track kind="captions" src="/demo.vtt" srclang="en" label="English"></video><figcaption>Product demo</figcaption></figure>',
    name: "captioned demo without description",
    why: "captions cover 1.2.2, not what the picture shows",
  },
  {
    expect: { "#a": "none" },
    html: '<figure><video id="a" controls src="/demo.mp4"></video><figcaption>Product demo. <a href="/demo-described">Audio described version</a></figcaption></figure>',
    name: "described version linked",
    why: "a described version meets 1.2.3 and 1.2.5",
  },
];

const SENSORY_INSTRUCTIONS: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<div lang="en"><p id="a" class="text-sm text-muted-foreground">Click the blue button to confirm your seat.</p></div>',
    name: "colour only",
    why: "F14 and F26: a colour alone cannot be followed without sight",
  },
  {
    expect: { "#a": "none" },
    html: '<div lang="en"><p id="a" class="text-sm text-muted-foreground">Click the <strong>Deploy</strong> button in the top right corner.</p></div>',
    name: "docs step with the button name",
    why: "G96: the control is named in text, the position is an extra hint",
  },
  {
    expect: { "#a": "none" },
    html: '<div lang="en"><div id="a" class="rounded-lg border bg-card p-6"><h3 class="font-semibold">Create project</h3><p class="text-sm">Deploy your new project in one click. Use the button below.</p></div></div>',
    name: "shadcn card",
    why: "a card wrapping blocks is not checked, and below follows reading order",
  },
  {
    expect: { "#a": "none" },
    html: '<div lang="en"><p id="a">Our green energy plans are on the right track this year.</p></div>',
    name: "marketing prose",
    why: "no instruction, no control noun after the colour",
  },
];

describe("review rules for criteria without a rule", () => {
  edgeSuite("gaps", {
    "media-alternative": MEDIA_ALTERNATIVE,
    "sensory-instructions": SENSORY_INSTRUCTIONS,
  });
});
