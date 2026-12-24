#!/usr/bin/env bash
# Nebula Route relay: turns a fresh Ubuntu server (e.g. Oracle Cloud Always Free, US East Ashburn) into a WireGuard
# relay for Fortnite traffic. Run once as root:
#
#   curl -fsSL <raw url of this file> | sudo bash        (or copy the file over and: sudo bash setup.sh)
#
# Then add each PC with:   sudo nebula-relay add <public key shown in Nebula>
# It prints a connection code to paste into Nebula > Ping Lab > Nebula Route.
#
# What it does: installs WireGuard, creates interface "nebula" on 10.66.0.1/24, UDP port 51820, NATs client traffic
# out of the server's internet interface, and opens UDP 51820 in the server's own firewall. In Oracle Cloud you also
# have to allow UDP 51820 in the VCN Security List (see docs/NEBULA-ROUTE.md).
set -euo pipefail

PORT=51820
NET=10.66.0
WG_DIR=/etc/wireguard
CONF=$WG_DIR/nebula.conf

if [[ $EUID -ne 0 ]]; then echo "Run as root (sudo)." >&2; exit 1; fi

echo "==> Installing WireGuard"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y wireguard iptables iptables-persistent curl

echo "==> Enabling IP forwarding"
echo "net.ipv4.ip_forward=1" > /etc/sysctl.d/99-nebula-relay.conf
sysctl -p /etc/sysctl.d/99-nebula-relay.conf

IFACE=$(ip -4 route show default | awk '{print $5; exit}')
if [[ -z "$IFACE" ]]; then echo "No default route found." >&2; exit 1; fi

mkdir -p $WG_DIR
chmod 700 $WG_DIR
if [[ ! -f $WG_DIR/server.key ]]; then
  umask 077
  wg genkey > $WG_DIR/server.key
  wg pubkey < $WG_DIR/server.key > $WG_DIR/server.pub
fi

if [[ ! -f $CONF ]]; then
  echo "==> Writing $CONF"
  umask 077
  cat > $CONF <<EOF
[Interface]
Address = $NET.1/24
ListenPort = $PORT
PrivateKey = $(cat $WG_DIR/server.key)
# Games are sensitive to fragmentation: clamp TCP MSS and keep UDP below the tunnel MTU.
PostUp = iptables -t nat -A POSTROUTING -s $NET.0/24 -o $IFACE -j MASQUERADE; iptables -A FORWARD -i nebula -j ACCEPT; iptables -A FORWARD -o nebula -m state --state RELATED,ESTABLISHED -j ACCEPT; iptables -t mangle -A FORWARD -p tcp --tcp-flags SYN,RST SYN -j TCPMSS --clamp-mss-to-pmtu
PostDown = iptables -t nat -D POSTROUTING -s $NET.0/24 -o $IFACE -j MASQUERADE; iptables -D FORWARD -i nebula -j ACCEPT; iptables -D FORWARD -o nebula -m state --state RELATED,ESTABLISHED -j ACCEPT; iptables -t mangle -D FORWARD -p tcp --tcp-flags SYN,RST SYN -j TCPMSS --clamp-mss-to-pmtu
EOF
fi

echo "==> Opening UDP $PORT in the server firewall"
# Oracle's Ubuntu images ship with a REJECT rule in INPUT; insert ours above it.
iptables -C INPUT -p udp --dport $PORT -j ACCEPT 2>/dev/null || iptables -I INPUT 1 -p udp --dport $PORT -j ACCEPT
netfilter-persistent save

echo "==> Installing the nebula-relay command"
install -m 755 "$(dirname "$0")/nebula-relay" /usr/local/bin/nebula-relay 2>/dev/null || {
  # Piped through curl: no local copy next to this script. Fetch it from the same place.
  if [[ -n "${NEBULA_RELAY_URL:-}" ]]; then curl -fsSL "$NEBULA_RELAY_URL" -o /usr/local/bin/nebula-relay && chmod 755 /usr/local/bin/nebula-relay;
  else echo "Copy nebula-relay to /usr/local/bin/ yourself." >&2; fi
}

systemctl enable --now wg-quick@nebula
echo
echo "Relay is running. Server public key: $(cat $WG_DIR/server.pub)"
echo "Next: in Nebula, open Ping Lab > Nebula Route, copy your PC key, then run:"
echo "  sudo nebula-relay add <your PC key>"
