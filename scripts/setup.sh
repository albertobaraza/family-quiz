#!/usr/bin/env bash

echo ""
echo "Running script '${BASH_SOURCE[0]}'"

set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_DIR"

if ! docker compose version &> /dev/null; then
    echo "  [!!] Docker, with its compose plugin, not found. Every mode runs containerized: https://docs.docker.com/get-docker/" >&2
    exit 1
fi
echo "  [ok] Docker $(docker --version | grep -oE '[0-9]+\.[0-9]+\.[0-9]+' | head -1)"

chmod +x scripts/setup.sh scripts/run.sh

if [ -f data/family.csv ]; then
    echo "  [ok] The family's questions are in data/"
else
    echo "  [!!] No data/family.csv: only the general questions can be played (README.md, \"The family's data\")." >&2
fi

if ! git rev-parse --git-dir &> /dev/null; then
    echo "  [!!] Not a git repository yet: run 'git init -b main', then this script again for the git hooks." >&2
elif [ ! -f .pre-commit-config.yaml ]; then
    echo "  [!!] No .pre-commit-config.yaml: git hooks skipped." >&2
elif command -v pre-commit &> /dev/null; then
    pre-commit install --install-hooks
    # A new branch must never track origin/main: a later plain `git push` would land on main
    git config branch.autoSetupMerge false
    echo "  [ok] Pre-commit hooks installed (see .pre-commit-config.yaml)"
else
    echo "  [!!] pre-commit not found, so nothing here stops the family's data from being committed. Install it (pipx install pre-commit), then run this script again." >&2
fi

echo ""
echo "  family-quiz: setup complete"
echo ""
echo "  Play:"
echo "    ./scripts/run.sh prod"
echo ""
echo "End of script '${BASH_SOURCE[0]}'"
