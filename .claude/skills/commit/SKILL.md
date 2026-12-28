---
name: commit
description: Commit the current work in this repo's style. Use when the user says "commit", "commit the changes", "save the changes" or similar.
allowed-tools: Bash(git status *) Bash(git diff *) Bash(git log *) Bash(git branch *) Bash(git switch *) Bash(git add *) Bash(git commit *) AskUserQuestion
---

# Commit

1. Read `git status` and the whole `git diff`, new files included.
2. This repo is public. Look for anything of the family's: a name, a question, an answer, a photo, a fact told in other words. The
   hook only finds what is written as it is in `data/`. If there is something, stop and say in which file, without copying it.
3. On `main`, start a branch first: `git switch -c <issue-or-NO-ISSUE>/<short-description> --no-track`. Ask for the issue number if the
   user has not said it. Never commit to `main`.
4. Group the changes into commits of one concern each, and show the list. Ask for a yes unless the user already gave it.
5. For each one, stage its files by name and commit with one line, `<type>: <description>`: `feat`, `fix`, `chore`, `docs`, `refactor`,
   `style` or `test`. Never a `Co-Authored-By` trailer.

If a hook fails, fix what it says and commit again; never use `--no-verify`. Push only if the user asks, and never to `main`.
