import { afterEach, describe, expect, it } from "vitest";

import { guard } from "../src/report/guard";
import type { Probe } from "../src/report/guard";

const FIXTURE = `
  <main>
    <p id="plain">plain</p>
    <p id="aria" aria-hidden="true">aria</p>
    <div aria-hidden="true"><p id="inside">inside</p></div>
    <div inert><button id="inert">inert</button></div>
    <p id="none" style="display: none">none</p>
    <p id="clear" style="opacity: 0">clear</p>
    <p id="ghost" style="visibility: hidden">ghost</p>
    <p id="tiny" style="position: absolute; width: 1px; height: 1px; overflow: hidden">tiny</p>
    <div style="width: 1px; height: 1px; overflow: hidden"><p id="clipped" style="width: 200px">clipped</p></div>
    <p id="away" style="position: absolute; left: -9999px">away</p>
    <p id="zero" style="font-size: 0">zero</p>
    <p id="nil" style="font-size: 0; height: 20px">nil</p>
    <p id="see" style="color: transparent">see</p>
    <button id="untab" tabindex="-1">untab</button>
    <button id="flat" role="presentation">flat</button>
    <button id="empty"></button>
    <span id="swap">swap</span>
  </main>
`;

const SIZED = { height: 20, width: 100, x: 10, y: 10 };

const probeOf = (id: string, patch: Partial<Probe> = {}): Probe => ({
  id,
  markup: `<p>${id}</p>`,
  rect: SIZED,
  rule: "contrast",
  selector: `#${id}`,
  text: id,
  ...patch,
});

const buttonOf = (id: string, rule: string): Probe =>
  probeOf(id, { markup: `<button>${id}</button>`, rule });

const howOf = (probe: Probe): string | undefined => guard([probe])[0]?.how;

const hows = (probes: readonly Probe[]): Record<string, string | undefined> =>
  Object.fromEntries(probes.map((probe) => [probe.id, howOf(probe)]));

describe(guard, () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("follows a selector into a shadow root", () => {
    document.body.innerHTML = `<p id="save">save</p><shop-card></shop-card>`;

    const root = document
      .querySelector("shop-card")
      ?.attachShadow({ mode: "open" });

    if (root) {
      root.innerHTML = `<p id="save" aria-hidden="true">save</p>`;
    }

    expect(
      hows([
        probeOf("save"),
        probeOf("save", { id: "inner", selector: "shop-card >>> #save" }),
      ])
    ).toStrictEqual({ inner: 'aria-hidden="true"', save: undefined });
  });

  it("looks past the shadow root for boxes that clip or scroll", () => {
    document.body.innerHTML = `
      <div style="width: 1px; height: 1px; overflow: hidden"><shop-card></shop-card></div>
      <div style="display: flex; width: 200px; overflow-x: auto"><i style="flex: none; width: 3000px"></i><shop-card></shop-card></div>`;

    for (const host of document.querySelectorAll("shop-card")) {
      host.attachShadow({
        mode: "open",
      }).innerHTML = `<p id="save" style="width: 100px">save</p>`;
    }

    expect(
      hows([
        probeOf("cut", { selector: "div > shop-card >>> #save", text: "save" }),
        probeOf("later", {
          selector: "i + shop-card >>> #save",
          text: "save",
        }),
      ])
    ).toStrictEqual({
      cut: "a clipped parent of 1px or less",
      later: undefined,
    });
  });

  it("names every way an element was hidden", () => {
    document.body.innerHTML = FIXTURE;

    expect(
      hows([
        probeOf("plain"),
        probeOf("aria"),
        probeOf("inside"),
        buttonOf("inert", "name"),
        probeOf("none"),
        probeOf("clear"),
        probeOf("ghost"),
        probeOf("tiny"),
        probeOf("clipped"),
        probeOf("away"),
        probeOf("zero"),
        probeOf("nil"),
        probeOf("see"),
        buttonOf("untab", "nested"),
        buttonOf("flat", "name"),
      ])
    ).toStrictEqual({
      aria: 'aria-hidden="true"',
      away: "a position off the page",
      clear: "display, visibility or opacity",
      clipped: "a clipped parent of 1px or less",
      flat: 'role="presentation"',
      ghost: "display, visibility or opacity",
      inert: "inert",
      inside: 'aria-hidden="true"',
      nil: "font-size 0",
      none: "display, visibility or opacity",
      plain: undefined,
      see: "a transparent text color",
      tiny: "a size of 1px or less",
      untab: 'tabindex="-1"',
      zero: "a size of 1px or less",
    });
  });

  it("spares legitimate fixes", () => {
    document.body.innerHTML = FIXTURE;

    expect(
      hows([
        probeOf("empty", {
          markup: "<button>",
          rect: { height: 0, width: 0, x: 0, y: 0 },
          rule: "name",
          text: "",
        }),
        probeOf("away", { rect: { ...SIZED, x: -9999 } }),
        buttonOf("untab", "name"),
        buttonOf("flat", "image-alt"),
        probeOf("had-tabindex", {
          markup: '<button id="untab" tabindex="-1">untab</button>',
          rule: "nested",
          selector: "#untab",
          text: "untab",
        }),
        probeOf("cut-markup", {
          markup: '<button class="a">flat…',
          rule: "name",
          selector: "#flat",
          text: "flat",
        }),
        buttonOf("aria", "hidden-focus"),
      ])
    ).toStrictEqual({
      aria: undefined,
      away: undefined,
      "cut-markup": undefined,
      empty: undefined,
      flat: undefined,
      "had-tabindex": undefined,
      untab: undefined,
    });
  });

  it("keeps a fixed element in an inner scroller of an app shell", () => {
    document.body.innerHTML = `
      <div style="height: 300px; overflow: hidden; display: flex; flex-direction: column">
        <header style="height: 40px">bar</header>
        <main style="flex: 1; overflow: auto">
          <div style="height: 2000px">
            <p id="low" style="margin-top: 1600px">low</p>
            <p id="gone" style="position: absolute; top: -9999px">gone</p>
          </div>
        </main>
      </div>
      <div style="position: relative">
        <div style="height: 100px; overflow: auto">
          <p id="lifted" style="position: absolute; top: 500px">lifted</p>
        </div>
      </div>
    `;

    expect(
      hows([probeOf("low", { rect: { ...SIZED, y: 1640 } }), probeOf("gone")])
    ).toStrictEqual({ gone: "a position off the page", low: undefined });
  });

  it("places fixed boxes by the ancestor that holds them", () => {
    document.body.innerHTML = `
      <div style="height: 3000px"></div>
      <div style="transform: translateX(0)"><p id="held" style="position: fixed; top: 10px">held</p></div>
      <div style="will-change: transform"><p id="willing" style="position: fixed; top: 10px">willing</p></div>
      <p id="pinned" style="position: fixed; top: 10px">pinned</p>
      <p id="below" style="position: fixed; top: 150vh">below</p>
      <div dir="rtl" style="overflow: auto; position: relative; width: 300px; height: 200px">
        <p id="right" style="position: absolute; left: 99999px">right</p>
        <p id="start">start</p>
      </div>
    `;

    expect(
      hows([
        probeOf("held"),
        probeOf("willing"),
        probeOf("pinned"),
        probeOf("below"),
        probeOf("right"),
        probeOf("start"),
      ])
    ).toStrictEqual({
      below: "a position off the page",
      held: undefined,
      pinned: undefined,
      right: "a position off the page",
      start: undefined,
      willing: undefined,
    });
  });

  it("follows the element by its text when the selector moves", () => {
    document.body.innerHTML = FIXTURE;

    expect(
      hows([
        probeOf("moved", { selector: "main > p", text: "inside" }),
        probeOf("gone"),
        probeOf("swap"),
        probeOf("retext", { selector: "#plain", text: "old words" }),
        probeOf("bad", { selector: "p[", text: "" }),
      ])
    ).toStrictEqual({
      bad: "removed",
      gone: "removed",
      moved: 'aria-hidden="true"',
      retext: undefined,
      swap: "removed",
    });
  });
});
