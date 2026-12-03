#!/bin/bash
# ============================================================
# FluxKit — AWS EC2 Amazon Linux 2023 Deployment Script
# Run this script ONCE after uploading the project to EC2.
# Usage:  bash deploy.sh
# ============================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_DIR="$SCRIPT_DIR/frontend"
BACKEND_DIR="$SCRIPT_DIR/backend"

echo ""
echo "====================================================="
echo " FluxKit Production Build & Deploy"
echo " Amazon Linux 2023"
echo "====================================================="

echo ""
echo "[1/4] Building Angular frontend..."
cd "$FRONTEND_DIR"
npm ci --silent
npx ng build --configuration production
echo "      Frontend built to dist/frontend/browser/"

echo ""
echo "[2/4] Building Node.js backend..."
cd "$BACKEND_DIR"
npm ci --silent
npx tsc
echo "      Backend compiled to dist/"

echo ""
echo "[3/4] Installing Nginx config..."
sudo cp "$SCRIPT_DIR/nginx.conf" /etc/nginx/conf.d/fluxkit.conf
sudo nginx -t
sudo systemctl reload nginx
echo "      Nginx configured and reloaded"

echo ""
echo "[4/4] Starting backend with PM2..."
cd "$SCRIPT_DIR"
pm2 delete fluxkit-backend 2>/dev/null || true
pm2 start ecosystem.config.cjs
pm2 save
echo "      Backend running via PM2"

echo ""
echo "====================================================="
echo " Deployment complete!"
echo "====================================================="
