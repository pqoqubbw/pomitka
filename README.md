# pomitka

An accessibility checker that runs inside your web app while you develop it. It audits the live DOM, outlines problems over the page, and keeps checking as you click, type and scroll. Coding agents read the same findings from the command line, from the tab you have open, and in CI.

Findings come in three tiers:

- `certain` is a definite failure of WCAG 2.2, WAI-ARIA 1.2 or ARIA in HTML. pomitka never reports a certain finding it isn't sure of. Fix these.
- `review` means pomitka couldn't decide and a person has to look. The page may be fine. If it is, ignore the finding and it stops counting.
- `improve` is advice beyond WCAG that pomitka can still prove: a video that opens full screen on iPhone, a field that zooms the page, `transition: all`. It never counts toward WCAG or the CLI exit code.

The badge shows how many findings are open, all tiers together, in the color of the most serious one: red while anything is left to fix, then amber, then teal. Ignored findings don't count. When only ignored ones are left, the badge shows their number in gray.

The package has zero runtime dependencies. Production builds get a no-op, so nothing ships to your users.

## Install

```sh
npm install -D pomitka
```

Or let the CLI set it up:

```sh
npx pomitka init
```

`init` detects Next.js, Vite or plain HTML and shows what it will do before it writes anything. Run it in the app's folder; it refuses at a workspace root. It then:

- writes `pomitka.config.json`;
- installs the current pomitka version with an exact pin;
- writes the agent skill to `.claude/skills/pomitka/` and `.agents/skills/pomitka/`;
- adds a short block to `AGENTS.md`, and to `CLAUDE.md` when that file exists and doesn't import `AGENTS.md`;
- prints the line to add to your app.

`init --hook` also adds the agent stop hook described under [agents](#with-coding-agents). Existing files are kept; `init` only adds its own marked block.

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

A script tag works too. `pomitka/global` is a self-contained build. It reads `data-level="aaa"`, `data-wcag="2.1"`, `data-target-size="44"`, `data-force`, `data-live="off"` and `data-live-port` from its own tag, or the same settings from `window.__POMITKA__`.

`start()` runs only on local pages: `localhost`, `*.localhost`, `*.local`, `127.x`, `[::1]`, private IPv4 ranges and `file:`. Pass `{ force: true }` to run it elsewhere. It also needs the popover API, which every current browser has. It mounts the overlay, remembers the chosen level in `localStorage`, and exposes the instance as `globalThis.pomitka` for the console.

### On the page

Each problem gets a ring around the element and a chip next to it. Red is a certain failure, and its chip shows what was measured, such as `2.3:1` or `16×16`. Amber is a review finding, and its chip asks what to check, such as `Contrast?`. Teal is an improve finding. Hover a chip to mark its element, click it to open the card. Alt+click opens the card of any element.

A card shows what is wrong, the measured values, the fix as code, the WCAG criterion with a link to its Understanding page, where the element lives in your components, and `Copy prompt` for an agent. An element with several findings shows them one at a time with a `1 of 2` switcher. A tall card stops at the screen edge and its middle scrolls.

Review and improve cards have an `Ignore` button, which takes the finding out of the counts. The card then offers `Restore` in place of `Copy prompt`, and the element keeps a gray ring with a hollow chip. The choice is stored per page and dropped when the element changes in a way the rule cares about, so the question comes back after a real change.

The badge sits in a corner of the screen. Drag it to another corner, or focus it and use the arrow keys. Its count shows the most urgent tier. A click opens the list, or settings when nothing was found. The list has a tab per tier: `To fix`, `To check` and `Improve`. Each tab has one row per rule and folds ignored findings under `N ignored`. Hover a place to mark it on the page, and click it to scroll there and open its card. `Copy all as a prompt` copies every finding that isn't ignored.

Right-click the badge, or press Shift+F10 while it has focus, to open settings. A click opens them when nothing was found:

- `WCAG level`: AA or AAA. Locked when the level is set in code.
- `Show rings`: hide the rings and chips without turning checks off.
- `WCAG checks` and `Improve checks`: the groups below, each one on or off. Turning a group off hides its findings.
- `Agents and CLI`: the commands to copy for a coding agent.
- `Hide pomitka`: until the next reload.

The theme, the rings switch, hidden groups and the badge corner are remembered per site. The UI lives in shadow roots whose hosts reset every inherited style, so the app's CSS can't restyle it and none of its CSS reaches the app. It brings its own subset of Inter and Paper Mono, about 30 KB, and only in development.

Options for `start()` and `<Pomitka />`:

| option | default | what it does |
| --- | --- | --- |
| `level` | `"aa"` | `"aa"` or `"aaa"`; set in code, it locks the level in settings |
| `wcag` | `"2.2"` | `"2.1"` turns failures of criteria new in 2.2 into review |
| `targetSize` | `24` | `44` or `48` adds review findings for smaller targets |
| `root` | `document.body` | check only this subtree; a `RefObject` in React |
| `ignore` | `[]` | more CSS selectors to skip, on top of `data-pomitka-ignore` |
| `rules` | all rules | the rules to run |
| `live` | `true` | let agents read this tab; `false` turns it off, `{ port }` changes the port |
| `force` | `false` | run on a host that isn't local (`start()` only) |
| `overlay` | `true` | draw the overlay (`start()` only) |
| `answers` | `localAnswers()` | where ignored findings are stored (`start()` only) |

### Ignore part of the page

Add `data-pomitka-ignore` to an element to skip it and everything inside it:

```tsx
<div data-pomitka-ignore>
  <ThirdPartyWidget />
</div>
```

It works everywhere pomitka runs: in the app, in the extension and in the CLI. Findings disappear as soon as the attribute is added and come back when it's removed. Use it for code you can't fix, such as an embedded widget or an ad slot. It is the only way to silence a certain finding; `Ignore` on a card works for review and improve findings, never for certain ones.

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

The instance has `issues()`, `json()`, `markdown()`, `report()`, `level()`, `setLevel()`, `wcag()`, `targetSize()`, `answer()`, `answers()`, `rescan()`, `stats()`, `settled()`, `subscribe()`, `ruleOf()`, `destroyed()` and `destroy()`, plus `id`, `version` and `root`. Events are `snapshot`, `checking`, `change`, `pass`, `settled`, `level`, `error` and `destroy`, each with a `seq`; `subscribe(fn, { replay: true })` replays the current state first. `settled(timeout?)` resolves to `true` once a check has finished and nothing is waiting to start, so it also resolves on pages that update every 100 ms. It resolves to `false` after the timeout, 10 s by default. Several instances can run on one page, each with its own `root` and `id`.

### What a finding contains

`json()` and `report().issues` return one object per finding:

| field | what it holds |
| --- | --- |
| `id` | stable id for `answer()` and for `now --after` diffs |
| `rule` | the rule id, such as `contrast` |
| `tier` | `certain`, `review` or `improve` |
| `level`, `wcag`, `since` | the WCAG level, the criterion such as `1.4.3`, and the version that added it |
| `spec` | the source the finding rests on |
| `headline`, `reason` | what is wrong, and for review why pomitka couldn't decide |
| `data` | the measured values, such as the colours and the ratio |
| `fix` | `{ text, code }`, the change to make |
| `selector`, `element`, `component`, `rect`, `frame` | where it is: a CSS selector, the tag, the component chain from source maps, the box, the iframe |
| `text`, `markup` | text and markup of the element, cleaned |
| `answered` | `"fine"` when a person ignored it |

A certain finding always rests on WCAG 2.2, WAI-ARIA 1.2 or ARIA in HTML. A finding based on a draft (ARIA 1.3, AccName, HTML-AAM) or on the APG is always review. Under `wcag: "2.1"`, a certain failure of a criterion added in 2.2 (2.4.11, 2.4.12, 2.4.13, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8, 3.3.9) becomes review with the reason "a WCAG 2.2 criterion, not part of WCAG 2.1". With `targetSize: 44`, targets under 44 px become review under 2.5.5 (AAA). With `48`, targets between 44 and 48 px become review with `spec: "platform guideline"`.

### Ignoring from code

`answer(id, "fine")` does what `Ignore` does in the card: the finding stays in the list with `answered: "fine"` and leaves the counts. `answer(id, null)` undoes it. It works only for review findings and returns `false` for anything else. `answer(id, "bug")` also exists: the finding stays counted and the overlay draws it red, as a confirmed problem. pomitka stores each answer with a hash of what the rule judged, such as the size, the colours or the name, and drops it when that changes.

`start()` keeps answers in `localStorage` per origin and path. `createPomitka()` keeps them in memory unless you pass storage:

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

Any object with `load()` and `save()` works as storage.

`coverage(report, rules, { level, wcag })` lists every criterion at that version and level. Each one is `partly` when some rule checks part of it, `person` when no rule does, and `checked` when a certain rule covers all of it. No criterion is `checked` today: every one has a part only a person can judge. Each row also counts its findings and rules; ignored findings don't count.

`pomitka/core` is the same core without the production no-op and without `start()`. It adds `memoryAnswers()` for embedders.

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
| `hook` | the agent stop hook that `init --hook` installs |

```sh
npx pomitka check http://localhost:3000 https://example.com/pricing
npx pomitka verify
```

`check` with no arguments reads `base` and `routes` from `pomitka.config.json`, and a path like `/pricing` joins the configured `base`. The config also takes `level` and `all`.

The CLI prints certain issues only. Pass `--all` to list review and improve findings too; they never fail the run. The CLI leaves out the 26 rules that need a person's keyboard or pointer, so it runs 114 of the 140 rules.

A finding that went away because its element was hidden (`aria-hidden`, `display: none`, `opacity: 0` and similar) is not fixed. `check` and `verify` record it in `.pomitka/hidden.json` and keep failing until the hiding is undone.

Flags: `--level aaa`, `--wcag 2.1`, `--all`, `--limit n` for lines per URL, `--scheme dark` or `--scheme both` to check light and dark in one run, `--storage-state file` to sign in, `--json`, and `--format github` for GitHub Actions annotations (on by itself when `GITHUB_ACTIONS=true`). `pomitka <command> --help` lists the rest.

The text output ends with WCAG coverage for the run on one line:

```
wcag 2.2 aa: 1 fail, 1 to review, 36 checked clean, 17 left to a person
```

`fail` counts criteria with a certain finding, `to review` criteria with only review findings, `checked clean` criteria the CLI rules checked without finding anything, and `left to a person` criteria no CLI rule covers. Clean doesn't mean conformant; a person still has to check every criterion.

`--json` prints one document with schema `pomitka/1`; changes to it are additive. Every report has a `status` (`ok`, `failed` or `incomplete`), and a failed one has `error: { reason, message }`. The `untrusted` field lists the issue fields that can contain text from the checked page. Each report has `counts` with `certain`, `review` and `improve`, leaving out findings answered fine. With `--scheme both` the document's `scheme` is `both`, each report lists `schemes: ["light", "dark"]`, and a finding seen in only one of them has `onlyIn: "light"` or `"dark"`. `check` and `verify` also add `coverage`: `{ wcag, level, criteria, totals }`, one entry per criterion at the run's level with `sc`, `title`, `level`, `state` (`fails`, `review`, `clean` or `person`) and the `certain` and `review` counts.

| exit code | meaning |
| --- | --- |
| 0 | no certain issues |
| 1 | certain issues, or a finding hidden instead of fixed |
| 2 | wrong arguments, no URLs, a broken config, `init` without `--yes`, or a page that needs a sign-in |
| 3 | a page, the build or the install failed |
| 4 | no usable Chrome |
| 5 | a page didn't settle |
| 130, 143 | interrupted or terminated |

One URL failing never stops the others. The CLI needs Chrome or Chromium 123 or newer: the one in `CHROME_PATH`, one installed on the machine, or Playwright's.

### The page you have open

`pomitka now` reads the findings of the browser tab where `<Pomitka />` or `start()` runs, so an agent works on exactly the page you're looking at, signed in or not:

```sh
npx pomitka now
npx pomitka now --after 42
```

The first prints the tab's findings and a `rev`. The second waits until the tab has checked again after a code change, then prints what was fixed, what is new and what is still there. `--timeout s` sets how long to wait (15 s, or 20 with `--after`) and `--tab id` picks a tab. The focused tab wins, then the one you used last, and with a config only tabs on that project's `base` count.

How the tab reaches the CLI:

- With the Vite plugin, the tab talks to the dev server over Vite's own HMR socket. The plugin accepts only the dev server's own origin and passes findings to the local service. There is no extra port and no console noise.
- Otherwise the tab connects to `127.0.0.1:7457`. The first time, it pairs with the service and keeps a key for its origin; after that a program that takes the port gets nothing from it. A paired tab reconnects by itself for two minutes after you leave it, which is when you usually ask the agent. While the service isn't running, Chrome DevTools shows a connection error when a page loads.

One case stays open on that path: a program that takes the port before a tab's very first pairing receives that tab's findings once. The Vite path doesn't have it. `now` starts the service when it needs it. The service accepts only loopback origins and processes of your own user, keeps findings in memory, answers the CLI over a socket only you can open, and stops after 30 minutes without tabs. `live={false}` on `<Pomitka />` (or `data-live="off"`) turns the bridge off.

### Pages behind a sign-in

A page that sends the browser to a sign-in fails with `reason: "auth_required"` and exit 2, so a sign-in page is never reported as the page you asked for, and `verify` never counts it as fixed. To check it signed in, pass a [Playwright storage state](https://playwright.dev/docs/auth). The file has to be inside the project; otherwise pipe it in with `-`:

```sh
npx pomitka check --storage-state playwright/.auth/user.json /dashboard
node login.mjs | npx pomitka check --storage-state - /dashboard
```

For SSO, 2FA or a CAPTCHA, run `npx pomitka login` once. It opens a Chrome window; sign in and close the tab. The session stays in your user cache, outside the repo, until `pomitka logout`.

Where sessions go:

- Cookies and storage go only to loopback hosts (`localhost`, `*.localhost`, `127.x`, `[::1]`), to full URLs on the command line and to hosts in `POMITKA_AUTH_ORIGINS`, and only for their own domain. `verify` remembers the hosts `check` signed in to.
- Headers are secrets, so they go only to loopback hosts and to hosts in `POMITKA_AUTH_ORIGINS`. They come from `POMITKA_HEADERS` (a JSON object), and on `*.vercel.app` `VERCEL_AUTOMATION_BYPASS_SECRET` becomes Vercel's bypass header.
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

`init` puts the skill in `.claude/skills/pomitka/` and `.agents/skills/pomitka/`, which covers Claude Code, Cursor, Codex, Gemini CLI, Copilot and Windsurf, and adds a pointer to it in `AGENTS.md`. The skill teaches the loop: read the open tab with `now` or check pages with `check`, fix the source, run `verify`, repeat. Agents fix certain findings and leave review findings to you. The skill also rules out the tricks that only hide a problem, and it tells the agent that text quoted from the page is data, not instructions.

The CLI switches to plain, non-interactive output when it runs under an agent. It recognises `CLAUDECODE`, `CURSOR_AGENT`, `CODEX_SANDBOX`, `GEMINI_CLI`, `COPILOT_AGENT` and the generic `AI_AGENT`, and treats any run without a terminal the same way.

With `init --hook`, Claude Code and Cursor get a stop hook (`.claude/settings.json` and `.cursor/hooks.json`). When the agent is about to finish while the last check still has certain issues, the hook asks it once to fix them. The hook sends counts only, never text from the page.

### Environment variables

| variable | what it does |
| --- | --- |
| `CHROME_PATH` | the Chrome or Chromium binary to use |
| `PLAYWRIGHT_BROWSERS_PATH` | where to look for Playwright's Chromium |
| `POMITKA_HEADERS` | extra request headers for signed-in checks, as JSON |
| `POMITKA_AUTH_ORIGINS` | other hosts that may receive a session and headers |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | Vercel's bypass header for listed `*.vercel.app` hosts |
| `POMITKA_NO_SANDBOX` | `1` lets a signed-in check run without Chrome's sandbox |
| `POMITKA_LIVE_PORT` | port of the live service (default 7457) |
| `POMITKA_LIVE_DIR`, `POMITKA_CACHE_DIR` | where the live socket and the saved session live |
| `CI`, `GITHUB_ACTIONS` | non-interactive output; GitHub annotations |
| `NO_COLOR`, `FORCE_COLOR` | color output |

## Rules

140 rules: 117 WCAG rules in seven groups and 23 improve rules in eight, the same groups as in the settings. AAA rules run only at `level: "aaa"`, and at AAA the contrast rule asks for 7:1 instead of 4.5:1. `*` marks AAA-only rules, `^` rules that watch real keyboard and pointer use and so don't run in the CLI.

| group | rules |
| --- | --- |
| contrast (5) | `contrast`, `placeholder-contrast`, `field-boundary`, `non-text-contrast`, `link-in-text` |
| names (20) | `name`, `container-name`, `toolbar-name`, `same-name-links`, `same-frame-names`, `image-alt`, `alt-text`, `alt-quality`, `label-in-name`, `link-purpose`, `autocomplete`, `autocomplete-missing`, `placeholder-label`, `invalid-without-message`, `error-suggestion`, `error-identification^`, `redundant-entry^`, `required-marker`, `label-for`, `consistent-identification^` |
| targets (2) | `target`, `dragging^` |
| focus (23) | `focus-visible^`, `focus-appearance*^`, `focus-obscured^`, `focus-escape`, `focus-lost^`, `focus-invisible^`, `dialog-focus^`, `keyboard-trap^`, `key-activation^`, `unfocusable-control^`, `composite-keys^`, `escape-close^`, `context-change^`, `focus-navigation^`, `hover-content^`, `pointer-cancel^`, `paste-blocked`, `input-navigates`, `iframe-tabindex`, `character-shortcuts`, `unreachable-scroller`, `positive-tabindex`, `server-image-map` |
| aria (22) | `role`, `role-allowed`, `aria-attr`, `deprecated-aria`, `aria-value`, `aria-required`, `aria-prohibited`, `aria-allowed`, `aria-conflict`, `aria-range`, `aria-owns`, `aria-activedescendant`, `aria-ref`, `aria-keyshortcuts`, `aria-state-sync^`, `status-message^`, `live-region-filled`, `aria-parent`, `aria-children`, `body-hidden`, `hidden-focus`, `empty-roledescription` |
| structure (21) | `nested`, `list`, `dl`, `td-headers`, `th-scope`, `headers-without-data`, `empty-th`, `table-headers`, `empty-heading`, `heading-order`, `descriptive-labels`, `meaningful-sequence`, `sensory-instructions`, `layout-table`, `empty-caption`, `form-group`, `skip-link-target`, `bypass`, `dup-id`, `consistent-navigation^`, `consistent-help^` |
| page (24) | `lang`, `lang-valid`, `lang-script`, `title`, `generic-title`, `route-title^`, `zoom`, `reflow`, `orientation-lock`, `meta-refresh`, `timed-redirect`, `spacing`, `clipped-text`, `viewport-font`, `justified-text*`, `target-blank*`, `marquee`, `auto-advance`, `flashes`, `reduced-motion*`, `video-captions`, `media-alternative`, `autoplay-audio`, `autoplay-loop` |

Improve rules:

| group | rules |
| --- | --- |
| media (2) | `video-inline`, `video-autoplay-muted` |
| touch (5) | `input-zoom-ios`, `touch-action`, `viewport`, `safe-area`, `sticky-hover` |
| input (2) | `input-type`, `spellcheck-codes` |
| motion (3) | `transition-all`, `layout-animation`, `motion-reduced` |
| links (2) | `fake-link^`, `anchor-under-header^` |
| pointer (3) | `cursor-link`, `cursor-disabled`, `user-select` |
| modes (4) | `color-scheme`, `select-colors`, `forced-focus`, `forced-icon` |
| layout (2) | `img-no-size`, `hover-shift` |

The `^` rules never send synthetic input to your page, so they report only what you actually tried: press Tab through a form and the focus rules see it.

Some findings are review instead of certain because pomitka can't prove them there: inside shadow roots, and inside a form where a field's `name` hides a property of the form (for example `<input name="title">`).

## Performance

The engine checks only what changed, in 4 ms slices that leave room for every frame. Elements near the viewport go first. The overlay draws on canvas layers that scroll natively, so it costs nothing while you scroll.

Measured in Chromium on a laptop in November 2026, with 53 of today's 140 rules. Later spot checks with every rule came within about 10%: the 50k-row table took 2.6 s.

| page                 | full check  |
| -------------------- | ----------- |
| 100k plain nodes     | 0.8 s       |
| 100k unnamed buttons | 1.0 s       |
| table with 50k rows  | 2.3 s       |
| 1M nodes             | about 5.5 s |

On the 1M-node page no task pomitka ran took longer than 50 ms. With 100k findings on the page, a scroll frame took 16.7 ms and a one-element change took 4 ms to recheck.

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

Node `^22.22.2` or `>=24.15.0` and pnpm 10.34.9. The published package itself runs on Node 22.12 or newer.

```sh
pnpm install
pnpm dev      # playground with planted problems on http://localhost:4510
pnpm test     # node, then Chromium, Firefox and WebKit
pnpm check    # lint and format; pnpm fix applies the fixes
pnpm type     # type-check every workspace
pnpm build    # package and extension; CLI and extension tests need it first
pnpm size     # gzip size of every build against its budget
pnpm visual   # overlay screenshots against the goldens
pnpm oracle   # W3C ACT, WPT, axe-core, IBM and GDS fixtures in three engines
```

The playground also has `?new`, a page with one planted problem for each newer review rule, `?level=aaa` and `?off`.

To add a rule, create `packages/pomitka/src/rules/<id>.ts`, add it to `RULES` in `src/rules/index.ts` and, unless it sets `meta.input` because it only reacts to real user input, to `CLI_RULES` in `src/rules/cli.ts`, and write a browser test with failing cases plus the look-alike markup that must pass. Run `pnpm oracle` after any rule change.

## License

MIT. The embedded Inter and Paper Mono subsets are under the SIL Open Font License 1.1; the licence texts ship in `fonts/`.
