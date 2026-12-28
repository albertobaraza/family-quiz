# Contributing

[docs/PLAYING.md](docs/PLAYING.md), in Spanish, says how to run a game and [CLAUDE.md](CLAUDE.md) how the code is organised and which rules are not negotiable.

## Setup

```bash
bash scripts/setup.sh
```

It needs Docker. The git hooks also need Python 3 and [pre-commit](https://pre-commit.com) (`pipx install pre-commit`): install it
first, because without them nothing on your machine stops the family's data from being committed.

## The family's data

This repo is public. Questions, names, photos, songs and saved games of a real family live in `data/`, which git ignores, and
nothing of them goes in the code, a test, a comment, a commit message or a pull request. Examples are invented.

`scripts/check-family-data.py` holds it on every commit. It takes the names, questions, answers and file names from your own
`data/` and looks for them in what you are committing. It is a net, not a proof: it does not see a fact told in other words, nor what
is in a picture: the screenshots in `docs/images/` are of a game with invented people, and without your `data/`. CI has
no `data/`, so there it checks only the paths.

## Branches and commits

- Nobody commits or pushes to `main`: it is reached by merging a pull request that has passed CI.
- Branches are `<issue-or-NO-ISSUE>/<short-description>`, such as `NO-ISSUE/louder-drum-roll`.
- Every commit is one line, `<type>: <description>`, with a type of `feat`, `fix`, `chore`, `docs`, `refactor`, `style` or `test`, and
  never a `Co-Authored-By` trailer.

| Hook | When | What it does |
| --- | --- | --- |
| `check-yaml`, `check-json`, `check-merge-conflict`, `check-added-large-files`, `end-of-file-fixer`, `trailing-whitespace` | commit | File hygiene |
| `no-commit-to-branch` | commit | No commit to `main` |
| `family-data`, `family-data-message` | commit | Nothing of the family's data, in the files or the message |
| `commit-message` | commit | The commit style |
| `no-push-to-main` | push | No push to `main` |

## Tests

```bash
./scripts/run.sh test
```

It plays a whole night against the real server. Run it before you push: no hook does.

## Changelog and releases

A change to what is played (the server, the pages, the questions, the images) needs an entry at the top of
[CHANGELOG.md](CHANGELOG.md) and its version in `package.json` and `package-lock.json`: major for a breaking change, minor for something
new, patch for the rest. Docs, tests and tooling need none. Merging to `main` publishes the GitHub release by itself.

## Pull requests

CI runs the night test, builds and starts the image, audits the dependencies, and checks the version, the commit messages, the files,
the scripts, the workflows and that there are no secrets. `scripts/protect-main.sh` is the rule that makes `main` wait for it.
Dependabot opens one pull request a week.

The skills in `.claude/skills/` (`commit`, `changelog`, `pr`, `run`) do these steps with Claude Code.
