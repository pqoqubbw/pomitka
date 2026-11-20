import { afterEach, describe, expect, it } from "vitest";

import { start } from "../src";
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
      <span data-expect="contrast:review" style="color: rgb(136 136 136)">on a gradient</span>
    </div>
    <div style="height: 0; overflow: hidden">
      <p style="color: rgb(238 238 238)">collapsed away</p>
    </div>
    <p aria-hidden="true" data-expect="contrast:review" style="color: rgb(221 221 221)">decoration</p>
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
    <span data-radix-focus-guard tabindex="0" aria-hidden="true" data-expect="hidden-focus:review" style="opacity: 0; position: fixed"></span>
    <button aria-pressed="true">x</button>
    <div role="presentation">x</div>
    <input type="checkbox" role="switch" aria-checked="false" />
    <div role="checkbox" aria-checked="false" tabindex="0">x</div>
  </section>
`;

const CORE = [
  contrast,
  role,
  ariaAttr,
  ariaValue,
  ariaRequired,
  ariaProhibited,
  hiddenFocus,
];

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
      engine = await audit("aa", [broken, ...CORE]);

      expect(
        [...engine.issues.values()].map((issue) => issue.rule)
      ).toStrictEqual(["role"]);
    });
  });

  describe("modal dialogs", () => {
    it("sends focusable content behind an aria-modal dialog to review", async () => {
      document.body.innerHTML = `
        <section><div aria-hidden="true"><button data-expect="hidden-focus:review">x</button></div></section>
        <div role="dialog" aria-modal="true" aria-label="dialog"><button>ok</button></div>
      `;

      engine = await audit("aa", CORE);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });
  });

  describe("fixes", () => {
    it("suggests the nearest valid role and an allowed value", async () => {
      document.body.innerHTML =
        '<div role="buton">x</div><h2 aria-sort="asc">x</h2>';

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
      expect(pomitka.markdown()).toContain('role="buton" is not a valid role');

      pomitka.destroy();

      expect(document.querySelector("pomitka-root")).toBeNull();
    });
  });
});
