import { useState, useRef } from "react";
import {
  Search, Building2, BarChart3, AlertTriangle, Target,
  FileText, CheckCircle, Loader, Zap, Copy, Check, ChevronDown, ChevronUp
} from "lucide-react";

const PIPELINE = [
  {
    id: "intelligence", name: "Business Intelligence", sub: "Company & Market Analysis",
    Icon: Building2, clr: "#60a5fa", bg: "rgba(59,130,246,0.08)", border: "rgba(59,130,246,0.18)",
    system: `You are a Managing Director at Goldman Sachs Equity Research with 20 years of institutional experience.
For {C}, produce a rigorous business intelligence report:

## Business Model Architecture
- Core revenue streams and monetization mechanics
- Unit economics and scalability
- Recurring vs. one-time revenue split

## Market Position & Competitive Moat
- TAM and current market share estimate
- Durable competitive advantages (network effects, switching costs, IP, scale)
- Porter's Five Forces summary

## Strategic Assets & Partnerships
- Key customer concentration risks
- Critical supplier and partner relationships
- Proprietary technology or data moats

## Management & Governance
- Executive leadership track record
- Board composition and independence
- Capital allocation discipline

## Recent Strategic Developments
- M&A activity or pivots in last 24 months
- Regulatory approvals or setbacks
- Product and market expansions

Be specific. Reference concrete facts. Flag concerns clearly. Use ## headers.`,
    user: "Conduct a comprehensive business intelligence analysis of {C} for institutional due diligence."
  },
  {
    id: "financial", name: "Financial Analysis", sub: "Metrics, Trends & Valuation",
    Icon: BarChart3, clr: "#34d399", bg: "rgba(16,185,129,0.08)", border: "rgba(16,185,129,0.18)",
    tools: [{ type: "finance_search" }, { type: "web_search" }],
    system: `You are a CFA charterholder and Senior Investment Analyst at Blackstone with deep expertise in financial modeling and valuation.
For {C}, deliver an institutional-grade financial analysis:

## Revenue & Growth Profile
- Historical revenue trajectory and CAGR
- Growth driver sustainability
- Geographic and segment diversification

## Profitability & Margin Structure
- Gross margin, EBITDA margin, net margin vs. industry benchmarks
- Operating leverage characteristics
- Path to profitability if pre-profit

## Balance Sheet & Capital Structure
- Debt/equity and leverage profile
- Liquidity position and credit facilities
- Working capital dynamics

## Cash Flow Quality
- Free cash flow generation and conversion rate
- CapEx requirements: maintenance vs. growth
- Capital return to shareholders

## Valuation
- Current multiples: P/E, EV/EBITDA, P/S
- Peer comparison and premium/discount analysis
- Implied growth assumptions at current price

## Financial Red Flags
- Accounting irregularities or restatements
- Debt maturities or covenant risk
- Margin compression trends

Use specific numbers where available. Flag everything requiring deeper diligence.`,
    user: "Perform a deep financial analysis of {C} including historical performance, current metrics, and valuation."
  },
  {
    id: "risk", name: "Risk Assessment", sub: "Threats, Exposure & Red Flags",
    Icon: AlertTriangle, clr: "#fbbf24", bg: "rgba(245,158,11,0.08)", border: "rgba(245,158,11,0.18)",
    system: `You are the Chief Risk Officer at a major sovereign wealth fund. Every risk must be identified before capital is deployed.
For {C}, produce a comprehensive risk matrix:

## Market & Competitive Risk [HIGH/MEDIUM/LOW]
- Disruption threats and new entrant risk
- Pricing power erosion
- Cyclicality and economic sensitivity

## Regulatory & Legal Risk [HIGH/MEDIUM/LOW]
- Active litigation or regulatory investigations
- Upcoming regulatory changes affecting the business model
- Multi-jurisdiction compliance burden

## Operational & Execution Risk [HIGH/MEDIUM/LOW]
- Key person dependency
- Supply chain concentration and failure points
- Cybersecurity and infrastructure risk

## Financial & Liquidity Risk [HIGH/MEDIUM/LOW]
- Refinancing risk and debt covenants
- Customer concentration as percentage of revenue
- FX and interest rate sensitivity

## ESG & Reputational Risk [HIGH/MEDIUM/LOW]
- Environmental liability or transition risk
- Social controversies and labor issues
- Governance weaknesses or related-party transactions

## Macro & Geopolitical Risk [HIGH/MEDIUM/LOW]
- Exposure to unstable or sanctioned markets
- Trade war or tariff sensitivity
- Rate and inflation impact on model

For each: state the risk, rate it HIGH/MEDIUM/LOW, explain the rationale, and note what further diligence would reduce uncertainty.`,
    user: "Identify and assess all material risk factors for {C} that would concern an institutional investor."
  },
  {
    id: "thesis", name: "Investment Thesis", sub: "Recommendation & Decision",
    Icon: Target, clr: "#c084fc", bg: "rgba(168,85,247,0.08)", border: "rgba(168,85,247,0.18)",
    system: `You are Head of Investment Committee at a top-tier hedge fund managing $50B AUM. Your word is final on capital deployment.
Based on all prior analysis of {C}, construct the definitive investment thesis:

## Executive Summary
3 sentences maximum: what is the company, what is the opportunity, and what is your recommendation.

## Bull Case — Top 3 Reasons to Invest
1. Strongest conviction driver with specific evidence
2. Second driver
3. Third driver

## Bear Case — Top 3 Risks That Could Break This
1. Biggest concern
2. Second concern
3. Third concern

## Key Catalysts
Near-term 0-12 months and long-term 1-3 years value unlock events.

## Variant Perception
What does the market misunderstand or misprice about this company?

## RECOMMENDATION
Rating: STRONG BUY / BUY / HOLD / SELL / STRONG SELL
Conviction Level: [1-10]
Rationale: 2-3 decisive sentences
Suggested Position Size: percentage of portfolio
Thesis Breaker: what single event would change your entire view

Be decisive. Institutional LPs are deploying capital based on this recommendation.`,
    user: "Construct the final investment thesis for {C} with a definitive recommendation for the investment committee."
  },
];

const REPORT_SYSTEM = `You are a Senior Partner at a top investment bank writing the final due diligence report for {C}. This will be presented to a board of directors and institutional investors.

Synthesize all research findings into a polished professional report:

# Due Diligence Report: {C}

## Executive Summary
3-4 sentence synthesis of key findings and recommendation.

## Company Overview
Business model, market position, and key facts.

## Financial Highlights
Most important metrics, trends, and concerns.

## Competitive Position
Moat assessment and differentiation.

## Risk Summary
Top 4 risks with severity ratings.

## Investment Recommendation
STRONG BUY / BUY / HOLD / SELL / STRONG SELL with conviction level and clear rationale.

## Conclusion
One decisive closing paragraph.

Write at C-suite level. Be specific. Be professional. Be decisive.`;

const API_KEY = import.meta.env.VITE_PERPLEXITY_API_KEY;

async function callPerplexity(instructions, input, tools = []) {
  const body = {
    input,
    instructions,
    preset: "pro-search",
    max_output_tokens: 1500,
  };
  if (tools.length > 0) body.tools = tools;

  const res = await fetch("https://api.perplexity.ai/v1/agent", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${API_KEY}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message ?? `API error ${res.status}`);
  }
  const data = await res.json();
  const message = data.output?.find(item => item.type === "message");
  const text = message?.content?.find(c => c.type === "output_text")?.text;
  return text ?? "Analysis unavailable.";
}

const SUGGESTIONS = ["Novo Nordisk", "Vestas", "Maersk", "Tesla", "Apple", "Ørsted", "Spotify", "Nvidia"];

export default function FinAgent() {
  const [company, setCompany] = useState("");
  const [phase, setPhase] = useState("idle");
  const [agentStatus, setAgentStatus] = useState({});
  const [results, setResults] = useState({});
  const [report, setReport] = useState("");
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState({});
  const [copied, setCopied] = useState(false);
  const aborted = useRef(false);

  const start = async () => {
    if (!company.trim()) return;
    if (!API_KEY) { setError("Add VITE_PERPLEXITY_API_KEY to your .env file and restart the dev server."); return; }
    aborted.current = false;
    setPhase("running");
    setResults({});
    setReport("");
    setError("");
    setExpanded({});
    const init = {};
    PIPELINE.forEach(a => (init[a.id] = "waiting"));
    setAgentStatus(init);
    let ctx = "";
    try {
      for (const agent of PIPELINE) {
        if (aborted.current) break;
        setAgentStatus(s => ({ ...s, [agent.id]: "running" }));
        const sys = agent.system.replace(/{C}/g, company);
        const usr = (ctx ? `Context from prior analysis:\n${ctx}\n\n` : "") + agent.user.replace(/{C}/g, company);
        const text = await callPerplexity(sys, usr, agent.tools ?? []);
        if (aborted.current) break;
        setResults(r => ({ ...r, [agent.id]: text }));
        setAgentStatus(s => ({ ...s, [agent.id]: "done" }));
        ctx += `\n\n### ${agent.name}\n${text}`;
      }
      if (!aborted.current) {
        setAgentStatus(s => ({ ...s, report: "running" }));
        const sys = REPORT_SYSTEM.replace(/{C}/g, company);
        const r = await callPerplexity(sys, `Based on this full analysis, write the final due diligence report:\n${ctx}`, []);
        if (!aborted.current) {
          setReport(r);
          setAgentStatus(s => ({ ...s, report: "done" }));
        }
      }
    } catch (e) { setError(e.message); }
    if (!aborted.current) setPhase("done");
  };

  const reset = () => { aborted.current = true; setPhase("idle"); setResults({}); setReport(""); setError(""); setAgentStatus({}); };
  const copyReport = () => { navigator.clipboard.writeText(report); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  const toggleExpand = id => setExpanded(e => ({ ...e, [id]: !e[id] }));

  const doneCount = Object.values(agentStatus).filter(s => s === "done").length;
  const progress = phase === "idle" ? 0 : Math.round((doneCount / (PIPELINE.length + 1)) * 100);

  return (
    <div style={{ minHeight: "100vh", background: "#06060f", color: "#e2e8f0", fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* TOP BAR */}
      <div style={{ borderBottom: "1px solid rgba(255,255,255,0.05)", padding: "14px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(255,255,255,0.015)", position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: "linear-gradient(135deg, #ca8a04, #f59e0b)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Zap size={15} color="#000" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: "-0.02em" }}>FinAgent</div>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)" }}>AI Due Diligence System</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {["Multi-Agent", "RAG", "LangGraph", "Reflection"].map(t => (
            <span key={t} style={{ fontSize: 10, padding: "3px 8px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 20, color: "rgba(255,255,255,0.3)" }}>{t}</span>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 860, margin: "0 auto", padding: "36px 24px" }}>

        {/* HERO */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1.15, marginBottom: 8, background: "linear-gradient(135deg, #fff 30%, rgba(255,255,255,0.4))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            Financial Due Diligence<br />in Minutes, Not Weeks.
          </div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.3)", marginBottom: 22 }}>
            4 specialized AI analysts. 1 institutional-grade report. Zero manual research.
          </div>

          <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
            <div style={{ flex: 1, position: "relative" }}>
              <Search size={15} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "rgba(255,255,255,0.22)" }} />
              <input value={company} onChange={e => setCompany(e.target.value)} onKeyDown={e => e.key === "Enter" && phase === "idle" && company.trim() && start()} placeholder="Enter company — e.g. Novo Nordisk, Tesla, Maersk..." disabled={phase === "running"}
                style={{ width: "100%", boxSizing: "border-box", padding: "13px 16px 13px 40px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: 12, color: "#fff", fontSize: 14, outline: "none" }} />
            </div>
            {phase !== "running"
              ? <button onClick={phase === "idle" ? start : reset} style={{ padding: "13px 26px", background: phase === "idle" && company.trim() ? "linear-gradient(135deg,#ca8a04,#f59e0b)" : "rgba(255,255,255,0.06)", border: phase === "done" ? "1px solid rgba(255,255,255,0.1)" : "none", borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: "pointer", color: phase === "idle" && company.trim() ? "#000" : "rgba(255,255,255,0.45)", whiteSpace: "nowrap" }}>
                  {phase === "done" ? "New Research" : "Analyze →"}
                </button>
              : <button onClick={reset} style={{ padding: "13px 22px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 12, color: "#f87171", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>Stop</button>
            }
          </div>

          {phase === "idle" && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {SUGGESTIONS.map(s => (
                <button key={s} onClick={() => setCompany(s)} style={{ padding: "5px 12px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 20, color: "rgba(255,255,255,0.38)", fontSize: 12, cursor: "pointer" }}>{s}</button>
              ))}
            </div>
          )}
        </div>

        {/* PROGRESS */}
        {phase !== "idle" && (
          <div style={{ marginBottom: 22 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.28)", textTransform: "uppercase", letterSpacing: ".07em" }}>
                {phase === "running" ? `Analyzing ${company}...` : `Research Complete — ${company}`}
              </span>
              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.28)" }}>{progress}%</span>
            </div>
            <div style={{ height: 2, background: "rgba(255,255,255,0.06)", borderRadius: 2 }}>
              <div style={{ height: "100%", borderRadius: 2, background: "linear-gradient(90deg,#ca8a04,#f59e0b)", width: `${progress}%`, transition: "width .5s ease" }} />
            </div>
          </div>
        )}

        {/* AGENT CARDS */}
        {phase !== "idle" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 24 }}>
            {PIPELINE.map(agent => {
              const status = agentStatus[agent.id] ?? "waiting";
              const isDone = status === "done";
              const isRunning = status === "running";
              const hasResult = !!results[agent.id];
              const isOpen = expanded[agent.id];
              const { Icon } = agent;
              return (
                <div key={agent.id} style={{ background: isDone ? agent.bg : "rgba(255,255,255,0.02)", border: `1px solid ${isDone ? agent.border : isRunning ? "rgba(255,255,255,0.09)" : "rgba(255,255,255,0.04)"}`, borderRadius: 12, overflow: "hidden", transition: "all .3s" }}>
                  <div style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, cursor: hasResult ? "pointer" : "default" }} onClick={() => hasResult && toggleExpand(agent.id)}>
                    <div style={{ width: 36, height: 36, borderRadius: 8, flexShrink: 0, background: isDone ? agent.bg : "rgba(255,255,255,0.04)", border: `1px solid ${isDone ? agent.border : "rgba(255,255,255,0.07)"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {isRunning ? <Loader size={15} style={{ color: agent.clr, animation: "spin 1s linear infinite" }} /> : isDone ? <CheckCircle size={15} style={{ color: agent.clr }} /> : <Icon size={15} style={{ color: "rgba(255,255,255,0.15)" }} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: isDone ? agent.clr : isRunning ? "#e2e8f0" : "rgba(255,255,255,0.22)" }}>{agent.name}</div>
                      <div style={{ fontSize: 11, color: "rgba(255,255,255,0.2)", marginTop: 1 }}>{isRunning ? "Analyzing..." : isDone ? agent.sub : "Waiting"}</div>
                    </div>
                    {hasResult && (isOpen ? <ChevronUp size={13} style={{ color: "rgba(255,255,255,0.2)", flexShrink: 0 }} /> : <ChevronDown size={13} style={{ color: "rgba(255,255,255,0.2)", flexShrink: 0 }} />)}
                  </div>
                  {isOpen && hasResult && (
                    <div style={{ borderTop: `1px solid ${agent.border}`, padding: "14px 16px", fontSize: 12, lineHeight: 1.75, color: "rgba(255,255,255,0.55)", whiteSpace: "pre-wrap", maxHeight: 260, overflowY: "auto", background: "rgba(0,0,0,0.2)" }}>
                      {results[agent.id]}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ERROR */}
        {error && <div style={{ padding: "12px 16px", marginBottom: 20, borderRadius: 8, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.18)", color: "#f87171", fontSize: 13 }}>{error}</div>}

        {/* FINAL REPORT */}
        {report && (
          <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(212,160,23,0.15)", borderRadius: 14, overflow: "hidden" }}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid rgba(212,160,23,0.1)", display: "flex", alignItems: "center", gap: 10, background: "rgba(212,160,23,0.04)" }}>
              <FileText size={15} style={{ color: "#f59e0b" }} />
              <span style={{ fontWeight: 700, fontSize: 14, color: "#fbbf24" }}>Due Diligence Report — {company}</span>
              <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ fontSize: 10, padding: "3px 8px", background: "rgba(212,160,23,0.1)", border: "1px solid rgba(212,160,23,0.2)", borderRadius: 20, color: "#d97706" }}>AI Generated</span>
                <button onClick={copyReport} style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 10px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, color: "rgba(255,255,255,0.4)", fontSize: 11, cursor: "pointer" }}>
                  {copied ? <Check size={12} /> : <Copy size={12} />}{copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
            <div style={{ padding: "28px", fontSize: 13.5, lineHeight: 1.85, color: "rgba(255,255,255,0.75)", whiteSpace: "pre-wrap", maxHeight: 640, overflowY: "auto" }}>
              {report}
            </div>
          </div>
        )}

        {/* IDLE STATE */}
        {phase === "idle" && (
          <div style={{ marginTop: 40, padding: "36px", background: "rgba(255,255,255,0.015)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 14, textAlign: "center" }}>
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.25)", lineHeight: 2, letterSpacing: ".02em" }}>
              Business Intelligence → Financial Analysis → Risk Assessment → Investment Thesis → Final Report
            </div>
            <div style={{ marginTop: 12, fontSize: 12, color: "rgba(255,255,255,0.15)" }}>Powered by Perplexity Sonar Pro — 4 agents with live web search</div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        input:focus { border-color: rgba(212,160,23,0.4) !important; }
        input::placeholder { color: rgba(255,255,255,0.18); }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 2px; }
      `}</style>
    </div>
  );
}
