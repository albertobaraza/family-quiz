#!/usr/bin/env bash
# Makes main reachable only through a pull request that has passed CI, on GitHub's side. The git hooks (.pre-commit-config.yaml)
# are the same rule on your own machine, and only as good as their installation.
#
#   scripts/protect-main.sh            prints what it would set
#   scripts/protect-main.sh --apply    sets it
#
# If a check below is renamed in a workflow, rename it here too, or the merge button waits forever for one that no longer exists.

set -euo pipefail

REPO="${REPO:-albertobaraza/family-quiz}"

rule='{
  "required_status_checks": {
    "strict": true,
    "contexts": ["Night test", "Image", "Dependencies", "Changelog & version", "Commit messages", "File hygiene", "Scripts & workflows", "Secrets"]
  },
  "enforce_admins": true,
  "required_pull_request_reviews": { "required_approving_review_count": 0 },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "required_conversation_resolution": true
}'

echo "Rule for main in $REPO:"
echo "$rule"

if [ "${1:-}" != "--apply" ]; then
    echo "Dry run. Add --apply to set it."
    exit 0
fi

gh api -X PUT "repos/$REPO/branches/main/protection" --input - <<< "$rule" > /dev/null
gh repo edit "$REPO" --delete-branch-on-merge > /dev/null
echo "main is protected; merged branches are deleted."
