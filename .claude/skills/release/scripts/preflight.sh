#!/usr/bin/env bash
set -euo pipefail

kind="${1:-npm}"
version="${2:-}"
problems=()

[ "$(git branch --show-current)" = "main" ] || problems+=("not on main")
[ -z "$(git status --porcelain)" ] || problems+=("working tree is not clean")

git fetch --quiet origin main --tags
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || problems+=("main is not level with origin/main")

[ "$(gh api user --jq .login)" = "pqoqubbw" ] || problems+=("gh is not logged in as pqoqubbw")

prefix="release/"
[ "$kind" = "extension" ] && prefix="release/extension-"

open="$(gh pr list --state open --json headRefName --jq "[.[] | select(.headRefName | startswith(\"$prefix\"))] | map(.headRefName) | join(\" \")")"
if [ "$kind" = "npm" ]; then
  open="$(echo "$open" | tr ' ' '\n' | grep -v '^release/extension-' | tr '\n' ' ' | sed 's/ *$//')"
fi
[ -z "$open" ] || problems+=("open release pull request: $open")

if [ -n "$version" ]; then
  if [ "$kind" = "extension" ]; then
    tag="extension-v$version"
  else
    tag="v$version"
    if (cd packages/pomitka && npm view "pomitka@$version" version 2> /dev/null | grep -qx "$version"); then
      problems+=("pomitka@$version is already on npm")
    fi
  fi
  if git ls-remote --exit-code --tags origin "$tag" > /dev/null; then
    problems+=("tag $tag exists on origin")
  fi
fi

if [ "${#problems[@]}" -gt 0 ]; then
  printf 'blocked: %s\n' "${problems[@]}"
  exit 1
fi

echo "preflight clean"
