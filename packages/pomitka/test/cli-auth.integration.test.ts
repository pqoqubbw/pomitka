import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { GATES, LOGIN_FORM, serveRoutes, titled } from "./cli-auth-kit";
import { lastIn, page, runCli, TIMEOUT_MS } from "./cli-kit";
import { scratch } from "./scratch";

const SIGN_IN_PAGES: Record<
  string,
  { status?: number; location?: string; body?: string }
> = {
  "/dash": { location: "/login?next=%2Fdash", status: 302 },
  "/late": {
    body: page(
      '<p>loading</p><script>setTimeout(() => { location.href = "/login?next=%2Flate"; }, 1500);</script>'
    ),
  },
  "/locked": { body: page("<p>no</p>"), status: 401 },
  "/login": {
    body: page(
      '<form><label>email <input type="email"></label><label>password <input type="password"></label><button>sign in</button></form>'
    ),
  },
  "/settings": {
    body: page(
      '<form><label>new password <input type="password"></label><button>save</button></form>'
    ),
  },
  "/spa": {
    body: page(
      '<p>app</p><script>setTimeout(() => { history.pushState({}, "", "/sign-in"); document.querySelector("p").textContent = "sign in"; }, 600);</script>'
    ),
  },
};

describe.concurrent("pomitka cli behind a sign-in", () => {
  it(
    "fails pages that land on a sign-in with exit 2 and keeps the others",
    async () => {
      const server = createServer((request, response) => {
        const entry = SIGN_IN_PAGES[(request.url ?? "").split("?")[0] ?? ""];

        response.statusCode = entry?.status ?? 200;

        if (entry?.location !== undefined) {
          response.setHeader("location", entry.location);
        }

        response.setHeader("content-type", "text/html");
        response.end(entry?.body ?? SIGN_IN_PAGES["/login"]?.body ?? "");
      });

      await new Promise<void>((resolve) => {
        server.listen(0, "127.0.0.1", resolve);
      });

      const address = server.address();
      const port =
        typeof address === "object" && address !== null ? address.port : 0;
      const base = `http://127.0.0.1:${port}`;
      const cwd = scratch("pomitka-signin-");

      try {
        const checked = await runCli(
          [
            "check",
            "--json",
            ...["/dash", "/late", "/spa", "/locked", "/login", "/settings"].map(
              (route) => `${base}${route}`
            ),
          ],
          cwd
        );
        const doc = JSON.parse(checked.stdout) as {
          exit: number;
          reports: {
            url: string;
            status: string;
            error?: { reason: string; auth?: { signals: string[] } };
          }[];
        };

        expect({
          code: checked.code,
          exit: doc.exit,
          reports: doc.reports.map((report) => [
            report.url.replace(base, ""),
            report.status,
            report.error?.reason ?? "",
            report.error?.auth?.signals ?? [],
          ]),
        }).toStrictEqual({
          code: 2,
          exit: 2,
          reports: [
            [
              "/dash",
              "failed",
              "auth_required",
              ["login_path", "return_param"],
            ],
            [
              "/late",
              "failed",
              "auth_required",
              ["login_path", "return_param"],
            ],
            ["/spa", "failed", "auth_required", ["login_path"]],
            ["/locked", "failed", "auth_required", ["status"]],
            ["/login", "ok", "", []],
            ["/settings", "ok", "", []],
          ],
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

describe.concurrent("pomitka cli on the wrong page", () => {
  it(
    "points a provider-only sign-in at pomitka login",
    async ({ onTestFinished }) => {
      const base = await serveRoutes(
        (route) => GATES[route] ?? { status: 404 },
        onTestFinished
      );
      const checked = await runCli(
        ["check", `${base}/projects`],
        scratch("pomitka-oauth-")
      );

      expect([checked.code, checked.stderr.split("\n").at(-2)]).toStrictEqual([
        2,
        `next: npx pomitka login ${base}/projects`,
      ]);
    },
    TIMEOUT_MS
  );

  it(
    "names the project's playwright storage state after a sign-in and the landed url after a redirect",
    async ({ onTestFinished }) => {
      const base = await serveRoutes(
        (route) => GATES[route] ?? { status: 404 },
        onTestFinished
      );
      const cwd = scratch("pomitka-found-state-");

      mkdirSync(path.join(cwd, "playwright", "state"), { recursive: true });
      writeFileSync(path.join(cwd, "playwright", "state", "user.json"), "{}");

      writeFileSync(
        path.join(cwd, "playwright.config.ts"),
        'export default { use: { storageState: "playwright/state/user.json" } };'
      );

      const gated = await runCli(["check", `${base}/billing`], cwd);
      const moved = await runCli(["check", `${base}/staff`], cwd);
      const mixed = await runCli(
        ["check", "--all", `${base}/billing`, `${base}/staff`, `${base}/plan`],
        cwd
      );
      const mixedOut = mixed.stdout.split("\n");

      expect([
        gated.code,
        gated.stderr.split("\n").at(-2),
        gated.stdout.trim().split("\n").at(-1),
        moved.code,
        moved.stderr.split("\n").at(-2),
        mixed.stderr.split("\n").at(-2),
        mixedOut.filter(
          (line) =>
            line.includes("may be from the sign-in") ||
            line.includes("may show a sign-in")
        ),
      ]).toStrictEqual([
        2,
        `next: npx pomitka check ${base}/billing --storage-state playwright/state/user.json`,
        "nothing checked: 1 url failed",
        2,
        `next: npx pomitka check ${base}/pricing`,
        `next: npx pomitka check --all ${base}/billing ${base}/staff --storage-state playwright/state/user.json`,
        [
          "  ! this page shows a sign-in form; the findings may be from the sign-in, not the page. pass --storage-state if it needs a session",
          "2 of 3 urls failed, no certain issues, 1 to review, 1 to improve, 1 url may show a sign-in form instead of the page",
        ],
      ]);
    },
    TIMEOUT_MS
  );

  it("gives up on a session that never arrives on stdin", async () => {
    const result = await runCli(
      ["check", "--storage-state", "-", "http://127.0.0.1:9/"],
      scratch("pomitka-stdin-wait-"),
      { env: { POMITKA_STDIN_SECONDS: "1" } }
    );

    expect(result.stderr.split("\n")).toStrictEqual([
      "✗ can't read a storage state from stdin: nothing arrived in 1 s.",
      "  pipe it in: node your-login-script.mjs | pomitka check --storage-state -",
      "next: node your-login-script.mjs | npx pomitka check http://127.0.0.1:9/ --storage-state -",
      "",
    ]);
  });

  it("fails an empty session on stdin", async () => {
    const result = await runCli(
      ["check", "--storage-state", "-", "http://127.0.0.1:9/"],
      scratch("pomitka-stdin-"),
      { input: "" }
    );

    expect([result.code, result.stderr.split("\n")[0]]).toStrictEqual([
      2,
      "✗ can't read a storage state from stdin: it was empty.",
    ]);
  });
});

describe.concurrent("pomitka cli with a session", () => {
  it(
    "signs in with cookies, local storage and headers on the target only",
    async () => {
      const seen = { foreign: false, hits: 0 };
      const other = createServer((request, response) => {
        seen.hits += 1;
        seen.foreign ||= request.headers["x-team"] !== undefined;
        response.setHeader("content-type", "text/javascript");
        response.end("");
      });

      await new Promise<void>((resolve) => {
        other.listen(0, "127.0.0.1", resolve);
      });

      const otherAddress = other.address();
      const otherPort =
        typeof otherAddress === "object" && otherAddress !== null
          ? otherAddress.port
          : 0;
      const app = createServer((request, response) => {
        const route = (request.url ?? "").split("?")[0] ?? "";
        const signedIn = (request.headers.cookie ?? "").includes(
          "sid=cookie-secret-1"
        );

        response.setHeader("content-type", "text/html");

        if (route === "/dash" && !signedIn) {
          response.statusCode = 302;
          response.setHeader("location", "/login?next=%2Fdash");
          response.end();

          return;
        }

        if (
          route === "/team" &&
          request.headers["x-team"] !== "header-secret-2"
        ) {
          response.statusCode = 401;
          response.end(page("<p>no</p>"));

          return;
        }

        if (route === "/stored") {
          response.end(
            page(
              '<div role="banana">odd</div><script>if (localStorage.getItem("token") !== "storage-secret-3") location.href = "/login?next=%2Fstored";</script>'
            )
          );

          return;
        }

        response.end(
          page(
            `<div role="banana">odd</div><script src="http://localhost:${otherPort}/probe.js"></script>`
          )
        );
      });

      await new Promise<void>((resolve) => {
        app.listen(0, "127.0.0.1", resolve);
      });

      const address = app.address();
      const port =
        typeof address === "object" && address !== null ? address.port : 0;
      const base = `http://127.0.0.1:${port}`;
      const cwd = scratch("pomitka-session-");
      const session = JSON.stringify({
        cookies: [
          {
            domain: "127.0.0.1",
            name: "sid",
            path: "/",
            value: "cookie-secret-1",
          },
        ],
        origins: [
          {
            localStorage: [{ name: "token", value: "storage-secret-3" }],
            origin: base,
          },
        ],
      });

      try {
        const checked = await runCli(
          [
            "check",
            "--json",
            "--debug",
            "--storage-state",
            "-",
            `${base}/dash`,
            `${base}/team`,
            `${base}/stored`,
          ],
          cwd,
          {
            env: {
              POMITKA_HEADERS: JSON.stringify({ "x-team": "header-secret-2" }),
            },
            input: session,
          }
        );
        const doc = JSON.parse(checked.stdout) as {
          reports: {
            status: string;
            issues: { rule: string; text: string }[];
          }[];
        };
        const saved = readFileSync(
          path.join(cwd, ".pomitka", "last.json"),
          "utf-8"
        );
        const everything = `${checked.stdout}${checked.stderr}${saved}`;

        expect({
          foreign: seen.foreign,
          hit: seen.hits > 0,
          leaked: [
            "cookie-secret-1",
            "header-secret-2",
            "storage-secret-3",
          ].filter((secret) => everything.includes(secret)),
          roles: doc.reports.map((report) =>
            report.issues.some((issue) => issue.rule === "role")
          ),
          statuses: doc.reports.map((report) => report.status),
          text: doc.reports.flatMap((report) =>
            report.issues.map((issue) => issue.text)
          ),
        }).toStrictEqual({
          foreign: false,
          hit: true,
          leaked: [],
          roles: [true, true, true],
          statuses: ["ok", "ok", "ok"],
          text: ["", "", ""],
        });
      } finally {
        await Promise.all(
          [app, other].map(async (server) => {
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

const stateOf = (value: string): string =>
  JSON.stringify({
    cookies: [{ domain: "127.0.0.1", name: "sid", path: "/", value }],
    origins: [],
  });

describe.concurrent("pomitka cli with a session file", () => {
  it(
    "names the file in next, leaves overlay text out and says when it expired",
    async ({ onTestFinished }) => {
      const base = await serveRoutes((route, cookie) => {
        if (route === "/login") {
          return { body: titled("Sign in", LOGIN_FORM) };
        }

        if (!cookie.includes("sid=good-cookie-1")) {
          return { location: `/login?next=${route}`, status: 302 };
        }

        if (route === "/moved") {
          return { location: "/billing", status: 302 };
        }

        if (route === "/reports") {
          return { location: "/reports/2026", status: 302 };
        }

        if (route === "/team/members") {
          return { location: "/team", status: 302 };
        }

        if (route === "/gate") {
          return {
            body: titled("Gate", `<main><h1>Sign in</h1>${LOGIN_FORM}</main>`),
          };
        }

        return route === "/broken"
          ? {
              body: titled(
                "Broken",
                '<main><p>app</p></main><script>const host = document.createElement("nextjs-portal"); document.body.append(host); host.attachShadow({ mode: "open" }).innerHTML = "<div data-nextjs-dialog>overlay-private-words</div>";</script>'
              ),
            }
          : {
              body: titled(
                "Dashboard",
                '<main><p style="color:#ccc">faint words in a paragraph</p></main>'
              ),
            };
      }, onTestFinished);
      const cwd = scratch("pomitka-state-file-");

      writeFileSync(path.join(cwd, "state.json"), stateOf("good-cookie-1"));

      const signedIn = await runCli(
        [
          "check",
          "--storage-state",
          "state.json",
          `${base}/dash`,
          `${base}/broken`,
        ],
        cwd
      );
      const saved = JSON.parse(readFileSync(lastIn(cwd), "utf-8")) as {
        url: string;
        version: string;
      }[];
      const { version } = JSON.parse(
        readFileSync(
          path.resolve(import.meta.dirname, "../package.json"),
          "utf-8"
        )
      ) as { version: string };

      const places = await runCli(
        [
          "check",
          "--json",
          "--storage-state",
          "state.json",
          `${base}/moved`,
          `${base}/reports`,
          `${base}/team/members`,
          `${base}/gate`,
        ],
        cwd
      );
      const placed = JSON.parse(places.stdout) as {
        reports: {
          url: string;
          landed?: string;
          error?: { reason: string; details?: string[] };
        }[];
      };

      writeFileSync(path.join(cwd, "state.json"), stateOf("old-cookie-2"));

      const expired = await runCli(
        ["check", "--storage-state", "state.json", `${base}/dash`],
        cwd
      );

      expect({
        expired: [
          expired.code,
          expired.stdout.split("\n")[2],
          expired.stderr.split("\n").slice(-3, -1),
        ],
        places: [
          placed.reports.map((report) => [
            report.url.replace(base, ""),
            report.landed?.replace(base, "") ?? "",
            report.error?.reason ?? "",
            report.error?.details?.join(" / ") ?? "",
          ]),
          places.stderr.split("\n").filter((line) => line.startsWith("!")),
        ],
        leaked: `${signedIn.stdout}${signedIn.stderr}`.includes(
          "overlay-private-words"
        ),
        next: signedIn.stderr.split("\n").at(-2),
        versions: saved.map((report) => [
          report.url.replace(base, ""),
          report.version,
        ]),
      }).toStrictEqual({
        expired: [
          2,
          "  the storage state in state.json did not sign it in. it may have expired",
          [
            "! the storage state in state.json did not sign this page in. it may have expired: make a fresh one the way it was made, then check again.",
            `next: npx pomitka check ${base}/dash --storage-state state.json`,
          ],
        ],
        leaked: false,
        places: [
          [
            [
              "/moved",
              "",
              "redirected",
              "/billing is not /moved or a page inside it, so pomitka can't report it as /moved / the storage state in state.json may not have access to /moved / pass a session that has access, or check /billing directly",
            ],
            ["/reports", "/reports/2026", "", ""],
            [
              "/team/members",
              "",
              "redirected",
              "/team is not /team/members or a page inside it, so pomitka can't report it as /team/members / the storage state in state.json may not have access to /team/members / pass a session that has access, or check /team directly",
            ],
            [
              "/gate",
              "",
              "auth_required",
              "pomitka was signed in with the storage state in state.json, and the page still shows a sign-in form",
            ],
          ],
          [`! checked ${base}/reports/2026 (redirected from ${base}/reports)`],
        ],
        next: `next: npx pomitka check ${base}/broken --storage-state state.json`,
        versions: [
          ["/dash", version],
          ["/broken", ""],
        ],
      });
    },
    TIMEOUT_MS
  );
});
