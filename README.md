# family-quiz

## Purpose

A quiz for family nights at home: the PC shows the game on the television and everyone answers from their phone. It runs on the
home wifi alone, with no accounts, and no internet once the images are built.

## How it works

One Node server holds the game and decides everything: the state, the clock, the points and who may answer. The television's page
and the phones' only show what it sends them over a WebSocket. It listens on two ports: the television's (8091), published to
this machine only, runs the game and shows the family's photos; the phones' (8090) is the one the wifi can reach.

The questions are rows of two CSV files, read at start: `content/general.csv`, in the repo, and `data/family.csv`, which is not.
Every step of a game is saved in SQLite (`data/games.db`), so a restart goes on where it was.

## Setup

```bash
bash scripts/setup.sh
```

Checks Docker, the one thing it needs, and installs the git hooks if [pre-commit](https://pre-commit.com) is there.

## Run

```bash
./scripts/run.sh prod     # the quiz, as it is played
./scripts/run.sh          # the dev server: restarts when the server's code changes, and reloads open pages when public/ does
```

It opens <http://localhost:8091>; the phones come in with the QR in the waiting room. Ctrl+C stops it.

- **Host (anfitrión):** an app setting, not a game one. «Anfitrión» at the top right of the start screen shows the host's QR;
  it hides by itself once that phone connects, and that phone stays the host for every game, even after a restart. Pair it in the
  phone's usual browser, not a private tab, and do not join a game from it: that unpairs it (M shows a new QR). From that phone the host creates rooms and
  runs the whole game, with everything the PC can do; the answers can be shown all at once or one by one, and after the time is up
  the right one waits for the host. The same panel switches to the voice-over instead of a host. During a game, M shows the QR.
- **Questions:** a game draws from one bank, the family's or the general one, for both rounds.
- **Keys on the PC:** space next, U next answer, R the remaining answers or repeat a memory, P pause, X void the question,
  V voice, 1/2/3 lifelines, N the contestant will not play, B sound on or off, F full screen. The controls hide until the mouse
  moves.
- **Ending a game halfway:** «Terminar partida», on the PC or the host's phone, tapped twice, takes everyone back to the menu. If
  it was a mistake, «Recuperar la última partida» on the start screen brings it back, paused and with its points, until a new room
  is created or the program restarts.
- **A phone comes back and its name is taken** (another browser, a private tab, another phone): free the name, on the host's
  phone under «Más» with two taps, or in the waiting room with Shift+click on the PC, and pick it again; the points stay.
- **The program stops or the PC restarts:** run `./scripts/run.sh prod` again. The game goes on where it was, paused (P goes on),
  and the phones come back by themselves.
- **On the night:** the TV as the display and the sound output, and one tab of <http://localhost:8091> only: running `prod`
  again opens another, so close the old one (or both speak), or run `NO_BROWSER=1 ./scripts/run.sh prod`. Leave the terminal
  open; `review` and `dev` stop the game while they run.
- **The phones do not load the page:** they must be on the same wifi, not a guest network. If the address under the QR is not this
  machine's, say it: `LAN_IP=192.168.1.20 ./scripts/run.sh prod`.
- **A port is taken:** set `PHONE_PORT` or `SCREEN_PORT` in `.env`.

## The family's data

All of it is in `data/`, which is in neither git nor the image. Restart after changing any of it.

| File | What it is |
| --- | --- |
| `family.csv` | The questions. Optional columns are described under «Questions with photos, videos and songs» below, plus `comentario` (said and shown with the answer) and `no_despues_de` (questions that give each other away) |
| `people.json` | Who can be picked on the phones; `abuelo` marks the grandparents |
| `family-photo.jpg` | Not shown since 1.1.0: the closing sentence keeps the winner's background |
| `waiting-music.mp3` | Optional: a song that loops on the TV's start screen and in the waiting room while people wait (also `.m4a`, `.ogg`); the TV has a play and pause button for it, and B |
| `pronunciation.json` | Optional: how the voice-over says the words of the family's questions, as `content/pronunciation.json` does for the general ones |
| `general-notes.json` | The reviewers' notes on the general questions, written by the review page |
| `media/` | Photos, songs and videos the questions name |
| `voice/` | The voice-over, one file per text |

### Questions with photos, videos and songs

Each question has one of three shapes, which it keeps from the reading to the result so nothing on the TV jumps: plain; with a
photo or a video on the left (the question and its answers on the right); or with a song (a note above the question). Files
go in `data/media/` and are only ever sent to the TV.

| Column | What it does |
| --- | --- |
| `foto` | A photo shown with the question (jpg, png, webp, gif, avif) |
| `zoom` | For a photo: `x y scale`, such as `40 30 2`. The photo starts zoomed in on that point (in % of its width and height) and zooms out to the whole photo when the right answer is shown. Add `poco a poco` to make it zoom out while the time runs (quick round only) |
| `video` | A video shown with the question (mp4, webm, m4v, mov), played once when the question appears |
| `cancion` | A song or sound played once when the question appears (mp3, m4a, ogg, wav, aac, opus) |
| `recuerdo` | What is seen after the answer, full screen, before going on: photos and videos separated by `\|`, one after another |
| `pie` | A caption for each `recuerdo`, separated the same way; a single one goes with all of them. The voice-over reads it on photos |

A question whose photo, video or song is missing, is not of its kind, or has a `zoom` that cannot be read is not played, and
the TV's start screen lists why. A missing `recuerdo` is just skipped. The host's phone says what each question carries, can
repeat its video or song, and can pause a `recuerdo` video.

## Development

```bash
./scripts/run.sh test     # a whole night with 20 simulated phones
```

### Reviewing and adding questions

```bash
./scripts/run.sh review
```

A plain page to read, correct, add and retire questions, with a filter by person or decade, that shows nothing of the game. Several
people can review at once from their phones, with the QR of "Revisar con el móvil"; its key changes at every start. It saves
straight to the CSV files: `estado` is `bien` once a question is reviewed and `fuera` when it is not to be played, and `nota` is for
the reviewers (those on the general questions are kept in `data/general-notes.json`, out of the repo). A corrected question loses its audio until `./scripts/run.sh voice` makes it again.

By hand, add rows to either CSV; the start says which rows are wrong and why. Then `./scripts/run.sh voice` makes their audio. A
question with no audio is still shown, with a pause to read it. When a name sounds wrong, put how it is said in
`content/pronunciation.json`, or in `data/pronunciation.json` if it is a word of the family's questions, and run `./scripts/run.sh voice --all`.

[CONTRIBUTING.md](CONTRIBUTING.md) has the git hooks, the commit style and how a version is released.

## Licence

[MIT](LICENSE). The two fonts in `public/fonts/`, Bricolage Grotesque and Limelight, have their own, the SIL Open Font License, next to them.
