---
name: run
description: Start Family Quiz to play it, or to see a change working. Use for "run the quiz", "start it", "try it" or "does it work".
allowed-tools: Bash(./scripts/run.sh *) Bash(docker compose ps *) Bash(docker compose logs *) Bash(curl *) Read
---

# Run

Everything runs in containers, through `./scripts/run.sh` (its header explains each mode):

| To | Run |
| --- | --- |
| see a change | `./scripts/run.sh dev` |
| play | `./scripts/run.sh prod` |
| correct the questions | `./scripts/run.sh review` |
| check the rules, with 20 simulated phones | `./scripts/run.sh test` |
| make the audio of new questions | `./scripts/run.sh voice` |

- `dev`, `prod` and `review` first stop whichever of them is running. See `docker compose ps`, and if a game is on, ask before.
- They do not end by themselves: start them in the background, with `NO_BROWSER=1` if nobody needs the page opened, and wait for
  <http://localhost:8091/healthz>. The TV is <http://localhost:8091> and the phones' page is on port 8090.
- With `data/` there, the screens show the family's names and photos: a screenshot of them never goes into the repo or a pull request.
- `test` uses temporary data and leaves a running game alone.
