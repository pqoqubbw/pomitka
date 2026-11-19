# pomitka

An accessibility checker that runs inside your web app while you develop it. It audits the live DOM, outlines problems over the page, and keeps checking as you click, type and scroll.

Findings come in two tiers:

- `certain` is a real WCAG failure. pomitka never reports a certain finding it is not sure of.
- `review` means pomitka could not decide and a person should look.

The package has zero runtime dependencies. In production builds every entry is a no-op.

## Install

```sh
npm install -D pomitka
```

Or let the CLI set it up. It detects Next.js, Vite or plain HTML, writes `pomitka.config.json` and the agent skill, installs the package and prints the line to add:

```sh
npx pomitka init
```

## Use it in the app

React and Next.js. Put this in your root layout:

```tsx
import { Pomitka } from "pomitka/react";

<Pomitka />;
```

Any other setup. Call `start()` in the client entry:

```ts
import { start } from "pomitka";

start();
```

A script tag works too: `pomitka/global` is a self-contained build.

`start()` runs only on local pages: `localhost`, `*.localhost`, `*.local`, private IP addresses and `file:`. Pass `{ force: true }` to run it elsewhere. It mounts the overlay, remembers the chosen level in `localStorage`, and exposes the instance as `globalThis.pomitka` for the console.

Options shared by `start()`, `<Pomitka />` and `createPomitka()`:

| option | default | what it does |
| --- | --- | --- |
| `level` | `"aa"` | `"aa"` or `"aaa"` |
| `root` | `document.body` | check only this subtree |
| `ignore` | `[]` | more CSS selectors to skip, on top of `data-pomitka-ignore` |
| `rules` | all rules | the rules to run |

### Ignore part of the page

Add `data-pomitka-ignore` to an element to skip it and everything inside it:

```tsx
<div data-pomitka-ignore>
  <ThirdPartyWidget />
</div>
```

It works everywhere pomitka runs: in the app, in the extension and in the CLI. Findings disappear as soon as the attribute is added and come back when it is removed. Use it for code you can't fix, such as an embedded widget or an ad slot.

## Headless core

`createPomitka()` gives you the engine without any UI. Use it in tests, in your own panel, or to send findings somewhere else:

```ts
import { attachOverlay, createPomitka } from "pomitka";

const pomitka = createPomitka({ level: "aa" });

pomitka.subscribe((event) => {
  if (event.type === "settled") {
    console.log(event.counts.certain, "certain issues");
  }
});

await pomitka.settled();
console.log(pomitka.json());

const detach = attachOverlay(pomitka);
```

The events are `snapshot`, `checking`, `change`, `pass`, `settled`, `level`, `error` and `destroy`. Each carries a `seq`. `settled()` resolves once a check has finished and nothing is waiting to start, so it also resolves on pages that update every 100 ms. Several instances can run on one page, each with its own `root` and `id`.

`pomitka/core` is the same core without the production no-op, for browser extensions and other embedders.

## CLI

The CLI opens each page in headless Chrome, scrolls it, and lists every certain issue. It is built for CI and for coding agents as much as for people.

```sh
npx pomitka check http://localhost:3000 https://example.com/pricing
npx pomitka verify
```

- `check [url...]` checks pages and writes `.pomitka/last.json`. With no arguments it reads `base` and `routes` from `pomitka.config.json`. A path like `/pricing` joins the configured `base`.
- `verify` reruns the last check and lists what is fixed, still there, new or unstable. A finding that went away because its element was hidden (with `aria-hidden`, `display: none`, `opacity: 0` and so on) is not fixed, and both commands keep failing until the hiding is undone.
- `init` sets up the project. It asks before it writes. Without a terminal it needs `--yes`.
- `now` reads the tab you have open (see below). `live` runs its local service in the foreground, `live --stop` ends it.
- `login [url]` opens a Chrome window for a sign-in you do by hand (SSO, 2FA) and keeps the session in your user cache, outside the repo. `logout` deletes it.

Useful flags: `--level aaa`, `--all` to list review findings too, `--storage-state file` to sign in, `--limit n` for lines per URL, `--scheme dark`, `--json` and `--format github` for GitHub Actions annotations. `pomitka <command> --help` shows the rest.

`--json` prints one document with schema `pomitka/1`. Changes to the schema are additive.

| exit code | meaning |
| --- | --- |
| 0 | no certain issues |
| 1 | certain issues, or a finding hidden instead of fixed |
| 2 | wrong arguments, no URLs, a broken config, `init` without `--yes`, or a page that needs a sign-in |
| 3 | a page, the build or the install failed |
| 4 | no usable Chrome |
| 5 | a page did not settle |

One URL failing never stops the others. The CLI uses Chrome or Chromium installed on the machine, or the one in `CHROME_PATH`.

### The page you have open

`pomitka now` reads the findings of the browser tab where `<Pomitka />` or `start()` runs, so an agent can work on exactly the page you are looking at, signed in or not:

```sh
npx pomitka now
npx pomitka now --after 42
```

The first prints the tab's findings and a `rev`. The second waits until the tab has checked again after a code change and prints what was fixed, what is new and what is still there.

`now` starts a small local service on demand. Tabs reach it on `127.0.0.1:7457`, and the CLI reads it through a socket only your user can open. The first time a tab connects it pairs with the service and keeps a key for its origin, so a program that takes the port later gets nothing from the tab. Findings stay in memory and the service stops after 30 minutes without tabs. A tab that has paired before reconnects by itself for two minutes after you leave it, which is when you usually ask the agent. While the service isn't running, Chrome DevTools shows a connection error when a page loads; pass `live={false}` to `<Pomitka />` (or `data-live="off"` on the script tag) to turn the bridge off.

### Pages behind a sign-in

A page that sends the browser to a sign-in fails with `reason: "auth_required"` and exit 2, so a sign-in page is never reported as the page you asked for. To check it signed in, pass a [Playwright storage state](https://playwright.dev/docs/auth):

```sh
npx pomitka check --storage-state playwright/.auth/user.json /dashboard
node login.mjs | npx pomitka check --storage-state - /dashboard
```

Cookies and storage go only to localhost, to full URLs on the command line and to hosts listed in `POMITKA_AUTH_ORIGINS`, and only for their own domain. Chrome keeps them in memory, and pomitka never writes them to disk or prints them. Extra headers come from `POMITKA_HEADERS` (a JSON object), and on `*.vercel.app` `VERCEL_AUTOMATION_BYPASS_SECRET` becomes Vercel's bypass header. Headers are secrets, so they go only to localhost and to hosts listed in `POMITKA_AUTH_ORIGINS`.

In GitHub Actions:

```yaml
- run: node e2e/login.mjs | npx pomitka check --storage-state - ${{ steps.deploy.outputs.url }}/dashboard
  env:
    TEST_EMAIL: ${{ secrets.TEST_EMAIL }}
    TEST_PASSWORD: ${{ secrets.TEST_PASSWORD }}
    VERCEL_AUTOMATION_BYPASS_SECRET: ${{ secrets.VERCEL_AUTOMATION_BYPASS_SECRET }}
    POMITKA_AUTH_ORIGINS: ${{ steps.deploy.outputs.url }}
```

pomitka refuses a session under `pull_request_target`, where code from the pull request could read it.

### With coding agents

`init` adds a short block to `AGENTS.md` (and to `CLAUDE.md` when it doesn't import `AGENTS.md`) and writes the skill to `.claude/skills/pomitka/` and `.agents/skills/pomitka/`, which covers Claude Code, Cursor, Codex, Gemini CLI, Copilot and Windsurf. The skill teaches an agent the loop: run `check`, fix the source, run `verify`, repeat. It also rules out the tricks that only hide a problem. The CLI detects common agents from their environment variables and switches to plain, non-interactive output. With `init --hook` it also adds a stop hook for Claude Code and Cursor: when the agent is about to finish while the last check still has certain issues, the hook asks it once to fix them. The hook sends counts only, never text from the page.

## Rules

53 rules across WCAG 2.2 A, AA and AAA. AAA rules run only at `level: "aaa"`, and at AAA the contrast rule asks for 7:1 instead of 4.5:1.

| family | rules |
| --- | --- |
| contrast | `contrast`, `placeholder-contrast`, `field-boundary`, `link-in-text` |
| names | `name`, `image-alt`, `label-in-name`, `same-frame-names` |
| forms | `autocomplete`, `paste-blocked`, `input-navigates`, `placeholder-label`, `invalid-without-message` |
| focus | `focus-visible`, `focus-appearance`, `focus-obscured`, `focus-escape`, `focus-lost`, `focus-navigation`, `iframe-tabindex`, `character-shortcuts`, `unreachable-scroller`, `positive-tabindex` |
| aria | `role`, `aria-attr`, `aria-value`, `aria-required`, `aria-prohibited`, `aria-parent`, `aria-children`, `body-hidden`, `hidden-focus` |
| structure | `nested`, `list`, `dl`, `td-headers`, `headers-without-data`, `skip-link-target`, `dup-id` |
| page | `lang`, `lang-valid`, `title`, `zoom`, `reflow`, `justified-text`, `orientation-lock`, `meta-refresh` |
| text, targets, motion, media | `spacing`, `target`, `marquee`, `reduced-motion`, `video-captions`, `autoplay-audio` |

The focus rules watch real keyboard use. They never send synthetic input to your page.

Inside shadow roots most certain findings become review findings, because styles and references there are harder to prove.

## Performance

The engine checks only what changed, in 5 ms slices that leave room for every frame. Elements near the viewport go first. The overlay draws on canvas layers that scroll natively, so it costs nothing while you scroll.

Measured in Chromium on a laptop:

| page                 | full check  |
| -------------------- | ----------- |
| 100k plain nodes     | 0.8 s       |
| 100k unnamed buttons | 1.0 s       |
| table with 50k rows  | 2.3 s       |
| 1M nodes             | about 5.5 s |

No task pomitka runs takes longer than 50 ms. With 100k findings on the page, a scroll frame takes 16.7 ms and a one-element change takes 4 ms to recheck.

## Browser extension

`apps/extension` is a Chrome extension for pages you don't control. Build it with `pnpm build` and load `apps/extension/dist` from `chrome://extensions`. Click the toolbar icon (or press Alt+Shift+P) to check the current tab, every frame included. Click again to stop. It is not on the Chrome Web Store.

## Development

```sh
pnpm install
pnpm dev      # playground with planted problems on http://localhost:4510
pnpm test     # node, then Chromium, Firefox and WebKit
pnpm check    # lint and format
pnpm type     # type-check every workspace
pnpm build    # package and extension
pnpm visual   # overlay screenshots against the goldens
```

Node 22 or newer. To add a rule, create `packages/pomitka/src/rules/<id>.ts`, add it to `RULES` in `src/rules/index.ts`, and write a browser test with failing cases plus the look-alike markup that must pass.

## License

MIT
