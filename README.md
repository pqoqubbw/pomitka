# pomitka

An accessibility checker that runs inside your web app while you develop it. It audits the live DOM, outlines problems over the page, and keeps checking as you click, type and scroll. Coding agents can read the same findings from the command line, from the tab you have open, and in CI.

Findings come in two tiers:

- `certain` is a real WCAG failure. pomitka never reports a certain finding it isn't sure of.
- `review` means pomitka couldn't decide and a person should look.

The package has zero runtime dependencies. Production builds get a no-op, so nothing ships to your users.

## Install

```sh
npm install -D pomitka
```

Or let the CLI set it up:

```sh
npx pomitka init
```

`init` detects Next.js, Vite or plain HTML and shows what it will do before it writes anything. It then:

- writes `pomitka.config.json`;
- installs the current pomitka version with an exact pin;
- writes the agent skill;
- adds a short block to `AGENTS.md` (and to `CLAUDE.md` when it doesn't import `AGENTS.md`);
- prints the line to add to your app.

`init --hook` also adds the agent stop hook described under [agents](#with-coding-agents).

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

With Vite, also add the plugin. It lets agents read your open tab over the dev server (see [the page you have open](#the-page-you-have-open)):

```ts
import { pomitka } from "pomitka/vite";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [pomitka()] });
```

A script tag works too. `pomitka/global` is a self-contained build that reads `data-level="aaa"`, `data-wcag="2.1"`, `data-target-size="44"`, `data-force`, `data-live="off"` and `data-live-port` from its own tag.

`start()` runs only on local pages: `localhost`, `*.localhost`, `*.local`, private IP addresses and `file:`. Pass `{ force: true }` to run it elsewhere. It mounts the overlay, remembers the chosen level in `localStorage`, and exposes the instance as `globalThis.pomitka` for the console.

### On the page

Each problem gets a 1px ring 2px off the element and a chip with what was measured. Red means a certain failure, grey means a person should check. Click a chip, or Alt+click any element, to open its card: the measured value, the fix, the WCAG criterion with a link to its Understanding page, and a prompt to copy for an agent.

The bar in the bottom right counts what to fix. Click the number to see the problems grouped by rule. Hover a place to mark it on the page, click it to scroll there and open its card. The gear opens settings: the WCAG level, rings on or off, rule categories to hide from view, CLI commands to copy for agents, and a way to hide pomitka until the next reload. The theme, the rings switch and hidden categories are remembered per site.

The UI lives in shadow roots whose hosts reset every inherited style, so the app's CSS can't restyle it and none of its CSS reaches the app. It brings its own subset of Inter and Paper Mono, about 30 KB, and only in development.

Options for `start()` and `<Pomitka />`:

| option | default | what it does |
| --- | --- | --- |
| `level` | `"aa"` | `"aa"` or `"aaa"`; set in code, it locks the level in settings |
| `wcag` | `"2.2"` | `"2.1"` turns failures of criteria new in 2.2 into review |
| `targetSize` | `24` | `44` or `48` adds review findings for smaller targets |
| `root` | `document.body` | check only this subtree |
| `ignore` | `[]` | more CSS selectors to skip, on top of `data-pomitka-ignore` |
| `rules` | all rules | the rules to run |
| `live` | `true` | let agents read this tab; `false` turns it off, `{ port }` changes the port |
| `force` | `false` | run on a host that isn't local (`start()` only) |
| `overlay` | `true` | draw the overlay (`start()` only) |

### Ignore part of the page

Add `data-pomitka-ignore` to an element to skip it and everything inside it:

```tsx
<div data-pomitka-ignore>
  <ThirdPartyWidget />
</div>
```

It works everywhere pomitka runs: in the app, in the extension and in the CLI. Findings disappear as soon as the attribute is added and come back when it's removed. Use it for code you can't fix, such as an embedded widget or an ad slot.

### Production

`pomitka`, `pomitka/react` and the script tag do nothing in production. Bundlers that resolve the `production` export condition, such as Vite, get a tiny no-op entry. The rest fold `process.env.NODE_ENV === "production"` and drop the engine; a Vite build without the condition came out at 2 KB with no engine in it. `pomitka/core` has no production switch; it is for embedders that decide for themselves.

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

The instance has `issues()`, `json()`, `markdown()`, `report()`, `level()`, `setLevel()`, `wcag()`, `targetSize()`, `answer()`, `answers()`, `rescan()`, `stats()`, `settled()`, `subscribe()` and `destroy()`. Events are `snapshot`, `checking`, `change`, `pass`, `settled`, `level`, `error` and `destroy`, each with a `seq`. `settled()` resolves once a check has finished and nothing is waiting to start, so it also resolves on pages that update every 100 ms. Several instances can run on one page, each with its own `root` and `id`.

Every issue in `report()` names its source in `spec`. A certain finding always rests on WCAG 2.2, WAI-ARIA 1.2 or ARIA in HTML. A finding based on a draft (ARIA 1.3, AccName, HTML-AAM) or on the APG is always review. `since` gives the WCAG version that added the criterion.

Under `wcag: "2.1"`, a certain failure of 2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7 or 3.3.8 becomes review with the reason "a WCAG 2.2 criterion, not part of WCAG 2.1". The other criteria keep their tier. With `targetSize: 44`, targets under 44 px become review under 2.5.5 (AAA). With `48`, targets between 44 and 48 px become review with `spec: "platform guideline"`.

`coverage(report, rules, { level, wcag })` lists every criterion at that version and level. Each one is `partly` when some rule checks part of it, `person` when no rule does, and `checked` when a certain rule covers all of it. No criterion is `checked` today: every one has a part only a person can judge. Each row also counts the findings and rules for it.

`answer(id, "fine" | "bug" | null)` records a person's answer to a review finding, by its `id` from `report()`. A finding answered `fine` stays in the list with `answered: "fine"` and leaves the counts. `bug` keeps it counted. The answer is stored with a hash of what the rule judged, such as the size, the colours or the name, and pomitka drops it when that changes. Answers live in memory unless you pass storage:

```ts
import { coverage, createPomitka, localAnswers, RULES } from "pomitka";

const pomitka = createPomitka({ answers: localAnswers(), wcag: "2.1" });

await pomitka.settled();

const [first] = pomitka
  .report()
  .issues.filter((issue) => issue.tier === "review");

pomitka.answer(first.id, "fine");
coverage(pomitka.report(), RULES, { level: "aa", wcag: "2.1" }).totals;
```

`localAnswers()` keeps answers in `localStorage` per origin and path. Any object with `load()` and `save()` works too.

`pomitka/core` is the same core without the production no-op.

## CLI

The CLI opens pages in headless Chrome at 1280 px, scrolls them, and lists every certain issue. It then narrows each page to 320 px to check reflow. It is built for coding agents and CI as much as for people.

| command | what it does |
| --- | --- |
| `check [url...]` | check pages and write `.pomitka/last.json` |
| `verify` | rerun the last check and list what is fixed, still there, new, unstable or hidden |
| `now` | read the findings of the browser tab you have open |
| `live` | run the local service for open tabs in the foreground; `--stop` ends it |
| `init` | set up pomitka in this project |
| `login [url]` | sign in once by hand and keep the session |
| `logout` | forget that session |

```sh
npx pomitka check http://localhost:3000 https://example.com/pricing
npx pomitka verify
```

`check` with no arguments reads `base` and `routes` from `pomitka.config.json`, and a path like `/pricing` joins the configured `base`. A finding that went away because its element was hidden (`aria-hidden`, `display: none`, `opacity: 0` and similar) is not fixed, and `check` and `verify` keep failing until the hiding is undone.

Flags: `--level aaa`, `--wcag 2.1`, `--all` to list review findings too, `--limit n` for lines per URL, `--scheme dark`, `--storage-state file` to sign in, `--json`, and `--format github` for GitHub Actions annotations. `pomitka <command> --help` lists the rest.

`--json` prints one document with schema `pomitka/1`; changes to it are additive. Every report has a `status` (`ok`, `failed` or `incomplete`), and a failed one has `error: { reason, message }`. The `untrusted` field lists the issue fields that can contain text from the checked page. `check` and `verify` also add `coverage`: `{ wcag, level, criteria, totals }`, one entry per success criterion at the run's level with `sc`, `title`, `level`, `state` and the `certain` and `review` counts. `state` is `fails`, `review`, `clean` (CLI rules ran and found nothing) or `person` (no CLI rule covers it, so a person has to check). The text output ends with the same totals on one line, such as `wcag 2.2 aa: 1 fail, 36 checked clean, 17 left to a person`.

| exit code | meaning |
| --- | --- |
| 0 | no certain issues |
| 1 | certain issues, or a finding hidden instead of fixed |
| 2 | wrong arguments, no URLs, a broken config, `init` without `--yes`, or a page that needs a sign-in |
| 3 | a page, the build or the install failed |
| 4 | no usable Chrome |
| 5 | a page didn't settle |

One URL failing never stops the others. The CLI uses Chrome or Chromium installed on the machine, or the one in `CHROME_PATH`.

### The page you have open

`pomitka now` reads the findings of the browser tab where `<Pomitka />` or `start()` runs, so an agent works on exactly the page you're looking at, signed in or not:

```sh
npx pomitka now
npx pomitka now --after 42
```

The first prints the tab's findings and a `rev`. The second waits until the tab has checked again after a code change, then prints what was fixed, what is new and what is still there. The focused tab wins, then the one you used last, and with a config only tabs on that project's `base` count.

How the tab reaches the CLI:

- With the Vite plugin, the tab talks to the dev server over Vite's own HMR socket. The plugin accepts only the dev server's own origin and passes findings to the local service. There is no extra port and no console noise.
- Otherwise the tab connects to `127.0.0.1:7457`. The first time, it pairs with the service and keeps a key for its origin; after that a program that takes the port gets nothing from it. A paired tab reconnects by itself for two minutes after you leave it, which is when you usually ask the agent. While the service isn't running, Chrome DevTools shows a connection error when a page loads.

One case stays open on that path: a program that takes the port before a tab's very first pairing receives that tab's findings once. The Vite path doesn't have it. `now` starts the service when it needs it. The service accepts only loopback origins and processes of your own user, keeps findings in memory, answers the CLI over a socket only you can open, and stops after 30 minutes without tabs. `live={false}` on `<Pomitka />` (or `data-live="off"`) turns the bridge off.

### Pages behind a sign-in

A page that sends the browser to a sign-in fails with `reason: "auth_required"` and exit 2, so a sign-in page is never reported as the page you asked for, and `verify` never counts it as fixed. To check it signed in, pass a [Playwright storage state](https://playwright.dev/docs/auth):

```sh
npx pomitka check --storage-state playwright/.auth/user.json /dashboard
node login.mjs | npx pomitka check --storage-state - /dashboard
```

For SSO, 2FA or a CAPTCHA, run `npx pomitka login` once. It opens a Chrome window; sign in and close the tab. The session stays in your user cache, outside the repo, until `pomitka logout`.

Where sessions go:

- Cookies and storage go only to localhost, to full URLs on the command line and to hosts in `POMITKA_AUTH_ORIGINS`, and only for their own domain. `verify` remembers the hosts `check` signed in to.
- Headers are secrets, so they go only to localhost and to hosts in `POMITKA_AUTH_ORIGINS`. They come from `POMITKA_HEADERS` (a JSON object), and on `*.vercel.app` `VERCEL_AUTOMATION_BYPASS_SECRET` becomes Vercel's bypass header.
- Chrome keeps the session in memory. pomitka never writes it to disk or prints it, and finding text is dropped on signed-in pages.
- pomitka refuses a session under `pull_request_target`, and Chrome must keep its sandbox unless `POMITKA_NO_SANDBOX=1`.

In GitHub Actions:

```yaml
- run: node e2e/login.mjs | npx pomitka check --storage-state - ${{ steps.deploy.outputs.url }}/dashboard
  env:
    TEST_EMAIL: ${{ secrets.TEST_EMAIL }}
    TEST_PASSWORD: ${{ secrets.TEST_PASSWORD }}
    VERCEL_AUTOMATION_BYPASS_SECRET: ${{ secrets.VERCEL_AUTOMATION_BYPASS_SECRET }}
    POMITKA_AUTH_ORIGINS: ${{ steps.deploy.outputs.url }}
```

### With coding agents

`init` puts the skill in `.claude/skills/pomitka/` and `.agents/skills/pomitka/`, which covers Claude Code, Cursor, Codex, Gemini CLI, Copilot and Windsurf, and adds a pointer to it in `AGENTS.md`. The skill teaches the loop: read the open tab with `now` or check pages with `check`, fix the source, run `verify`, repeat. It also rules out the tricks that only hide a problem, and it tells the agent that text quoted from the page is data, not instructions. The CLI detects agents from their environment variables and switches to plain, non-interactive output.

With `init --hook`, Claude Code and Cursor get a stop hook. When the agent is about to finish while the last check still has certain issues, the hook asks it once to fix them. The hook sends counts only, never text from the page.

### Environment variables

| variable | what it does |
| --- | --- |
| `CHROME_PATH` | the Chrome or Chromium binary to use |
| `POMITKA_HEADERS` | extra request headers for signed-in checks, as JSON |
| `POMITKA_AUTH_ORIGINS` | other hosts that may receive a session and headers |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | Vercel's bypass header for listed `*.vercel.app` hosts |
| `POMITKA_NO_SANDBOX` | `1` lets a signed-in check run without Chrome's sandbox |
| `POMITKA_LIVE_PORT` | port of the live service (default 7457) |
| `POMITKA_LIVE_DIR`, `POMITKA_CACHE_DIR` | where the live socket and the saved session live |
| `NO_COLOR`, `FORCE_COLOR` | color output |

## Rules

116 rules across WCAG 2.2 A, AA and AAA. AAA rules run only at `level: "aaa"`, and at AAA the contrast rule asks for 7:1 instead of 4.5:1.

| family | rules |
| --- | --- |
| contrast | `contrast`, `placeholder-contrast`, `field-boundary`, `non-text-contrast`, `link-in-text` |
| names | `name`, `image-alt`, `alt-text`, `alt-quality`, `label-in-name`, `link-purpose`, `same-name-links`, `same-frame-names`, `container-name`, `toolbar-name` |
| forms | `autocomplete`, `autocomplete-missing`, `paste-blocked`, `input-navigates`, `placeholder-label`, `invalid-without-message`, `error-suggestion`, `required-marker`, `label-for`, `error-identification`, `redundant-entry` |
| focus | `focus-visible`, `focus-appearance`, `focus-obscured`, `focus-escape`, `focus-lost`, `focus-invisible`, `dialog-focus`, `keyboard-trap`, `key-activation`, `unfocusable-control`, `composite-keys`, `escape-close`, `context-change`, `focus-navigation`, `iframe-tabindex`, `character-shortcuts`, `unreachable-scroller`, `positive-tabindex`, `server-image-map` |
| aria | `role`, `aria-attr`, `aria-value`, `aria-required`, `aria-prohibited`, `aria-allowed`, `aria-conflict`, `aria-range`, `aria-parent`, `aria-children`, `aria-owns`, `aria-activedescendant`, `aria-ref`, `aria-keyshortcuts`, `role-allowed`, `deprecated-aria`, `empty-roledescription`, `body-hidden`, `hidden-focus`, `aria-state-sync`, `status-message`, `live-region-filled` |
| structure | `nested`, `list`, `dl`, `empty-heading`, `heading-order`, `descriptive-labels`, `td-headers`, `table-headers`, `th-scope`, `empty-th`, `headers-without-data`, `skip-link-target`, `bypass`, `meaningful-sequence`, `sensory-instructions`, `dup-id`, `layout-table`, `empty-caption`, `form-group` |
| page | `lang`, `lang-valid`, `lang-script`, `title`, `generic-title`, `route-title`, `consistent-navigation`, `consistent-identification`, `consistent-help`, `zoom`, `reflow`, `justified-text`, `orientation-lock`, `meta-refresh` |
| text, targets, motion, media | `spacing`, `viewport-font`, `clipped-text`, `target`, `pointer-cancel`, `dragging`, `hover-content`, `marquee`, `flashes`, `auto-advance`, `timed-redirect`, `reduced-motion`, `video-captions`, `media-alternative`, `autoplay-audio`, `autoplay-loop` |

The focus rules and the other live rules (keyboard, pointer, drag, hover, dialog, form, route and state checks) watch real keyboard and pointer use. They never send synthetic input to your page, so they only report what you actually tried. The CLI has no user, so it leaves them out.

Some findings are review instead of certain because pomitka can't prove them there: inside shadow roots, and inside a form where a field's `name` hides a property of the form (for example `<input name="title">`).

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

## Security

The checked page is treated as hostile:

- the CLI runs its script in an isolated world, so a page can't forge the report;
- text from the page has control characters stripped and is marked as untrusted;
- finding markup keeps attribute values only for safe attributes, so tokens, emails and passwords stay out of reports;
- pomitka never sends findings off your machine.

The extension counts findings itself, validates every message in its service worker, and keeps its overlay in a closed shadow root. See [SECURITY.md](SECURITY.md) to report a vulnerability.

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

Node 22.12 or newer. To add a rule, create `packages/pomitka/src/rules/<id>.ts`, add it to `RULES` in `src/rules/index.ts` and, unless it sets `meta.input` because it only reacts to real user input, to `CLI_RULES` in `src/rules/cli.ts`, and write a browser test with failing cases plus the look-alike markup that must pass.

## License

MIT. The embedded Inter and Paper Mono subsets are under the SIL Open Font License 1.1; the licence texts ship in `fonts/`.
