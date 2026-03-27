# InvenAI — Hackathon Submission

## Project Name
InvenAI — AI-Powered Inventory Intelligence Portal

## Track
🌍 Enterprise Utility

## Tagline
Stop guessing, start optimizing. AI-powered inventory decisions explained in plain English.

---

## Problem Statement

Inventory management costs US businesses over $1.1 trillion annually in excess stock, stockouts, and inefficient ordering. The mathematical models that solve these problems (EOQ, EPQ, Newsvendor, Safety Stock) exist in textbooks but are rarely used in practice because:

1. **Business users don't understand the academic terminology** — What manager knows what "EOQ" or "Newsvendor Model" means?
2. **Manual calculations are error-prone** — One wrong number in a spreadsheet can mean thousands in wasted inventory
3. **Raw numbers don't drive action** — Getting "EOQ = 447 units" doesn't tell you what to actually do differently

## Our Solution

InvenAI bridges the gap between operations research theory and everyday business decisions by:

- **Translating models into questions** — Instead of "EOQ Calculator," users see "How Much Should I Order?"
- **Handling all the math** — Users enter simple business numbers (daily sales, supplier lead time), we calculate everything
- **Using Vultr-hosted AI to explain results** — LLaMA 3.3 70B running on Vultr Serverless Inference analyzes the calculations and provides plain-English, actionable recommendations

## Architecture

```
User (Browser) → React SPA → Express.js API (Vultr VM) → Vultr Serverless Inference (LLaMA 3.3 70B)
```

- **Frontend**: React 18 + Vite — responsive SPA with auth, dashboard, 7 calculators, and visual results
- **Backend**: Express.js on a Vultr Cloud Compute VM — proxies AI requests, keeps API keys server-side
- **AI Engine**: Vultr Serverless Inference — OpenAI-compatible API running LLaMA 3.3 70B for analysis
- **Security**: API keys never exposed to browser; all inference calls go through our server

## Key Features

### 7 Smart Inventory Calculators
| User Sees | Model Used | Business Value |
|---|---|---|
| How Much Should I Order? | EOQ | Minimize ordering + holding costs |
| Optimal Production Batch Size | EPQ | Best manufacturing batch runs |
| Seasonal / One-Time Order | Newsvendor | Stock for uncertain seasonal demand |
| Emergency Buffer Calculator | Safety Stock | Right amount of backup inventory |
| When Should I Reorder? | Reorder Point | Never run out, never overstock |
| Prioritize My Inventory | ABC Analysis | Focus effort on high-value items |
| Supplier Delivery Tracker | Lead Time | Measure supplier reliability |

### AI-Powered Insights
- Each calculator has a "Get AI Insights" button
- Sends calculation context to Vultr Serverless Inference
- LLaMA 3.3 70B analyzes the specific numbers and returns:
  - Plain-English explanation of what the results mean
  - Practical recommendations (round to case-pack sizes, negotiate discounts)
  - Risks and assumptions to watch
  - When to recalculate

### Enterprise-Ready
- Sign up / Sign in authentication flow
- Company-scoped user accounts
- Calculation history tracking
- Visual results with charts and metric cards
- Responsive design for desktop and tablet

## Why Vultr?

- **Vultr Cloud Compute** hosts our Express.js backend — the central system of record
- **Vultr Serverless Inference** provides AI analysis without managing GPU infrastructure
- **OpenAI-compatible API** makes it easy to swap models as better ones become available
- **Cost-effective**: $0.55/M input tokens means thousands of analyses within hackathon credits

## Enterprise Value

For a mid-size retailer with 500 SKUs:
- **Optimizing order quantities** alone can reduce inventory holding costs by 15-25%
- **Proper safety stock** prevents stockouts that cost 4.1% of annual revenue on average
- **ABC prioritization** ensures management attention goes to the 20% of items that drive 80% of value
- **AI insights** replace the need for an operations research consultant ($200-500/hour)

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 6 |
| Backend | Node.js, Express.js |
| AI | Vultr Serverless Inference (LLaMA 3.3 70B) |
| Deployment | Vultr Cloud Compute VM (Ubuntu 22.04) |
| Styling | Inline CSS (zero UI dependencies) |
| Fonts | Outfit + JetBrains Mono |

## Team

Built for LabLab AI Hackathon 2026

## Links

- GitHub: [repository URL]
- Live Demo: http://[VULTR_VM_IP]
- Demo Video: [video URL]

---

## Demo Video Script (2-3 minutes)

### Opening (15 seconds)
"Inventory management costs businesses over a trillion dollars annually. The math to fix it exists — EOQ, safety stock, reorder points — but most managers have never heard of these models. InvenAI changes that."

### Problem (20 seconds)
"Here's the gap: textbooks teach EOQ, EPQ, Newsvendor models. But in the real world, a warehouse manager doesn't search for 'Economic Order Quantity.' They ask: 'How much should I order?' That's exactly how InvenAI works."

### Demo Flow (90 seconds)
1. Show landing page → "Powered by Vultr, built for enterprise"
2. Sign up → Create account
3. Dashboard → "7 question-based cards, not formula names"
4. Click "How Much Should I Order?" → Enter sample data
5. Show results → Metrics + cost comparison chart
6. Click "Get AI Insights" → "Vultr's LLaMA 3.3 70B analyzes these specific numbers"
7. Show AI response → "Plain English recommendations, not academic jargon"
8. Quick demo of Safety Stock calculator → Show different chart type
9. Show ABC Analysis → Table classification

### Architecture (20 seconds)
"Under the hood: React frontend talks to an Express server on a Vultr VM. The server calls Vultr Serverless Inference — LLaMA 3.3 70B — to generate insights. API keys stay server-side, never in the browser."

### Closing (15 seconds)
"InvenAI turns 7 proven inventory models into simple questions any manager can answer. Vultr powers the AI. The result: smarter inventory decisions, explained in plain English. Thank you."
