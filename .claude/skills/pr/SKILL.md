---
name: pr
description: Open a pull request for the current branch, or refresh the description of the one it has. Use for "open a PR", "create a pull request" or "update the PR". Not for merging.
allowed-tools: Bash(git status *) Bash(git log *) Bash(git diff *) Bash(git branch *) Bash(git fetch *) Bash(gh pr *) Bash(gh issue view *) Bash(./scripts/run.sh test) Bash(./scripts/release-metadata.sh *) AskUserQuestion
---

# Pull request

1. On `main`, stop: it needs a branch. See if the branch has an open one: `gh pr list --head <branch> --json number,url`.
2. Read every commit and the diff since `main`, not only the last one. Everything in a pull request is public: nothing of the family's
   in the title, the text or a screenshot.
3. Run `./scripts/run.sh test`, `./scripts/release-metadata.sh check` and `./scripts/release-metadata.sh check-unreleased origin/main`. If the
   last one fails, the branch needs the `changelog` skill first.
4. If the branch is not on GitHub, or is behind your commits, ask before pushing it.
5. Write a title of under 70 characters and the text of `.github/pull_request_template.md`. The test plan has only what a person must
   look at. If the branch starts with the number of an issue that exists, open with `Resolves #<number>`.
6. Show it, and after a yes, `gh pr create --base main --assignee @me`, or `gh pr edit` if there was one. Give its link.

Never merge: a merge to `main` publishes a release.
