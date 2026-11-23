import { StrictMode, createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import type { Instance } from "../src";
import { Pomitka } from "../src/adapters/react";
import { name } from "../src/rules/name";
import { role } from "../src/rules/role";

const SCOPE: typeof globalThis & { pomitka?: Instance } = globalThis;

const mounted: Root[] = [];

const render = (root: Root, key: string): void => {
  flushSync(() => {
    root.render(
      createElement(StrictMode, null, createElement(Pomitka, { key }))
    );
  });
};

const GRACE_MS = 300;
const GATE_MS = 30;

const tick = async (ms = 0): Promise<void> => {
  await new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
};

describe("react adapter", () => {
  afterEach(() => {
    for (const root of mounted.splice(0)) {
      root.unmount();
    }

    document.body.replaceChildren();
  });

  it("keeps one instance across strict mode and remounts", async () => {
    document.body.innerHTML = "<main><button></button></main>";

    const host = document.createElement("div");

    document.body.append(host);

    const root = createRoot(host);

    mounted.push(root);
    render(root, "one");

    const first = SCOPE.pomitka;

    await first?.settled();

    const passes = first?.stats().passes;

    render(root, "two");
    await tick();

    expect([SCOPE.pomitka === first, first?.stats().passes]).toStrictEqual([
      true,
      passes,
    ]);

    flushSync(() => {
      root.render(null);
    });

    await tick(GATE_MS);
    render(root, "three");
    await tick();

    expect(SCOPE.pomitka).toBe(first);

    flushSync(() => {
      root.render(null);
    });

    await tick(GRACE_MS);

    expect(first?.destroyed()).toBeTruthy();
  });

  it("restarts when the rules or live props change", async () => {
    document.body.innerHTML =
      '<main><button></button><div role="buton">x</div></main>';

    const host = document.createElement("div");

    document.body.append(host);

    const root = createRoot(host);

    const show = (props: Parameters<typeof Pomitka>[0]): void => {
      flushSync(() => {
        root.render(createElement(Pomitka, props));
      });
    };

    mounted.push(root);
    show({ live: false, rules: [name] });

    const first = SCOPE.pomitka;

    await first?.settled();

    expect(first?.issues().map((issue) => issue.rule)).toStrictEqual(["name"]);

    show({ live: false, rules: [role] });
    await tick(GRACE_MS);

    const second = SCOPE.pomitka;

    await second?.settled();

    expect([second === first, first?.destroyed()]).toStrictEqual([false, true]);

    expect(second?.issues().map((issue) => issue.rule)).toStrictEqual(["role"]);

    show({ live: false, rules: [role] });
    await tick();

    expect(SCOPE.pomitka).toBe(second);

    show({ live: { port: 1 }, rules: [role] });
    await tick();

    expect(SCOPE.pomitka).not.toBe(second);
  });
});
