// ═══════════════════════════════════════════════════════════
//  InvenAI Backend Server
//  Deployed on Vultr VM → Calls Vultr Serverless Inference
//  LabLab AI Hackathon 2026
// ═══════════════════════════════════════════════════════════

import express from "express"
import cors from "cors"
import dotenv from "dotenv"
import path from "path"
import { fileURLToPath } from "url"

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = process.env.PORT || 3001

// ─── Middleware ───
app.use(cors())
app.use(express.json())

// ─── Serve React build in production ───
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../client/dist")))
}

// ─── Vultr Inference Config ───
const VULTR_API_KEY = process.env.VULTR_INFERENCE_API_KEY
const VULTR_API_URL = "https://api.vultrinference.com/v1/chat/completions"
// Use a capable model - llama-3.3-70b is great for analysis tasks
// Full list at: https://api.vultrinference.com/v1/chat/models
const DEFAULT_MODEL = process.env.VULTR_MODEL || "llama-3.3-70b-instruct-fp8"

// ─── Health Check ───
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "InvenAI Backend",
    vultr_configured: !!VULTR_API_KEY,
    model: DEFAULT_MODEL,
    timestamp: new Date().toISOString()
  })
})

// ─── List Available Models ───
app.get("/api/models", async (req, res) => {
  try {
    const response = await fetch("https://api.vultrinference.com/v1/chat/models", {
      headers: { "Authorization": `Bearer ${VULTR_API_KEY}` }
    })
    const data = await response.json()
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch models", details: err.message })
  }
})

// ─── AI Inference Endpoint ───
app.post("/api/analyze", async (req, res) => {
  if (!VULTR_API_KEY) {
    return res.status(500).json({
      error: "Vultr Inference API key not configured. Set VULTR_INFERENCE_API_KEY in .env"
    })
  }

  const { prompt, systemPrompt } = req.body

  if (!prompt) {
    return res.status(400).json({ error: "Prompt is required" })
  }

  const system = systemPrompt || "You are an expert inventory management consultant. Give practical, actionable advice in plain English. Use **bold** for key points. Be concise — max 250 words. No jargon unless you explain it. Format with clear numbered points."

  try {
    const response = await fetch(VULTR_API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${VULTR_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt }
        ],
        max_tokens: 1024,
        temperature: 0.7
      })
    })

    const data = await response.json()

    if (data.error) {
      return res.status(500).json({ error: data.error.message || "Vultr API error" })
    }

    const text = data.choices?.[0]?.message?.content || "No response generated."
    const usage = data.usage || {}

    res.json({
      response: text,
      model: DEFAULT_MODEL,
      usage: {
        input_tokens: usage.prompt_tokens || 0,
        output_tokens: usage.completion_tokens || 0,
        total_tokens: usage.total_tokens || 0
      }
    })
  } catch (err) {
    console.error("Vultr Inference error:", err)
    res.status(500).json({ error: "Failed to connect to Vultr Inference", details: err.message })
  }
})

// ─── CSV Parse Endpoint (for bulk ABC analysis) ───
app.post("/api/parse-csv", (req, res) => {
  const { csvText } = req.body
  if (!csvText) return res.status(400).json({ error: "No CSV data provided" })

  try {
    const lines = csvText.trim().split("\n")
    const hasHeader = isNaN(parseFloat(lines[0].split(/[,\t]+/)[1]?.trim()))
    const dataLines = hasHeader ? lines.slice(1) : lines

    const items = dataLines.map(line => {
      const parts = line.split(/[,\t]+/).map(s => s.trim().replace(/^["']|["']$/g, ""))
      return {
        name: parts[0] || "Unknown",
        value: parseFloat(parts[1]) || 0,
        quantity: parseFloat(parts[2]) || 0,
        category: parts[3] || ""
      }
    }).filter(i => i.name && i.value > 0)

    res.json({ items, count: items.length })
  } catch (err) {
    res.status(400).json({ error: "Failed to parse CSV: " + err.message })
  }
})

// ─── Generate Text Report ───
app.post("/api/report", (req, res) => {
  const { title, tool, summary, metrics, aiInsight, timestamp } = req.body

  const report = `
════════════════════════════════════════════════════
  InvenAI — Inventory Analysis Report
════════════════════════════════════════════════════

Report:     ${title || "Inventory Analysis"}
Model:      ${tool || "N/A"}
Generated:  ${timestamp || new Date().toISOString()}
Powered by: Vultr Serverless Inference

────────────────────────────────────────────────────
  RESULTS
────────────────────────────────────────────────────

${(summary || "").replace(/\*\*/g, "")}

${(metrics || []).map(m => `  ${m.label}: ${m.value} ${m.unit || ""}`).join("\n")}

────────────────────────────────────────────────────
  AI ANALYSIS
────────────────────────────────────────────────────

${(aiInsight || "No AI analysis requested.").replace(/\*\*/g, "")}

────────────────────────────────────────────────────
  Generated by InvenAI | LabLab AI Hackathon 2026
  Deployed on Vultr Cloud Infrastructure
════════════════════════════════════════════════════
`.trim()

  res.setHeader("Content-Type", "text/plain")
  res.setHeader("Content-Disposition", `attachment; filename="InvenAI-Report-${Date.now()}.txt"`)
  res.send(report)
})

// ─── Catch-all for React SPA in production ───
if (process.env.NODE_ENV === "production") {
  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../client/dist/index.html"))
  })
}

// ─── Start Server ───
app.listen(PORT, "0.0.0.0", () => {
  console.log("")
  console.log("  ◈ InvenAI Server")
  console.log(`  → Running on http://localhost:${PORT}`)
  console.log(`  → Vultr API: ${VULTR_API_KEY ? "✅ Configured" : "❌ Missing (set VULTR_INFERENCE_API_KEY)"}`)
  console.log(`  → Model: ${DEFAULT_MODEL}`)
  console.log(`  → Mode: ${process.env.NODE_ENV || "development"}`)
  console.log("")
})
