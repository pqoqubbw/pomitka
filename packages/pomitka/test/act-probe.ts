import { createPomitka } from "../src";

type Probe = { level?: "aa" | "aaa"; result?: unknown; error?: string };

const SCOPE: typeof globalThis & { __act?: Probe } = globalThis;
const probe = SCOPE.__act ?? {};

const run = async (): Promise<void> => {
  try {
    const instance = createPomitka({ id: "act", level: probe.level ?? "aa" });

    await instance.settled();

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
