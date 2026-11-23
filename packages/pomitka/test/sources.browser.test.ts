import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src";
import type { Instance } from "../src";
import { createChains } from "../src/core/source";
import { name } from "../src/rules/name";

const live: Instance[] = [];

const fiber = (type: unknown, parent: object | null) => ({
  return: parent,
  type,
});

const named = (displayName: string) => ({ displayName });

const SearchField = () =>
  createElement("div", { className: "field" }, createElement("button"));

const Toolbar = () => createElement("nav", null, createElement(SearchField));

describe("component sources", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("names the react components around an issue", async () => {
    const host = document.createElement("div");

    document.body.append(host);

    const root = createRoot(host);

    flushSync(() => {
      root.render(createElement(Toolbar));
    });

    const instance = createPomitka({ rules: [name] });

    live.push(instance);
    await instance.settled();

    expect(instance.json().map((issue) => issue.component)).toStrictEqual([
      ["SearchField", "Toolbar"],
    ]);

    root.unmount();
  });

  it("takes a resolver from the options", async () => {
    document.body.innerHTML = "<section><button></button></section>";

    const instance = createPomitka({
      rules: [name],
      sources: [{ chain: () => ["Widget"], framework: "test" }],
    });

    live.push(instance);
    await instance.settled();

    expect(instance.json()[0]?.component).toStrictEqual(["Widget"]);
    expect(instance.markdown()).toContain("component: Widget");
  });

  it("skips wrappers but keeps components that only start like one", () => {
    const el = document.createElement("button");

    Reflect.set(
      el,
      "__reactFiber$test",
      fiber(
        named("Primitive.button"),
        fiber(
          named("ForwardRef(Button)"),
          fiber(
            named("Header"),
            fiber(named("Memo(List)"), fiber(named("ContextMenu"), null))
          )
        )
      )
    );

    const { chainOf } = createChains();

    expect(chainOf(el)).toStrictEqual(["Header", "ContextMenu"]);
  });
});
