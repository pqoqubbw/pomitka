import { afterEach, describe, expect, it } from "vitest";

import { mediaAlternative } from "../src/rules/media-alternative";
import { sensoryInstructions } from "../src/rules/sensory-instructions";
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

const SENSORY_FIXTURE = `
  <section lang="en">
    <p data-expect="sensory-instructions:review">To continue, click the green button.</p>
    <p data-expect="sensory-instructions:review">Press the big round button to start.</p>
    <li data-expect="sensory-instructions:review">Use the icon on the right to share the page.</li>
    <p data-expect="sensory-instructions:review">Open the menu in the top right corner and pick a theme.</p>
    <p data-expect="sensory-instructions:review">When you hear the beep, say your name.</p>
    <label data-expect="sensory-instructions:review">Tap the red circle when you are ready <input></label>
    <p>Click the green <strong>Save</strong> button.</p>
    <p>Click the green button labelled “Save”.</p>
    <p>Use the Share icon on the right to send the page.</p>
    <p>The button on the right opens the settings.</p>
    <p>See the table below for every option.</p>
    <p>Our red button collection ships in three sizes.</p>
    <p>She clicked the green button and left.</p>
    <p>Choose the black or white model at checkout.</p>
    <p>Turn right at the station and walk two blocks.</p>
    <pre><code>// click the green button</code></pre>
    <div>Read the guide. <p>Click the Settings link.</p></div>
    <p lang="de">Click the green button, dann weiter.</p>
    <p aria-hidden="true">Click the green button.</p>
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

describe(sensoryInstructions.meta.id, () => {
  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("reviews english instructions that point by colour, shape, side or sound", async () => {
    document.body.innerHTML = SENSORY_FIXTURE;
    engine = await audit("aa", [sensoryInstructions]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("needs the text to resolve to english", async () => {
    document.body.innerHTML =
      '<section lang=""><p>To continue, click the green button.</p></section>';

    engine = await audit("aa", [sensoryInstructions]);

    expect(engine.issues.size).toBe(0);
  });
});
