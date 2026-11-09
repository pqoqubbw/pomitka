import { afterEach, describe, expect, it } from "vitest";

import { start } from "../src";
import type { Virka } from "../src";
import { ariaAttr } from "../src/rules/aria-attr";
import { contrast } from "../src/rules/contrast";
import { name } from "../src/rules/name";
import { role } from "../src/rules/role";

const RULES = [contrast, role, ariaAttr, name];

const FIXTURE = `
  <main id="app">
    <ul>
      <li><div role="buton">x</div></li>
      <li><div role="buton">y</div></li>
    </ul>
    <p style="color: rgb(170 170 170)">faint text on white</p>
    <input aria-labell="x" value="secret" />
  </main>
`;

const run = async (): Promise<Virka> => {
  document.body.innerHTML = FIXTURE;

  const virka = start({ rules: RULES });

  await expect(virka.settled()).resolves.toBeTruthy();

  return virka;
};

describe("report", () => {
  let virka: Virka | null = null;

  afterEach(() => {
    virka?.stop();
    virka = null;
    document.body.replaceChildren();
  });

  it("describes every issue in a serialisable form", async () => {
    virka = await run();

    const report = virka.report();
    const text = JSON.stringify(report);
    const parsed: unknown = JSON.parse(text);

    expect(parsed).toStrictEqual(report);
    expect(report.schema).toBe("virka/1");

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
    virka = await run();

    const first = virka.report().issues;

    for (const issue of first) {
      expect(document.querySelectorAll(issue.selector)).toHaveLength(1);
    }

    virka.stop();
    virka = await run();

    expect(virka.report().issues.map((issue) => issue.id)).toStrictEqual(
      first.map((issue) => issue.id)
    );

    expect(new Set(first.map((issue) => issue.id)).size).toBe(first.length);
  });

  it("leaves field values out of the markup", async () => {
    virka = await run();

    const markup = virka
      .report()
      .issues.map((issue) => issue.markup)
      .join(" ");

    expect(markup).not.toContain("secret");
  });
});
