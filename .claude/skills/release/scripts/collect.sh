#!/usr/bin/env bash
set -euo pipefail

last="$(git describe --tags --match 'v[0-9]*' --abbrev=0 2> /dev/null || true)"

if [ -z "$last" ]; then
  echo "last release: none, this is the first release"
  range="HEAD"
else
  echo "last release: $last"
  range="$last..HEAD"
fi

echo "current version: $(node -p 'require("./packages/pomitka/package.json").version')"

echo
echo "commits that touch the npm package:"
git log --reverse --format='%h %s' "$range" -- packages/pomitka/src packages/pomitka/package.json packages/pomitka/skills

echo
echo "commits that touch only the extension:"
git log --reverse --format='%h %s' "$range" -- apps/extension
