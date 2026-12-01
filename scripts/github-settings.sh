#!/usr/bin/env bash
set -euo pipefail

repo=repos/pqoqubbw/pomitka

[ "$(gh api "$repo" --jq .private)" = "false" ] || {
  echo "the repo is still private; most of these settings need it public"
  exit 1
}

gh api -X PATCH "$repo" \
  -F allow_merge_commit=false -F allow_rebase_merge=false -F allow_squash_merge=true \
  -F delete_branch_on_merge=true -f squash_merge_commit_title=PR_TITLE \
  -f squash_merge_commit_message=PR_BODY -F has_projects=false -F has_wiki=false > /dev/null
gh repo edit pqoqubbw/pomitka --enable-discussions=false

gh api -X PATCH "$repo" --input - > /dev/null <<'JSON'
{"security_and_analysis":{"secret_scanning":{"status":"enabled"},"secret_scanning_push_protection":{"status":"enabled"},"secret_scanning_non_provider_patterns":{"status":"enabled"}}}
JSON
gh api -X PUT "$repo/vulnerability-alerts"
gh api -X PUT "$repo/automated-security-fixes"
gh api -X PUT "$repo/private-vulnerability-reporting"
gh api -X PUT "$repo/immutable-releases"

gh api -X PUT "$repo/actions/permissions" -F enabled=true -f allowed_actions=selected -F sha_pinning_required=true
gh api -X PUT "$repo/actions/permissions/selected-actions" -F github_owned_allowed=true -F verified_allowed=false \
  -f 'patterns_allowed[]=pnpm/action-setup@*' -f 'patterns_allowed[]=zizmorcore/zizmor-action@*'
gh api -X PUT "$repo/actions/permissions/workflow" -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false
gh api -X PUT "$repo/actions/permissions/fork-pr-contributor-approval" -f approval_policy=all_external_contributors

gh api -X PUT "$repo/environments/npm" --input - > /dev/null <<'JSON'
{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}
JSON
if [ -z "$(gh api "$repo/environments/npm/deployment-branch-policies" --jq '.branch_policies[] | select(.name == "main") | .id')" ]; then
  gh api -X POST "$repo/environments/npm/deployment-branch-policies" -f name=main -f type=branch > /dev/null
fi

ruleset() {
  local name="$1" body
  body="$(cat)"
  local id
  id="$(gh api "$repo/rulesets" --jq ".[] | select(.name == \"$name\") | .id")"
  if [ -n "$id" ]; then
    gh api -X PUT "$repo/rulesets/$id" --input - > /dev/null <<< "$body"
  else
    gh api -X POST "$repo/rulesets" --input - > /dev/null <<< "$body"
  fi
}

ruleset main <<'JSON'
{"name":"main","target":"branch","enforcement":"active","bypass_actors":[],
 "conditions":{"ref_name":{"include":["~DEFAULT_BRANCH"],"exclude":[]}},
 "rules":[{"type":"deletion"},{"type":"non_fast_forward"},{"type":"required_linear_history"},
  {"type":"pull_request","parameters":{"required_approving_review_count":0,"dismiss_stale_reviews_on_push":false,
   "require_code_owner_review":false,"require_last_push_approval":false,"required_review_thread_resolution":false,
   "allowed_merge_methods":["squash"]}},
  {"type":"required_status_checks","parameters":{"strict_required_status_checks_policy":false,
   "required_status_checks":[{"context":"ci","integration_id":15368},{"context":"zizmor","integration_id":15368}]}}]}
JSON
ruleset "release tags" <<'JSON'
{"name":"release tags","target":"tag","enforcement":"active","bypass_actors":[],
 "conditions":{"ref_name":{"include":["refs/tags/v*","refs/tags/extension-v*"],"exclude":[]}},
 "rules":[{"type":"deletion"},{"type":"update"},{"type":"non_fast_forward"}]}
JSON

echo "done"
