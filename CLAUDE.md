# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

A quiz for family nights at home: a Node server, plain HTML/CSS/JS pages with no build step, and SQLite, in containers, on the
home wifi. It is not deployed anywhere, and this repo is public. The interface, the questions and the code's identifiers are in Spanish, and so are
the README, its images, `docs/PLAYING.md` and `docs/QUESTIONS.md`, which are for who plays; the other docs and the scripts are in English.

## Setup

```bash
bash scripts/setup.sh
```

## Commands

```bash
./scripts/run.sh [dev|prod|review|test|voice]   # nothing needs Node on the host
```

## Architecture

- `server/game.js`: the rules and the state of a game, with no network in it. `server/index.js`: the two ports and the
  WebSocket. `server/banks.js`: reads and checks the CSVs. `server/review.js` with `public/review.*`: the page to correct them. `server/store.js`: saved games.
- `public/screen.*` is the television, `public/phone.*` the players and the presenter, `public/voice-lines.js` what the voice-over
  says besides the questions.
- `tests/night.test.js` plays a whole night against the real server, with a lost wifi and a killed server on the way.

### Rules that are not negotiable

- **The family's data stays in `data/`**: never in git, in the image, in a test or in a log. The repo has no question, name or photo
  of theirs.
- **The phones' port never serves the television's page, the family's files or the controls.** It is the one port published beyond
  127.0.0.1, unlike the other projects', because the phones have to reach it. Which port a connection came in by decides what it
  may do, and not its address, which Docker can rewrite. The night test holds it. The one
  exception is a review (`server/review.js`), which gives the questions, never the photos, to who has the key in the PC's QR.
- **The right answer is not sent to any screen until the question is closed.** The night test holds it. The one exception is the
  host's phone in the Millonario, which gets it as `q.pista` while the question is played, for a faint dot beside it; never the
  TV, the contestant or the audience, and never in the quick round.
- **A game never depends on the internet.** No CDN, no web font, no outside call from the server or the pages.

## Conventions

- Every script in `scripts/` is in English and kebab-case, and every way of running the app is a mode of `scripts/run.sh`.
- Version in `package.json` and the top entry of `CHANGELOG.md` match.
- `scripts/check-family-data.py` looks for the family's data in every commit; it needs pre-commit installed (`CONTRIBUTING.md`).
- Commits are one line, `<type>: <description>`. Never commit or push to `main`, and never add a `Co-Authored-By` trailer.
