#!/usr/bin/env bash
set -euo pipefail

kind="${1:-npm}"

if [ "$kind" = "extension" ]; then
  match='extension-v[0-9]*'
  paths=(apps/extension packages/pomitka/src)
else
  match='v[0-9]*'
  paths=(packages/pomitka/src packages/pomitka/package.json packages/pomitka/skills)
fi

last="$(git describe --tags --match "$match" --abbrev=0 2> /dev/null || true)"

if [ -z "$last" ]; then
  echo "last release: none, this is the first release"
  range="HEAD"
else
  echo "last release: $last"
  range="$last..HEAD"
fi

echo
echo "commits that touch shipped code:"
git log --reverse --format='%h %s' "$range" -- "${paths[@]}"

if [ "$kind" = "extension" ]; then
  echo
  echo "manifest version: $(node -p 'require("./apps/extension/static/manifest.json").version')"
fi
