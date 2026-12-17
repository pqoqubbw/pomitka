import { describe, expect, it } from "vitest";

import { GATES, LOGIN_FORM, serveRoutes, titled } from "./cli-auth-kit";
import { runCli, TIMEOUT_MS } from "./cli-kit";
import { scratch } from "./scratch";

describe.concurrent("pomitka cli on the wrong page", () => {
  it(
    "fails redirects and sign-in forms in place and keeps same-page redirects",
    async ({ onTestFinished }) => {
      const port = { value: "" };
      const base = await serveRoutes(
        (route) =>
          route === "/sub"
            ? { location: `http://api.localhost:${port.value}/`, status: 302 }
            : (GATES[route] ?? { status: 404 }),
        onTestFinished
      );
      const login = await serveRoutes(
        (route) =>
          route === "/"
            ? { body: titled("Acme", LOGIN_FORM) }
            : { status: 404 },
        onTestFinished
      );
      const cwd = scratch("pomitka-gates-");

      port.value = new URL(base).port;
      const checked = await runCli(
        [
          "check",
          "--json",
          ...[
            "/admin",
            "/billing",
            "/team",
            "/projects",
            "/blog",
            "/security",
            "/docs",
            "/magic",
            "/start",
            "/hash",
            "/get-started",
            "/checkout",
            "/overlay",
            "/newsletter",
            "/inbox",
            "/x/y",
            "/staff",
            "/settings",
            "/post",
            "/docs/auth",
            "/my",
            "/it/tickets",
            "/about.html",
            "/sub",
            "/calendar",
            "/notes",
            "/release",
            "/demo",
            "/join",
            "/app#/billing",
            "/acme",
            "/quote",
            "/plan",
            "/locked",
            "/hero",
            "/authdocs",
            "/short",
            "/site",
          ].map((route) => `${base}${route}`),
          `${login}/`,
        ],
        cwd
      );
      const doc = JSON.parse(checked.stdout) as {
        reports: {
          url: string;
          status: string;
          landed?: string;
          signIn?: string;
          error?: {
            reason: string;
            landed?: string;
            auth?: { signals: string[]; form?: string };
          };
        }[];
      };

      expect({
        code: checked.code,
        nearby: doc.reports
          .filter((report) => report.signIn !== undefined)
          .map((report) => [report.url.replace(base, ""), report.signIn]),
        reports: doc.reports.map((report) => [
          report.url.replace(base, "").replace(login, "login"),
          report.status,
          report.error?.reason ?? "",
          report.error?.auth?.signals ?? [],
          report.error?.auth?.form ?? "",
          (report.error?.landed ?? report.landed ?? "").replace(base, ""),
        ]),
      }).toStrictEqual({
        code: 2,
        nearby: [
          ["/post", "present"],
          ["/notes", "possible"],
          ["/release", "possible"],
          ["/demo", "possible"],
          ["/plan", "possible"],
          ["/locked", "possible"],
          ["/hero", "possible"],
          ["/authdocs", "possible"],
          ["/short", "possible"],
          ["/site", "possible"],
        ],
        reports: [
          ["/admin", "failed", "redirected", [], "", "/"],
          [
            "/billing",
            "failed",
            "auth_required",
            ["login_form"],
            "password",
            "",
          ],
          ["/team", "failed", "auth_required", ["login_form"], "password", ""],
          [
            "/projects",
            "failed",
            "auth_required",
            ["login_path", "return_param"],
            "providers",
            "",
          ],
          ["/blog", "ok", "", [], "", ""],
          ["/security", "ok", "", [], "", ""],
          ["/docs", "ok", "", [], "", "/en/docs"],
          [
            "/magic",
            "failed",
            "auth_required",
            ["login_form"],
            "identifier",
            "",
          ],
          ["/start", "ok", "", [], "", "/start/welcome"],
          ["/hash", "ok", "", [], "", "/hash#/"],
          ["/get-started", "ok", "", [], "", ""],
          ["/checkout", "ok", "", [], "", ""],
          ["/overlay", "ok", "", [], "", ""],
          ["/newsletter", "ok", "", [], "", ""],
          ["/inbox", "ok", "", [], "", ""],
          ["/x/y", "failed", "redirected", [], "", "/x"],
          ["/staff", "failed", "redirected", [], "", "/pricing"],
          ["/settings", "ok", "", [], "", "/settings/profile"],
          ["/post", "ok", "", [], "", ""],
          ["/docs/auth", "ok", "", [], "", ""],
          ["/my", "failed", "redirected", [], "", "/"],
          ["/it/tickets", "failed", "redirected", [], "", "/tickets"],
          ["/about.html", "ok", "", [], "", "/about"],
          [
            "/sub",
            "failed",
            "redirected",
            [],
            "",
            `http://api.localhost:${port.value}/`,
          ],
          ["/calendar", "ok", "", [], "", ""],
          ["/notes", "ok", "", [], "", ""],
          ["/release", "ok", "", [], "", ""],
          ["/demo", "ok", "", [], "", ""],
          ["/join", "failed", "auth_required", ["login_form"], "password", ""],
          ["/app#/billing", "failed", "auth_required", ["login_path"], "", ""],
          ["/acme", "failed", "auth_required", ["login_form"], "password", ""],
          ["/quote", "failed", "auth_required", ["login_form"], "password", ""],
          ["/plan", "ok", "", [], "", ""],
          ["/locked", "ok", "", [], "", ""],
          ["/hero", "ok", "", [], "", ""],
          ["/authdocs", "ok", "", [], "", ""],
          ["/short", "ok", "", [], "", ""],
          ["/site", "ok", "", [], "", ""],
          ["login/", "failed", "auth_required", ["login_form"], "password", ""],
        ],
      });
    },
    TIMEOUT_MS
  );

  it(
    "refuses to verify a url that opens another page than before",
    async ({ onTestFinished }) => {
      const where = { version: "v1" };
      const base = await serveRoutes((route) => {
        if (route === "/guide") {
          return { location: `/guide/${where.version}`, status: 302 };
        }

        return {
          body: titled(
            "Guide",
            `<main><h1>Guide</h1><p style="color:${where.version === "v1" ? "#ccc" : "#111"}">words in a paragraph</p></main>`
          ),
        };
      }, onTestFinished);
      const cwd = scratch("pomitka-moved-");
      const first = await runCli(["check", `${base}/guide`], cwd);

      where.version = "v2";

      const verified = await runCli(["verify", "--json"], cwd);
      const doc = JSON.parse(verified.stdout) as {
        fixed: unknown[];
        failed: { error: { reason: string } }[];
      };

      expect({
        failed: doc.failed.map((entry) => entry.error.reason),
        first: [
          first.code,
          first.stdout
            .split("\n")
            .find((line) => line.includes("redirected to")),
        ],
        fixed: doc.fixed.length,
        verified: verified.code,
      }).toStrictEqual({
        failed: ["redirected"],
        first: [1, `  redirected to ${base}/guide/v1, findings are from there`],
        fixed: 0,
        verified: 2,
      });
    },
    TIMEOUT_MS
  );
});
