#!/bin/bash
# Start the FluxKit frontend dev server.
# Works from any location — paths are resolved relative to this script.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Starting frontend server..."
cd "$SCRIPT_DIR/frontend" || { echo "ERROR: frontend folder not found."; exit 1; }
npx ng serve --proxy-config proxy.conf.json
