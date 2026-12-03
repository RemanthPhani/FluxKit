#!/bin/bash
# Start the FluxKit backend server.
# Works from any location — paths are resolved relative to this script.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Starting backend server..."
cd "$SCRIPT_DIR/backend" || { echo "ERROR: backend folder not found."; exit 1; }
npm run dev
