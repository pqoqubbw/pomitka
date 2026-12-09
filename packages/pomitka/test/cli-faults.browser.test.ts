import { afterEach, describe, expect, it } from "vitest";

import { FAULT_MAX, bootCli } from "../src/hosts/cli-boot";
import type { Cli } from "../src/hosts/cli-boot";
import type { Rule } from "../src/types";

const META = {
  family: "test",
  help: "throws",
  label: "throws",
  level: "a",
  title: "throws",
  wcag: "0.0.0",
} as const;

const STARTS_BROKEN: Rule = {
  meta: { ...META, id: "starts-broken" },
  scope: "live",
  watch: () => {
    throw new Error("broken on start");
  },
};

const checksBroken = (id: string): Rule => ({
  check: () => {
    throw new Error(`${id} broke`);
  },
  meta: { ...META, id },
  scope: "element",
});

const booted: Cli[] = [];

const boot = (rules: readonly Rule[]): Cli => {
  const cli = bootCli({}, rules);

  booted.push(cli);

  return cli;
};

describe("cli faults", () => {
  afterEach(() => {
    for (const cli of booted.splice(0)) {
      cli.instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("keeps a rule that broke while the instance started", () => {
    const cli = boot([STARTS_BROKEN]);

    expect(cli.faults()).toStrictEqual([
      {
        detail: "Error: broken on start",
        message: "rule starts-broken crashed",
      },
    ]);
  });

  it("names each broken rule plainly and keeps at most five", async () => {
    document.body.innerHTML = "<p>words</p>";

    const cli = boot([
      STARTS_BROKEN,
      ...["a", "b", "c", "d", "e", "f"].map((id) =>
        checksBroken(`check-${id}`)
      ),
    ]);

    await cli.instance.settled(3000);

    const faults = cli.faults();

    expect({
      count: faults.length,
      first: faults[0]?.message,
      plain: faults.every(
        (fault) =>
          /^rule [\w-]+ crashed$/u.test(fault.message) &&
          !fault.message.includes("pomitka") &&
          !fault.message.includes("reload")
      ),
    }).toStrictEqual({
      count: FAULT_MAX,
      first: "rule starts-broken crashed",
      plain: true,
    });
  });

  it("reports nothing when every rule runs", async () => {
    document.body.innerHTML = "<p>words</p>";

    const cli = boot([
      {
        check: () => null,
        meta: { ...META, id: "fine" },
        scope: "element",
      },
    ]);

    await cli.instance.settled(3000);

    expect(cli.faults()).toStrictEqual([]);
  });
});
