# ◈ InvenAI — AI-Powered Inventory Intelligence Portal

> 🏆 **LabLab AI Hackathon 2026** | ⚡ **Powered by Vultr Serverless Inference**

InvenAI is an enterprise-grade inventory management portal that turns complex operations research models (EOQ, EPQ, Newsvendor, Safety Stock, ABC Analysis) into simple, question-based tools — with AI-powered insights delivered by **Vultr Serverless Inference**.

---

## 🎯 Problem Statement

Inventory management models are powerful but inaccessible:
- Business users don't understand academic model names (EOQ? EPQ? Newsvendor?)
- Manual calculations are error-prone and time-consuming
- Results need expert interpretation to be actionable

**InvenAI solves this** by presenting tools as simple questions ("How much should I order?") and using Vultr-hosted LLMs to explain results in plain English.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────┐
│                   VULTR VM                       │
│                                                   │
│  ┌─────────────┐     ┌──────────────────────┐    │
│  │ React Client │────▶│  Express.js Server    │    │
│  │  (Vite SPA)  │     │  /api/analyze         │    │
│  │  Port 3000   │     │  Port 3001            │    │
│  └─────────────┘     └──────────┬───────────┘    │
│                                  │                │
└──────────────────────────────────┼────────────────┘
                                   │
                    ┌──────────────▼───────────────┐
                    │  Vultr Serverless Inference   │
                    │  api.vultrinference.com       │
                    │  Model: llama-3.3-70b         │
                    └──────────────────────────────┘
```

**Key Design Decisions:**
- **API key stays on server** — never exposed to the browser
- **OpenAI-compatible API** — easy to swap models
- **Single VM deployment** — Express serves both API and built React app in production

---

## ✨ Features

### 📦 7 Smart Calculators

| User-Friendly Label | Model | What It Solves |
|---|---|---|
| How Much Should I Order? | EOQ | Optimal order quantity |
| Optimal Production Batch Size | EPQ | Best manufacturing batch |
| Seasonal / One-Time Order | Newsvendor | Single-season stocking |
| Emergency Buffer Calculator | Safety Stock | Backup stock levels |
| When Should I Reorder? | Reorder Point | Reorder timing |
| Prioritize My Inventory | ABC Analysis | Item classification |
| Supplier Delivery Tracker | Lead Time | Supplier reliability |

### 🤖 AI-Powered by Vultr
- Each calculator has a **"Get AI Insights"** button
- Calls Vultr Serverless Inference (LLaMA 3.3 70B)
- Returns plain-English recommendations
- Token usage tracked per request

### 📊 Visual Results
- Metric cards, bar charts, ABC tables
- Cost comparison visualizations
- Calculation history tracking

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- Node.js 18+
- Vultr Serverless Inference subscription ([docs](https://docs.vultr.com/products/serverless/inference))

### Setup

```bash
# 1. Clone
git clone https://github.com/YOUR_USERNAME/invenai-portal.git
cd invenai-portal

# 2. Install all dependencies
npm install
cd server && npm install && cd ..
cd client && npm install && cd ..

# 3. Configure API key
cp server/.env.example server/.env
# Edit server/.env → add your VULTR_INFERENCE_API_KEY

# 4. Start both server + client
npm run dev
```

- Client: http://localhost:3000
- Server: http://localhost:3001
- API calls proxy from client → server automatically

---

## 🚀 Deploy to Vultr VM

### 1. Create a Vultr VM
- Go to [Vultr Console](https://my.vultr.com/)
- Deploy a **Cloud Compute** instance (Ubuntu 22.04, 1 vCPU / 1GB RAM is enough)
- Note the IP address

### 2. Set up the VM

```bash
# SSH into your VM
ssh root@YOUR_VM_IP

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs git

# Clone your repo
git clone https://github.com/YOUR_USERNAME/invenai-portal.git
cd invenai-portal

# Install dependencies
npm install
cd server && npm install && cd ..
cd client && npm install && cd ..

# Build the React client
npm run build

# Configure environment
cp server/.env.example server/.env
nano server/.env
# Set: VULTR_INFERENCE_API_KEY=your-key
# Set: NODE_ENV=production
# Set: PORT=80

# Start the server
npm start
```

### 3. Set up Vultr Serverless Inference
- Go to Vultr Console → Products → Serverless → Inference
- Click "Add Serverless Inference"
- Copy the **API Key** from the Overview tab
- Paste it into `server/.env`

### 4. Keep it running (PM2)

```bash
npm install -g pm2
cd /root/invenai-portal
pm2 start server/index.js --name invenai
pm2 save
pm2 startup
```

Your app is now live at `http://YOUR_VM_IP`

---

## 📁 Project Structure

```
invenai-portal/
├── server/                 # Express.js backend (Vultr VM)
│   ├── index.js            # API server + Vultr Inference proxy
│   ├── .env.example        # API key template
│   └── package.json
├── client/                 # React frontend (Vite)
│   ├── src/
│   │   ├── main.jsx        # React entry
│   │   └── App.jsx         # Full app (all 7 calculators)
│   ├── public/favicon.svg
│   ├── index.html
│   ├── vite.config.js      # Dev proxy config
│   └── package.json
├── package.json            # Root scripts
├── .gitignore
└── README.md
```

---

## 💰 Vultr Costs

| Resource | Cost |
|---|---|
| Cloud Compute VM (1 vCPU) | ~$6/month |
| Serverless Inference | $0.55/M input tokens, $2.75/M output tokens |
| **Hackathon credits** | Provided by Vultr for 30 days |

Each AI insight call uses ~500-1000 tokens → thousands of calls within credits.

---

## 🧮 Models Explained

| Model | Formula | Use Case |
|---|---|---|
| EOQ | `√(2DS/H)` | Optimal order quantity for steady demand |
| EPQ | `√(2DS / H(1-D/P))` | Manufacturing batch sizing |
| Newsvendor | `μ + zσ` | Single-season uncertain demand |
| Safety Stock | `(MaxD×MaxL) - (AvgD×AvgL)` | Buffer against uncertainty |
| Reorder Point | `(AvgSales × LeadTime) + SS` | When to trigger reorder |
| ABC | Cumulative value ranking | Inventory prioritization |
| Lead Time | Statistical analysis | Supplier reliability |

---

## 🛠️ Tech Stack

- **Frontend**: React 18 + Vite 6
- **Backend**: Express.js (Node.js)
- **AI**: Vultr Serverless Inference (LLaMA 3.3 70B)
- **Deployment**: Vultr Cloud Compute VM
- **Styling**: Inline CSS (zero dependencies)
- **Fonts**: Outfit + JetBrains Mono

---

## 📹 Demo Video Script

1. **Landing page** → Show Vultr branding, explain the problem
2. **Sign up** → Create account flow
3. **Dashboard** → "What do you need help with?" cards
4. **EOQ Calculator** → Enter sample data → Show results + chart
5. **Click "Get AI Insights"** → Show Vultr LLM analyzing data
6. **Try 2-3 more calculators** → Show breadth
7. **Architecture slide** → Vultr VM + Vultr Inference diagram
8. **Wrap up** → Enterprise value, scalability

---

## 📄 License

MIT — use however you want!
