#!/usr/bin/env bash
# Run on the FRONTEND EC2 (Amazon Linux 2023, public subnet), from the repo root:
#   bash deployment/scripts/setup-frontend.sh <backend-private-ip>
set -euo pipefail

BACKEND_IP="${1:?Usage: setup-frontend.sh <backend-private-ip>}"
REPO_DIR="$(cd "$(dirname "$0")/../.." && pwd)"

echo "==> Installing Node.js, Git and Nginx"
sudo dnf install -y nodejs git nginx

echo "==> Building the React app"
cd "$REPO_DIR/frontend"
npm ci
npm run build

echo "==> Publishing the build to Nginx"
sudo rm -rf /usr/share/nginx/html/*
sudo cp -r dist/* /usr/share/nginx/html/

echo "==> Writing the Nginx site config"
sed "s/<backend-private-ip>/${BACKEND_IP}/" "$REPO_DIR/deployment/nginx/friendscomputer.conf" \
  | sudo tee /etc/nginx/conf.d/friendscomputer.conf > /dev/null

sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl reload nginx

echo "==> Checking the API through Nginx"
curl -s http://localhost/api/health && echo
