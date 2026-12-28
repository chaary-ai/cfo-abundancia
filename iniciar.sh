#!/bin/sh
# Sobe o n8n neste computador, com o fluxo dentro. Precisa do Node 24 ou mais novo.
cd "$(dirname "$0")" || exit 1
[ -f .env ] || { echo "Falta o arquivo .env. Copie o .env.example e preencha."; exit 1; }
set -a; . ./.env; set +a
export N8N_USER_FOLDER="$PWD/.n8n" N8N_LISTEN_ADDRESS=127.0.0.1 N8N_BLOCK_ENV_ACCESS_IN_NODE=false
if [ ! -f .n8n/pronto ]; then
  npx -y n8n import:workflow --input=workflow/cfo-abundancia.json && npx -y n8n publish:workflow --id=cfoAbundancia01 && touch .n8n/pronto || exit 1
fi
exec npx -y n8n start
