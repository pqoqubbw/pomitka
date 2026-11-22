import { afterEach, describe, expect, it } from "vitest";

import { descriptiveLabels } from "../src/rules/descriptive-labels";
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

const LABELS_FIXTURE = `
  <section>
    <h1>Pricing</h1>
    <h2>Starter</h2>
    <h3>Features</h3>
    <h3 data-expect="descriptive-labels:review">Features</h3>
    <h2>Pro</h2>
    <h3>Features</h3>
    <h2 data-expect="descriptive-labels:review">Heading</h2>
    <h2 data-expect="descriptive-labels:review">Lorem ipsum dolor sit amet</h2>
    <div role="heading" aria-level="2" data-expect="descriptive-labels:review">Heading 2</div>
    <h2>Title</h2>
    <h2 data-expect="descriptive-labels:review">Starter. </h2>
    <h3>FAQ</h3>
    <h4>Features:</h4>
    <h3 style="display:none">FAQ</h3>
    <div aria-hidden="true"><h3>FAQ</h3></div>
    <div aria-roledescription="slide"><h3>FAQ</h3></div>
    <dialog open><h2>Pricing</h2><h3>Features</h3></dialog>
    <form>
      <label for="g1" data-expect="descriptive-labels:review">Label</label><input id="g1">
      <label data-expect="descriptive-labels:review">Input field: <input></label>
      <fieldset><legend data-expect="descriptive-labels:review">TODO</legend><input aria-label="x"></fieldset>
      <label for="g2">Title</label><input id="g2">
      <label for="g3">Text</label><textarea id="g3"></textarea>
      <label>Plan <select><option>Label</option></select></label>
      <label for="g4">Work email</label><input id="g4">
    </form>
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

describe(descriptiveLabels.meta.id, () => {
  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("reviews repeated sibling headings and placeholder headings and labels", async () => {
    document.body.innerHTML = LABELS_FIXTURE;
    engine = await audit("aa", [descriptiveLabels]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
