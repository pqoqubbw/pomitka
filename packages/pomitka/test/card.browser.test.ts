import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { autocompleteMissing } from "../src/rules/autocomplete-missing";
import { contrast } from "../src/rules/contrast";
import { name } from "../src/rules/name";
import type { Issue } from "../src/types";
import { copyOf } from "../src/ui/card/body";
import { specOf } from "../src/ui/card/spec";
import { tagParts, textOf } from "../src/ui/card/tag";
import { mountCard } from "./card-kit";
import type { CardMount } from "./card-kit";
import { frames, until } from "./ui-kit";

const CHAR = 7;
const BUDGET = 31 * CHAR;
const mounted: CardMount[] = [];

const tag = (markup: string, component: string | null = null): string => {
  document.body.innerHTML = markup;

  const el = document.body.firstElementChild;

  if (!el) {
    throw new Error("no element");
  }

  return textOf(tagParts(el, component, BUDGET, (text) => text.length * CHAR));
};

const issueOf = (data: Partial<Issue>): Issue => ({
  el: document.body,
  first: 0,
  key: "k",
  rule: "contrast",
  tier: "certain",
  ...data,
});

const open = async (
  markup: string,
  from: "canvas" | "list" = "canvas"
): Promise<CardMount> => {
  const card = await mountCard(markup, [name, autocompleteMissing]);
  const el = document.querySelector("#email");

  mounted.push(card);

  if (!el) {
    throw new Error("no field");
  }

  card.ctx.openCard(el, { from });
  await frames();

  return card;
};

const text = (card: CardMount, selector: string): string =>
  card.card()?.querySelector(selector)?.textContent ?? "";

const click = async (card: CardMount, key: string): Promise<void> => {
  const node = card.shadow.querySelector<HTMLElement>(`[data-key="${key}"]`);

  if (!node) {
    throw new Error(`no ${key}`);
  }

  await userEvent.click(node);
  await frames();
};

describe("card", () => {
  afterEach(() => {
    for (const card of mounted.splice(0)) {
      card.destroy();
    }

    document.body.innerHTML = "";
  });

  describe("header tag", () => {
    it("keeps text children only whole", () => {
      expect(tag("<button>\n  Sign   up </button>")).toBe(
        "<button>Sign up</button>"
      );

      expect(
        tag('<button id="checkout">Proceed to checkout and pay now</button>')
      ).toBe('<button id="checkout" />');
    });

    it("skips generated ids and keeps only the href path", () => {
      expect(tag('<input id=":r1:" name="email">')).toBe(
        '<input name="email" />'
      );

      expect(
        tag('<a href="/pricing?plan=pro#top">x y z w v u t s r q p o n m</a>')
      ).toBe('<a href="/pricing" />');
    });

    it("cuts a value at a segment and never leaves a short word hanging", () => {
      expect(tag('<a href="/settings/profile/notifications/email"></a>')).toBe(
        '<a href="/settings/profile…" />'
      );

      expect(tag('<a aria-label="Link opens in a new tab"></a>')).toBe(
        '<a aria-label="Link opens…" />'
      );
    });

    it("cuts a long component name in the middle at a word", () => {
      expect(tag("<div></div>", "SearchCategoryResultsCarousel")).toBe(
        "<SearchCategory…Carousel />"
      );
    });

    it("names the whole page by its language", () => {
      const page = document.documentElement;
      const { lang } = page;

      page.lang = "en";

      expect(
        textOf(tagParts(page, null, BUDGET, (value) => value.length * CHAR))
      ).toBe('<html lang="en" />');

      page.lang = lang;
    });
  });

  describe("spec link", () => {
    it("labels the source and links the criterion", () => {
      expect(specOf(issueOf({ wcag: "1.4.3" }), contrast)).toStrictEqual({
        href: "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html",
        label: "WCAG 1.4.3",
      });

      expect(specOf(issueOf({ source: "ARIA 1.3 ED" }), contrast).label).toBe(
        "ARIA 1.3 draft"
      );

      expect(
        specOf(issueOf({ source: "platform guideline" }), contrast).href
      ).toBeNull();
    });
  });

  describe("body", () => {
    it("prefers a designed card description over the fallback", () => {
      const designed = {
        ...contrast,
        card: () => ({ line: "Darkened just enough", sheet: [] }),
      };

      expect(copyOf(issueOf({}), designed).line).toBe("Darkened just enough");
    });

    it("shows the color diff values only, with both ratios", async () => {
      const card = await mountCard(
        '<p id="email" style="color:#777;background:#fff;font-size:14px">Low contrast text</p>',
        [contrast]
      );

      mounted.push(card);
      card.ctx.openCard(document.querySelector("#email") ?? document.body);
      await frames();

      const rows = [...(card.card()?.querySelectorAll(".c-row") ?? [])].map(
        (row) => row.textContent
      );

      expect(rows[0]).toMatch(/^−#777777\d\.\d+:1$/u);
      expect(rows[1]).toMatch(/^\+#[\da-f]{6}\d\.\d+:1$/u);
      expect(card.card()?.querySelectorAll(".c-swatch")).toHaveLength(2);
    });
  });

  describe("finding card", () => {
    const field = '<input id="email" style="width:200px">';

    it("pages through an element's findings only when opened from the canvas", async () => {
      const card = await open(field);

      expect(text(card, ".c-pager")).toBe("1 of 2");

      const first = text(card, ".c-title");

      await click(card, "card:next");

      expect(
        `${text(card, ".c-pager")} ${text(card, ".c-title") === first}`
      ).toBe("2 of 2 false");

      await click(card, "card:next");
      expect(text(card, ".c-title")).toBe(first);

      card.ctx.openCard(document.querySelector("#email") ?? document.body, {
        from: "list",
        rule: "autocomplete-missing",
      });

      await frames();
      expect(card.card()?.querySelector(".c-pager")).toBeNull();
      expect(text(card, ".c-title")).toMatch(/autocomplete/iu);
    });

    it("ignores in place and restores", async () => {
      const card = await open(field, "list");

      card.ctx.openCard(document.querySelector("#email") ?? document.body, {
        from: "list",
        rule: "name",
      });

      await frames();
      expect(card.shadow.querySelector('[data-key="card:ignore"]')).toBeNull();

      card.ctx.openCard(document.querySelector("#email") ?? document.body, {
        from: "list",
        rule: "autocomplete-missing",
      });

      await frames();
      await click(card, "card:ignore");

      await until(
        () => card.shadow.querySelector('[data-key="card:restore"]') !== null
      );

      expect(
        card.card()?.querySelector(":scope > .c-head > .k-tile[data-hollow]")
      ).not.toBeNull();

      expect(card.shadow.querySelector('[data-key="card:copy"]')).toBeNull();
      expect(text(card, ".c-title")).toMatch(/autocomplete/iu);

      await click(card, "card:restore");

      await until(
        () => card.shadow.querySelector('[data-key="card:ignore"]') !== null
      );

      expect(
        card.card()?.querySelector(":scope > .c-head > .k-tile[data-hollow]")
      ).toBeNull();
    });

    it("shows the next finding when the shown one is fixed, and closes when none is left", async () => {
      const card = await open(field);
      const el = document.querySelector("#email");

      expect(text(card, ".c-title")).toMatch(/name/iu);

      el?.setAttribute("aria-label", "Email");
      await until(() => /autocomplete/iu.test(text(card, ".c-title")));
      expect(text(card, ".c-title")).toMatch(/autocomplete/iu);
      expect(card.card()?.querySelector(".c-pager")).toBeNull();

      el?.setAttribute("autocomplete", "email");
      await until(() => card.card() === null);
      expect(card.card()).toBeNull();
    });
  });
});
