import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { closeServer, lastIn, page, runCli, TIMEOUT_MS } from "./cli-kit";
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

type Reply = { status?: number; location?: string; body?: string };

const serveRoutes = async (
  reply: (route: string, cookie: string) => Reply,
  onTestFinished: (fn: () => Promise<void>) => void
): Promise<string> => {
  const server = createServer((request, response) => {
    const entry = reply(
      (request.url ?? "").split("?")[0] ?? "",
      request.headers.cookie ?? ""
    );

    response.statusCode = entry.status ?? 200;

    if (entry.location !== undefined) {
      response.setHeader("location", entry.location);
    }

    response.setHeader("content-type", "text/html");
    response.end(entry.body ?? "");
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  onTestFinished(async () => {
    await closeServer(server);
  });

  const address = server.address();

  return `http://127.0.0.1:${typeof address === "object" && address !== null ? address.port : 0}`;
};

const titled = (title: string, body: string, lang = "en"): string =>
  `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${title}</title></head><body>${body}</body></html>`;

const ARTICLE = Array.from(
  { length: 12 },
  (_, index) =>
    `<p>Paragraph ${index} explains how the team ships changes to the store, reviews each release and keeps the archive tidy for readers.</p>`
).join("");

const LOGIN_FORM =
  '<form method="post"><label>Email <input type="email" name="email"></label><label>Password <input type="password" name="password"></label><button>Sign in</button></form>';

const GATES: Record<string, Reply> = {
  "/": {
    body: titled(
      "Acme",
      '<main><h1>Acme</h1><p style="color:#ccc">faint home words</p></main>'
    ),
  },
  "/admin": { location: "/", status: 302 },
  "/api/auth/signin": {
    body: titled(
      "Sign In",
      '<main><form action="/api/auth/signin/github" method="post"><button>Sign in with GitHub</button></form><form action="/api/auth/signin/google" method="post"><button>Continue with Google</button></form></main>'
    ),
  },
  "/billing": {
    body: titled("Billing", `<main><h1>Sign in</h1>${LOGIN_FORM}</main>`),
  },
  "/blog": {
    body: titled(
      "Blog",
      `<header><nav><a href="/">Home</a></nav><form><input type="email" aria-label="Email"><input type="password" aria-label="Password"><button>Log in</button></form></header><main><h1>Release notes</h1>${ARTICLE}</main>`
    ),
  },
  "/checkout": {
    body: titled(
      "Checkout",
      '<main><h1>Checkout</h1><p>Have an account? <a href="/login">Log in</a></p><form><label>Name <input name="name"></label><label>Address <input name="address"></label><label>Email <input type="email" name="email"></label><label>Password (optional) <input type="password" name="password"></label><button>Place order</button></form></main>'
    ),
  },
  "/docs": { location: "/en/docs", status: 302 },
  "/get-started": {
    body: titled(
      "Get started",
      '<main><h1>Create your account</h1><form><label>Email <input type="email" name="email"></label><label>Password <input type="password" name="password"></label><button>Create account</button></form><p>Already have an account? <a href="/login">Sign in</a></p></main>'
    ),
  },
  "/hash": {
    body: titled(
      "Hash app",
      '<main><h1>Hash app</h1></main><script>if (!location.hash) location.replace("#/");</script>'
    ),
  },
  "/inbox": {
    body: titled(
      "Входящие",
      '<main><h1>Входящие</h1><form><label>Пароль архива <input type="password"></label><button>Открыть</button></form></main>',
      "ru"
    ),
  },
  "/magic": {
    body: titled(
      "Acme",
      '<main><h1>Sign in to Acme</h1><form><label>Email <input type="email" name="email"></label><button>Continue with email</button></form></main>'
    ),
  },
  "/newsletter": {
    body: titled(
      "Newsletter",
      '<main><h1>Our newsletter</h1><form><input type="email" aria-label="Email"><button>Subscribe</button></form></main>'
    ),
  },
  "/en/docs": {
    body: titled("Docs", "<main><h1>Docs</h1><p>Read the guide.</p></main>"),
  },
  "/overlay": {
    body: titled(
      "Projects",
      `<main><h1>Your projects</h1><p>Nothing here yet.</p></main><div style="opacity:0;position:fixed;inset:0">${LOGIN_FORM}</div>`
    ),
  },
  "/projects": {
    location: "/api/auth/signin?callbackUrl=%2Fprojects",
    status: 307,
  },
  "/start": { location: "/start/welcome", status: 302 },
  "/x/y": { location: "/x", status: 302 },
  "/x": { body: titled("X", "<main><h1>X</h1></main>") },
  "/staff": { location: "/pricing", status: 302 },
  "/pricing": { body: titled("Pricing", "<main><h1>Pricing</h1></main>") },
  "/settings": { location: "/settings/profile", status: 302 },
  "/settings/profile": {
    body: titled("Profile", "<main><h1>Profile</h1></main>"),
  },
  "/post": {
    body: titled(
      "Shipping notes",
      `<main><article><h1>Shipping notes</h1><p>We shipped the new editor today.</p></article><section><h2>Comments</h2>${LOGIN_FORM.replace("Sign in", "Log in to comment")}</section></main>`
    ),
  },
  "/docs/auth": {
    body: titled(
      "Sign in with a password",
      `<main><h1>Authentication</h1><p>Users sign in with an email address and a password. The form below shows the default layout, with labels above each field and the submit button at the end. Replace the endpoint in the action attribute with your own route, and keep the autocomplete values so password managers can fill the fields.</p>${LOGIN_FORM}</main>`
    ),
  },
  "/start/welcome": {
    body: titled("Welcome", "<main><h1>Welcome</h1><p>Pick a plan.</p></main>"),
  },
  "/security": {
    body: titled(
      "Sign-in and security",
      '<main><h1>Sign-in and security</h1><form><label>Current password <input type="password" autocomplete="current-password"></label><label>New password <input type="password" autocomplete="new-password"></label><button>Update password</button></form></main>'
    ),
  },
  "/my": { location: "/", status: 302 },
  "/it/tickets": { location: "/tickets", status: 302 },
  "/tickets": { body: titled("Tickets", "<main><h1>Tickets</h1></main>") },
  "/about.html": { location: "/about", status: 301 },
  "/about": { body: titled("About", "<main><h1>About</h1></main>") },
  "/calendar": {
    body: titled(
      "Calendar",
      "<main><h1>Calendar</h1><div><button>Sign in with Google</button></div></main>"
    ),
  },
  "/notes": {
    body: titled(
      "Notes",
      `<main><p>Welcome to notes.</p></main><dialog open><h2>Sign in</h2>${LOGIN_FORM}</dialog>`
    ),
  },
  "/acme": {
    body: titled(
      "Login",
      `<main style="display:grid;grid-template-columns:1fr 1fr"><div><h1>Acme Inc</h1><blockquote><p>"This library has saved me countless hours of work and helped me deliver stunning designs to my clients faster than ever before."</p><footer>Sofia Davis</footer></blockquote></div><div><form><h2>Login to your account</h2><p>Enter your email below to login to your account</p><label>Email <input type="email"></label><label>Password <input type="password"></label><button>Login</button> <button type="button">Login with GitHub</button><p>Don't have an account? <a href="/signup">Sign up</a></p></form></div></main>`
    ),
  },
  "/quote": {
    body: titled(
      "Welcome",
      `<main style="display:flex"><div><figure><blockquote>Our team moved every release review into one place, and the weekly report now takes minutes instead of a whole afternoon of copying numbers around.</blockquote><figcaption>Ann Lee, Northwind</figcaption></figure></div><div><h2>Welcome back</h2>${LOGIN_FORM}</div></main>`
    ),
  },
  "/hero": {
    body: titled(
      "Acme",
      `<main><div><h1>Ship faster</h1></div><div><h2>Sign in</h2>${LOGIN_FORM}</div></main>`
    ),
  },
  "/authdocs": {
    body: titled(
      "Docs",
      `<main><div><h1>Authentication</h1></div><p>Use the form below.</p>${LOGIN_FORM}</main>`
    ),
  },
  "/short": {
    body: titled(
      "Notes",
      `<main><div><h1>Short note</h1></div><p>We moved the office.</p>${LOGIN_FORM.replace("Sign in", "Log in to comment")}</main>`
    ),
  },
  "/site": {
    body: titled("Docs", `<main><h1>Docs</h1>${LOGIN_FORM}</main>`).replace(
      "<title>",
      '<meta property="og:site_name" content="Acme Docs Hub"><title>'
    ),
  },
  "/plan": {
    body: titled(
      "Billing",
      `<nav><a href="/">Home</a><a href="/plan">Billing</a></nav><main><h1>Billing</h1><div><h2>Sign in to continue</h2>${LOGIN_FORM}</div></main>`
    ),
  },
  "/locked": {
    body: titled(
      "Reports",
      `<main><h1>Reports</h1>${ARTICLE}</main><dialog open><h2>Sign in</h2>${LOGIN_FORM}</dialog>`
    ),
  },
  "/release": {
    body: titled(
      "Release",
      `<div><h1>Version 2.1</h1><p>Faster builds and a new editor.</p><div><h2>Comments</h2><p>Log in to leave a comment.</p>${LOGIN_FORM.replace("Sign in", "Log in")}</div></div>`
    ),
  },
  "/demo": {
    body: titled(
      "Components",
      `<main><h2>LoginForm</h2><p>A form with email and password fields.</p>${LOGIN_FORM}</main>`
    ),
  },
  "/join": {
    body: titled("Acme", `<main><h1>Sign in</h1>${LOGIN_FORM}</main>`),
  },
  "/app": {
    body: titled(
      "App",
      '<main id="app"></main><script>if (location.hash === "#/billing") location.replace("#/login");</script>'
    ),
  },
  "/team": {
    body: titled(
      "Team",
      `<main id="app">loading</main><script>setTimeout(() => { document.getElementById("app").innerHTML = '<h1>Welcome back</h1>${LOGIN_FORM.replaceAll("'", "\\'")}'; }, 500);</script>`
    ),
  },
};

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
