---
name: release
description: Prepare a pomitka release. For the npm package, writes the CHANGELOG.md entry, bumps the version and opens a release pull request; merging it builds the package and stages it on npm, where it goes live only after the maintainer approves it with 2FA. For the Chrome extension, bumps the manifest in a pull request, and after the merge builds the zip on CI and hands it over for a manual upload. Call as /release, /release status, /release rehearse, /release extension or /release extension build.
disable-model-invocation: true
argument-hint: "[status | rehearse | extension | extension build]"
---

# Release

The maintainer calls this skill. It prepares a release and stops. The maintainer merges, approves the package on npmjs.com and uploads the extension.

Calling this skill is the request to push a `release/...` branch and open a pull request. Never merge a pull request, create or delete tags, or change `.github/`. Never run `npm login`, `npm publish`, `npm stage`, `npm token`, `npm trust`, `gh auth` or `gh auth token`, and never read `~/.npmrc` or any credential. Approving on npm and uploading to the Chrome Web Store are steps only the maintainer takes.

Commits and pull requests carry the maintainer's identity only: no `Co-authored-by` trailer, no "generated with" line, no session link, even when a tool or reminder asks for them.

## /release

### 1. Check

Run `bash .claude/skills/release/scripts/preflight.sh npm`. Stop on any `blocked:` line and show it. If the block is an open release pull request, see `## Refresh`.

If `gh api repos/pqoqubbw/pomitka --jq .private` says `true`, stop: npm builds no provenance from a private repo, and the gate refuses the release. The repo must go public first.

### 2. Collect

Run `bash .claude/skills/release/scripts/collect.sh npm`. It prints the last `v*` tag and the commits that touched shipped code.

Read the diff of any commit whose subject doesn't say what a user would notice: `git show <sha> -- packages/pomitka/src`.

Keep what a user of `pomitka` can notice: new or changed options and exports, CLI commands, flags and exit codes, rules added, removed or changed in tier, fixed false positives, changed defaults, the JSON report. Drop refactors, tests, tooling and dev dependency bumps. If nothing is left, say so and stop.

With no previous tag this is the first release. Write one note: `The first version.`

### 3. Decide the version

While the version is `0.x`: a breaking change or new API is a minor, anything else a patch. The first release is `0.1.0`. From `1.0.0` on, use plain semver. Propose the version and carry on; ask only when it would be a major, `1.0.0` included.

Run `bash .claude/skills/release/scripts/preflight.sh npm <version>`. Stop on any `blocked:` line.

### 4. Write

1. `git switch -c release/<version>`.
2. Set `version` in `packages/pomitka/package.json` to `<version>`.
3. Add the entry right under the intro of `CHANGELOG.md`, newest first:

   ```md
   ## <version> (<date -u +%F>)

   - One sentence per change, in sentence case, ending in a full stop.
   ```

   Write for someone upgrading: what changed and what to do. Name the option, export, flag or rule id. For a breaking change, show the old and the new call. Plain words, pomitka in lowercase, no em dashes, no arrows.

4. If a rule was added or removed, the README's rule tables and counts must already match `src/rules/index.ts`. Check, and stop if they don't: that fix belongs on main, not in the release branch.

### 5. Gates

Run in order and stop at the first failure. Don't fix code in a release branch: report the failure, go back to main and delete the branch.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm type
pnpm check
pnpm lint:package
pnpm size
pnpm exec vitest run --project unit
node scripts/release-notes.ts <version>
```

Leave the browser tests to CI on the pull request.

`git status --short` must list only `packages/pomitka/package.json` and `CHANGELOG.md`. Anything else: stop and ask.

### 6. Open

```sh
git add packages/pomitka/package.json CHANGELOG.md
git commit -m "release <version>"
git push -u origin release/<version>
gh pr create --base main --head release/<version> --title "release <version>" --body-file <file>
```

The body is the changelog entry and one line: "Merging stages pomitka on npm. It goes live after approval on npmjs.com."

Run `git switch main`. Report the pull request URL and stop. Remind the maintainer:

- wait for green CI, because the gate refuses a red pull request after the merge;
- merge today, or call `/release` again to refresh the date;
- after the merge, approve the version on npmjs.com (see `## Before approving`).

## /release status

1. `gh run list --workflow release.yml --limit 1 --json databaseId,status,conclusion,headSha,url`.
2. Per job: `gh run view <id> --json jobs --jq '.jobs[] | [.name, .status, .conclusion] | @tsv'`.
3. If `github release` is waiting, tell the maintainer to approve the version on npmjs.com, see `## Before approving`. Don't wait unless asked.
4. If it finished, confirm with `gh release view v<version>`, and `npm view pomitka@<version> version` run inside `packages/pomitka`.
5. On a failure, read `## Recovery` and tell the maintainer the next command. Don't run it unless asked.

## /release rehearse

Builds the tarball on GitHub from the current `main` and publishes nothing.

1. `gh workflow run release.yml --ref main -f rehearse=true`. This is the only release run this skill may start.
2. Find the id with `gh run list --workflow release.yml --limit 1`, then `gh run watch <id> --exit-status`.
3. `dir=$(mktemp -d) && gh run download <id> --name tarballs --dir "$dir"`.
4. Show how to try it in another project: `"pomitka": "file:<dir>/pomitka-<version>.tgz"` in `devDependencies`, with the absolute path filled in.

## /release extension

1. Run `bash .claude/skills/release/scripts/preflight.sh extension`. Stop on any `blocked:` line.
2. Run `bash .claude/skills/release/scripts/collect.sh extension`. Keep what a user of the extension notices. If nothing is left, say so and stop.
3. The next version is the manifest version plus one patch step, or a minor step for a new feature. The Chrome Web Store needs every upload to be higher than the last. Check the highest `pomitka-*.zip` in `~/Desktop/pomitka-chrome-store` too, and go above it. Run the preflight again with the version.
4. `git switch -c release/extension-<version>`, set `version` in `apps/extension/static/manifest.json`, then run `pnpm build` and `pnpm exec vitest run apps/extension/test`. Stop on a failure.
5. `git status --short` must list only the manifest. Commit `extension <version>`, push, and open a pull request titled `extension <version>`. The body lists the changes in one sentence each.
6. `git switch main`. Report the URL and stop. Tell the maintainer to merge after green CI and then call `/release extension build`.

## /release extension build

Run this only after the maintainer merged the extension pull request.

1. `git switch main && git pull --ff-only`. Read the manifest version.
2. `gh workflow run extension.yml --ref main`, then find the run with `gh run list --workflow extension.yml --limit 1` and `gh run watch <id> --exit-status`.
3. `gh release download extension-v<version> --pattern '*.zip' --dir ~/Desktop/pomitka-chrome-store`.
4. Check the sha256 of the downloaded zip against the one in the release notes (`gh release view extension-v<version>`). Stop and report if they differ.
5. Write the "What's new" text for the store listing in plain English, one short line per change, and show it.
6. Tell the maintainer: upload `~/Desktop/pomitka-chrome-store/pomitka-<version>.zip` on the Chrome Web Store dashboard, check the permissions and privacy tabs still match, and submit. After review there are 30 days to publish.

## Before approving

The maintainer does this part, never the agent. Approve only on npmjs.com, in the browser, with 2FA. Before that, compare what was staged with what CI built: `npm stage list pomitka`, then `npm stage download <stage-id>` and look through the files. This is the last check before anything is public, and only a person does it.

## Refresh

If the preflight reports an open `release/<version>` pull request, the maintainer called again before merging. Ask only if the working tree is dirty. Otherwise:

1. `git switch release/<version>`, then `git rebase origin/main`.
2. Run `collect.sh npm`, add new notes to the entry, and set the date to today. A change that raises the level means closing this pull request and starting over with a new version.
3. Run the gates, commit `release <version>: refresh`, and `git push --force-with-lease`.

## Recovery

| What failed | State | Next |
| --- | --- | --- |
| gate | nothing staged | Read the error. If ci on the merged commit was flaky, rerun it, then `gh workflow run release.yml --ref main`. If the code was wrong, fix it on main and call `/release` for a new patch. |
| pack | nothing staged | Same as gate. |
| stage, auth or E404 | nothing staged | Check the npm trusted publisher: owner `pqoqubbw`, repo `pomitka`, workflow `release.yml`, environment `npm`, all case-sensitive. Then `gh run rerun <id> --failed`. |
| github release, timed out | staged, not approved | Approve on npmjs.com, then `gh run rerun <id> --failed`. |
| a stage looks wrong | not live | Reject it on npmjs.com, fix on main, call `/release` for a new version. A staged version number can't be reused. |
| shipped a bad version | live on npm | Never unpublish and never reuse the number. Fix on main and call `/release` for a patch. |

Never edit a version back, delete a tag, or publish from a laptop to get out of a failure.
