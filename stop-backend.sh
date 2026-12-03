#!/bin/bash
# Stop the FluxKit backend server running on port 3000.

echo "Stopping backend server (port 3000)..."

PID=$(lsof -ti tcp:3000 2>/dev/null)

if [ -z "$PID" ]; then
  echo "No process found on port 3000."
else
  echo "Killing process $PID..."
  kill -9 $PID
  echo "Backend stopped."
fi
