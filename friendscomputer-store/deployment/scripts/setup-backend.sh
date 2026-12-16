#!/usr/bin/env bash
# Run on the BACKEND EC2 (Amazon Linux 2023, private subnet), from the repo root:
#   bash deployment/scripts/setup-backend.sh
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/../.." && pwd)"

echo "==> Installing Node.js, Git and the MySQL client"
sudo dnf install -y nodejs git mariadb105

echo "==> Installing backend packages"
cd "$REPO_DIR/backend"
npm ci --omit=dev

if [ ! -f .env ]; then
  cp .env.example .env
  echo "!! Created backend/.env from .env.example. Fill in DB_HOST, DB_PASSWORD, JWT_SECRET and S3_BUCKET, then re-run."
  exit 1
fi

echo "==> Installing PM2 and starting the API"
sudo npm install -g pm2
pm2 start "$REPO_DIR/deployment/pm2/ecosystem.config.cjs"
pm2 save
echo "==> Run the command below so the API starts after a reboot:"
pm2 startup systemd -u "$USER" --hp "$HOME" | tail -1

sleep 2
curl -s http://localhost:5000/api/health && echo
