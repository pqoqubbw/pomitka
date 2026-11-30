import { afterEach, describe, expect, it } from "vitest";

import { createPomitka, localAnswers } from "../src";
import type { Instance, PomitkaOptions } from "../src";
import { NOT_IN_21_REASON } from "../src/core/wcag";
import { name } from "../src/rules/name";
import { target } from "../src/rules/target";

const BOX = "border: 0; background: #ddd";

const FIXTURE = `
  <section id="crowded" style="display: flex; gap: 2px; margin: 8px">
    <button id="a" aria-label="a" style="width: 16px; height: 16px; ${BOX}"></button>
    <button id="b" aria-label="b" style="width: 16px; height: 16px; ${BOX}"></button>
  </section>
  <section style="margin: 120px 8px">
    <button id="medium" aria-label="medium" style="width: 30px; height: 30px; ${BOX}"></button>
  </section>
  <section style="margin: 120px 8px">
    <button id="large" aria-label="large" style="width: 46px; height: 46px; ${BOX}"></button>
  </section>
  <section style="margin: 120px 8px">
    <button id="unnamed"></button>
  </section>
`;

const live: Instance[] = [];

const make = (options: PomitkaOptions = {}): Instance => {
  const instance = createPomitka({ rules: [target, name], ...options });

  live.push(instance);

  return instance;
};

const byId = (instance: Instance, id: string) =>
  instance
    .report()
    .issues.filter(
      (issue) => issue.rule === "target" && issue.selector === `#${id}`
    );

describe("profiles", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("turns wcag 2.2-only failures into review under 2.1", async () => {
    document.body.innerHTML = FIXTURE;

    const now = make();
    const old = make({ id: "old", wcag: "2.1" });

    await Promise.all([now.settled(), old.settled()]);

    expect(byId(now, "a").map((issue) => issue.tier)).toStrictEqual([
      "certain",
    ]);

    expect(byId(old, "a")).toMatchObject([
      {
        reason: NOT_IN_21_REASON,
        since: "2.2",
        spec: "WCAG 2.2",
        tier: "review",
      },
    ]);

    expect(old.report().wcag).toBe("2.1");

    expect(
      old.report().issues.filter((issue) => issue.rule === "name")
    ).toMatchObject([{ since: "2.0", tier: "certain" }]);
  });

  it("marks a review for a 2.2-only criterion as outside 2.1", async () => {
    document.body.innerHTML = `
      <section style="display: flex; margin: 8px">
        <a id="one" href="/same" style="display: block; width: 16px; height: 16px; background: #ddd"></a>
        <a id="two" href="/same" style="display: block; width: 16px; height: 16px; background: #ddd"></a>
      </section>
    `;

    const old = make({ id: "old", wcag: "2.1" });

    await old.settled();

    expect(byId(old, "one").map((issue) => issue.reason)).toStrictEqual([
      NOT_IN_21_REASON,
    ]);
  });

  it("adds review targets for the 44 and 48 presets", async () => {
    document.body.innerHTML = FIXTURE;

    const plain = make();
    const enhanced = make({ id: "enhanced", targetSize: 44 });
    const platform = make({ id: "platform", targetSize: 48 });

    await Promise.all([
      plain.settled(),
      enhanced.settled(),
      platform.settled(),
    ]);

    expect(byId(plain, "medium")).toStrictEqual([]);

    expect(byId(enhanced, "medium")).toMatchObject([
      { level: "aaa", spec: "WCAG 2.2", tier: "review", wcag: "2.5.5" },
    ]);

    expect(byId(enhanced, "large")).toStrictEqual([]);

    expect(byId(platform, "large")).toMatchObject([
      { spec: "platform guideline", tier: "review" },
    ]);

    expect(byId(platform, "a").map((issue) => issue.tier)).toStrictEqual([
      "certain",
    ]);
  });

  it("hides a review answered fine from the counts", async () => {
    document.body.innerHTML = FIXTURE;

    const instance = make({ targetSize: 44 });

    await instance.settled();

    const [finding] = byId(instance, "medium");
    const [crowded] = byId(instance, "a");
    const before = instance.report().counts.review;

    expect(instance.answer(finding?.id ?? "", "fine")).toBeTruthy();
    expect(instance.answer(crowded?.id ?? "", "fine")).toBeFalsy();
    expect(instance.report().counts.review).toBe(before - 1);
    expect(byId(instance, "medium")).toMatchObject([{ answered: "fine" }]);

    expect(instance.answers()).toStrictEqual([
      { id: finding?.id, rule: "target", value: "fine" },
    ]);
  });

  it("keeps the issue order when a finding is answered", async () => {
    document.body.innerHTML = FIXTURE;

    const instance = make({ targetSize: 44 });

    await instance.settled();

    const order = instance.issues().map((issue) => issue.key);
    const [finding] = byId(instance, "medium");

    expect(instance.answer(finding?.id ?? "", "fine")).toBeTruthy();
    expect(instance.issues().map((issue) => issue.key)).toStrictEqual(order);
  });

  it("drops an answer when what the rule judged changes", async () => {
    document.body.innerHTML = FIXTURE;

    const instance = make({ targetSize: 44 });

    await instance.settled();

    const [finding] = byId(instance, "medium");

    instance.answer(finding?.id ?? "", "fine");

    document
      .querySelector<HTMLElement>("#medium")
      ?.style.setProperty("width", "32px");

    instance.rescan();
    await instance.settled();

    expect(byId(instance, "medium")).toMatchObject([{ tier: "review" }]);
    expect(byId(instance, "medium")[0]?.answered).toBeUndefined();
    expect(instance.answers()).toStrictEqual([]);
  });

  it("keeps answers in local storage per page", async () => {
    document.body.innerHTML = FIXTURE;

    const key = "pomitka:answers:test";
    const first = make({ answers: localAnswers(key), targetSize: 44 });

    await first.settled();

    const [finding] = byId(first, "medium");

    first.answer(finding?.id ?? "", "bug");
    first.destroy();

    const second = make({ answers: localAnswers(key), targetSize: 44 });

    await second.settled();

    expect(byId(second, "medium")).toMatchObject([{ answered: "bug" }]);
    expect(second.report().counts.review).toBeGreaterThan(0);
    expect(second.answer(finding?.id ?? "", null)).toBeTruthy();
    expect(localStorage.getItem(key)).toBeNull();
  });
});
