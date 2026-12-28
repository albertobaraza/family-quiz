#!/usr/bin/env bash
# The version and the changelog, for CI and the release:
#
#   scripts/release-metadata.sh version              the version in package.json
#   scripts/release-metadata.sh check                package.json, its lock and the top entry of CHANGELOG.md agree
#   scripts/release-metadata.sh check-unreleased REF a change since REF to what is played has a version with no release yet
#   scripts/release-metadata.sh notes                the top entry of CHANGELOG.md, without its heading

set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

# What is played: the rest (docs, tests, tooling) needs no release
SHIPPED=(server public content scripts/voice docker docker-compose.yml Dockerfile package.json scripts/run.sh scripts/load-env.sh)

json_version() { grep -m1 '"version"' "$1" | grep -oE '[0-9]+\.[0-9]+\.[0-9]+'; }
top_entry() { grep -m1 '^## \[' CHANGELOG.md | grep -oE '[0-9]+\.[0-9]+\.[0-9]+'; }

case "${1:-}" in
    version) json_version package.json ;;
    check)
        app="$(json_version package.json)" lock="$(json_version package-lock.json)" top="$(top_entry)"
        if [ "$app" != "$lock" ] || [ "$app" != "$top" ]; then
            echo "The versions differ: package.json $app, package-lock.json $lock, CHANGELOG.md $top." >&2
            exit 1
        fi
        echo "Version $app everywhere."
        ;;
    check-unreleased)
        version="$(json_version package.json)"
        if git diff --quiet "$2...HEAD" -- "${SHIPPED[@]}"; then
            echo "Nothing that is played changed: no release needed."
        elif [ -n "$(git tag -l "v$version")" ]; then
            echo "What is played changed, and v$version is already released: add an entry to CHANGELOG.md and raise the version." >&2
            exit 1
        else
            echo "v$version has no release yet."
        fi
        ;;
    notes) awk '/^## \[/ { if (seen++) exit; next } seen' CHANGELOG.md ;;
    *)
        echo "Usage: $0 version | check | check-unreleased REF | notes" >&2
        exit 2
        ;;
esac
