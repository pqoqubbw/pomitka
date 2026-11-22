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

describe("review rules for criteria without a rule", () => {
  edgeSuite("gaps", {
    "media-alternative": MEDIA_ALTERNATIVE,
  });
});
