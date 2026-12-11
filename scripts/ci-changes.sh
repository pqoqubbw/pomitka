#!/usr/bin/env bash
set -euo pipefail

browser=false
unit=false

while IFS= read -r -d '' file; do
  case "$file" in
    package.json | */package.json | *.html)
      browser=true
      unit=true
      ;;
    packages/*)
      browser=true
      unit=true
      ;;
    apps/extension/* | apps/*/test/*)
      unit=true
      ;;
    apps/playground/*)
      browser=true
      ;;
    apps/site/*) ;;
    .github/*.md | .github/ISSUE_TEMPLATE/* | .github/dependabot.yml | .claude/*) ;;
    */*)
      browser=true
      unit=true
      ;;
    *.md | LICENSE) ;;
    *)
      browser=true
      unit=true
      ;;
  esac
done

echo "browser=$browser"
echo "unit=$unit"
