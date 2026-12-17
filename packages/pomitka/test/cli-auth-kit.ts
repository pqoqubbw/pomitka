import { createServer } from "node:http";

import { closeServer } from "./cli-kit";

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

export { GATES, LOGIN_FORM, serveRoutes, titled };
