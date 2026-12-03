#!/bin/bash
# Stop the FluxKit frontend server running on port 4200.

echo "Stopping frontend server (port 4200)..."

PID=$(lsof -ti tcp:4200 2>/dev/null)

if [ -z "$PID" ]; then
  echo "No process found on port 4200."
else
  echo "Killing process $PID..."
  kill -9 $PID
  echo "Frontend stopped."
fi
