#!/bin/sh
# Starts the Trello MCP server with credentials from .env (never committed).
cd "$(dirname "$0")/.." || exit 1
[ -f .env ] || { echo "Missing .env (copy .env.example)" >&2; exit 1; }
set -a; . ./.env; set +a
export TRELLO_BOARD_ID="${TRELLO_BOARD_ID:-VWm9lvRu}"
exec npx -y @delorenj/mcp-server-trello@1.8.1
