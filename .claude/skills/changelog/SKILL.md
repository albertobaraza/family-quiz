---
name: changelog
description: Add the CHANGELOG.md entry of the current branch and raise the version to match. Use for "changelog", "bump the version", "prepare the release", or before merging a branch that changes what is played.
allowed-tools: Bash(git log *) Bash(git show *) Bash(git diff *) Bash(git tag *) Bash(git branch *) Bash(git add *) Bash(git commit *) Bash(./scripts/release-metadata.sh *) Bash(date *) Read Edit
---

# Changelog

Merging to `main` releases the version in `package.json`, with its entry as the notes (`.github/workflows/release.yml`).

1. On `main`, stop: this runs on a branch.
2. Read `git log main..HEAD` and `git diff main...HEAD`. What counts is the net change: leave out what the branch added and then fixed
   or removed. If nothing in `SHIPPED` (`scripts/release-metadata.sh`) changed, say that no entry is needed and stop.
3. Pick the version from `main`'s (`git show main:package.json`): major for a breaking change, minor for something new, patch for the
   rest. If `main`'s version has no tag (`git tag -l`), it is not released yet: use that one and add to its entry. If this branch already
   has its own entry, rewrite it instead of adding another.
4. Write the entry above the last one, `## [X.Y.Z] - YYYY-MM-DD` with today's date, with only the sections it needs (`Added`, `Changed`,
   `Fixed`, `Removed`). Say what changes for who plays, in the style of the others. Nothing of the family's goes in it.
5. Set the version in `package.json` and in the two places at the top of `package-lock.json`, and run
   `./scripts/release-metadata.sh check`.
6. Commit the three files: `chore: bump version to X.Y.Z and update CHANGELOG`.
