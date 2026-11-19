import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src";
import type { Instance } from "../src";
import { focusObscured } from "../src/rules/focus-obscured";
import { focusVisible } from "../src/rules/focus-visible";
import type { LiveContext, Rule } from "../src/types";
import { pressTab } from "./helpers";

const QUIET_MS = 400;

const live: Instance[] = [];

const pause = async (ms: number): Promise<void> => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

const THROWS_ON_KEY: Rule = {
  meta: {
    family: "test",
    help: "throws from a keydown handler",
    id: "throws-on-key",
    label: "throws",
    level: "a",
    title: "throws",
    wcag: "0.0.0",
  },
  scope: "live",
  watch: (ctx: LiveContext) => {
    const onKey = ctx.guard(() => {
      throw new Error("broken handler");
    });
    const onFocus = ctx.guard(async () => {
      await pause(1);

      throw new Error("broken async handler");
    });

    document.addEventListener("keydown", onKey, true);
    document.addEventListener("focusin", onFocus, true);

    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("focusin", onFocus, true);
    };
  },
};

const watchPage = (): { errors: string[]; stop: () => void } => {
  const errors: string[] = [];

  const onError = (event: ErrorEvent): void => {
    errors.push(event.message);
  };

  const onRejection = (event: PromiseRejectionEvent): void => {
    errors.push(String(event.reason));
  };

  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);

  return {
    errors,
    stop: () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    },
  };
};

const eventsOf = (instance: Instance): string[] => {
  const seen: string[] = [];

  instance.subscribe((event) => {
    if (event.type === "error") {
      seen.push(event.rule ?? event.message);
    }
  });

  return seen;
};

describe("focus rules on hostile pages", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("keeps working when the page replaces Promise with one without allSettled", async () => {
    document.body.innerHTML = `<a id="first" href="#a">first link</a> <button id="second">second</button>`;

    const instance = createPomitka({ rules: [focusVisible, focusObscured] });
    const reported = eventsOf(instance);

    live.push(instance);
    await instance.settled();

    const page = watchPage();
    const native = window.Promise;
    const partial = new Proxy(native, {
      get: (target, key): unknown =>
        key === "allSettled" || key === "any" || key === "withResolvers"
          ? undefined
          : Reflect.get(target, key),
    });

    try {
      Reflect.set(window, "Promise", partial);
      await pressTab();
      await pause(QUIET_MS);
      await pressTab();
      await pause(QUIET_MS);
    } finally {
      Reflect.set(window, "Promise", native);
      page.stop();
    }

    await instance.settled();

    expect([page.errors, reported]).toStrictEqual([[], []]);
  });

  it("reports a live rule that throws from a handler instead of throwing into the page", async () => {
    document.body.innerHTML = `<a href="#a">first link</a> <button>second</button>`;

    const instance = createPomitka({ rules: [THROWS_ON_KEY] });
    const reported = eventsOf(instance);

    live.push(instance);
    await instance.settled();

    const page = watchPage();

    try {
      await pressTab();
      await pause(QUIET_MS);
      await pressTab();
      await pause(QUIET_MS);
    } finally {
      page.stop();
    }

    expect([page.errors, reported]).toStrictEqual([[], ["throws-on-key"]]);
  });
});
