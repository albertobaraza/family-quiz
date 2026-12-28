#!/usr/bin/env bash
# Runs Family Quiz, always containerized, via docker-compose.yml.
#
#   ./scripts/run.sh               the dev server, which restarts when the server's code changes (default)
#   ./scripts/run.sh dev
#   ./scripts/run.sh prod          the image the quiz is played with: use this one on the night
#   ./scripts/run.sh review        the questions, to read and correct before the night, on the PC
#                                 or on several phones at once, with nothing of the game in sight
#   ./scripts/run.sh test          a whole night with 20 simulated phones, on temporary data
#   ./scripts/run.sh voice         makes the audio files of the questions that have none yet; --all makes every one again
#
# dev, prod and review open their page, http://localhost:8091 (on this machine only), and keep this machine awake while they run. The phones come in by
# the QR it shows, http://<this machine>:8090. They first take down every container of the project, whichever mode started it; a
# game that was under way goes on where it was, since it is saved in data/ at every step. test and voice leave a running game alone.
#
# .env (never committed) may set PHONE_PORT, SCREEN_PORT and LAN_IP (scripts/load-env.sh). NO_BROWSER=1 opens no page.

set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_DIR"
# shellcheck source=load-env.sh
source ./scripts/load-env.sh

MODE="${1:-dev}"
if [ $# -gt 0 ]; then shift; fi

require_docker() {
    if ! docker compose version &>/dev/null; then
        echo "Docker, with its compose plugin, not found. Install it: https://docs.docker.com/get-docker/" >&2
        exit 1
    fi
}

# The folders the containers mount, made here as this user: Docker would make them as root. The voice-over comes packed.
make_mount_points() {
    mkdir -p node_modules data/media
    if [ ! -d data/voice ] && [ -f data/voice.tar ]; then tar xf data/voice.tar -C data; fi
    mkdir -p data/voice
}

clean_start() {
    docker compose down --remove-orphans --volumes
}

open_screen() {
    if [ -n "${NO_BROWSER:-}" ] || ! command -v xdg-open >/dev/null || ! command -v curl >/dev/null; then return 0; fi
    (
        for _ in $(seq 120); do
            if curl -sf "http://localhost:$SCREEN_PORT/healthz" >/dev/null; then
                xdg-open "http://localhost:$SCREEN_PORT" >/dev/null 2>&1
                break
            fi
            sleep 0.5
        done
    ) &
}

start() {
    require_docker
    make_mount_points
    # Build before taking anything down: a build that fails (no internet, a full disk) leaves a running game alone, and the
    # image built before is the one that starts
    docker compose build "$1" || echo "The build failed: starting the image built before." >&2
    clean_start
    if [ -z "$LAN_IP" ]; then
        echo "This machine's address on the wifi was not found, so the QR will not work. Say it by hand: LAN_IP=192.168.1.20 $0 $MODE" >&2
    fi
    open_screen
    local awake=()
    if command -v systemd-inhibit >/dev/null && systemd-inhibit --what=idle:sleep true 2>/dev/null; then
        awake=(systemd-inhibit --what=idle:sleep --who="Family Quiz" --why="A game is on")
    fi
    exec "${awake[@]}" docker compose up "$1"
}

case "$MODE" in
    dev) start app-dev ;;
    prod) start app-prod ;;
    review) start app-review ;;
    test)
        require_docker
        make_mount_points
        docker compose run --rm --no-deps --build app-dev npm test
        ;;
    voice)
        require_docker
        make_mount_points
        docker compose build app-dev voice
        docker compose run --rm --no-deps -T app-dev node scripts/voice/texts.js | docker compose run --rm -T voice "$@"
        ;;
    *)
        echo "Unknown mode '$MODE'. Use dev, prod, review, test or voice." >&2
        exit 2
        ;;
esac
