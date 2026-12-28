<p align="center">
  <img src="docs/images/hero.webp" alt="Family Quiz: a question on the television, the host's phone on the left and a player's phone on the right" width="100%">
</p>

<p align="center">
  <a href="https://github.com/albertobaraza/family-quiz/actions/workflows/test.yml"><img src="https://github.com/albertobaraza/family-quiz/actions/workflows/test.yml/badge.svg?branch=main" alt="Night test"></a>
  <a href="https://github.com/albertobaraza/family-quiz/releases"><img src="https://img.shields.io/github/v/release/albertobaraza/family-quiz?label=release&color=f2c14e" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/runs%20on-Docker-2563d9" alt="Runs on Docker">
  <img src="https://img.shields.io/badge/game%20language-Spanish-c93445" alt="The game is in Spanish">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-8d9db5" alt="MIT license"></a>
</p>

**Turn the living room into a TV quiz show.** The PC puts the game on the television, everyone scans a QR and answers from
their phone. No app to install, no accounts, and it all stays on your home wifi.

[**Quick start**](#quick-start) · [Playing](docs/PLAYING.md) · [Your own questions](docs/QUESTIONS.md) · [Contributing](CONTRIBUTING.md)

## A night in two rounds

**First, everyone against everyone.** Scan, pick your name and answer before the time runs out. The podium decides who goes on.

| The waiting room | The podium |
| :---: | :---: |
| <img src="docs/images/waiting-room.webp" alt="The waiting room on the TV: a QR, a code and the players who are in"> | <img src="docs/images/podium.webp" alt="The podium, with the three best players and everyone's points"> |

**Then, the hot seat.** The three best climb a ladder of ten questions, one at a time, with three lifelines. One miss and it is over.
The rest are the audience, and vote from their phones when asked for help.

| The ladder | The winner |
| :---: | :---: |
| <img src="docs/images/ladder.webp" alt="A ladder question on the TV, with the audience's vote below the answers"> | <img src="docs/images/winner.webp" alt="The winner's name in lights, with the prize"> |

You can also play either round on its own.

## Every phone has a part

<p align="center">
  <img src="docs/images/phones.webp" alt="Four phones: picking a name, answering, voting to help a contestant, and hosting the game" width="100%">
</p>

One phone can be the **host**: it reads the questions, reveals the answers and runs the whole show with a swipe. With nobody to host,
a [voice-over](docs/QUESTIONS.md#reviewing-and-adding-questions) can do it, once you have made its audio with `./scripts/run.sh voice`.

## Make it about your family

<img src="docs/images/photo-question.webp" alt="A question with a photo on the TV" width="440" align="right">

It comes with 120 general questions, from the 60s to the 2010s. The best ones are yours: add questions with **photos, videos and
songs**, and show the memory behind each answer.

Your questions and photos live in a folder that git ignores, and are only ever served inside your home.

[How to add your own questions →](docs/QUESTIONS.md)

<br clear="both">

## Quick start

You need a PC with [Docker](https://docs.docker.com/get-docker/) and Bash, connected to the TV, and phones on the same wifi.

```bash
git clone https://github.com/albertobaraza/family-quiz.git
cd family-quiz
bash scripts/setup.sh
./scripts/run.sh prod
```

1. The game opens at <http://localhost:8091>. Put it on the TV, in full screen (F).
2. Optional: open «Anfitrión», at the top right, and scan its QR with the host's phone.
3. Press «Crear la sala».
4. Everyone scans the QR, and the show begins.

The first start needs internet, to build the image. After that, a game does not. If a phone cannot get in or the PC restarts in the middle of a
game, see [If something goes wrong](docs/PLAYING.md#if-something-goes-wrong).

## Learn more

| | |
| --- | --- |
| [Playing](docs/PLAYING.md) | The host, the keys, a night without surprises, and how it works inside |
| [Questions](docs/QUESTIONS.md) | Your own questions, photos, songs and voice-over, and how to review them |
| [Contributing](CONTRIBUTING.md) | The tests, the git hooks and the releases |
| [Changelog](CHANGELOG.md) | What is new in each version |

The people in the screenshots are invented.

## Licence

[MIT](LICENSE). The two fonts in `public/fonts/`, Bricolage Grotesque and Limelight, have their own, the SIL Open Font License, next to them.
