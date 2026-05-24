# Deployment Guide for CEMENTED Website

This guide shows how to deploy the project on a Linux VM or container behind Nginx and run it as a production web app.

## 1. Recommended environment

- Proxmox PVE VM or LXC container (Ubuntu 24.04 LTS / Debian 12 preferred)
- Static IP or domain name
- Open ports: 80 and 443
- Node.js and npm installed on the VM
- Nginx installed for proxying and HTTPS

> For the cleanest deployment, use a Debian/Ubuntu VM. If you prefer an LXC container, make sure it has network access and can install Node.js.

## 2. Copy project to the server

Option 1: clone from Git if your project is in a repository:

```bash
cd /opt
sudo git clone <your-repo-url> cemented-website
cd cemented-website
```

Option 2: copy from your local machine:

```bash
scp -r "C:/Users/leano/Documents/CEMENTED WEBSITE" user@your-vm-ip:/opt/cemented-website
```

Option 3: use `rsync`:

```bash
rsync -avz "C:/Users/leano/Documents/CEMENTED WEBSITE/" user@your-vm-ip:/opt/cemented-website/
```

## 3. Install prerequisites

SSH into the VM and run:

```bash
sudo apt update
sudo apt install -y curl git nginx certbot python3-certbot-nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

## 4. Install app dependencies and build

On the VM:

```bash
cd /opt/cemented-website
npm install
npm run build
```

## 5. Prepare environment variables

Create a `.env` file in the project root and fill in your production values. Example:

```env
PORT=5001
NODE_ENV=production

VITE_DPO_MERCHANT_ID=your_dpo_merchant_id

DPO_MERCHANT_ID=your_dpo_merchant_id
DPO_SERVICE_ID=your_dpo_service_id
DPO_MAC_KEY=your_dpo_mac_key
DPO_BASE_URL=https://payments.dpo.co.ke/hosted/pay
DPO_RETURN_URL=https://yourdomain.com/
DPO_CANCEL_URL=https://yourdomain.com/

ADMIN_USERNAME=admin
ADMIN_EMAIL=admin@cemented.com
ADMIN_PASSWORD=secure-password
```

## 6. Systemd service

Use the provided systemd service file at `deploy/cemented.service`.

Copy it to `/etc/systemd/system/cemented.service` and enable it:

```bash
sudo cp deploy/cemented.service /etc/systemd/system/cemented.service
sudo systemctl daemon-reload
sudo systemctl enable cemented.service
sudo systemctl start cemented.service
sudo systemctl status cemented.service
```

## 7. Nginx configuration

Use the sample Nginx config `deploy/nginx-cemented.conf`.

Copy it into `/etc/nginx/sites-available/cemented` and enable it:

```bash
sudo cp deploy/nginx-cemented.conf /etc/nginx/sites-available/cemented
sudo ln -s /etc/nginx/sites-available/cemented /etc/nginx/sites-enabled/cemented
sudo nginx -t
sudo systemctl reload nginx
```

Then visit your domain in the browser.

## 8. HTTPS with Certbot

Run:

```bash
sudo certbot --nginx -d yourdomain.com
```

Follow the prompts and make sure Certbot renews automatically.

## 9. Useful commands

```bash
sudo systemctl restart cemented.service
sudo systemctl stop cemented.service
sudo systemctl status cemented.service
sudo pm2 status
```

If you use PM2 instead of systemd:

```bash
cd /opt/cemented-website
pm2 start server.js --name cemented
pm2 save
pm2 startup
```

## 10. Validate the site

- `http://yourdomain.com` should show the app
- API calls should proxy to `http://127.0.0.1:5001`
- DPO checkout should redirect to `payments.dpo.co.ke`

---

## Troubleshooting

- If the app is blank: verify `npm run build` completed and `dist/` exists
- If Nginx errors: run `sudo nginx -t`
- If the service fails: check `sudo journalctl -u cemented.service -f`
- If DPO fails: validate your `.env` credentials and return/cancel URLs
