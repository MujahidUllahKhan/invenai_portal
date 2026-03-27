# InvenAI — Vultr Deployment Guide (Step-by-Step)

## Overview

This guide deploys InvenAI on:
- **Vultr Cloud Compute VM** — runs the Express.js server + serves React frontend
- **Vultr Serverless Inference** — provides AI analysis via LLaMA 3.3 70B

Total time: ~20 minutes.

---

## Step 1: Set Up Vultr Serverless Inference

1. Go to [my.vultr.com](https://my.vultr.com/)
2. Click **Products** → **Serverless** → **Inference**
3. Click **Add Serverless Inference**
4. Give it a label: `invenai-inference`
5. Click **Add Serverless Inference**
6. Once created, go to the **Overview** tab
7. **Copy the API Key** — you'll need this in Step 3

> **Test it works**: Go to the **Prompt** tab, select a model like `llama-3.3-70b-instruct-fp8`, and type a test message. If you get a response, your inference is working!

---

## Step 2: Create a Vultr Cloud Compute VM

1. Go to **Products** → **Compute** → **Deploy Server**
2. Choose:
   - **Type**: Cloud Compute (Shared CPU)
   - **Location**: Pick one close to you
   - **Image**: Ubuntu 22.04 LTS
   - **Plan**: 1 vCPU / 1 GB RAM / 25 GB SSD ($6/month) — this is enough!
   - **Hostname**: `invenai-server`
3. Click **Deploy Now**
4. Wait 1-2 minutes for the server to provision
5. Note your **IP Address** and **Root Password** from the overview page

---

## Step 3: Set Up the Server

### SSH into your VM

```bash
# On Mac/Linux:
ssh root@YOUR_VM_IP

# On Windows (use PowerShell):
ssh root@YOUR_VM_IP
```

Enter the root password when prompted.

### Install Node.js

```bash
# Update system
apt update && apt upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs git

# Verify
node --version   # Should show v20.x.x
npm --version    # Should show 10.x.x
```

### Clone and set up the project

```bash
# Clone your repo
cd /root
git clone https://github.com/YOUR_USERNAME/invenai-portal.git
cd invenai-portal

# Install root dependencies
npm install

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install

# Go back to root
cd ..
```

### Configure environment

```bash
# Create the .env file
cp server/.env.example server/.env

# Edit it with nano
nano server/.env
```

Set these values:
```
VULTR_INFERENCE_API_KEY=your-api-key-from-step-1
VULTR_MODEL=llama-3.3-70b-instruct-fp8
PORT=80
NODE_ENV=production
```

Save: `Ctrl+O` → `Enter` → `Ctrl+X`

### Build the React frontend

```bash
cd client
npm run build
cd ..
```

This creates `client/dist/` with the production-ready React app.

### Test it

```bash
npm start
```

You should see:
```
  ◈ InvenAI Server
  → Running on http://localhost:80
  → Vultr API: ✅ Configured
  → Model: llama-3.3-70b-instruct-fp8
  → Mode: production
```

Open `http://YOUR_VM_IP` in your browser. It should load!

Press `Ctrl+C` to stop.

---

## Step 4: Keep It Running with PM2

```bash
# Install PM2 globally
npm install -g pm2

# Start the server with PM2
pm2 start server/index.js --name invenai

# Save the PM2 config so it restarts on reboot
pm2 save
pm2 startup

# Check status
pm2 status
```

Useful PM2 commands:
```bash
pm2 logs invenai      # View logs
pm2 restart invenai   # Restart the server
pm2 stop invenai      # Stop the server
pm2 monit             # Live monitoring dashboard
```

---

## Step 5: Configure Firewall (Optional but Recommended)

```bash
# Allow HTTP traffic
ufw allow 80/tcp

# Allow SSH (don't lock yourself out!)
ufw allow 22/tcp

# Enable firewall
ufw enable

# Check status
ufw status
```

---

## Step 6: Verify Everything Works

1. Open `http://YOUR_VM_IP` in your browser
2. Sign up for an account
3. Click any calculator (try "How Much Should I Order?")
4. Enter sample data and click Calculate
5. Click "Get AI Insights" — this calls Vultr Serverless Inference
6. You should see AI-generated recommendations!

### Test the API directly

```bash
# From your local machine:
curl http://YOUR_VM_IP/api/health
```

Should return:
```json
{
  "status": "ok",
  "service": "InvenAI Backend",
  "vultr_configured": true,
  "model": "llama-3.3-70b-instruct-fp8"
}
```

---

## Troubleshooting

### "Cannot connect to server"
- Check firewall: `ufw status` — port 80 should be allowed
- Check PM2: `pm2 status` — should show "online"
- Check logs: `pm2 logs invenai`

### "Vultr API error"
- Verify your API key: `cat server/.env`
- Test inference directly:
  ```bash
  curl https://api.vultrinference.com/v1/chat/models \
    -H "Authorization: Bearer YOUR_API_KEY"
  ```
- Check available models: the model name must match exactly

### "Build failed" (client)
- Make sure Node.js 18+ is installed
- Delete `node_modules` and reinstall: `rm -rf node_modules && npm install`

### Updating after code changes

```bash
cd /root/invenai-portal
git pull
cd client && npm run build && cd ..
pm2 restart invenai
```

---

## Costs Summary

| Resource | Cost | Notes |
|---|---|---|
| Cloud Compute VM (1 vCPU) | $6/month | Covered by hackathon credits |
| Serverless Inference | $0.55/M input, $2.75/M output | Covered by hackathon credits |
| Domain name (optional) | ~$10/year | Not required |

The hackathon credits cover everything for 30 days. After that, link a payment method to keep resources active.

---

## Optional: Add a Domain Name

If you have a domain:

```bash
# Install Nginx as reverse proxy
apt install -y nginx

# Configure
nano /etc/nginx/sites-available/invenai
```

Add:
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Then:
```bash
ln -s /etc/nginx/sites-available/invenai /etc/nginx/sites-enabled/
nginx -t
systemctl restart nginx
```

Point your domain's DNS A record to your Vultr VM IP.
