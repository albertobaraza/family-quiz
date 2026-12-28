# shellcheck shell=bash
# What docker-compose.yml takes from this machine: reads .env and exports what it sets, and works out the rest. It is sourced,
# never run, and from the repo's root, so the script that sources it has already done `cd "$(dirname "${BASH_SOURCE[0]}")/.."`.
if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  source ./.env
  set +a
fi

export PHONE_PORT="${PHONE_PORT:-8090}" SCREEN_PORT="${SCREEN_PORT:-8091}"
HOST_UID="$(id -u)"
HOST_GID="$(id -g)"
export HOST_UID HOST_GID

# This machine's address on the wifi, which the QR points at: a container only sees Docker's own network. The wifi first, then a
# cable, never a bridge of Docker's or a VPN. LAN_IP in .env, or in front of the command, says it by hand.
detect_lan_ip() {
  command -v ip >/dev/null || return 0
  ip -4 -o addr show up scope global | awk '
    $2 ~ /^(docker|br-|veth|virbr|tun|tap|wg|ppp|tailscale|zt)/ { next }
    { split($4, a, "/"); rank = $2 ~ /^wl/ ? 1 : $2 ~ /^(en|eth)/ ? 2 : 3; if (!best || rank < best) { best = rank; ip = a[1] } }
    END { print ip }'
}
if [ -z "${LAN_IP:-}" ]; then LAN_IP="$(detect_lan_ip)"; fi
export LAN_IP
