# Playing

How to run a game night, and what to do when something goes wrong. The [README](../README.md) has the quick start.

## Start

```bash
./scripts/run.sh prod     # the quiz, as it is played
./scripts/run.sh          # the dev server: restarts when the server's code changes, and reloads open pages when public/ does
```

It opens <http://localhost:8091>; the phones come in with the QR in the waiting room. Ctrl+C stops it.

## During the game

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
- **On the night:** the TV as the display and the sound output, and one tab of <http://localhost:8091> only: running `prod`
  again opens another, so close the old one (or both speak), or run `NO_BROWSER=1 ./scripts/run.sh prod`. Leave the terminal
  open; `review` and `dev` stop the game while they run.

## If something goes wrong

- **A phone comes back and its name is taken** (another browser, a private tab, another phone): free the name, on the host's
  phone under «Más» with two taps, or in the waiting room with Shift+click on the PC, and pick it again; the points stay.
- **The program stops or the PC restarts:** run `./scripts/run.sh prod` again. The game goes on where it was, paused (P goes on),
  and the phones come back by themselves.
- **The phones do not load the page:** they must be on the same wifi, not a guest network. If the address under the QR is not this
  machine's, say it: `LAN_IP=192.168.1.20 ./scripts/run.sh prod`.
- **A port is taken:** set `PHONE_PORT` or `SCREEN_PORT` in `.env`.

## How it works

One Node server holds the game and decides everything: the state, the clock, the points and who may answer. The television's page
and the phones' only show what it sends them over a WebSocket. It listens on two ports: the television's (8091), published to
this machine only, runs the game and shows the family's photos; the phones' (8090) is the one the wifi can reach.

The questions are rows of two CSV files, read at start: `content/general.csv`, in the repo, and `data/family.csv`, which is not.
Every step of a game is saved in SQLite (`data/games.db`), so a restart goes on where it was.
