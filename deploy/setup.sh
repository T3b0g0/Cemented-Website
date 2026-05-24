#!/bin/bash
set -e

# Install prerequisites for an Ubuntu/Debian VM
sudo apt update
sudo apt install -y curl git nginx certbot python3-certbot-nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2

# Change this path to the project location on the VM
PROJECT_DIR=/opt/cemented-website

if [ ! -d "$PROJECT_DIR" ]; then
  echo "Project directory $PROJECT_DIR does not exist. Please clone or copy the repo first."
  exit 1
fi

cd "$PROJECT_DIR"
npm install
npm run build

echo "Deployment prerequisites are installed and the app is built."

echo "Copy deploy/cemented.service to /etc/systemd/system/cemented.service and deploy/nginx-cemented.conf to /etc/nginx/sites-available/cemented."
