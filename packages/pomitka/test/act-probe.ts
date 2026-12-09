import { createPomitka } from "../src";
import { flushOf } from "../src/instance";

type Probe = { level?: "aa" | "aaa"; result?: unknown; error?: string };

const SCOPE: typeof globalThis & { __act?: Probe } = globalThis;
const probe = SCOPE.__act ?? {};

const instant = (): boolean =>
  document.body !== null &&
  document.body.querySelector("iframe, object, embed, video, audio") === null &&
  [...document.images].every((img) => img.complete);

const settle = async (
  instance: ReturnType<typeof createPomitka>
): Promise<void> => {
  const flush = flushOf(instance);

  if (flush !== undefined && instant()) {
    await flush();

    if (await instance.settled(0)) {
      return;
    }
  }

  await instance.settled();
};

const run = async (): Promise<void> => {
  try {
    const instance = createPomitka({ id: "act", level: probe.level ?? "aa" });

    if (instance.destroyed()) {
      probe.error = "no body";

      return;
    }

    await settle(instance);

    probe.result = {
      issues: instance.issues().map((issue) => ({
        reason: issue.reason ?? "",
        rule: issue.rule,
        tag: issue.el.localName,
        tier: issue.tier,
      })),
    };

    instance.destroy();
  } catch (error) {
    probe.error = String(error);
  }
};

void run();
