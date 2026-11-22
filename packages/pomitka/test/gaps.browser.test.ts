import { afterEach, describe, expect, it } from "vitest";

import { mediaAlternative } from "../src/rules/media-alternative";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const SRC = "/missing-gap.mp4";

const MEDIA_FIXTURE = `
  <section>
    <article><audio controls src="/episode.mp3" data-expect="media-alternative:review"></audio></article>
    <article><video controls src="${SRC}" data-expect="media-alternative:review"></video></article>
    <article><h2>Launch</h2><video controls src="${SRC}" data-expect="media-alternative:review"></video><a href="/launch/transcript">Read the transcript</a></article>
    <article><video autoplay src="${SRC}" data-expect="media-alternative:review"><track kind="captions" src="c.vtt"></video></article>
    <article><audio controls src="/episode.mp3"></audio><p>Full transcript below.</p></article>
    <figure><audio controls><source src="/episode.mp3" type="audio/mpeg"></audio><figcaption><a href="/episode-3/text">Transcript</a></figcaption></figure>
    <article><audio controls src="/a.mp3" aria-describedby="gap-t"></audio></article>
    <p id="gap-t">Episode 3 transcript: we talk about forms.</p>
    <article><video controls src="${SRC}"><track kind="descriptions" src="d.vtt"></video></article>
    <section><video controls src="${SRC}"></video><a href="/launch-ad">Watch the audio described version</a></section>
    <article><video autoplay muted loop playsinline src="${SRC}"></video></article>
    <article><video autoplay muted loop playsinline controls src="${SRC}"></video></article>
    <article><video muted src="${SRC}"></video></article>
    <article><video src="${SRC}"></video></article>
    <article><audio src="/click.mp3"></audio></article>
    <article><video controls></video></article>
    <article><audio controls></audio></article>
    <article aria-hidden="true"><video controls src="${SRC}"></video></article>
  </section>
`;

let engine: Engine | null = null;

describe(mediaAlternative.meta.id, () => {
  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("reviews players with no transcript or description nearby", async () => {
    document.body.innerHTML = MEDIA_FIXTURE;
    engine = await audit("aa", [mediaAlternative]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    const cited = [...engine.issues.values()]
      .map((issue) => `${issue.el.localName}:${issue.wcag}:${issue.level}`)
      .toSorted();

    expect(cited).toStrictEqual([
      "audio:1.2.1:a",
      "video:1.2.3:a",
      "video:1.2.3:a",
      "video:1.2.5:aa",
    ]);
  });
});
