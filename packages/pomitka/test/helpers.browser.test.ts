import { afterEach, describe, expect, it } from "vitest";

import type { Issue } from "../src/types";
import { mismatches } from "./helpers";

const issue = (el: Element, rule: string, key: string): Issue => ({
  el,
  first: 0,
  key,
  rule,
  tier: "certain",
});

const engineOf = (issues: readonly Issue[]) => ({
  issues: new Map(issues.map((item) => [item.key, item])),
});

const byId = (id: string): Element => {
  const el = document.querySelector(`#${id}`);

  if (el === null) {
    throw new Error(`missing #${id}`);
  }

  return el;
};

describe(mismatches, () => {
  afterEach(() => {
    document.body.replaceChildren();
    delete document.body.dataset.expect;
  });

  it("reports a finding outside the section children", () => {
    document.body.innerHTML = '<section id="s"><p>x</p></section>';

    expect(
      mismatches(
        engineOf([
          issue(byId("s"), "name", "1"),
          issue(document.body, "body-hidden", "2"),
        ]),
        "aa"
      )
    ).toStrictEqual([
      '<section id="s"><p>x</p></section>: got "name:certain", want ""',
      '<body>: got "body-hidden:certain", want ""',
    ]);
  });

  it("counts two findings of one rule on one element", () => {
    document.body.innerHTML =
      '<section><button id="b" data-expect="name:certain"></button></section>';

    const button = byId("b");

    expect(
      mismatches(
        engineOf([issue(button, "name", "1"), issue(button, "name", "2")]),
        "aa"
      )
    ).toStrictEqual([
      '<button id="b" data-expect="name:certain"></button>: got "name:certain name:certain", want "name:certain"',
    ]);
  });

  it("keeps a finding inside a shadow root apart from one on its host", () => {
    document.body.innerHTML =
      '<section><div id="h" data-expect="name:certain"></div></section>';

    const host = byId("h");
    const inner = document.createElement("button");

    host.attachShadow({ mode: "open" }).append(inner);

    expect(
      mismatches(engineOf([issue(inner, "name", "1")]), "aa")
    ).toStrictEqual([
      '<div id="h" data-expect="name:certain"></div>: got "name:certain@shadow", want "name:certain"',
    ]);
  });
});
