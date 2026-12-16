import { describe, expect, it, onTestFinished } from "vitest";

import type { Live } from "./live-kit";
import { freshRun, runCli, serveLive, state, TIMEOUT_MS } from "./live-kit";

describe("pomitka now", () => {
  serveLive();

  it(
    "keeps removed and closed findings apart from fixed ones and never reads a closed tab",
    async () => {
      const run = await freshRun();

      state.run = run;

      const { browser } = state;

      if (browser === null) {
        throw new Error("the browser did not start");
      }

      const context = await browser.newContext();

      onTestFinished(async () => {
        await runCli(run, ["live", "--stop"]);
        await context.close();
      });

      await runCli(run, ["now", "--timeout", "1"]);

      const page = await context.newPage();

      await page.goto(`${state.url}menu`);

      const pairing: { link: string } = { link: "" };

      await expect
        .poll(
          async () => {
            const unpaired = await runCli(run, ["now", "--timeout", "3"]);

            pairing.link =
              /open (?<link>\S+#pomitka-pair=\S+) once/u.exec(unpaired.stderr)
                ?.groups?.link ?? "";

            return pairing.link !== "";
          },
          { timeout: 20_000 }
        )
        .toBe(true);

      await page.goto(pairing.link);

      await page.waitForFunction(
        () => localStorage.getItem("pomitka:live") !== null,
        null,
        { timeout: 5000 }
      );

      await page.goto(`${state.url}menu`);

      const read = await runCli(run, ["now", "--json"]);
      const first = JSON.parse(read.stdout) as Live;
      const labels = new Map(
        (first.reports[0]?.issues ?? []).map((issue) => [
          issue.id,
          `${issue.rule} ${issue.selector}`,
        ])
      );
      const idOf = (label: string): string =>
        [...labels].find(([, name]) => name === label)?.[0] ?? "";
      const named = (ids: string[] = []): string[] =>
        ids.map((id) => labels.get(id) ?? id).toSorted();

      await page.evaluate((id) => {
        const target: unknown = Reflect.get(globalThis, "pomitka");
        const answer: unknown =
          typeof target === "object" && target !== null
            ? Reflect.get(target, "answer")
            : undefined;

        if (typeof answer === "function") {
          Reflect.apply(answer, target, [id, "bug"]);
        }
      }, idOf("target #save"));

      const marked: { code: number | null; doc: Live | null } = {
        code: null,
        doc: null,
      };

      await expect
        .poll(
          async () => {
            const polled = await runCli(run, ["now", "--json"]);
            const doc = JSON.parse(polled.stdout) as Live;

            marked.code = polled.code;
            marked.doc = doc;

            return doc.live.rev > first.live.rev;
          },
          { timeout: 20_000 }
        )
        .toBe(true);

      const answered = marked.doc;

      if (answered === null) {
        throw new Error("the tab sent no answer");
      }

      await page.evaluate(() => {
        document.querySelector("#pick")?.remove();
        document.querySelector("img")?.remove();

        const save = document.querySelector("#save");

        if (save) {
          save.textContent = "save";
        }
      });

      const args = [
        "now",
        "--tab",
        first.live.tab.id,
        "--after",
        String(answered.live.rev),
      ];
      const after = await runCli(run, [...args, "--json"]);
      const again = await runCli(run, args);
      const found = (JSON.parse(after.stdout) as Live).live.diff;

      await page.close();

      const gone = await runCli(run, ["now", "--json"]);
      const error = JSON.parse(
        gone.stderr.trim().split("\n").at(-1) ?? "{}"
      ) as {
        error?: { reason: string };
      };

      expect({
        after: [
          after.code,
          again.code,
          again.stderr.includes(`pomitka now --tab ${first.live.tab.id}\n`),
        ],
        answered: [
          marked.code,
          answered.reports[0]?.issues
            .filter((issue) => issue.answered !== undefined)
            .map(
              (issue) => `${labels.get(issue.id) ?? ""} ${issue.answered ?? ""}`
            ),
        ],
        diff: found && {
          closed: named(found.closed),
          fixed: named(found.fixed),
          removed: named(found.removed),
          still: found.still.length,
        },
        gone: [gone.code, gone.stdout, error.error?.reason],
      }).toStrictEqual({
        after: [1, 1, true],
        answered: [1, ["target #save bug"]],
        diff: {
          closed: ["name #close", "target #close"],
          fixed: ["name #save", "target #save"],
          removed: [
            "image-alt html > body > main > p > img:nth-of-type(1)",
            "name #close",
            "target #close",
          ],
          still: 1,
        },
        gone: [2, "", "tab_gone"],
      });
    },
    TIMEOUT_MS
  );
});
