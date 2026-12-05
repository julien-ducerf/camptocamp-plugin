#!/usr/bin/env bash
# Recette temporaire ChatGPT : lance le kit en HTTP local + un Quick Tunnel Cloudflare, et arrête les deux ensemble.
# À lancer seulement après validation explicite de Julien. Rien n'est installé comme service ; rien ne persiste.
# Prérequis : node ≥ 20, cloudflared (brew install cloudflared). Usage : ./tester-chatgpt.sh [durée en minutes, 60 par défaut]
set -euo pipefail
cd "$(dirname "$0")"
TTL="${1:-60}"; PORT=8787
TOKEN="$(node -e 'console.log(require("crypto").randomBytes(18).toString("base64url"))')"
command -v cloudflared >/dev/null || { echo "cloudflared absent : brew install cloudflared"; exit 1; }
LOG="$(mktemp)"
E=http.mjs; [ -f "$E" ] || E=src/http.mjs   # kit autonome (fichier groupé) ou dépôt
node "$E" --port "$PORT" --token "$TOKEN" --ttl "$TTL" & NODE_PID=$!
# Le tunnel ne relaie que cette origine locale ; --no-autoupdate : pas de mise à jour en arrière-plan.
cloudflared tunnel --no-autoupdate --url "http://127.0.0.1:$PORT" >"$LOG" 2>&1 & CF_PID=$!
cleanup() { kill "$CF_PID" "$NODE_PID" 2>/dev/null || true; rm -f "$LOG"; echo; echo "Tunnel fermé, serveur arrêté. Pense à supprimer le connecteur dans ChatGPT."; }
trap cleanup EXIT INT TERM
for _ in $(seq 1 30); do URL="$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$LOG" | head -1 || true)"; [ -n "$URL" ] && break; sleep 1; done
[ -n "${URL:-}" ] || { echo "Tunnel non obtenu :"; cat "$LOG"; exit 1; }
echo; echo "URL du serveur MCP à coller dans ChatGPT (ne la partage pas) :"; echo "  $URL/mcp/$TOKEN"; echo
echo "Fermeture automatique dans $TTL min. Ctrl+C pour fermer avant."
wait "$NODE_PID"
