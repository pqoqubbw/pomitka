import { createInstance, flushOf } from "../instance";
import type { Instance } from "../instance";
import { guard } from "../report/guard";
import type { Rule } from "../types";

type Injected = { level?: string; wcag?: string };

type Fault = { message: string; detail: string };

type Cli = {
  instance: Instance;
  guard: typeof guard;
  flush: () => Promise<void>;
  faults: () => Fault[];
};

const FAULT_MAX = 5;

const WORDING: readonly (readonly [RegExp, string])[] = [
  [/^pomitka: /u, ""],
  [/ and is turned off until reload$/u, ""],
  [/ failed to confirm$/u, " crashed while confirming"],
  [/ failed$/u, " crashed"],
];

const faultText = (message: string): string => {
  let text = message;

  for (const [pattern, plain] of WORDING) {
    text = text.replace(pattern, plain);
  }

  return text;
};

const bootCli = (injected: Injected, rules: readonly Rule[]): Cli => {
  const faults: Fault[] = [];

  const instance = createInstance(
    {
      id: "cli",
      level: injected.level === "aaa" ? "aaa" : "aa",
      wcag: injected.wcag === "2.1" ? "2.1" : "2.2",
    },
    rules,
    {
      onError: (message, error) => {
        if (faults.length < FAULT_MAX) {
          faults.push({ detail: String(error), message: faultText(message) });
        }
      },
    }
  );

  return {
    faults: () => [...faults],
    flush: async () => {
      await flushOf(instance)?.();
    },
    guard,
    instance,
  };
};

export type { Cli, Fault, Injected };
export { FAULT_MAX, bootCli, faultText };
