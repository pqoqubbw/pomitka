import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src";
import type { Instance } from "../src";
import { name } from "../src/rules/name";

const live: Instance[] = [];

const make = (): Instance => {
  const instance = createPomitka({ rules: [name] });

  live.push(instance);

  return instance;
};

const flagged = (instance: Instance): string[] =>
  instance
    .issues()
    .map((issue) => issue.el.id)
    .filter((id) => id !== "")
    .toSorted();

const section = (id: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(`#${id}`);

  if (!el) {
    throw new Error(`fixture is missing #${id}`);
  }

  return el;
};

const portal = (tag: string, id: string): HTMLElement => {
  const host = document.createElement(tag);

  host.attachShadow({
    mode: "open",
  }).innerHTML = `<button id="${id}"></button>`;

  return host;
};

const buttons = (count: number): string =>
  Array.from({ length: count }, () => "<button></button>").join("");

describe("data-pomitka-ignore", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("skips the element and everything inside it", async () => {
    document.body.innerHTML = `
      <button id="kept"></button>
      <button id="self" data-pomitka-ignore></button>
      <div data-pomitka-ignore="">
        <button id="inside"></button>
      </div>
    `;

    const instance = make();

    await instance.settled();

    expect(flagged(instance)).toStrictEqual(["kept"]);
  });

  it("follows the attribute when it is added and removed", async () => {
    document.body.innerHTML = `
      <button id="kept"></button>
      <div id="box"><button id="inside"></button></div>
    `;

    const instance = make();

    await instance.settled();

    expect(flagged(instance)).toStrictEqual(["inside", "kept"]);

    section("box").dataset.pomitkaIgnore = "";

    await expect.poll(() => flagged(instance)).toStrictEqual(["kept"]);

    delete section("box").dataset.pomitkaIgnore;

    await expect
      .poll(() => flagged(instance))
      .toStrictEqual(["inside", "kept"]);
  });

  it("drops a finding moved under an ignored element", async () => {
    document.body.innerHTML = `
      <button id="kept"></button>
      <button id="moved"></button>
      <div id="box" data-pomitka-ignore></div>
    `;

    const instance = make();

    await instance.settled();

    expect(flagged(instance)).toStrictEqual(["kept", "moved"]);

    section("box").append(section("moved"));

    await expect.poll(() => flagged(instance)).toStrictEqual(["kept"]);
  });

  it("drops findings under a new ignore on a page with many findings", async () => {
    document.body.innerHTML = `
      <div id="many">${buttons(2500)}</div>
      <div id="box"><button id="inside"></button></div>
    `;

    const instance = make();

    await instance.settled();

    expect(flagged(instance)).toStrictEqual(["inside"]);

    section("box").dataset.pomitkaIgnore = "";

    await expect
      .poll(() => flagged(instance), { timeout: 5000 })
      .toStrictEqual([]);

    expect(instance.issues()).toHaveLength(2500);
  });
});

describe("dev tool overlays", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("skips the overlays dev tools add to the page", async () => {
    document.body.innerHTML = `
      <button id="kept"></button>
      <div class="tsqd-parent-container"><button id="query"></button></div>
      <div data-react-grab=""><button id="grab"></button></div>
      <div data-feedback-toolbar=""><button id="agentation"></button></div>
    `;

    const scan = portal("div", "scan");

    scan.id = "react-scan-root";
    document.body.append(portal("nextjs-portal", "next"), scan);

    const instance = make();

    await instance.settled();

    expect(flagged(instance)).toStrictEqual(["kept"]);
  });

  it("skips an overlay added after the check started", async () => {
    document.body.innerHTML = `<button id="kept"></button>`;

    const instance = make();

    await instance.settled();

    document.body.append(
      portal("nextjs-portal", "next"),
      portal("astro-dev-toolbar", "astro")
    );

    document.body.insertAdjacentHTML(
      "beforeend",
      `<button id="late"></button>`
    );

    await expect.poll(() => flagged(instance)).toStrictEqual(["kept", "late"]);
    await instance.settled();

    expect(flagged(instance)).toStrictEqual(["kept", "late"]);
  });
});
