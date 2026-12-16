#!/usr/bin/env bash
set -uo pipefail

everything() {
  echo "browser=true"
  echo "unit=true"
  exit 0
}

[ "$#" -eq 2 ] || everything

list="$(mktemp)" || everything
trap 'rm -f "$list"' EXIT

git diff --name-only --no-renames -z "$1" "$2" -- > "$list" || everything

browser=false
unit=false

while IFS= read -r -d '' file; do
  case "$file" in
    package.json | */package.json | *.html)
      everything
      ;;
    packages/*)
      everything
      ;;
    README.md | apps/extension/* | apps/site/* | apps/*/test/*)
      unit=true
      ;;
    apps/playground/*)
      browser=true
      ;;
    .github/*.md | .github/ISSUE_TEMPLATE/* | .github/dependabot.yml | .claude/*) ;;
    */*)
      everything
      ;;
    *.md | LICENSE) ;;
    *)
      everything
      ;;
  esac
done < "$list"

[ -z "${file-}" ] || everything

echo "browser=$browser"
echo "unit=$unit"
