# Contributing

Thanks for wanting to help. pomitka has one maintainer, and the most useful thing you can send is an issue.

## Issues, not pull requests

Please don't open pull requests, fixes included. Open an [issue](https://github.com/pqoqubbw/pomitka/issues/new/choose) instead.

Every change to a rule has to be checked on many real sites, in three browsers and against the W3C ACT, axe-core, IBM and GDS fixtures before it ships, so I test it myself either way. Most fixes today come out of a coding agent, and running mine on a clear issue gets the same fix faster and keeps the code in one style. So I put my time into issues and close pull requests with a link to this page.

A good issue has:

- a link where I can see the problem: a public page, or a StackBlitz, CodePen or public repo with the smallest markup that shows it;
- a screenshot of the element with its ring and the open card;
- what pomitka says, and what it should say instead;
- the pomitka version from your lockfile, or the extension version from `chrome://extensions`, and the browser.

For a wrong finding, open its card and press `Copy prompt`. It copies the rule, the element, the measured values and the fix, which is everything I need besides the link.

For a feature, start with the problem you are solving. pomitka has no runtime dependencies, reports a `certain` finding only when it can prove it, and never judges the wording of your text, so good ideas sometimes still get a no.

Security problems go to [SECURITY.md](../SECURITY.md), never a public issue.

## Add a prompt for the fix

If you already found the cause, I'd really appreciate a prompt I can hand to a coding agent. Paste it into the issue's "Fix prompt" field. It helps most when it names:

- the files and lines to change, and what the change is;
- the test that proves it: a failing case, and the look-alike markup that must keep passing;
- what must not change, such as a tier, an option or the size budget.

For example:

> In `packages/pomitka/src/core/fills.ts`, `fillsOf` gives up on any pseudo-element with a `transform` other than a translate, so a nav bar whose `::after` underline sits at `scaleX(0)` and `opacity: 0` turns every link in it into "Contrast?". Return no fills for a pseudo-element with `opacity: 0`, and map axis-aligned scale matrices through `transform-origin`. Add a case to `packages/pomitka/test/contrast-pseudo.browser.test.ts` with a hidden strip, a squashed strip and a scaled strip, all under a frosted bar, and expect no findings. A rotated pseudo-element must stay review. Run it in Chromium, Firefox and WebKit, then `pnpm oracle`.

## Run it locally

You need this to check a reproduction or a prompt before you post it.

- Node: the version in `.nvmrc`. `nvm use` and `fnm use` read it. pnpm stops with an error on a Node outside `engines.node` in `package.json`.
- pnpm: any pnpm 10 or newer. It switches itself to the exact version in `packageManager`. npm stops with an error in this repo.

From the repo root:

```sh
pnpm install
pnpm exec playwright install chromium firefox webkit
pnpm build
pnpm type
pnpm check
pnpm test:fast
pnpm lint:package
pnpm size
```

`pnpm install` warns that it can't create the `pomitka` bin before the first `pnpm build`; that's expected. On Linux, add `--with-deps` to the Playwright command. `pnpm dev` serves the playground on http://localhost:4510: a page full of planted problems, wired to the package source. Add `?level=aaa` to check at AAA. To try your change in the extension, run `pnpm build` and load `apps/extension/dist` from `chrome://extensions`.

| Command | What it does |
| --- | --- |
| `pnpm dev` | The playground with planted problems |
| `pnpm check` | Lint and format check |
| `pnpm fix` | Fix what `check` can fix |
| `pnpm type` | Type-check every workspace |
| `pnpm test:fast` | Unit tests in node and browser tests in Chromium |
| `pnpm test` | The same in Chromium, Firefox and WebKit, plus the focus tests |
| `pnpm build` | Build the package and the extension; the CLI and extension tests need it |
| `pnpm size` | Gzip size of every build against its budget |
| `pnpm lint:package` | publint and are-the-types-wrong on the built package |
| `pnpm visual` | Overlay screenshots against the goldens |
| `pnpm oracle` | The W3C ACT, WPT, axe-core, IBM and GDS fixtures in three engines |
| `pnpm mutate [--rules a,b] [--changed [base]] [--dry]` | Breaks the `certain` rules on purpose and lists which test or fixture case caught each change, and which change nothing caught. `--changed` only mutates files in `src/rules` that differ from `base` (default `origin/main`). It has nothing to do with `vitest --changed`, which this repo never uses because it skips the oracles |
| `pnpm ledger` | Writes `packages/pomitka/test/ledger.json`, the per-rule table of fixtures, oracle results and mutation scores. Run `pnpm build` and a fresh `pnpm oracle` first, and `pnpm mutate` for the mutation column |

`pnpm test` and `pnpm oracle` start many browsers at once and take a while. A few tests measure memory or real time (`leak`, `focus-*`) and can fail under load; run that file on its own before you report it.

CI retries a failed test twice, but a test that passes only on a retry still fails the job, and so does a test file over its time budget: CI sets `TESTS_STRICT=1`, and the reporter in `scripts/test-hygiene.ts` lists both. Set `TESTS_STRICT=1` locally to get the same result. CI also runs every test file a pull request adds or changes five times in Chromium without retries.

On a pull request, CI runs only the jobs your change can affect. `scripts/ci-changes.sh` reads the changed paths. `static` always runs. A change to `packages/` runs everything. A change to `apps/extension` adds `unit` and `flake`, one to `apps/site` adds `unit`, and one to `apps/playground` adds the browser and oracle jobs. Changes to the root Markdown files, `LICENSE`, `.github` templates and `.claude` stop at `static`. A `package.json` or HTML file anywhere, and any other path, runs everything, and so do pushes to `main` and manual runs. The required `ci` job passes when a job was skipped on purpose and fails when a job that should have run did not succeed.

## Rules for the code

- No runtime dependencies in the package.
- `certain` is only for a definite failure of WCAG 2.2, WAI-ARIA 1.2 or ARIA in HTML. A finding pomitka can't prove is `review`. A check that is often wrong is left out entirely.
- A rule judges markup, styles and behavior. It never decides whether the wording of a text is good, because pomitka can't read every language.
- No result may depend on the scroll position or on what is on screen. The counts are the same at load, after scrolling and after scrolling back.
- A review rule stays quiet on well-built pages. Every rule has passing cases for common design-system markup (Tailwind, shadcn, Radix, MUI).
- A rule file exports one `Rule` in `packages/pomitka/src/rules/<id>.ts`, is listed in `RULES` in `src/rules/index.ts`, and also in `CLI_RULES` in `src/rules/cli.ts` unless it only reacts to real user input (`meta.input`).
- A fix comes with a browser test that audits with only that rule: the failing cases plus the look-alike markup that must pass. Run `pnpm oracle` after any rule change.
- No code comments. `type`, never `interface`. One `export { ... }` list at the bottom of each file.
