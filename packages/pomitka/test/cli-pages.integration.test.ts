import { createServer } from "node:http";
import type { Server } from "node:http";

import { describe, expect, it } from "vitest";

import { COVERED_REASON } from "../src/core/reasons";
import { page, runCli, TIMEOUT_MS } from "./cli-kit";
import { scratch } from "./scratch";

const ESCAPE =
  '<slot></slot><div style="position:absolute;left:0;top:0;width:160px;height:22px;background:#eee"></div>';

const overlapPage = (
  box: string,
  script = ""
): string => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>overlap</title>
<style>
  main { display: flex; flex-wrap: wrap; gap: 4px; margin-right: 240px; }
  .low { color: #bbb; background: #fff; font: 12px/1.2 sans-serif; }
  .f { display: inline-block; width: 20px; height: 10px; }
  .box { position: fixed; left: 1060px; top: 200px; display: flex; }
  .host { width: 6px; }
</style></head><body><main id="m"></main>
<div class="box">${box}<span class="low">faint covered</span></div>
<script>
  let markup = "";
  for (let i = 0; i < 30; i += 1) markup += '<span class="low">aa</span>';
  markup += '<i class="f"></i>'.repeat(20000);
  document.getElementById("m").innerHTML = markup;
  ${script}
</script></body></html>`;

const OVERLAPS: Record<string, string> = {
  "/closed": overlapPage(
    '<div class="host" id="closed"><i>x</i></div>',
    `document.getElementById("closed").attachShadow({ mode: "closed" }).innerHTML = '${ESCAPE}';`
  ),
  "/declared": overlapPage(
    `<div class="host"><template shadowrootmode="closed">${ESCAPE}</template><i>x</i></div>`
  ),
};

describe.concurrent("pomitka cli overlaps", () => {
  it(
    "keeps text under a closed shadow overlay out of certain",
    async () => {
      const server = createServer((request, response) => {
        response.setHeader("content-type", "text/html");
        response.end(OVERLAPS[request.url ?? ""] ?? "");
      });

      await new Promise<void>((resolve) => {
        server.listen(0, "127.0.0.1", resolve);
      });

      const address = server.address();
      const port =
        typeof address === "object" && address !== null ? address.port : 0;
      const cwd = scratch("pomitka-overlap-");

      try {
        const checked = await runCli(
          [
            "check",
            "--json",
            "--all",
            `http://127.0.0.1:${port}/closed`,
            `http://127.0.0.1:${port}/declared`,
          ],
          cwd
        );
        const doc = JSON.parse(checked.stdout) as {
          reports: {
            issues: {
              rule: string;
              tier: string;
              reason?: string;
              text: string;
            }[];
          }[];
        };

        expect(
          doc.reports.map((report) => {
            const contrast = report.issues.filter(
              (issue) => issue.rule === "contrast"
            );
            const covered = contrast.find(
              (issue) => issue.text === "faint covered"
            );

            return {
              certain: contrast.filter((issue) => issue.tier === "certain")
                .length,
              covered: `${covered?.tier ?? "none"} ${covered?.reason ?? ""}`,
            };
          })
        ).toStrictEqual([
          { certain: 30, covered: `review ${COVERED_REASON}` },
          { certain: 30, covered: `review ${COVERED_REASON}` },
        ]);
      } finally {
        await new Promise<void>((resolve) => {
          server.close(() => {
            resolve();
          });
        });
      }
    },
    TIMEOUT_MS
  );
});

const INNER = page("<button></button>");

const serveFrames = async (
  routes: Record<string, string>
): Promise<{ server: Server; port: number }> => {
  const server = createServer((request, response) => {
    response.setHeader("content-type", "text/html");
    response.end(routes[request.url ?? "/"] ?? INNER);
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();

  return {
    port: typeof address === "object" && address !== null ? address.port : 0,
    server,
  };
};

describe.concurrent("pomitka cli and a cookie banner", () => {
  it(
    "says that a page behind an opaque layer was only partly checked",
    async () => {
      const { port, server } = await serveFrames({
        "/": page(
          '<p style="color: #aaa">Faint words</p><div style="position: fixed; inset: 0; background: #123"></div>'
        ),
      });

      try {
        const checked = await runCli(
          ["check", `http://127.0.0.1:${port}/`],
          scratch("pomitka-banner-")
        );

        expect({
          code: checked.code,
          summary: checked.stdout
            .split("\n")
            .find((line) => line.startsWith("no certain issues")),
          warned: checked.stdout.includes("covers this page"),
        }).toStrictEqual({
          code: 0,
          summary:
            "no certain issues, 1 to review (add --all), 1 url behind an open layer and only partly checked, 1 url",
          warned: true,
        });
      } finally {
        await new Promise<void>((resolve) => {
          server.close(() => {
            resolve();
          });
        });
      }
    },
    TIMEOUT_MS
  );
});

describe.concurrent("pomitka cli with frames", () => {
  it(
    "checks same-origin and cross-site frames and names the frame",
    async () => {
      const other = await serveFrames({});
      const outer = await serveFrames({
        "/": page(
          `<iframe src="/inner" title="same"></iframe><iframe src="http://localhost:${other.port}/inner" title="other"></iframe><iframe src="/bare" title="tracker" style="width:0;height:0;border:0"></iframe>`
        ),
        "/bare": "<!doctype html><html><body><p>pixel</p></body></html>",
      });

      try {
        const checked = await runCli(
          ["check", "--json", `http://127.0.0.1:${outer.port}/`],
          scratch("pomitka-frames-")
        );
        const { reports } = JSON.parse(checked.stdout) as {
          reports: { issues: { rule: string; frame?: string }[] }[];
        };
        const issues = reports[0]?.issues ?? [];
        const frames = issues
          .filter((issue) => issue.rule === "name")
          .map((issue) => new URL(issue.frame ?? "about:blank").host)
          .toSorted();

        expect(frames).toStrictEqual([
          `127.0.0.1:${outer.port}`,
          `localhost:${other.port}`,
        ]);

        expect(
          issues.filter((issue) => String(issue.frame).endsWith("/bare"))
        ).toStrictEqual([]);
      } finally {
        await Promise.all(
          [outer.server, other.server].map(async (server) => {
            await new Promise<void>((resolve) => {
              server.close(() => {
                resolve();
              });
            });
          })
        );
      }
    },
    TIMEOUT_MS
  );
});

const SMALL_LINKS = '<a href="/about">About</a><a href="/contact">Contact</a>';

const linksPage = (css: string, body: string): string =>
  `<html lang="en"><head><meta charset="utf-8"><title>links</title>
<style>
  body { margin: 0; }
  a { display: block; width: 64px; height: 18px; margin-bottom: 2px; font: 14px/18px Arial; }
  ${css}
</style></head><body>${body}</body></html>`;

const PAGES: Record<string, { found: string[]; html: string }> = {
  "/closed": {
    found: [],
    html: `<!doctype html>${linksPage(
      "body { height: 100vh; overflow: hidden; }",
      `<p style="height:100vh;margin:0">words</p>${SMALL_LINKS}`
    )}`,
  },
  "/column": {
    found: ["target:certain About", "target:certain Contact"],
    html: linksPage(
      "html { overflow-y: scroll; } body { width: 300px; margin: 0 auto; overflow-x: hidden; }",
      `<div style="margin-left:220px">${SMALL_LINKS}</div>`
    ),
  },
  "/dark": {
    found: ["color-scheme:improve"],
    html: linksPage(
      "html { overflow-y: scroll; background: #fff; } body { overflow-x: hidden; }",
      '<div style="height:3000px;background:#111;color:#fff">words</div><script>addEventListener("load", () => { scrollTo(0, 400); });</script>'
    ),
  },
  "/modal": {
    found: ["dialog-scroll:improve"],
    html: linksPage(
      "",
      '<p style="height:3000px;margin:0">words</p><div style="position:fixed;inset:0;background:rgb(0 0 0 / 50%)"><div role="dialog" aria-modal="true" aria-label="Offer" style="width:300px;margin:100px auto;padding:20px;background:#fff"><button type="button" style="font:16px Arial;height:40px">Close the offer</button></div></div>'
    ),
  },
  "/scrolled": {
    found: ["target:certain About", "target:certain Contact"],
    html: linksPage(
      "body { overflow-x: hidden; overflow-y: auto; }",
      `<p style="height:3000px;margin:0">words</p>${SMALL_LINKS}<script>addEventListener("load", () => { scrollTo(0, 400); });</script>`
    ),
  },
};

const PAGE_RULES = new Set(["color-scheme", "dialog-scroll", "target"]);

describe.concurrent("pomitka cli and the size of the page", () => {
  it(
    "finds what a pointer can reach with and without a doctype",
    async () => {
      const paths = Object.keys(PAGES);
      const { port, server } = await serveFrames(
        Object.fromEntries(paths.map((path) => [path, PAGES[path]?.html ?? ""]))
      );

      try {
        const checked = await runCli(
          [
            "check",
            "--json",
            "--all",
            ...paths.map((path) => `http://127.0.0.1:${port}${path}`),
          ],
          scratch("pomitka-page-size-")
        );
        const { reports } = JSON.parse(checked.stdout) as {
          reports: { issues: { rule: string; text: string; tier: string }[] }[];
        };

        expect(
          reports.map(({ issues }) =>
            issues
              .filter(({ rule }) => PAGE_RULES.has(rule))
              .map(({ rule, text, tier }) =>
                rule === "target"
                  ? `${rule}:${tier} ${text}`
                  : `${rule}:${tier}`
              )
              .toSorted()
          )
        ).toStrictEqual(paths.map((path) => PAGES[path]?.found));
      } finally {
        await new Promise<void>((resolve) => {
          server.close(() => {
            resolve();
          });
        });
      }
    },
    TIMEOUT_MS
  );
});
