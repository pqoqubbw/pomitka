import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src";
import type { Instance } from "../src";
import { ariaActivedescendant } from "../src/rules/aria-activedescendant";
import { ariaChildren } from "../src/rules/aria-children";
import { ariaOwns } from "../src/rules/aria-owns";
import { ariaRef } from "../src/rules/aria-ref";
import { hiddenFocus } from "../src/rules/hidden-focus";
import { requiredParent } from "../src/rules/required-parent";
import type { Rule } from "../src/types";

const live: Instance[] = [];

const make = async (
  html: string,
  rules: readonly Rule[]
): Promise<Instance> => {
  document.body.innerHTML = html;

  const instance = createPomitka({ rules });

  live.push(instance);
  await instance.settled();

  return instance;
};

const tierOf = (instance: Instance, selector: string, rule: string): string => {
  const el = document.querySelector(selector);
  const tiers = instance
    .issues()
    .filter((issue) => issue.el === el && issue.rule === rule)
    .map((issue) => issue.tier);

  if (tiers.includes("certain")) {
    return "certain";
  }

  return tiers.length > 0 ? "review" : "none";
};

const after = async (instance: Instance, change: () => void): Promise<void> => {
  const before = instance.stats().passes;

  change();
  await expect.poll(() => instance.stats().passes).toBeGreaterThan(before);
  await instance.settled();
};

const element = (selector: string): Element => {
  const found = document.querySelector(selector);

  if (!found) {
    throw new Error(`fixture is missing ${selector}`);
  }

  return found;
};

const OWNERS =
  '<div id="a" role="list" aria-owns="i1"></div><div id="b" role="list" aria-owns="i1"></div><div role="listitem" id="i1">x</div>';

const ACTIVE =
  '<div id="lb" role="listbox" tabindex="0" aria-label="Fruit" aria-activedescendant="o2"><div role="option" id="o1">a</div></div><div id="out"><div role="option" id="o2">b</div></div>';

describe("live id links", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("drops the duplicate owner finding when the first owner is removed", async () => {
    const instance = await make(OWNERS, [ariaOwns]);

    expect(tierOf(instance, "#b", "aria-owns")).toBe("certain");

    await after(instance, () => {
      element("#a").remove();
    });

    expect(tierOf(instance, "#b", "aria-owns")).toBe("none");
  });

  it("drops the duplicate owner finding when the first owner stops owning the id", async () => {
    const instance = await make(OWNERS, [ariaOwns]);

    await after(instance, () => {
      element("#a").setAttribute("aria-owns", "other");
    });

    expect(tierOf(instance, "#b", "aria-owns")).toBe("none");
  });

  it("downgrades the duplicate owner finding when the other owner is hidden", async () => {
    const instance = await make(OWNERS, [ariaOwns]);

    await after(instance, () => {
      element("#a").setAttribute("hidden", "");
    });

    expect(tierOf(instance, "#b", "aria-owns")).toBe("review");
  });

  it("flags a new duplicate owner added before the existing one", async () => {
    const instance = await make(
      '<div id="b" role="list" aria-owns="i1"></div><div role="listitem" id="i1">x</div>',
      [ariaOwns]
    );

    expect(tierOf(instance, "#b", "aria-owns")).toBe("none");

    await after(instance, () => {
      element("#b").insertAdjacentHTML(
        "beforebegin",
        '<div id="a" role="list" aria-owns="i1"></div>'
      );
    });

    expect(tierOf(instance, "#b", "aria-owns")).toBe("certain");
  });

  it("clears the active descendant finding when the target moves inside", async () => {
    const instance = await make(ACTIVE, [ariaActivedescendant]);

    expect(tierOf(instance, "#lb", "aria-activedescendant")).toBe("certain");

    await after(instance, () => {
      element("#lb").append(element("#o2"));
    });

    expect(tierOf(instance, "#lb", "aria-activedescendant")).toBe("none");
  });

  it("flags the active descendant when the target moves out", async () => {
    const instance = await make(ACTIVE, [ariaActivedescendant]);

    await after(instance, () => {
      element("#lb").append(element("#o2"));
    });

    await after(instance, () => {
      element("#out").append(element("#o2"));
    });

    expect(tierOf(instance, "#lb", "aria-activedescendant")).toBe("certain");
  });

  it("rechecks the active descendant when ownership changes", async () => {
    const instance = await make(ACTIVE, [ariaActivedescendant]);

    await after(instance, () => {
      element("#lb").setAttribute("aria-owns", "o2");
    });

    expect(tierOf(instance, "#lb", "aria-activedescendant")).toBe("none");
  });

  it("downgrades the active descendant when the target disappears", async () => {
    const instance = await make(ACTIVE, [ariaActivedescendant]);

    await after(instance, () => {
      element("#o2").remove();
    });

    expect(tierOf(instance, "#lb", "aria-activedescendant")).toBe("review");
  });

  it("rechecks an owned child when its owner stops owning it", async () => {
    const instance = await make(
      '<div role="list" id="l" aria-owns="i1"></div><div role="listitem" id="i1">x</div>',
      [requiredParent]
    );

    expect(tierOf(instance, "#i1", "aria-parent")).toBe("none");

    await after(instance, () => {
      element("#l").removeAttribute("aria-owns");
    });

    expect(tierOf(instance, "#i1", "aria-parent")).not.toBe("none");
  });

  it("rechecks an owning container when its owned child changes role", async () => {
    const instance = await make(
      '<div id="l" role="list" aria-owns="i1"><div role="listitem">a</div></div><button id="i1" role="listitem">x</button>',
      [ariaChildren]
    );

    expect(tierOf(instance, "#l", "aria-children")).toBe("none");

    await after(instance, () => {
      element("#i1").removeAttribute("role");
    });

    expect(tierOf(instance, "#l", "aria-children")).toBe("certain");
  });

  it("rechecks a missing id reference when the target mounts and unmounts", async () => {
    const instance = await make(
      '<button id="t" aria-expanded="true" aria-controls="pop">menu</button><section id="slot"></section>',
      [ariaRef]
    );

    expect(tierOf(instance, "#t", "aria-ref")).toBe("review");

    await after(instance, () => {
      element("#slot").innerHTML = '<div id="pop">items</div>';
    });

    expect(tierOf(instance, "#t", "aria-ref")).toBe("none");

    await after(instance, () => {
      element("#pop").remove();
    });

    expect(tierOf(instance, "#t", "aria-ref")).toBe("review");

    await after(instance, () => {
      element("#t").setAttribute("aria-expanded", "false");
    });

    expect(tierOf(instance, "#t", "aria-ref")).toBe("none");
  });

  it("puts the one modal review on the first element once the page behind gets hidden", async () => {
    const instance = await make(
      '<div role="dialog" aria-modal="true" aria-label="Sign in"><button>Close</button></div><main id="page"><a id="first" href="/a">a</a><button id="late">b</button></main>',
      [hiddenFocus]
    );

    expect(tierOf(instance, "#first", "hidden-focus")).toBe("none");

    await after(instance, () => {
      element("#page").setAttribute("aria-hidden", "true");
    });

    expect(tierOf(instance, "#first", "hidden-focus")).toBe("review");
    expect(tierOf(instance, "#late", "hidden-focus")).toBe("none");

    expect(
      instance.issues().find((issue) => issue.rule === "hidden-focus")?.data
        ?.count
    ).toBe(2);
  });
});
