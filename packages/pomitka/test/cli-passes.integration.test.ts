import { describe, expect, it } from "vitest";

import {
  BROKEN,
  DARK_ONLY,
  FIXED,
  lastIn,
  page,
  runCli,
  site,
  TIMEOUT_MS,
} from "./cli-kit";
import { scratch } from "./scratch";

const HIDDEN = page(
  '<p aria-hidden="true" style="color:#ccc;background:#fff;font-size:16px">faint words in a paragraph</p><div>odd</div>'
);

describe.concurrent("pomitka cli", () => {
  it(
    "checks light and dark with --scheme both and marks what only dark has",
    async ({ onTestFinished }) => {
      const served = await site(DARK_ONLY, onTestFinished);
      const cwd = scratch("pomitka-scheme-");

      const text = await runCli(["check", "--scheme", "both", served.url], cwd);
      const json = await runCli(
        ["check", "--json", "--scheme", "both", served.url],
        cwd
      );
      const doc = JSON.parse(json.stdout) as {
        scheme: string;
        reports: {
          schemes?: string[];
          issues: { rule: string; onlyIn?: string }[];
        }[];
      };

      expect({
        code: text.code,
        contrast: doc.reports[0]?.issues
          .filter((issue) => issue.rule === "contrast")
          .map((issue) => issue.onlyIn),
        line: /✗ contrast .* only in dark\n/u.test(text.stdout),
        progress: text.stderr
          .split("\n")
          .includes(`checking ${served.url} in light and dark`),
        scheme: doc.scheme,
        schemes: doc.reports[0]?.schemes,
      }).toStrictEqual({
        code: 1,
        contrast: ["dark"],
        line: true,
        progress: true,
        scheme: "both",
        schemes: ["light", "dark"],
      });
    },
    TIMEOUT_MS
  );

  it(
    "verifies the fix",
    async ({ onTestFinished }) => {
      const served = await site(BROKEN, onTestFinished);
      const cwd = scratch("pomitka-verify-");

      await runCli(["check", served.url], cwd);

      served.html = FIXED;

      const verified = await runCli(["verify", "--against", lastIn(cwd)], cwd);

      expect(verified.code).toBe(0);
      expect(verified.stdout).toContain("fixed");
    },
    TIMEOUT_MS
  );

  it(
    "does not count hiding the element as a fix",
    async ({ onTestFinished }) => {
      const served = await site(BROKEN, onTestFinished);
      const cwd = scratch("pomitka-hidden-");

      const checked = await runCli(["check", served.url], cwd);

      served.html = HIDDEN;

      const hidden = await runCli(["verify", "--json"], cwd);
      const rechecked = await runCli(["check", served.url], cwd);

      served.html = FIXED;

      const fixed = await runCli(["verify"], cwd);

      expect([
        checked.code,
        hidden.code,
        rechecked.code,
        fixed.code,
      ]).toStrictEqual([1, 1, 1, 0]);

      expect(rechecked.stdout).toMatch(/hidden with aria-hidden="true"/u);

      expect({
        fixed: [
          fixed.stdout.includes("fixed 1"),
          fixed.stdout.includes("hidden 1"),
        ],
        json: (JSON.parse(hidden.stdout) as { hidden: unknown[] }).hidden
          .length,
        summary: rechecked.stdout.includes("1 hidden instead of fixed"),
      }).toStrictEqual({ fixed: [true, false], json: 1, summary: true });
    },
    TIMEOUT_MS
  );

  it(
    "checks reflow at 320 px and keeps the other findings from 1280 px",
    async ({ onTestFinished }) => {
      const served = await site(BROKEN, onTestFinished);
      const cwd = scratch("pomitka-reflow-");

      const rulesOf = async (html: string): Promise<string[]> => {
        served.html = html;

        const checked = await runCli(["check", "--json", served.url], cwd);
        const doc = JSON.parse(checked.stdout) as {
          reports: {
            issues: { rule: string }[];
            viewport: { width: number };
          }[];
        };
        const [report] = doc.reports;

        return [
          String(report?.viewport.width),
          ...(report?.issues ?? []).map((issue) => issue.rule).toSorted(),
        ];
      };

      const wide = await rulesOf(
        page(
          '<div style="width:600px">a fixed column of text</div><p class="d" style="color:#ccc;background:#fff">faint</p><style>@media (max-width: 500px) { .d { display: none } }</style>'
        )
      );
      const fluid = await rulesOf(
        page('<div style="max-width:600px">a fluid column of text</div>')
      );

      expect({ fluid, wide }).toStrictEqual({
        fluid: ["1280"],
        wide: ["1280", "contrast", "reflow"],
      });
    },
    TIMEOUT_MS
  );

  it(
    "compares a link with see-through text on the page's own canvas only while that is white",
    async ({ onTestFinished }) => {
      const link =
        '<p style="font-size:16px;color:rgb(0 0 0 / 0.7)">Read <a href="/docs" style="color:#c9252e;text-decoration:none">the docs</a> today.</p>';
      const served = await site(page(link), onTestFinished);
      const cwd = scratch("pomitka-canvas-");

      const linksIn = async (html: string): Promise<string[]> => {
        served.html = html;

        const checked = await runCli(["check", "--json", served.url], cwd);
        const doc = JSON.parse(checked.stdout) as {
          reports: { issues: { rule: string; tier: string }[] }[];
        };

        return doc.reports
          .flatMap(({ issues }) => issues)
          .filter(({ rule }) => rule === "link-in-text")
          .map(({ tier }) => tier);
      };

      const light = await linksIn(page(link));
      const dark = await linksIn(
        page(`<meta name="color-scheme" content="dark">${link}`)
      );

      expect({ dark, light }).toStrictEqual({ dark: [], light: ["certain"] });
    },
    TIMEOUT_MS
  );
});
