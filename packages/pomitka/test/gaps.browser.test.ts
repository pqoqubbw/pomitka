import { afterEach, describe, expect, it } from "vitest";

import { liveRegionFilled } from "../src/rules/live-region-filled";
import { mediaAlternative } from "../src/rules/media-alternative";
import { tableHeaders } from "../src/rules/table-headers";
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

const ROWS =
  "<tr><td>Hobby</td><td>$0</td></tr><tr><td>Pro</td><td>$20</td></tr>";

const TABLES_FIXTURE = `
  <section>
    <table data-expect="table-headers:review"><tbody>${ROWS}</tbody></table>
    <table data-expect="table-headers:review"><thead><tr><td>Plan</td><td>Price</td></tr></thead><tbody>${ROWS}</tbody></table>
    <table role="grid" data-expect="table-headers:review"><tr><td>a1</td><td>b1</td></tr><tr><td>a2</td><td>b2</td></tr></table>
    <table><thead><tr><th>Plan</th><th>Price</th></tr></thead><tbody>${ROWS}</tbody></table>
    <table><tbody><tr><th scope="row">Hobby</th><td>$0</td></tr><tr><th scope="row">Pro</th><td>$20</td></tr></tbody></table>
    <table><tr><td role="columnheader">Plan</td><td role="columnheader">Price</td></tr>${ROWS}</table>
    <table role="presentation"><tbody>${ROWS}</tbody></table>
    <table role="none"><tbody>${ROWS}</tbody></table>
    <table><tr><td>only one row</td><td>here</td></tr></table>
    <table><tr><td>one</td></tr><tr><td>column</td></tr></table>
    <table><tr><td>Hobby</td><td></td></tr><tr><td>Pro</td><td> </td></tr></table>
    <table><tr><td><table><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></table></td><td>side</td></tr><tr><td>x</td><td>y</td></tr></table>
    <table><tr><td><h2>Welcome</h2></td><td>Hello</td></tr><tr><td>Logo</td><td>Text</td></tr></table>
    <table><tr><td>Name</td><td><input></td></tr><tr><td>Email</td><td><input type="email"></td></tr></table>
    <div contenteditable="true"><table><tbody>${ROWS}</tbody></table></div>
    <table hidden><tbody>${ROWS}</tbody></table>
    <table aria-hidden="true"><tbody>${ROWS}</tbody></table>
  </section>
`;

const LONG_TEXT = "Account settings and billing details for the team. ".repeat(
  8
);

const INSERTED = [
  '<div role="status" data-expect="live-region-filled:review">Saved</div>',
  '<div aria-live="polite" data-expect="live-region-filled:review"><p>Item added to cart</p></div>',
  '<div class="toast"><div role="status" aria-live="polite" data-expect="live-region-filled:review">Copied!</div></div>',
  '<ul role="log" data-expect="live-region-filled:review"><li>Build started</li></ul>',
  '<div role="alert">Payment failed</div>',
  '<div aria-live="assertive" role="alert">Session expired</div>',
  `<main><h1>Settings</h1><p>${LONG_TEXT}</p><div role="status">3 members</div></main>`,
  '<div role="status"><svg aria-hidden="true" width="8" height="8"></svg><span class="sr-only">Loading...</span></div>',
  '<div role="status" style="display:none">Hidden</div>',
  '<div aria-live="off">Off</div>',
  '<div role="status" aria-hidden="true">Muted</div>',
];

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

describe(tableHeaders.meta.id, () => {
  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("reviews tables that hold data with no header cells", async () => {
    document.body.innerHTML = TABLES_FIXTURE;
    engine = await audit("aa", [tableHeaders]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("rechecks a table filled after load", async () => {
    document.body.innerHTML =
      '<section><table id="late"><tbody></tbody></table></section>';

    engine = await audit("aa", [tableHeaders]);

    expect(engine.issues.size).toBe(0);

    document
      .querySelector("#late tbody")
      ?.insertAdjacentHTML("beforeend", ROWS);

    await expect
      .poll(
        () => [...(engine?.issues.values() ?? [])].map((issue) => issue.el.id),
        { interval: 100, timeout: 5000 }
      )
      .toStrictEqual(["late"]);
  });
});

describe(liveRegionFilled.meta.id, () => {
  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("reviews live regions added with their message inside", async () => {
    document.body.innerHTML = `<section>
      <div role="status">Ready at load</div>
      <ol id="toaster" aria-live="polite" aria-label="Notifications"></ol>
      <div id="empty-host"></div>
      <div id="host"></div>
    </section>`;

    engine = await audit("aa", [liveRegionFilled]);

    const host = document.querySelector("#host");

    for (const html of INSERTED) {
      host?.insertAdjacentHTML("beforeend", html);
    }

    document
      .querySelector("#toaster")
      ?.insertAdjacentHTML("beforeend", '<li role="status">Event created</li>');

    const empty = document.createElement("div");

    empty.setAttribute("role", "status");
    document.querySelector("#empty-host")?.append(empty);

    await new Promise<void>((resolve) => {
      setTimeout(resolve, 100);
    });

    empty.textContent = "Saved";

    await expect
      .poll(() => (engine ? mismatches(engine, "aa") : ["no engine"]), {
        interval: 100,
        timeout: 5000,
      })
      .toStrictEqual([]);
  });
});
