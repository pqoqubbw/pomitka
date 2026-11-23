import type { Target } from "../src/types";
import { findings } from "./invariance-dom";
import type { Layout } from "./invariance-dom";

type Probe = {
  html?: string;
  level?: Target;
  layouts?: Layout[];
  result?: Record<string, string[]>;
  error?: string;
};

const SCOPE: typeof globalThis & { __invariance?: Probe } = globalThis;
const probe = SCOPE.__invariance ?? {};

const run = async (): Promise<void> => {
  try {
    const result: Record<string, string[]> = {};

    for (const layout of probe.layouts ?? []) {
      result[layout] = await findings(
        probe.html ?? "",
        layout,
        probe.level ?? "aa"
      );
    }

    probe.result = result;
  } catch (error) {
    probe.error = String(error);
  }
};

void run();
