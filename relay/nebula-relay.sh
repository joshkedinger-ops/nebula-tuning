#!/usr/bin/env bash
# Manage Nebula Route clients on this relay.
#   sudo nebula-relay add <client public key>   adds a PC and prints its connection code
#   sudo nebula-relay remove <client public key>
#   sudo nebula-relay list
set -euo pipefail
WG_DIR=/etc/wireguard
CONF=$WG_DIR/nebula.conf
NET=10.66.0
PORT=51820

[[ $EUID -eq 0 ]] || { echo "Run as root (sudo)." >&2; exit 1; }
cmd=${1:-}; key=${2:-}

valid_key() { [[ "$1" =~ ^[A-Za-z0-9+/]{42}[AEIMQUYcgkosw480]=$ ]]; }

case "$cmd" in
  add)
    valid_key "$key" || { echo "That doesn't look like a WireGuard public key." >&2; exit 1; }
    if grep -q "PublicKey = $key" $CONF; then
      ip=$(awk -v k="$key" '$0=="PublicKey = "k {found=1} found && /AllowedIPs/ {print $3; exit}' $CONF | cut -d/ -f1)
    else
      used=$(grep -oP "AllowedIPs = $NET\.\K[0-9]+" $CONF || true)
      n=2; while echo "$used" | grep -qx "$n"; do n=$((n+1)); done
      (( n < 255 )) || { echo "Relay is full (253 clients)." >&2; exit 1; }
      ip="$NET.$n"
      printf '\n[Peer]\nPublicKey = %s\nAllowedIPs = %s/32\n' "$key" "$ip" >> $CONF
      wg set nebula peer "$key" allowed-ips "$ip/32"
    fi
    public_ip=$(curl -fsS4 https://api.ipify.org || curl -fsS4 https://ifconfig.me)
    json=$(printf '{"v":1,"e":"%s:%s","k":"%s","a":"%s/32"}' "$public_ip" "$PORT" "$(cat $WG_DIR/server.pub)" "$ip")
    code="NR1-$(printf '%s' "$json" | base64 -w0 | tr '+/' '-_' | tr -d '=')"
    echo "Connection code for this PC (paste it into Nebula > Ping Lab > Nebula Route):"
    echo
    echo "$code"
    ;;
  remove)
    valid_key "$key" || { echo "Not a key." >&2; exit 1; }
    wg set nebula peer "$key" remove || true
    # Drop the [Peer] block that holds this key.
    awk -v k="$key" 'BEGIN{RS="";ORS="\n\n"} !index($0,"PublicKey = "k)' $CONF > $CONF.new && mv $CONF.new $CONF && chmod 600 $CONF
    echo "Removed."
    ;;
  list)
    wg show nebula
    ;;
  *)
    echo "Usage: nebula-relay add|remove <client public key> | list" >&2; exit 1 ;;
esac
