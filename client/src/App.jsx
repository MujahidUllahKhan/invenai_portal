import { useState } from "react"

// ═══════════════════════════════════════════════════════════
//  INVENAI — AI-Powered Inventory Intelligence Portal
//  LabLab AI Hackathon 2026 | Vultr Serverless Inference
// ═══════════════════════════════════════════════════════════

const TOOLS = [
  {
    id: "eoq", icon: "📦", label: "How Much Should I Order?",
    desc: "Find the perfect order quantity that minimizes your total costs",
    model: "EOQ (Economic Order Quantity)", color: "#10b981",
    fields: [
      { key: "demand", label: "Annual Demand", placeholder: "e.g. 10000", unit: "units/year", type: "number", help: "Total units you sell or use in a year" },
      { key: "orderCost", label: "Cost Per Order", placeholder: "e.g. 50", unit: "$", type: "number", help: "Shipping, processing, admin cost per order" },
      { key: "holdingCost", label: "Holding Cost Per Unit/Year", placeholder: "e.g. 2", unit: "$/unit/yr", type: "number", help: "Storage, insurance cost to keep one unit for a year" },
    ],
    calc: (v) => {
      const D = +v.demand, S = +v.orderCost, H = +v.holdingCost
      if (!D || !S || !H) return null
      const eoq = Math.sqrt((2 * D * S) / H), orders = D / eoq
      const totalCost = (D / eoq) * S + (eoq / 2) * H
      return {
        summary: `Order **${Math.round(eoq)} units** each time for the lowest total cost.`,
        metrics: [
          { label: "Optimal Order Qty", value: Math.round(eoq), unit: "units" },
          { label: "Orders Per Year", value: orders.toFixed(1), unit: "orders" },
          { label: "Total Annual Cost", value: "$" + Math.round(totalCost).toLocaleString() },
          { label: "Avg Inventory", value: Math.round(eoq / 2), unit: "units" },
        ],
        chartData: Array.from({ length: 8 }, (_, i) => {
          const q = Math.max(1, Math.round(eoq * (0.3 + i * 0.25)))
          return { q, total: Math.round((D / q) * S + (q / 2) * H), ordering: Math.round((D / q) * S), holding: Math.round((q / 2) * H) }
        }),
        prompt: `EOQ analysis: Annual demand=${D} units, ordering cost=$${S}/order, holding cost=$${H}/unit/year. EOQ=${Math.round(eoq)} units, ${orders.toFixed(1)} orders/year, total cost=$${Math.round(totalCost)}. Provide: 1) Plain-English explanation 2) Practical recommendations (round to case-pack sizes? bulk discounts?) 3) Risks and assumptions 4) When to recalculate`
      }
    }
  },
  {
    id: "epq", icon: "🏭", label: "Optimal Production Batch Size",
    desc: "Best batch size for manufacturing to minimize production and holding costs",
    model: "EPQ (Economic Production Quantity)", color: "#f59e0b",
    fields: [
      { key: "demand", label: "Annual Demand", placeholder: "e.g. 12000", unit: "units/yr", type: "number", help: "Total units demanded in a year" },
      { key: "setupCost", label: "Setup Cost Per Batch", placeholder: "e.g. 500", unit: "$", type: "number", help: "Cost to set up production line for a new batch" },
      { key: "holdingCost", label: "Holding Cost Per Unit/Year", placeholder: "e.g. 5", unit: "$/unit/yr", type: "number", help: "Cost to store one unit for a year" },
      { key: "prodRate", label: "Production Rate", placeholder: "e.g. 20000", unit: "units/yr", type: "number", help: "Units your line can make per year (must be > demand)" },
    ],
    calc: (v) => {
      const D = +v.demand, S = +v.setupCost, H = +v.holdingCost, P = +v.prodRate
      if (!D || !S || !H || !P || P <= D) return null
      const epq = Math.sqrt((2 * D * S) / (H * (1 - D / P))), runs = D / epq
      const maxInv = epq * (1 - D / P), totalCost = (D / epq) * S + (maxInv / 2) * H
      return {
        summary: `Produce **${Math.round(epq)} units** per batch for optimal cost efficiency.`,
        metrics: [
          { label: "Optimal Batch Size", value: Math.round(epq), unit: "units" },
          { label: "Runs Per Year", value: runs.toFixed(1), unit: "runs" },
          { label: "Max Inventory", value: Math.round(maxInv), unit: "units" },
          { label: "Total Annual Cost", value: "$" + Math.round(totalCost).toLocaleString() },
        ],
        chartData: Array.from({ length: 8 }, (_, i) => {
          const q = Math.max(1, Math.round(epq * (0.3 + i * 0.25))), mi = q * (1 - D / P)
          return { q, total: Math.round((D / q) * S + (mi / 2) * H), setup: Math.round((D / q) * S), holding: Math.round((mi / 2) * H) }
        }),
        prompt: `EPQ analysis: demand=${D}, setup=$${S}/batch, holding=$${H}/unit/yr, production rate=${P}/yr. EPQ=${Math.round(epq)} units/batch, ${runs.toFixed(1)} runs/yr, max inventory=${Math.round(maxInv)}, cost=$${Math.round(totalCost)}. Provide: 1) Plain meaning for production manager 2) How to schedule runs 3) Impact of machine downtime 4) Tips for reducing setup costs`
      }
    }
  },
  {
    id: "newsvendor", icon: "🌸", label: "Seasonal / One-Time Order",
    desc: "How much to stock for a single season when demand is uncertain",
    model: "Newsvendor Model", color: "#ec4899",
    fields: [
      { key: "costPrice", label: "Cost Per Unit", placeholder: "e.g. 20", unit: "$", type: "number", help: "What you pay to buy/produce each unit" },
      { key: "sellPrice", label: "Selling Price", placeholder: "e.g. 50", unit: "$", type: "number", help: "What you sell each unit for" },
      { key: "salvagePrice", label: "Salvage/Clearance Price", placeholder: "e.g. 8", unit: "$", type: "number", help: "What leftover units sell for after season" },
      { key: "meanDemand", label: "Expected Demand (Average)", placeholder: "e.g. 500", unit: "units", type: "number", help: "Best guess of how many you'll sell" },
      { key: "stdDemand", label: "Demand Uncertainty (Std Dev)", placeholder: "e.g. 100", unit: "units", type: "number", help: "How much demand could vary" },
    ],
    calc: (v) => {
      const c = +v.costPrice, p = +v.sellPrice, s = +v.salvagePrice, mu = +v.meanDemand, sigma = +v.stdDemand
      if (!c || !p || !mu || !sigma || p <= c) return null
      const Cu = p - c, Co = c - (s || 0), CR = Cu / (Cu + Co)
      const invNorm = (p_val) => {
        if (p_val <= 0 || p_val >= 1) return 0
        const t = Math.sqrt(-2 * Math.log(p_val < 0.5 ? p_val : 1 - p_val))
        let z = t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t * t * t)
        return p_val < 0.5 ? -z : z
      }
      const optQ = Math.round(mu + invNorm(CR) * sigma)
      return {
        summary: `Order **${optQ} units** for this season to maximize expected profit.`,
        metrics: [
          { label: "Optimal Order Qty", value: optQ, unit: "units" },
          { label: "Critical Ratio", value: (CR * 100).toFixed(1) + "%" },
          { label: "Understocking Cost", value: "$" + Cu, unit: "/unit" },
          { label: "Overstocking Cost", value: "$" + Co, unit: "/unit" },
        ],
        chartData: Array.from({ length: 9 }, (_, i) => {
          const q = Math.round(mu - 2 * sigma + i * (4 * sigma / 8))
          return { q, profit: Math.round(Cu * Math.min(q, mu) - Co * Math.max(q - mu, 0)) }
        }),
        prompt: `Newsvendor: cost=$${c}, price=$${p}, salvage=$${s || 0}, demand=${mu}±${sigma}. Optimal order=${optQ}, critical ratio=${(CR * 100).toFixed(1)}%. Explain: 1) What critical ratio means 2) Risk of ordering more vs less 3) How uncertainty affects decision 4) Tips for seasonal products`
      }
    }
  },
  {
    id: "safety", icon: "🛡️", label: "Emergency Buffer Calculator",
    desc: "How much backup stock to keep for unexpected demand or delays",
    model: "Safety Stock Formula", color: "#6366f1",
    fields: [
      { key: "avgDemand", label: "Average Daily Demand", placeholder: "e.g. 50", unit: "units/day", type: "number", help: "Normal daily sales/usage" },
      { key: "maxDemand", label: "Maximum Daily Demand", placeholder: "e.g. 70", unit: "units/day", type: "number", help: "Highest daily demand experienced" },
      { key: "avgLead", label: "Average Lead Time", placeholder: "e.g. 7", unit: "days", type: "number", help: "Normal delivery time from supplier" },
      { key: "maxLead", label: "Maximum Lead Time", placeholder: "e.g. 12", unit: "days", type: "number", help: "Longest delivery time experienced" },
    ],
    calc: (v) => {
      const dAvg = +v.avgDemand, dMax = +v.maxDemand, lAvg = +v.avgLead, lMax = +v.maxLead
      if (!dAvg || !dMax || !lAvg || !lMax) return null
      const ss = (dMax * lMax) - (dAvg * lAvg), rop = (dAvg * lAvg) + ss
      return {
        summary: `Keep **${Math.round(ss)} units** as safety stock. Reorder at **${Math.round(rop)} units**.`,
        metrics: [
          { label: "Safety Stock", value: Math.round(ss), unit: "units" },
          { label: "Reorder Point", value: Math.round(rop), unit: "units" },
          { label: "Days of Cover", value: (ss / dAvg).toFixed(1), unit: "days" },
          { label: "Lead Time Demand", value: Math.round(dAvg * lAvg), unit: "units" },
        ],
        chartData: [
          { label: "Lead Time\nDemand", value: Math.round(dAvg * lAvg), color: "#6366f1" },
          { label: "Safety\nStock", value: Math.round(ss), color: "#a855f7" },
          { label: "Reorder\nPoint", value: Math.round(rop), color: "#10b981" },
        ],
        prompt: `Safety stock: avg demand=${dAvg}/day, max=${dMax}/day, avg lead=${lAvg}d, max lead=${lMax}d. SS=${Math.round(ss)} units, ROP=${Math.round(rop)}. Explain: 1) Day-to-day meaning 2) When to reorder 3) How to reduce SS without stockout risk 4) Warning signs to readjust`
      }
    }
  },
  {
    id: "reorder", icon: "🔔", label: "When Should I Reorder?",
    desc: "Get alerted at the right time — never run out or overstock",
    model: "Reorder Point Formula", color: "#14b8a6",
    fields: [
      { key: "dailySales", label: "Average Daily Sales", placeholder: "e.g. 30", unit: "units/day", type: "number", help: "How many units you sell per day" },
      { key: "leadTime", label: "Supplier Lead Time", placeholder: "e.g. 10", unit: "days", type: "number", help: "Days between ordering and receiving" },
      { key: "safetyStock", label: "Safety Stock", placeholder: "e.g. 100", unit: "units", type: "number", help: "Buffer stock (use Safety Stock calculator)" },
    ],
    calc: (v) => {
      const d = +v.dailySales, L = +v.leadTime, ss = +v.safetyStock || 0
      if (!d || !L) return null
      const rop = d * L + ss
      return {
        summary: `Reorder when stock drops to **${Math.round(rop)} units**.`,
        metrics: [
          { label: "Reorder Point", value: Math.round(rop), unit: "units" },
          { label: "Lead Time Demand", value: Math.round(d * L), unit: "units" },
          { label: "Safety Buffer", value: Math.round(ss), unit: "units" },
          { label: "Days to Reorder", value: (rop / d).toFixed(1), unit: "days" },
        ],
        chartData: [
          { label: "Lead Time\nDemand", value: Math.round(d * L), color: "#14b8a6" },
          { label: "Safety\nStock", value: Math.round(ss), color: "#f59e0b" },
          { label: "Reorder\nPoint", value: Math.round(rop), color: "#10b981" },
        ],
        prompt: `Reorder point: daily sales=${d}, lead time=${L}d, safety stock=${ss}. ROP=${Math.round(rop)}. Explain: 1) What to do at this number 2) How to set alerts 3) What if supplier is late 4) Tips for reducing lead time`
      }
    }
  },
  {
    id: "abc", icon: "📊", label: "Prioritize My Inventory",
    desc: "Rank items by importance — focus where it matters most",
    model: "ABC Analysis", color: "#f97316",
    fields: [
      { key: "items", label: "Item Data (Name, Annual Value per line)", placeholder: "Widget A, 50000\nWidget B, 12000\nWidget C, 3000\nWidget D, 800\nWidget E, 200", type: "textarea", help: "One item per line: Name, AnnualValue" },
    ],
    calc: (v) => {
      if (!v.items?.trim()) return null
      const lines = v.items.trim().split("\n").map(l => {
        const p = l.split(/[,\t]+/)
        return { name: p[0]?.trim(), value: parseFloat(p[1]) || 0 }
      }).filter(i => i.name && i.value > 0).sort((a, b) => b.value - a.value)
      if (lines.length < 2) return null
      const total = lines.reduce((s, i) => s + i.value, 0)
      let cum = 0
      const classified = lines.map(item => {
        cum += item.value
        const pct = (cum / total) * 100
        return { ...item, pct: (item.value / total * 100).toFixed(1), cumPct: pct.toFixed(1), cls: pct <= 70 ? "A" : pct <= 90 ? "B" : "C" }
      })
      const counts = { A: classified.filter(i => i.cls === "A").length, B: classified.filter(i => i.cls === "B").length, C: classified.filter(i => i.cls === "C").length }
      return {
        summary: `**${counts.A} items** are Class A (critical), **${counts.B}** Class B, **${counts.C}** Class C.`,
        metrics: [
          { label: "Class A", value: counts.A, unit: "high value" },
          { label: "Class B", value: counts.B, unit: "medium" },
          { label: "Class C", value: counts.C, unit: "low value" },
          { label: "Total Value", value: "$" + Math.round(total).toLocaleString() },
        ],
        classified,
        prompt: `ABC Analysis: ${classified.map(i => `${i.name}=$${i.value}(${i.cls})`).join(", ")}. Total=$${Math.round(total)}. Provide: 1) What each class means 2) How to manage each differently 3) Review frequency per class 4) Common ABC mistakes`
      }
    }
  },
  {
    id: "leadtime", icon: "🚚", label: "Supplier Delivery Tracker",
    desc: "Analyze supplier reliability and plan around delays",
    model: "Lead Time Analysis", color: "#8b5cf6",
    fields: [
      { key: "deliveries", label: "Past Delivery Times (comma separated)", placeholder: "e.g. 7, 9, 8, 12, 7, 10, 8, 14, 9, 7", unit: "days", type: "text", help: "Enter last 5-20 delivery times" },
      { key: "promisedLead", label: "Supplier's Promised Lead Time", placeholder: "e.g. 7", unit: "days", type: "number", help: "What your supplier promises" },
    ],
    calc: (v) => {
      const nums = (v.deliveries || "").split(",").map(s => parseFloat(s.trim())).filter(n => !isNaN(n) && n > 0)
      const promised = +v.promisedLead
      if (nums.length < 3 || !promised) return null
      const avg = nums.reduce((a, b) => a + b, 0) / nums.length
      const max = Math.max(...nums), min = Math.min(...nums)
      const std = Math.sqrt(nums.reduce((s, n) => s + (n - avg) ** 2, 0) / nums.length)
      const reliability = (nums.filter(n => n <= promised).length / nums.length) * 100
      return {
        summary: `Avg delivery: **${avg.toFixed(1)} days** (promised ${promised}). On-time: **${reliability.toFixed(0)}%**.`,
        metrics: [
          { label: "Avg Delivery", value: avg.toFixed(1), unit: "days" },
          { label: "On-Time Rate", value: reliability.toFixed(0) + "%" },
          { label: "Variability", value: "±" + std.toFixed(1), unit: "days" },
          { label: "Worst Case", value: max, unit: "days" },
        ],
        chartData: nums.map((n, i) => ({ delivery: i + 1, days: n })),
        prompt: `Lead time: ${nums.length} deliveries, avg=${avg.toFixed(1)}d, promised=${promised}d, on-time=${reliability.toFixed(0)}%, std=${std.toFixed(1)}, range ${min}-${max}d. Provide: 1) Reliability assessment 2) Need backup supplier? 3) Negotiation tips 4) Impact on safety stock`
      }
    }
  },
]

// ─── STYLES ───
const S = {
  bg: "#0a0e17", card: "#111827", border: "#1e293b",
  text: "#e2e8f0", muted: "#64748b", dim: "#475569",
  accent: "#10b981", accentDark: "#059669",
  white: "#f8fafc", danger: "#ef4444",
  font: "'Outfit', sans-serif", mono: "'JetBrains Mono', monospace",
  r: 14, rs: 10,
}

// ─── COMPONENTS ───
function Btn({ children, onClick, variant = "primary", disabled, style = {}, full }) {
  const base = { padding: "12px 24px", borderRadius: S.rs, border: "none", fontFamily: S.font, fontWeight: 600, fontSize: 14, cursor: disabled ? "not-allowed" : "pointer", transition: "all .2s", width: full ? "100%" : undefined, opacity: disabled ? 0.5 : 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, ...style }
  const variants = { primary: { background: `linear-gradient(135deg, ${S.accent}, ${S.accentDark})`, color: "#fff" }, outline: { background: "transparent", border: `1.5px solid ${S.border}`, color: S.muted }, ghost: { background: "transparent", border: "none", color: S.muted } }
  return <button onClick={onClick} disabled={disabled} style={{ ...base, ...variants[variant] }}>{children}</button>
}

function Input({ label, type = "text", value, onChange, placeholder, unit, multiline, help }) {
  const st = { width: "100%", boxSizing: "border-box", padding: "11px 14px", borderRadius: S.rs, border: `1.5px solid ${S.border}`, background: "#0d1117", color: S.white, fontSize: 14, fontFamily: multiline ? S.mono : S.font, outline: "none", resize: multiline ? "vertical" : undefined, minHeight: multiline ? 100 : undefined, transition: "border-color .2s" }
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ color: S.muted, fontSize: 13, fontWeight: 500 }}>{label}</span>
        {unit && <span style={{ color: S.dim, fontSize: 11, fontFamily: S.mono }}>{unit}</span>}
      </div>
      {multiline ? <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={st} /> :
        <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={st} onFocus={e => e.target.style.borderColor = S.accent} onBlur={e => e.target.style.borderColor = S.border} />}
      {help && <span style={{ color: S.dim, fontSize: 11 }}>💡 {help}</span>}
    </label>
  )
}

function Metric({ label, value, unit }) {
  return <div style={{ background: "#0d1117", borderRadius: S.rs, padding: "16px 18px", border: `1px solid ${S.border}` }}>
    <div style={{ color: S.dim, fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>{label}</div>
    <div style={{ fontSize: 24, fontWeight: 800, color: S.white }}>{value}{unit && <span style={{ fontSize: 12, color: S.muted, fontWeight: 500, marginLeft: 4 }}>{unit}</span>}</div>
  </div>
}

function BarChart({ data, xKey = "q", bars = [{ key: "total", color: S.accent }], height = 180 }) {
  const max = Math.max(...data.flatMap(d => bars.map(b => d[b.key] || 0)), 1)
  return <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height, padding: "0 4px" }}>
    {data.map((d, i) => <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", height: "100%" }}>
      <div style={{ flex: 1, width: "100%", display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 2 }}>
        {bars.map(b => <div key={b.key} style={{ width: bars.length > 1 ? `${90 / bars.length}%` : "70%", borderRadius: "4px 4px 0 0", height: `${Math.max(3, ((d[b.key] || 0) / max) * 100)}%`, background: `linear-gradient(to top, ${b.color}, ${b.color}88)` }} />)}
      </div>
      <div style={{ fontSize: 10, color: S.dim, marginTop: 6, textAlign: "center", fontFamily: S.mono, whiteSpace: "pre-line" }}>{d[xKey]}</div>
    </div>)}
  </div>
}

function StackedBar({ data }) {
  const max = Math.max(...data.map(d => d.value), 1)
  return <div style={{ display: "flex", gap: 20, alignItems: "flex-end", height: 160, padding: "0 20px" }}>
    {data.map((d, i) => <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: d.color, marginBottom: 6, fontFamily: S.mono }}>{d.value}</div>
      <div style={{ width: "100%", maxWidth: 60, borderRadius: "6px 6px 0 0", height: `${Math.max(8, (d.value / max) * 120)}px`, background: `linear-gradient(to top, ${d.color}, ${d.color}66)` }} />
      <div style={{ fontSize: 10, color: S.dim, marginTop: 8, textAlign: "center", whiteSpace: "pre-line", lineHeight: 1.3 }}>{d.label}</div>
    </div>)}
  </div>
}

function ABCTable({ data }) {
  const cc = { A: "#10b981", B: "#f59e0b", C: "#64748b" }
  return <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
    <thead><tr style={{ borderBottom: `1px solid ${S.border}` }}>
      {["Item", "Value", "%", "Cum%", "Class"].map(h => <th key={h} style={{ padding: "8px 12px", textAlign: "left", color: S.dim, fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>{h}</th>)}
    </tr></thead>
    <tbody>{data.map((r, i) => <tr key={i} style={{ borderBottom: `1px solid ${S.border}22` }}>
      <td style={{ padding: "8px 12px", fontWeight: 500 }}>{r.name}</td>
      <td style={{ padding: "8px 12px", fontFamily: S.mono, color: S.accent }}>${r.value.toLocaleString()}</td>
      <td style={{ padding: "8px 12px", color: S.muted }}>{r.pct}%</td>
      <td style={{ padding: "8px 12px", color: S.muted }}>{r.cumPct}%</td>
      <td style={{ padding: "8px 12px" }}><span style={{ padding: "2px 10px", borderRadius: 6, fontSize: 12, fontWeight: 700, background: cc[r.cls] + "22", color: cc[r.cls], border: `1px solid ${cc[r.cls]}44` }}>{r.cls}</span></td>
    </tr>)}</tbody>
  </table></div>
}

// ─── AI INSIGHT (calls our Vultr-backed server) ───
function AIInsight({ prompt, color }) {
  const [response, setResponse] = useState("")
  const [loading, setLoading] = useState(false)
  const [asked, setAsked] = useState(false)
  const [model, setModel] = useState("")

  const ask = async () => {
    setLoading(true); setAsked(true); setResponse("")
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt })
      })
      const data = await res.json()
      if (data.error) {
        setResponse("⚠ " + data.error)
      } else {
        setResponse(data.response)
        setModel(data.model || "")
      }
    } catch (e) {
      setResponse("⚠ Could not connect to server: " + e.message)
    }
    setLoading(false)
  }

  const renderMd = (text) => text.split("\n").map((line, i) => {
    const bolded = line.replace(/\*\*(.+?)\*\*/g, `<b style="color:${color}">$1</b>`)
    return <p key={i} style={{ margin: "3px 0", lineHeight: 1.65 }} dangerouslySetInnerHTML={{ __html: bolded }} />
  })

  return (
    <div style={{ marginTop: 20, padding: 20, borderRadius: S.r, background: `linear-gradient(135deg, ${color}08, ${color}04)`, border: `1px solid ${color}22` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: asked ? 14 : 0 }}>
        <span style={{ fontSize: 18 }}>🤖</span>
        <span style={{ fontWeight: 700, color }}>AI Recommendations</span>
        {!asked && <Btn onClick={ask} style={{ marginLeft: "auto", padding: "8px 16px", fontSize: 13 }}>Get AI Insights</Btn>}
        {asked && <span style={{ marginLeft: "auto", fontSize: 11, color: S.dim, fontFamily: S.mono }}>
          ⚡ Vultr Inference{model ? ` • ${model}` : ""}
        </span>}
      </div>
      {loading && <div style={{ color, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ animation: "spin 1s linear infinite", display: "inline-block" }}>⏳</span> Analyzing with Vultr AI…
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>}
      {response && <div data-ai-response style={{ color: S.text, fontSize: 13.5 }}>{renderMd(response)}</div>}
    </div>
  )
}

// ═══════════ MAIN APP ═══════════
export default function App() {
  const [page, setPage] = useState("landing")
  const [user, setUser] = useState(null)
  const [users, setUsers] = useState({})
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "", company: "" })
  const [authError, setAuthError] = useState("")
  const [activeTool, setActiveTool] = useState(null)
  const [formValues, setFormValues] = useState({})
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])

  const setField = (key, val) => setFormValues(prev => ({ ...prev, [key]: val }))
  const doSignup = () => {
    if (!authForm.name || !authForm.email || !authForm.password) { setAuthError("All fields required"); return }
    if (users[authForm.email]) { setAuthError("Email already registered"); return }
    const u = { ...authForm, company: authForm.company || "My Company" }
    setUsers(prev => ({ ...prev, [u.email]: u })); setUser(u); setAuthError(""); setPage("dashboard")
  }
  const doSignin = () => {
    const u = users[authForm.email]
    if (!u || u.password !== authForm.password) { setAuthError("Invalid email or password"); return }
    setUser(u); setAuthError(""); setPage("dashboard")
  }
  const openTool = (tool) => { setActiveTool(tool); setFormValues({}); setResult(null); setPage("tool") }
  const calculate = () => {
    const r = activeTool.calc(formValues); if (!r) return; setResult(r)
    setHistory(prev => [{ tool: activeTool.label, icon: activeTool.icon, time: new Date().toLocaleString(), summary: r.summary }, ...prev].slice(0, 20))
    setPage("results")
  }
  const renderBold = (text, color) => <span dangerouslySetInnerHTML={{ __html: text.replace(/\*\*(.+?)\*\*/g, `<b style="color:${color}">$1</b>`) }} />

  // ─── LANDING ───
  if (page === "landing") return (
    <div style={{ minHeight: "100vh", background: S.bg, fontFamily: S.font, color: S.text, display: "flex", flexDirection: "column" }}>
      <nav style={{ padding: "20px 40px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `1px solid ${S.border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: `linear-gradient(135deg, ${S.accent}, ${S.accentDark})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, color: "#fff", fontWeight: 800 }}>◈</div>
          <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: -.5 }}>InvenAI</span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn variant="ghost" onClick={() => { setAuthForm({ name: "", email: "", password: "", company: "" }); setAuthError(""); setPage("signin") }}>Sign In</Btn>
          <Btn onClick={() => { setAuthForm({ name: "", email: "", password: "", company: "" }); setAuthError(""); setPage("signup") }}>Get Started Free</Btn>
        </div>
      </nav>
      <main style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 24px", textAlign: "center" }}>
        <div style={{ display: "inline-flex", gap: 8, marginBottom: 24 }}>
          <span style={{ padding: "6px 14px", borderRadius: 20, background: `${S.accent}15`, border: `1px solid ${S.accent}33`, color: S.accent, fontSize: 12, fontWeight: 600 }}>🏆 LabLab AI Hackathon</span>
          <span style={{ padding: "6px 14px", borderRadius: 20, background: "#2563eb15", border: "1px solid #2563eb33", color: "#60a5fa", fontSize: 12, fontWeight: 600 }}>⚡ Powered by Vultr</span>
        </div>
        <h1 style={{ fontSize: "clamp(36px, 6vw, 64px)", fontWeight: 900, lineHeight: 1.1, maxWidth: 700, letterSpacing: -1.5 }}>Inventory decisions,<br /><span style={{ color: S.accent }}>powered by AI</span></h1>
        <p style={{ fontSize: 18, color: S.muted, maxWidth: 520, marginTop: 20, lineHeight: 1.6 }}>Stop guessing. AI calculates optimal order quantities, reorder points, and safety stock — explained in plain English.</p>
        <div style={{ display: "flex", gap: 12, marginTop: 36 }}>
          <Btn onClick={() => { setAuthForm({ name: "", email: "", password: "", company: "" }); setAuthError(""); setPage("signup") }} style={{ padding: "14px 32px", fontSize: 16 }}>Start Free →</Btn>
          <Btn variant="outline" onClick={() => { setAuthForm({ name: "", email: "", password: "", company: "" }); setAuthError(""); setPage("signin") }} style={{ padding: "14px 32px", fontSize: 16 }}>Sign In</Btn>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, maxWidth: 900, marginTop: 60, width: "100%" }}>
          {[{ icon: "📦", title: "Order Optimization", desc: "EOQ, EPQ & Newsvendor in plain English" }, { icon: "🛡️", title: "Safety & Reorder", desc: "Never overstock or run out again" }, { icon: "🤖", title: "AI Insights", desc: "Vultr LLMs analyze your data" }, { icon: "📊", title: "ABC Analysis", desc: "Prioritize by value and importance" }].map((f, i) =>
            <div key={i} style={{ background: S.card, border: `1px solid ${S.border}`, borderRadius: S.r, padding: "24px 20px", textAlign: "left" }}>
              <span style={{ fontSize: 28 }}>{f.icon}</span>
              <h3 style={{ fontSize: 15, fontWeight: 700, margin: "10px 0 6px" }}>{f.title}</h3>
              <p style={{ fontSize: 13, color: S.muted, lineHeight: 1.5 }}>{f.desc}</p>
            </div>)}
        </div>
      </main>
      <footer style={{ padding: 20, textAlign: "center", color: S.dim, fontSize: 12, borderTop: `1px solid ${S.border}` }}>InvenAI • LabLab AI Hackathon 2026 • Deployed on Vultr</footer>
    </div>
  )

  // ─── AUTH ───
  if (page === "signup" || page === "signin") {
    const isSignup = page === "signup"
    return (
      <div style={{ minHeight: "100vh", background: S.bg, fontFamily: S.font, color: S.text, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: "95%", maxWidth: 420 }}>
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div style={{ width: 48, height: 48, borderRadius: 14, background: `linear-gradient(135deg, ${S.accent}, ${S.accentDark})`, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 24, color: "#fff", fontWeight: 800, marginBottom: 16 }}>◈</div>
            <h2 style={{ fontSize: 24, fontWeight: 800 }}>{isSignup ? "Create your account" : "Welcome back"}</h2>
            <p style={{ color: S.muted, fontSize: 14, marginTop: 6 }}>{isSignup ? "Start optimizing inventory in minutes" : "Sign in to InvenAI"}</p>
          </div>
          <div style={{ background: S.card, border: `1px solid ${S.border}`, borderRadius: S.r, padding: 28, display: "flex", flexDirection: "column", gap: 16 }}>
            {isSignup && <Input label="Full Name" value={authForm.name} onChange={v => setAuthForm(f => ({ ...f, name: v }))} placeholder="John Doe" />}
            {isSignup && <Input label="Company" value={authForm.company} onChange={v => setAuthForm(f => ({ ...f, company: v }))} placeholder="Acme Corp (optional)" />}
            <Input label="Email" type="email" value={authForm.email} onChange={v => setAuthForm(f => ({ ...f, email: v }))} placeholder="you@company.com" />
            <Input label="Password" type="password" value={authForm.password} onChange={v => setAuthForm(f => ({ ...f, password: v }))} placeholder="••••••••" />
            {authError && <div style={{ color: S.danger, fontSize: 13, padding: "8px 12px", borderRadius: 8, background: "#dc262611" }}>⚠ {authError}</div>}
            <Btn onClick={isSignup ? doSignup : doSignin} full style={{ marginTop: 4, padding: 14 }}>{isSignup ? "Create Account →" : "Sign In →"}</Btn>
          </div>
          <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: S.muted }}>{isSignup ? "Have an account?" : "No account?"} <span onClick={() => { setPage(isSignup ? "signin" : "signup"); setAuthError("") }} style={{ color: S.accent, cursor: "pointer", fontWeight: 600 }}>{isSignup ? "Sign in" : "Sign up"}</span></p>
          <p style={{ textAlign: "center", marginTop: 8 }}><span onClick={() => setPage("landing")} style={{ color: S.dim, cursor: "pointer", fontSize: 12 }}>← Home</span></p>
        </div>
      </div>
    )
  }

  // ─── NAV BAR (reusable) ───
  const Nav = ({ left, right }) => (
    <nav style={{ padding: "16px 32px", display: "flex", alignItems: "center", gap: 16, borderBottom: `1px solid ${S.border}`, background: "#0d1117", position: "sticky", top: 0, zIndex: 100 }}>
      {left}
      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12 }}>{right}</div>
    </nav>
  )

  // ─── DASHBOARD ───
  if (page === "dashboard") return (
    <div style={{ minHeight: "100vh", background: S.bg, fontFamily: S.font, color: S.text }}>
      <Nav left={<><div style={{ width: 34, height: 34, borderRadius: 9, background: `linear-gradient(135deg, ${S.accent}, ${S.accentDark})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, color: "#fff", fontWeight: 800 }}>◈</div><span style={{ fontSize: 18, fontWeight: 800 }}>InvenAI</span></>}
        right={<><span style={{ color: S.muted, fontSize: 13 }}>👋 {user?.name}</span><span style={{ color: S.dim }}>•</span><span style={{ color: S.dim, fontSize: 12 }}>{user?.company}</span><Btn variant="ghost" onClick={() => { setUser(null); setPage("landing") }} style={{ padding: "6px 14px", fontSize: 12 }}>Logout</Btn></>} />
      <main style={{ maxWidth: 960, margin: "0 auto", padding: "40px 20px" }}>
        <div style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 28, fontWeight: 800 }}>What do you need help with?</h2>
          <p style={{ color: S.muted, fontSize: 15, marginTop: 8 }}>Pick a question — we handle the math, AI gives you clear answers.</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
          {TOOLS.map(tool => (
            <div key={tool.id} onClick={() => openTool(tool)} style={{ background: S.card, border: `1px solid ${S.border}`, borderRadius: S.r, padding: "24px 22px", cursor: "pointer", transition: "all .25s", display: "flex", flexDirection: "column", gap: 10, position: "relative", overflow: "hidden" }}
              onMouseOver={e => { e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.borderColor = `${tool.color}66`; e.currentTarget.style.boxShadow = `0 8px 32px ${tool.color}22` }}
              onMouseOut={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.borderColor = S.border; e.currentTarget.style.boxShadow = "" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 28 }}>{tool.icon}</span>
                <span style={{ fontSize: 10, fontFamily: S.mono, color: tool.color, background: tool.color + "18", padding: "3px 8px", borderRadius: 6, fontWeight: 600 }}>{tool.model}</span>
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: S.white }}>{tool.label}</h3>
              <p style={{ fontSize: 13, color: S.muted, lineHeight: 1.5 }}>{tool.desc}</p>
              <span style={{ color: tool.color, fontSize: 13, fontWeight: 600, marginTop: "auto" }}>Calculate →</span>
            </div>
          ))}
        </div>
        {history.length > 0 && <div style={{ marginTop: 48 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, color: S.muted }}>📋 Recent</h3>
          {history.slice(0, 5).map((h, i) => <div key={i} style={{ background: S.card, border: `1px solid ${S.border}`, borderRadius: S.rs, padding: "12px 18px", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div><span style={{ marginRight: 8 }}>{h.icon}</span><span style={{ fontWeight: 600, fontSize: 14 }}>{h.tool}</span><span style={{ color: S.dim, fontSize: 12, marginLeft: 12 }}>{h.time}</span></div>
            <span style={{ color: S.muted, fontSize: 12, maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h.summary.replace(/\*\*/g, "")}</span>
          </div>)}
        </div>}
      </main>
    </div>
  )

  // ─── TOOL INPUT ───
  if (page === "tool" && activeTool) return (
    <div style={{ minHeight: "100vh", background: S.bg, fontFamily: S.font, color: S.text }}>
      <Nav left={<><Btn variant="ghost" onClick={() => setPage("dashboard")} style={{ padding: "6px 12px" }}>← Back</Btn><div style={{ width: 1, height: 24, background: S.border }} /><span style={{ fontSize: 20 }}>{activeTool.icon}</span><span style={{ fontWeight: 700, fontSize: 16 }}>{activeTool.label}</span><span style={{ fontSize: 11, fontFamily: S.mono, color: activeTool.color, background: activeTool.color + "18", padding: "3px 10px", borderRadius: 6, fontWeight: 600 }}>{activeTool.model}</span></>} right={null} />
      <main style={{ maxWidth: 560, margin: "0 auto", padding: "40px 20px" }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>{activeTool.label}</h2>
        <p style={{ color: S.muted, fontSize: 14, marginBottom: 32 }}>{activeTool.desc}. Enter your numbers below.</p>
        <div style={{ background: S.card, border: `1px solid ${S.border}`, borderRadius: S.r, padding: 28, display: "flex", flexDirection: "column", gap: 18 }}>
          {activeTool.id === "abc" && (
            <div style={{ padding: 16, borderRadius: S.rs, background: "#0d1117", border: `1px dashed ${S.border}`, textAlign: "center" }}>
              <p style={{ color: S.muted, fontSize: 13, marginBottom: 10 }}>📁 Upload a CSV file (columns: Name, Annual Value)</p>
              <input type="file" accept=".csv,.tsv,.txt" style={{ display: "none" }} id="csv-upload"
                onChange={async (e) => {
                  const file = e.target.files[0]; if (!file) return
                  const text = await file.text()
                  try {
                    const res = await fetch("/api/parse-csv", {
                      method: "POST", headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ csvText: text })
                    })
                    const data = await res.json()
                    if (data.items) {
                      const formatted = data.items.map(i => `${i.name}, ${i.value}`).join("\n")
                      setField("items", formatted)
                    }
                  } catch { setField("items", text) }
                  e.target.value = ""
                }} />
              <Btn variant="outline" onClick={() => document.getElementById("csv-upload").click()} style={{ padding: "8px 16px", fontSize: 13 }}>Choose CSV File</Btn>
              <p style={{ color: S.dim, fontSize: 11, marginTop: 8 }}>Or paste data directly in the field below</p>
            </div>
          )}
          {activeTool.fields.map(f => <Input key={f.key} label={f.label} type={f.type} value={formValues[f.key] || ""} onChange={v => setField(f.key, v)} placeholder={f.placeholder} unit={f.unit} multiline={f.type === "textarea"} help={f.help} />)}
          <Btn onClick={calculate} full style={{ marginTop: 8, padding: 14, fontSize: 15 }}>🧮 Calculate & Analyze</Btn>
        </div>
      </main>
    </div>
  )

  // ─── RESULTS ───
  if (page === "results" && result && activeTool) return (
    <div style={{ minHeight: "100vh", background: S.bg, fontFamily: S.font, color: S.text }}>
      <Nav left={<><Btn variant="ghost" onClick={() => setPage("tool")} style={{ padding: "6px 12px" }}>← Edit</Btn><div style={{ width: 1, height: 24, background: S.border }} /><span style={{ fontSize: 20 }}>{activeTool.icon}</span><span style={{ fontWeight: 700 }}>Results</span></>} right={<Btn variant="ghost" onClick={() => setPage("dashboard")}>Dashboard</Btn>} />
      <main style={{ maxWidth: 720, margin: "0 auto", padding: "36px 20px" }}>
        <div style={{ background: `linear-gradient(135deg, ${activeTool.color}12, ${activeTool.color}06)`, border: `1px solid ${activeTool.color}33`, borderRadius: S.r, padding: "24px 28px", marginBottom: 24 }}>
          <div style={{ fontSize: 13, color: activeTool.color, fontWeight: 600, marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>{activeTool.icon} Result</div>
          <div style={{ fontSize: 20, fontWeight: 700, lineHeight: 1.4 }}>{renderBold(result.summary, activeTool.color)}</div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 24 }}>
          {result.metrics.map((m, i) => <Metric key={i} label={m.label} value={m.value} unit={m.unit} />)}
        </div>
        {result.chartData && <div style={{ background: S.card, border: `1px solid ${S.border}`, borderRadius: S.r, padding: 24, marginBottom: 24 }}>
          <h4 style={{ color: S.dim, fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1, marginBottom: 16 }}>
            {activeTool.id === "eoq" ? "Cost vs Order Quantity" : activeTool.id === "epq" ? "Cost vs Batch Size" : activeTool.id === "newsvendor" ? "Profit vs Order Quantity" : activeTool.id === "leadtime" ? "Delivery Times" : "Comparison"}
          </h4>
          {(activeTool.id === "safety" || activeTool.id === "reorder") ? <StackedBar data={result.chartData} /> :
           activeTool.id === "eoq" ? <BarChart data={result.chartData} bars={[{ key: "ordering", color: "#f59e0b" }, { key: "holding", color: "#6366f1" }, { key: "total", color: S.accent }]} /> :
           activeTool.id === "epq" ? <BarChart data={result.chartData} bars={[{ key: "setup", color: "#f59e0b" }, { key: "holding", color: "#6366f1" }, { key: "total", color: S.accent }]} /> :
           activeTool.id === "newsvendor" ? <BarChart data={result.chartData} bars={[{ key: "profit", color: "#ec4899" }]} /> :
           activeTool.id === "leadtime" ? <BarChart data={result.chartData} xKey="delivery" bars={[{ key: "days", color: "#8b5cf6" }]} /> :
           <BarChart data={result.chartData} bars={[{ key: "value", color: activeTool.color }]} />}
          {(activeTool.id === "eoq" || activeTool.id === "epq") && <div style={{ display: "flex", gap: 16, justifyContent: "center", marginTop: 12 }}>
            {[{ c: "#f59e0b", l: activeTool.id === "eoq" ? "Ordering" : "Setup" }, { c: "#6366f1", l: "Holding" }, { c: S.accent, l: "Total" }].map(x => <div key={x.l} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: S.dim }}><div style={{ width: 10, height: 10, borderRadius: 3, background: x.c }} />{x.l}</div>)}
          </div>}
        </div>}
        {result.classified && <div style={{ background: S.card, border: `1px solid ${S.border}`, borderRadius: S.r, padding: 24, marginBottom: 24 }}>
          <h4 style={{ color: S.dim, fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1, marginBottom: 16 }}>Item Classification</h4>
          <ABCTable data={result.classified} />
        </div>}
        <AIInsight prompt={result.prompt} color={activeTool.color} />
        <div style={{ display: "flex", gap: 12, marginTop: 28, justifyContent: "center" }}>
          <Btn variant="outline" onClick={() => { setFormValues({}); setResult(null); setPage("tool") }}>🔄 New Calculation</Btn>
          <Btn variant="outline" onClick={async () => {
            const reportData = {
              title: activeTool.label,
              tool: activeTool.model,
              summary: result.summary,
              metrics: result.metrics,
              aiInsight: document.querySelector("[data-ai-response]")?.textContent || "Not requested",
              timestamp: new Date().toISOString()
            }
            try {
              const res = await fetch("/api/report", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify(reportData)
              })
              const blob = await res.blob()
              const url = URL.createObjectURL(blob)
              const a = document.createElement("a"); a.href = url
              a.download = `InvenAI-${activeTool.id}-report.txt`
              a.click(); URL.revokeObjectURL(url)
            } catch (e) { alert("Failed to generate report: " + e.message) }
          }}>📄 Download Report</Btn>
          <Btn onClick={() => setPage("dashboard")}>← Dashboard</Btn>
        </div>
      </main>
    </div>
  )

  return null
}
