import { describe, expect, it } from "vitest";

import { createChart } from "../src/ui/chart";

type Step = { readonly name: "go" };

describe(createChart, () => {
  it("enters the initial path and reports it", () => {
    const chart = createChart<Step>({
      children: {
        busy: { children: { inner: {} }, initial: "inner" },
        idle: {},
      },
      initial: "busy",
    });

    expect([
      chart.path(),
      chart.isIn("busy"),
      chart.isIn("busy.inner"),
    ]).toStrictEqual(["busy.inner", true, true]);
  });

  it("gives an event to the parent first and skips the child after a transition", () => {
    const log: string[] = [];
    const chart = createChart<Step>({
      children: {
        a: {
          on: {
            go: () => {
              log.push("a");
            },
          },
        },
        b: {},
      },
      initial: "a",
      on: {
        go: () => {
          log.push("root");
          chart.to("b");
        },
      },
    });

    chart.send({ name: "go" });

    expect([log, chart.path()]).toStrictEqual([["root"], "b"]);
  });

  it("runs exit before enter and passes where it came from", () => {
    const log: string[] = [];
    const chart = createChart<Step>({
      children: {
        a: {
          exit: (_event, to) => {
            log.push(`exit a to ${to}`);
          },
        },
        b: {
          enter: (_event, from) => {
            log.push(`enter b from ${from}`);
          },
        },
      },
      initial: "a",
    });

    chart.to("b");

    expect(log).toStrictEqual(["exit a to b", "enter b from a"]);
  });

  it("lets enter redirect without entering the rest of the path", () => {
    const chart = createChart<Step>({
      children: {
        a: {},
        b: {
          children: { deep: {} },
          enter: () => {
            chart.to("a");
          },
          initial: "deep",
        },
      },
      initial: "a",
    });

    chart.to("b");

    expect(chart.path()).toBe("a");
  });

  it("throws on an unknown state", () => {
    const chart = createChart<Step>({ children: { a: {} }, initial: "a" });

    expect(() => {
      chart.to("nope");
    }).toThrow("root has no state nope");
  });
});
