import { afterEach, describe, expect, it } from "vitest";

import { createPomitka, flushOf } from "../src/instance";
import type { Instance } from "../src/instance";
import { contrast } from "../src/rules/contrast";
import { name } from "../src/rules/name";

const CHURN_MS = 5;

const live: Instance[] = [];

describe("a page that never settles", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("reports the elements on the page when asked to flush", async () => {
    document.body.innerHTML =
      '<main><h1>busy page</h1><div id="t"></div></main>';

    const box = document.querySelector("#t");
    let n = 0;
    const churn = window.setInterval(() => {
      if (box) {
        box.innerHTML = `<button type="button"></button><span style="color:#ccc">${n}</span>`;
        n += 1;
      }
    }, CHURN_MS);

    try {
      const instance = createPomitka({ rules: [contrast, name] });

      live.push(instance);

      await expect(instance.settled(600)).resolves.toBeFalsy();

      await flushOf(instance)?.();

      const found = instance
        .issues()
        .filter((issue) => issue.el.isConnected)
        .map((issue) => `${issue.el.localName} ${issue.rule} ${issue.tier}`)
        .toSorted();

      expect(found).toStrictEqual([
        "button name certain",
        "span contrast certain",
      ]);
    } finally {
      window.clearInterval(churn);
    }
  });
});
