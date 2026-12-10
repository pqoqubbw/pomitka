import type { Target } from "../src/types";
import { findings } from "./invariance-dom";
import type { Found, Layout } from "./invariance-dom";

type Probe = {
  html?: string;
  level?: Target;
  layouts?: Layout[];
  rules?: string[];
  result?: Found;
  error?: string;
};

const SCOPE: typeof globalThis & { __invariance?: Probe } = globalThis;
const probe = SCOPE.__invariance ?? {};

const run = async (): Promise<void> => {
  try {
    const result: Found = {};

    for (const layout of probe.layouts ?? []) {
      Object.assign(
        result,
        await findings(
          probe.html ?? "",
          layout,
          probe.level ?? "aa",
          probe.rules
        )
      );
    }

    probe.result = result;
  } catch (error) {
    probe.error = String(error);
  }
};

void run();
