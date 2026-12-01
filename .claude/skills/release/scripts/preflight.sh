#!/usr/bin/env bash
set -euo pipefail

version="${1:-}"
problems=()

[ "$(git branch --show-current)" = "main" ] || problems+=("not on main")
[ -z "$(git status --porcelain)" ] || problems+=("working tree is not clean")

git fetch --quiet origin main --tags
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || problems+=("main is not level with origin/main")

[ "$(gh api user --jq .login)" = "pqoqubbw" ] || problems+=("gh is not logged in as pqoqubbw")

open="$(gh pr list --state open --json headRefName --jq '[.[] | select(.headRefName | startswith("release/"))] | map(.headRefName) | join(" ")')"
[ -z "$open" ] || problems+=("open release pull request: $open")

if [ -n "$version" ]; then
  if (cd packages/pomitka && npm view "pomitka@$version" version 2> /dev/null | grep -qx "$version"); then
    problems+=("pomitka@$version is already on npm")
  fi
  for tag in "v$version" "extension-v$version"; do
    if git ls-remote --exit-code --tags origin "$tag" > /dev/null; then
      problems+=("tag $tag exists on origin")
    fi
  done
fi

if [ "${#problems[@]}" -gt 0 ]; then
  printf 'blocked: %s\n' "${problems[@]}"
  exit 1
fi

echo "preflight clean"
