import { afterEach, describe, expect, it } from "vitest";

import { createPomitka, start } from "../src";
import type { Instance, Pomitka } from "../src";
import { bySelector } from "../src/core/selector";
import { ariaAttr } from "../src/rules/aria-attr";
import { contrast } from "../src/rules/contrast";
import { name } from "../src/rules/name";
import { role } from "../src/rules/role";

const RULES = [contrast, role, ariaAttr, name];

const live: Instance[] = [];

const FIXTURE = `
  <main id="app">
    <ul>
      <li data-testid="row"><div role="buton">x</div></li>
      <li data-testid="row"><div role="buton">y</div></li>
    </ul>
    <p style="color: rgb(170 170 170)">faint text on white</p>
    <input aria-labell="x" value="secret" />
  </main>
`;

const run = async (): Promise<Pomitka> => {
  document.body.innerHTML = FIXTURE;

  const pomitka = start({ rules: RULES });

  await expect(pomitka.settled()).resolves.toBe(true);

  return pomitka;
};

const CARD = `
  <div><div><span role="buton">Inner</span></div><span role="buton">Outer</span></div>
  <p id="note" role="buton">Note</p><o:p><b role="buton">Pasted</b></o:p>`;

const showCards = (): void => {
  document.body.innerHTML = `<p id="note">Page note</p><shop-card></shop-card><shop-card></shop-card>`;

  for (const host of document.querySelectorAll("shop-card")) {
    host.attachShadow({ mode: "open" }).innerHTML = CARD;
  }
};

describe("report", () => {
  let pomitka: Pomitka | null = null;

  afterEach(() => {
    pomitka?.destroy();
    pomitka = null;
    document.body.replaceChildren();
  });

  it("describes every issue in a serialisable form", async () => {
    pomitka = await run();

    const report = pomitka.report();
    const text = JSON.stringify(report);
    const parsed: unknown = JSON.parse(text);

    expect(parsed).toStrictEqual(report);
    expect(report.schema).toBe("pomitka/1");

    expect(report.counts.certain).toBe(
      report.issues.filter((issue) => issue.tier === "certain").length
    );

    expect(report.issues.map((issue) => issue.rule).toSorted()).toStrictEqual([
      "aria-attr",
      "contrast",
      "name",
      "role",
      "role",
    ]);
  });

  it("gives selectors that find the element and ids that survive a reload", async () => {
    pomitka = await run();

    const first = pomitka.report().issues;

    for (const issue of first) {
      expect(document.querySelectorAll(issue.selector)).toHaveLength(1);
    }

    pomitka.destroy();
    pomitka = await run();

    expect(pomitka.report().issues.map((issue) => issue.id)).toStrictEqual(
      first.map((issue) => issue.id)
    );

    expect(new Set(first.map((issue) => issue.id)).size).toBe(first.length);
  });

  it("gives selectors that lead into the right shadow root (tnt.fr)", async () => {
    showCards();
    pomitka = start({ rules: [role] });

    await expect(pomitka.settled()).resolves.toBe(true);

    const { issues } = pomitka.report();
    const found = issues.map(({ selector }) => bySelector(selector));

    expect(new Set(issues.map(({ id }) => id)).size).toBe(8);

    expect(new Set(found)).toStrictEqual(
      new Set(pomitka.issues().map(({ el }) => el))
    );

    expect(issues.map(({ selector }) => selector)).toContain(
      "html > body > shop-card:nth-of-type(2) >>> #note"
    );
  });

  it("leaves field values out of the markup", async () => {
    pomitka = await run();

    const markup = pomitka
      .report()
      .issues.map((issue) => issue.markup)
      .join(" ");

    expect(markup).not.toContain("secret");
  });
});

describe("report markup", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("keeps attribute names but drops values that can carry private data", async () => {
    document.body.innerHTML = `<a id="go" class="nav" href="/reset?token=s3cret" data-csrf="abc" aria-describedby="hint" data-email="ann@example.com"><img src="/x.png?sig=1" alt=""></a><img id="pic" src="/me.png" alt="photo of ann" role="bananas" aria-hidden="false" aria-label="ann">`;

    const instance = createPomitka({ rules: [name, role] });

    live.push(instance);
    await instance.settled();

    const markup = instance.json().map((issue) => issue.markup);

    expect(markup.toSorted()).toStrictEqual([
      '<a id="go" class="nav" href data-csrf aria-describedby="hint" data-email>',
      '<img id="pic" src alt="…" role="bananas" aria-hidden="false" aria-label>',
    ]);
  });
});
