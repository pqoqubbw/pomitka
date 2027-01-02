import { afterEach, describe, expect, it } from "vitest";

import { start } from "../src";
import { suggestColor } from "../src/core/suggest";
import { ariaAllowed } from "../src/rules/aria-allowed";
import { ariaAttr } from "../src/rules/aria-attr";
import { ariaProhibited } from "../src/rules/aria-prohibited";
import { ariaRequired } from "../src/rules/aria-required";
import { ariaValue } from "../src/rules/aria-value";
import { contrast } from "../src/rules/contrast";
import { hiddenFocus } from "../src/rules/hidden-focus";
import { role } from "../src/rules/role";
import type { Issue, Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, settled } from "./helpers";

const FIXTURE = `
  <section id="contrast">
    <p data-expect="contrast:certain" style="color: rgb(150 150 150)">grey text on white</p>
    <p data-expect-aaa="contrast:certain" style="color: rgb(118 118 118)">passes aa only</p>
    <p data-expect-aaa="contrast:certain" style="font-size: 24px; color: rgb(140 140 140)">large text</p>
    <p data-expect="contrast:review" style="color: rgb(200 200 200); text-shadow: 0 0 2px black">shadowed</p>
    <div style="background: linear-gradient(red, blue)">
      <span data-expect="contrast:certain" style="color: rgb(136 136 136)">on a gradient</span>
    </div>
    <div style="height: 0; overflow: hidden">
      <p style="color: rgb(238 238 238)">collapsed away</p>
    </div>
    <p aria-hidden="true" style="color: rgb(221 221 221)">decoration</p>
    <p aria-hidden="true" style="color: rgb(255 255 255)">invisible</p>
    <div style="background: rgb(115 115 115)">
      <p data-expect-aaa="contrast:review" style="color: rgb(0 0 0); text-shadow: white 0 0 3px">haloed</p>
    </div>
    <p data-expect="contrast:review" style="color: rgb(68 68 68); text-shadow: rgb(170 170 170) 2px 2px 4px">offset shadow</p>
    <p style="color: rgb(51 51 51); background: linear-gradient(to right, #fff, #00f); width: 500px">short</p>
    <p data-expect="contrast:certain" style="color: rgb(51 51 51); background: linear-gradient(to left, #fff, #00f); width: 500px">short</p>
    <button disabled style="color: rgb(204 204 204)">disabled</button>
    <p style="color: rgb(0 0 0)">black on white</p>
  </section>
  <section id="aria">
    <div role="buton" data-expect="role:certain">x</div>
    <div aria-labell="x" data-expect="aria-attr:certain">x</div>
    <div aria-hidden="maybe" data-expect="aria-value:certain">x</div>
    <a href="#a" aria-current="step2" data-expect="aria-value:review">x</a>
    <div role="checkbox" tabindex="0" data-expect="aria-required:certain">x</div>
    <div role="heading" data-expect="aria-required:review">x</div>
    <div aria-label="label" data-expect="aria-prohibited:certain">x</div>
    <p aria-label="label" data-expect="aria-prohibited:certain">x</p>
    <a aria-label="label" data-expect="aria-prohibited:certain">x</a>
    <div aria-label="">x</div>
    <img alt="" aria-label="label" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">
    <input role="combobox" aria-label="c" data-expect="aria-required:certain">
    <input role="combobox" aria-label="c" aria-expanded="false">
    <div role="doc-nonsense" data-expect="role:certain">x</div>
    <div role="doc-toc graphics-object">x</div>
    <div aria-hidden="true"><button data-expect="hidden-focus:certain">x</button></div>
    <span data-radix-focus-guard tabindex="0" aria-hidden="true" style="opacity: 0; position: fixed"></span>
    <button aria-pressed="true">x</button>
    <div role="presentation">x</div>
    <input type="checkbox" role="switch" aria-checked="false" />
    <div role="checkbox" aria-checked="false" tabindex="0">x</div>
    <div role="separator" tabindex="0" data-expect="aria-required:certain"></div>
    <div role="separator" tabindex="0" aria-valuenow="50"></div>
    <div role="separator"></div>
    <div aria-roledescription="note" data-expect="aria-prohibited:certain">x</div>
    <h2 role="none" aria-roledescription="note">x</h2>
    <div role="region" aria-roledescription="carousel">x</div>
    <p aria-braillelabel="x" data-expect="aria-prohibited:review">x</p>
    <div role="heading" aria-level="2" aria-braillelabel="x">x</div>
  </section>
  <section id="allowed">
    <button aria-sort="ascending" data-expect="aria-allowed:certain">x</button>
    <div aria-checked="true" data-expect="aria-allowed:certain">x</div>
    <li aria-selected="true" data-expect="aria-allowed:certain">x</li>
    <audio controls aria-orientation="horizontal" data-expect="aria-allowed:certain"></audio>
    <div role="button" aria-pressed="false" aria-expanded="false">x</div>
    <nav aria-expanded="false">x</nav>
    <div role="tab" aria-selected="true" aria-posinset="1" aria-setsize="2">x</div>
    <table><tr aria-selected="true"><th aria-sort="none">h</th></tr></table>
    <input type="range" aria-orientation="vertical" aria-valuetext="low">
    <div role="none" aria-checked="true">x</div>
    <header aria-expanded="false" data-expect="aria-allowed:review">x</header>
    <x-thing aria-checked="true">x</x-thing>
    <div role="button" aria-sort="" style="display: none"></div>
    <div aria-hidden="true"><div aria-checked="true">x</div></div>
    <div aria-busy="true" aria-live="polite">x</div>
    <button aria-required="false" data-expect="aria-allowed:review">x</button>
    <label for="allowed-range" aria-level="5" data-expect="aria-allowed:certain">About us</label>
    <label for="allowed-range" aria-expanded="false" data-expect="aria-allowed:review">x</label>
    <label for="allowed-range" aria-disabled="true" aria-haspopup="true" aria-current="true">x</label>
    <label role="button" aria-expanded="true" tabindex="0">x</label>
    <fieldset><legend aria-required="true" data-expect="aria-allowed:certain">x</legend></fieldset>
    <input id="allowed-range" type="range">
    <input type="date" aria-required="true" aria-readonly="true">
    <input type="file" aria-required="true">
    <input type="time" aria-required="true">
    <input type="number" aria-placeholder="1" data-expect="aria-allowed:review">
    <input type="button" role="link menuitemcheckbox" aria-checked="true" aria-label="x">
  </section>
`;

const MENUS =
  '<li><div class="sub" aria-hidden="true"><button data-expect="hidden-focus:certain">x</button><a href="#y" data-expect="hidden-focus:certain">y</a></div></li>'.repeat(
    3
  );

const CORE = [
  contrast,
  role,
  ariaAllowed,
  ariaAttr,
  ariaValue,
  ariaRequired,
  ariaProhibited,
  hiddenFocus,
];

const focusVerdicts = (engine: Engine | null): string[] =>
  [...(engine?.issues.values() ?? [])]
    .filter(({ rule }) => rule === "hidden-focus")
    .map(({ data, el, tier }) => `${el.id}:${tier}:${data?.count ?? 0}`);

describe("pomitka", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  describe("rules", () => {
    it("flags exactly the planted problems at aa", async () => {
      document.body.innerHTML = FIXTURE;
      engine = await audit("aa", CORE);
      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it("adds the enhanced contrast failures at aaa", async () => {
      document.body.innerHTML = FIXTURE;
      engine = await audit("aaa", CORE);
      expect(mismatches(engine, "aaa")).toStrictEqual([]);

      const enhanced = [...engine.issues.values()].find(
        (issue: Issue) => issue.wcag === "1.4.6"
      );

      expect(enhanced?.level).toBe("aaa");
    });

    it("switches the level on a running engine", async () => {
      document.body.innerHTML = FIXTURE;
      engine = await audit("aa", CORE);

      const next = settled(engine);

      engine.setTarget("aaa");
      await next;
      expect(mismatches(engine, "aaa")).toStrictEqual([]);
    });
  });

  describe("aria-required", () => {
    it("rechecks a combobox when its datalist appears or goes", async () => {
      document.body.innerHTML =
        '<input id="fruit" role="combobox" list="fruits" aria-label="Fruit">';

      engine = await audit("aa", [ariaRequired]);

      const tiers = (): string[] =>
        [...(engine?.issues.values() ?? [])].map((issue) => issue.tier);

      expect(tiers()).toStrictEqual(["certain"]);

      const list = document.createElement("datalist");

      list.id = "fruits";
      document.body.append(list);
      await engine.flushNow();

      expect(tiers()).toStrictEqual(["review"]);

      list.remove();
      await engine.flushNow();

      expect(tiers()).toStrictEqual(["certain"]);
    });
  });

  describe("rule registry", () => {
    it("runs rules passed in by the caller next to the built-in ones", async () => {
      const marked: Rule = {
        check: (el) =>
          el instanceof HTMLElement && el.dataset.custom !== undefined
            ? { rule: "custom", tier: "certain" }
            : null,
        meta: {
          family: "custom",
          help: "",
          id: "custom",
          label: "custom",
          level: "a",
          title: "custom",
          wcag: "0.0.0",
        },
        scope: "element",
      };
      const page: Rule = {
        check: () => ({ rule: "page-custom", tier: "review" }),
        meta: {
          family: "custom",
          help: "",
          id: "page-custom",
          label: "page",
          level: "a",
          title: "page",
          wcag: "0.0.0",
        },
        scope: "document",
      };

      document.body.innerHTML = '<p data-custom="">custom</p>';
      engine = await audit("aa", [...CORE, marked, page]);

      const rules = [...engine.issues.values()]
        .map((issue) => issue.rule)
        .toSorted();

      expect(rules).toStrictEqual(["custom", "page-custom"]);
    });

    it("keeps running when a rule throws", async () => {
      const broken: Rule = {
        check: () => {
          throw new Error("boom");
        },
        meta: {
          family: "custom",
          help: "",
          id: "broken",
          label: "",
          level: "a",
          title: "",
          wcag: "",
        },
        scope: "element",
      };

      document.body.innerHTML = '<div role="buton">x</div>';
      engine = await audit("aa", [broken, ...CORE], new Set([broken.meta.id]));

      expect(
        [...engine.issues.values()].map((issue) => issue.rule)
      ).toStrictEqual(["role"]);
    });
  });

  describe("modal dialogs", () => {
    it("sends focusable content behind an aria-modal dialog to one review on the first of them", async () => {
      document.body.innerHTML = `
        <section aria-hidden="true"><button data-expect="hidden-focus:review">x</button><a href="#y">y</a></section>
        <div role="dialog" aria-modal="true" aria-label="dialog"><button>ok</button></div>
      `;

      engine = await audit("aa", CORE);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it.each([
      [
        "a split pane whose outlet Ionic hides",
        '<nav><a href="#inbox">Inbox</a></nav><div id="main" class="outlet hydrated" aria-hidden="true">',
      ],
      [
        "an app element that react-modal was given inside a wrapper",
        '<header class="container">Shop</header><div class="container" aria-hidden="true">',
      ],
    ])("asks once about %s", async (_name, open) => {
      document.body.innerHTML = `
        <div class="app">${open}<button data-expect="hidden-focus:review">Save</button><button>Delete</button></div></div>
        <div style="position: fixed; inset: 0; background: rgb(0 0 0 / 60%)"><div role="dialog" aria-modal="true" aria-label="dialog"><button>ok</button></div></div>
      `;

      engine = await audit("aa", CORE);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it("says nothing about focusable content behind a native modal dialog", async () => {
      document.body.innerHTML = `
        <section aria-hidden="true"><button>x</button></section>
        <dialog aria-label="dialog"><button>ok</button></dialog>
      `;

      document.querySelector("dialog")?.showModal();
      engine = await audit("aa", CORE);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it.each([
      ["an aria-modal dialog", 'aria-modal="true"', ""],
      [
        "a dialog that hid the page with a marker",
        "",
        'aria-hidden="true" data-aria-hidden="true"',
      ],
    ])(
      "fails a menu the page itself hides, also behind %s (gerlach.pl)",
      async (_name, modal, hidden) => {
        document.body.innerHTML = `
        <section ${hidden}><nav><ul>${MENUS}</ul></nav></section>
        <div role="dialog" ${modal} aria-label="dialog" style="position: fixed; top: 0; left: 0"><button>ok</button></div>
      `;

        engine = await audit("aa", CORE);

        expect(mismatches(engine, "aa")).toStrictEqual([]);
      }
    );
  });

  describe("modal dialogs in a shadow root", () => {
    const DIALOG = 'role="dialog" aria-modal="true" aria-label="cookies"';
    const LINKS = `<a id="home" href="#a">Home</a><button id="go">Go</button>`;

    const cases: {
      html: string;
      name: string;
      shadows: Record<string, string>;
      want: string[];
    }[] = [
      {
        html: `<main aria-hidden="true">${LINKS}</main><x-consent></x-consent>`,
        name: "a consent banner over a hidden page (hashicorp.com)",
        shadows: { "x-consent": `<div ${DIALOG}><button>ok</button></div>` },
        want: ["home:review:2"],
      },
      {
        html: `<main aria-hidden="true">${LINKS}</main><x-consent></x-consent>`,
        name: "a closed banner that only sets visibility",
        shadows: {
          "x-consent": `<style>:host { visibility: hidden }</style><div ${DIALOG}><button>ok</button></div>`,
        },
        want: ["home:certain:0", "go:certain:0"],
      },
      {
        html: `<main aria-hidden="true">${LINKS}</main><x-consent></x-consent>`,
        name: "a closed banner that is inert and see-through",
        shadows: {
          "x-consent": `<div style="opacity: 0" inert ${DIALOG}><button>ok</button></div>`,
        },
        want: ["home:certain:0", "go:certain:0"],
      },
      {
        html: `<x-dialog><p aria-hidden="true">${LINKS}</p></x-dialog>`,
        name: "content slotted into the open dialog",
        shadows: { "x-dialog": `<div ${DIALOG}><slot></slot></div>` },
        want: ["home:certain:0", "go:certain:0"],
      },
      {
        html: `<x-shell><main aria-hidden="true">${LINKS}</main></x-shell>`,
        name: "a drawer in the shell that wraps the page",
        shadows: { "x-shell": `<slot></slot><nav ${DIALOG}>menu</nav>` },
        want: ["home:review:2"],
      },
      {
        html: `<main aria-hidden="true"><x-app></x-app></main><div ${DIALOG}><button>ok</button></div>`,
        name: "a hidden page inside a shadow root",
        shadows: { "x-app": LINKS },
        want: ["home:review:2"],
      },
      {
        html: `<main aria-hidden="true"><a href="#x" data-pomitka-ignore>x</a>${LINKS}</main><div ${DIALOG}><button>ok</button></div>`,
        name: "an ignored link first",
        shadows: {},
        want: ["home:review:2"],
      },
    ];

    it.each(cases)("$name", async ({ html, shadows, want }) => {
      document.body.innerHTML = html;

      for (const [host, inner] of Object.entries(shadows)) {
        const root = document
          .querySelector(host)
          ?.attachShadow({ mode: "open" });

        if (root !== undefined) {
          root.innerHTML = inner;
        }
      }

      engine = await audit("aa", CORE);

      expect(focusVerdicts(engine)).toStrictEqual(want);
    });

    it("follows a banner that opens after the page is hidden and closes before it is shown", async () => {
      document.body.innerHTML = `<main aria-hidden="true">${LINKS}</main>`;

      const banner = document.createElement("aside");

      const root = banner.attachShadow({ mode: "open" });

      root.innerHTML = `<div ${DIALOG}><button>ok</button></div>`;
      engine = await audit("aa", CORE);
      document.body.append(banner);

      await expect
        .poll(() => focusVerdicts(engine))
        .toStrictEqual(["home:review:2"]);

      banner.style.display = "none";

      await expect
        .poll(() => focusVerdicts(engine))
        .toStrictEqual(["home:certain:0", "go:certain:0"]);
    });

    it("moves the question to the next control when the first one leaves the tab order", async () => {
      document.body.innerHTML = `<main aria-hidden="true">${LINKS}</main><div ${DIALOG}><button>ok</button></div>`;
      engine = await audit("aa", CORE);
      document.querySelector("#home")?.setAttribute("tabindex", "-1");

      await expect
        .poll(() => focusVerdicts(engine))
        .toStrictEqual(["go:review:1"]);

      document.querySelector("#home")?.setAttribute("tabindex", "0");

      await expect
        .poll(() => focusVerdicts(engine))
        .toStrictEqual(["home:review:2"]);
    });
  });

  describe("popup libraries", () => {
    it("ignores page content a modal menu hid while it keeps focus", async () => {
      document.body.innerHTML = `
        <header data-base-ui-inert aria-hidden="true"><a href="#a">a</a><button>b</button></header>
        <main data-floating-ui-inert aria-hidden="true"><button>c</button></main>
        <aside data-aria-hidden="true" aria-hidden="true"><a href="#d">d</a></aside>
        <section data-base-ui-inert><div aria-hidden="true"><button>e</button></div></section>
        <footer aria-hidden="true"><button data-expect="hidden-focus:certain">f</button></footer>
        <div role="menu" aria-label="menu"><div role="menuitem" tabindex="0">item</div></div>
      `;

      engine = await audit("aa", CORE);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });
  });

  describe("contrast fix format", () => {
    it("suggests the color in the format the page wrote it in", async () => {
      document.body.innerHTML = `
        <p id="hex" style="color:#aaaaaa;background:#fff">hex</p>
        <p id="ok" style="color:oklch(75% 0.02 250);background:#fff">oklch</p>
        <p id="p3" style="color:color(display-p3 0.67 0.67 0.69);background:#fff">p3</p>
      `;

      engine = await audit("aa", [contrast]);

      const codes = Object.fromEntries(
        [...engine.issues.values()].map((issue) => [
          issue.el.id,
          engine?.ruleOf(issue.rule)?.fix?.(issue).code ?? "",
        ])
      );

      expect({
        hex: /^color: #[\da-f]{6};$/u.test(codes.hex ?? ""),
        ok: (codes.ok ?? "").startsWith("color: oklch("),
        p3: (codes.p3 ?? "").startsWith("color: color(display-p3 "),
      }).toStrictEqual({ hex: true, ok: true, p3: true });
    });
  });

  describe("contrast fix components", () => {
    it("keeps the authored a, b, chroma and hue in their real units", () => {
      const cases = [
        ["lch(60 20 0.5turn)", "lch", 20, 180],
        ["lch(60 20 3rad)", "lch", 20, 171.8873],
        ["lch(60 20 200grad)", "lch", 20, 180],
        ["lab(60% 40% -20%)", "lab", 50, -25],
        ["oklab(0.6 10% -10%)", "oklab", 0.04, -0.04],
      ] as const;

      expect(
        cases.map(([authored, space]) => {
          const css =
            suggestColor(authored, "rgb(255 255 255)", 4.5, space, authored)
              ?.css ?? "";

          return css
            .slice(space.length + 1, -1)
            .split(" ")
            .slice(1)
            .map(Number);
        })
      ).toStrictEqual(cases.map((item) => item.slice(2)));
    });
  });

  describe("fixes", () => {
    it("suggests the nearest valid role and an allowed value", async () => {
      document.body.innerHTML =
        '<div role="buton">x</div><table><tr><th aria-sort="asc">x</th></tr></table>';

      engine = await audit("aa", CORE);

      const codes = [...engine.issues.values()].map(
        (issue) => engine?.ruleOf(issue.rule)?.fix?.(issue).code
      );

      expect(codes).toStrictEqual(['role="button"', 'aria-sort="ascending"']);
    });
  });

  describe(start, () => {
    it("mounts the overlay, reports issues and cleans up", async () => {
      document.body.innerHTML = '<div role="buton">x</div>';

      const pomitka = start({ level: "aa", rules: CORE });

      await expect.poll(() => pomitka.issues().length).toBe(1);
      expect(document.querySelector("pomitka-root")).not.toBeNull();
      expect(pomitka.markdown()).toContain('unknown role "buton"');

      pomitka.destroy();

      expect(document.querySelector("pomitka-root")).toBeNull();
    });
  });
});
