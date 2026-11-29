import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src";
import type { Instance } from "../src";
import { name } from "../src/rules/name";
import { role } from "../src/rules/role";
import { videoInline } from "../src/rules/video-inline";
import { createFindings, keepOrder, rowOrder } from "../src/ui/findings";

const PAGE = `
<button id="fix"></button>
<div id="a" role="text">a</div>
<div id="b" role="text">b</div>
<div id="c" role="text">c</div>
<video id="clip" autoplay muted width="160" height="90"></video>
`;

const cleanups: (() => void)[] = [];

const mount = async (): Promise<Instance> => {
  document.body.innerHTML = PAGE;

  const instance = createPomitka({ rules: [name, role, videoInline] });

  cleanups.push(() => {
    instance.destroy();
  });

  await instance.settled();

  return instance;
};

const byId = (id: string): Element => {
  const el = document.querySelector(`#${id}`);

  if (!el) {
    throw new Error(`no #${id}`);
  }

  return el;
};

const keys = (list: readonly { key: string }[]): string[] =>
  list.map((row) => row.key);

const idOfEl = (instance: Instance, id: string): string =>
  instance.json().find((issue) => issue.selector.includes(`#${id}`))?.id ?? "";

const cleanup = (): void => {
  for (const done of cleanups.splice(0)) {
    done();
  }

  document.body.innerHTML = "";
};

describe("findings model", () => {
  afterEach(cleanup);

  it("splits a rule into open and ignored rows per finding", async () => {
    const instance = await mount();

    expect(instance.answer(idOfEl(instance, "b"), "fine")).toBeTruthy();

    const data = createFindings(instance).build(new Set());
    const { review } = data.tiers;

    expect({
      count: review.count,
      ignored: review.ignored.map((row) => [row.key, row.els.length]),
      open: review.open.map((row) => [row.key, row.els.length]),
      shown: data.shown,
      worst: data.worst,
    }).toStrictEqual({
      count: 2,
      ignored: [[`review:${role.meta.id}:ignored`, 1]],
      open: [[`review:${role.meta.id}`, 2]],
      shown: ["certain", "review", "improve"],
      worst: "certain",
    });

    expect(review.open[0]?.els).toStrictEqual([byId("a"), byId("c")]);

    expect(
      data.byElement(byId("b")).map((issue) => issue.answered)
    ).toStrictEqual(["fine"]);
  });

  it("shows a tier that holds only ignored rows, with count 0", async () => {
    const instance = await mount();

    instance.answer(idOfEl(instance, "clip"), "fine");

    const { improve } = createFindings(instance).build(new Set()).tiers;

    expect([
      improve.count,
      improve.open.length,
      improve.ignored.length,
    ]).toStrictEqual([0, 0, 1]);
  });

  it("drops groups that are off and keeps element ids across builds", async () => {
    const instance = await mount();
    const source = createFindings(instance);
    const before = source.build(new Set());
    const after = source.build(new Set(["names", "media"]));

    expect([after.shown, after.worst, after.allOff]).toStrictEqual([
      ["review"],
      "review",
      false,
    ]);

    expect(after.version).toBe(before.version + 1);
    expect(after.elementId(byId("a"))).toBe(before.elementId(byId("a")));
    expect(after.byElement(byId("fix"))).toStrictEqual([]);
  });

  it("keeps a frozen row order and appends new rows by size", async () => {
    const instance = await mount();
    const data = createFindings(instance).build(new Set());
    const rows = [
      ...data.tiers.certain.open,
      ...data.tiers.review.open,
      ...data.tiers.improve.open,
    ];
    const [big, ...small] = rowOrder(rows);

    expect(big?.key).toBe(`review:${role.meta.id}`);

    expect(keys(keepOrder(keys(small), rows))).toStrictEqual([
      ...keys(small),
      `review:${role.meta.id}`,
    ]);
  });
});
