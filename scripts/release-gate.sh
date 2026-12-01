#!/usr/bin/env bash
set -euo pipefail

out="${GITHUB_OUTPUT:-/dev/stdout}"
manifest=packages/pomitka/package.json

version_at() {
  git show "$1:$manifest" | node -p 'JSON.parse(require("node:fs").readFileSync(0, "utf8")).version'
}

finish() {
  {
    echo "release=$1"
    echo "sha=$2"
    echo "version=$3"
  } >> "$out"
  exit 0
}

no_release() {
  echo "no release: $1"
  echo "release=false" >> "$out"
  exit 0
}

fail() {
  echo "::error::$1"
  exit 1
}

version="$(version_at HEAD)"

if [ "${REHEARSE:-false}" = "true" ]; then
  echo "rehearsal: pack $version at $(git rev-parse HEAD), publish nothing"
  finish false "$(git rev-parse HEAD)" "$version"
fi

[ "$version" != "0.0.0" ] || no_release "0.0.0 is the unreleased placeholder"

if [ "${GITHUB_EVENT_NAME:-push}" = "push" ]; then
  [ "$(version_at HEAD^)" != "$version" ] || no_release "$version did not change in this commit"
  sha="$(git rev-parse HEAD)"

  pull="$(gh api "repos/$GITHUB_REPOSITORY/commits/$sha/pulls" --jq '.[0] | "\(.head.repo.full_name) \(.head.ref) \(.head.sha)"')"
  read -r repo ref head <<< "$pull"
  [ "$repo" = "$GITHUB_REPOSITORY" ] || fail "$version must land from a branch of $GITHUB_REPOSITORY, found '$repo'"
  [ "$ref" = "release/$version" ] || fail "$version must land from a release/$version pull request, found '$ref'"

  ci="$(gh api "repos/$GITHUB_REPOSITORY/commits/$head/check-runs?check_name=ci" --jq '.check_runs[0].conclusion')"
  [ "$ci" = "success" ] || fail "ci on $head is '$ci'. Rerun it if it was flaky and run the release workflow by hand; otherwise ship a new patch release"
else
  sha="$(git log -1 --format=%H -G'"version":' -- "$manifest")"
  ci="$(gh api "repos/$GITHUB_REPOSITORY/commits/$sha/check-runs?check_name=ci" --jq '.check_runs[0].conclusion')"
  [ "$ci" = "success" ] || fail "ci on $sha is '$ci'. Rerun it if it was flaky; otherwise ship a new patch release"
fi

access="$(node -p "JSON.parse(require('node:fs').readFileSync('$manifest', 'utf8')).publishConfig.access")"

if [ "${REPO_PRIVATE:-true}" = "true" ] && [ "$access" = "public" ]; then
  fail "the repo is private, and npm builds no provenance for a package from a private repo. Make the repo public first"
fi

entry_date="$(node scripts/release-notes.ts "$version" --date)" || fail "no CHANGELOG.md entry for $version"

today="$(date -u +%F)"
if [ "$entry_date" != "$today" ]; then
  echo "::warning::CHANGELOG.md says $entry_date for $version, today is $today"
fi

finish true "$sha" "$version"
