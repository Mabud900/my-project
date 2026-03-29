import { useState, useEffect, useRef, useCallback } from "react";

/* ═══════════════════════════════════════════════════════
   DESIGN TOKENS
═══════════════════════════════════════════════════════ */
const T = {
  bg: "#04080f", surface: "#080f1e", panel: "#0b1526", card: "#0e1c30",
  border: "#162640", borderHi: "#1e3a5f",
  text: "#7fa8c8", textMid: "#3d6585", textBright: "#cce0f5",
  accent: "#1d6bff", accentDim: "#1a3f88",
  cyan: "#00c6e0", cyanDim: "#0a4a55",
  green: "#18d87a", greenDim: "#0a3d22",
  amber: "#f5a200", amberDim: "#5a3900",
  red: "#f03e5e", redDim: "#4a0d1e",
  purple: "#9d5cff",
  // C++ syntax colours
  kw: "#569cd6", type: "#4ec9b0", comment: "#5a8a56",
  num: "#b5cea8", str: "#ce9178", macro: "#c586c0",
};

/* ═══════════════════════════════════════════════════════
   PROBLEM CONFIGS
═══════════════════════════════════════════════════════ */
const PROBLEMS = {
  lcs: {
    label: "LCS", full: "Longest Common Subsequence", badge: "2D TABLE",
    desc: "Find the longest sequence of characters appearing in both strings in the same relative order.",
    defaultInputs: { s1: "ABCBDAB", s2: "BDCAB" },
    fields: [
      { key: "s1", label: "String 1", ph: "e.g. ABCBDAB" },
      { key: "s2", label: "String 2", ph: "e.g. BDCAB" },
    ],
    validate(inp) {
      const s1 = (inp.s1 || "").trim(); const s2 = (inp.s2 || "").trim();
      if (!s1 || !s2) return "Both strings required.";
      if (s1.length > 8 || s2.length > 8) return "Max 8 characters each for clear visualization.";
      return null;
    },
  },
  coinchange: {
    label: "Coin Change", full: "Minimum Coin Change", badge: "1D ARRAY",
    desc: "Find the minimum number of coins needed to make a target amount.",
    defaultInputs: { coins: "1,5,6,9", amount: "11" },
    fields: [
      { key: "coins", label: "Coin Denominations", ph: "e.g. 1,5,6,9" },
      { key: "amount", label: "Target Amount", ph: "e.g. 11" },
    ],
    validate(inp) {
      const coins = (inp.coins || "").split(",").map(x => parseInt(x.trim())).filter(x => !isNaN(x) && x > 0);
      const amt   = parseInt(inp.amount);
      if (!coins.length) return "Enter valid coin denominations.";
      if (isNaN(amt) || amt < 0) return "Enter a valid target amount.";
      if (amt > 20) return "Max amount 20 for clear visualization.";
      return null;
    },
  },
  lis: {
    label: "LIS", full: "Longest Increasing Subsequence", badge: "1D ARRAY",
    desc: "Find the length of the longest strictly increasing subsequence.",
    defaultInputs: { arr: "10,9,2,5,3,7,101,18" },
    fields: [{ key: "arr", label: "Array (comma-separated)", ph: "e.g. 10,9,2,5,3,7,101,18" }],
    validate(inp) {
      const arr = (inp.arr || "").split(",").map(x => parseInt(x.trim())).filter(x => !isNaN(x));
      if (!arr.length) return "Enter a valid array.";
      if (arr.length > 10) return "Max 10 elements for clear visualization.";
      return null;
    },
  },
  wordbreak: {
    label: "Word Break", full: "Word Break Problem", badge: "1D BOOL",
    desc: "Determine if the string can be segmented into dictionary words.",
    defaultInputs: { str: "leetcode", dict: "leet,code" },
    fields: [
      { key: "str", label: "Input String", ph: "e.g. leetcode" },
      { key: "dict", label: "Dictionary Words", ph: "e.g. leet,code" },
    ],
    validate(inp) {
      const s = (inp.str || "").trim();
      const d = (inp.dict || "").split(",").map(x => x.trim()).filter(Boolean);
      if (!s) return "Enter an input string.";
      if (!d.length) return "Enter at least one dictionary word.";
      if (s.length > 14) return "Max 14 characters for clear visualization.";
      return null;
    },
  },
};

const SAMPLES = {
  lcs: [
    { inputs: { s1: "ABCBDAB", s2: "BDCAB" }, note: '"BCAB" — length 4' },
    { inputs: { s1: "AGGTAB", s2: "GXTXAYB" }, note: '"GTAB" — length 4' },
    { inputs: { s1: "ABCD", s2: "ACDF" }, note: '"ACD" — length 3' },
  ],
  coinchange: [
    { inputs: { coins: "1,5,6,9", amount: "11" }, note: "5+6 → 2 coins" },
    { inputs: { coins: "1,2,5", amount: "11" }, note: "5+5+1 → 3 coins" },
    { inputs: { coins: "2", amount: "3" }, note: "Impossible → -1" },
  ],
  lis: [
    { inputs: { arr: "10,9,2,5,3,7,101,18" }, note: "[2,5,7,101] len=4" },
    { inputs: { arr: "0,1,0,3,2,3" }, note: "[0,1,2,3] len=4" },
    { inputs: { arr: "5,4,3,2,1" }, note: "Descending → len=1" },
  ],
  wordbreak: [
    { inputs: { str: "leetcode", dict: "leet,code" }, note: '"leet"+"code" ✓' },
    { inputs: { str: "applepenapple", dict: "apple,pen" }, note: "3-word split ✓" },
    { inputs: { str: "catsandog", dict: "cats,dog,and,cat" }, note: "Cannot segment ✗" },
  ],
};

const PHASE_META = {
  init:        { label: "INIT",        color: T.accent  },
  fill:        { label: "FILL",        color: T.cyan    },
  reconstruct: { label: "RECONSTRUCT", color: T.purple  },
};

const BACKEND = "http://localhost:5000";

/* ═══════════════════════════════════════════════════════
   C++ SYNTAX HIGHLIGHTER
═══════════════════════════════════════════════════════ */
function cppHL(raw) {
  const esc = s => s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const line = esc(raw);
  if (/^\s*(#include|#define|#pragma|using\s+namespace)/.test(raw))
    return `<span style="color:${T.macro}">${line}</span>`;
  if (/^\s*\/\//.test(raw))
    return `<span style="color:${T.comment};font-style:italic">${line}</span>`;
  let out = line;
  out = out.replace(/(\/\/.*?)(<|$)/g,  `<span style="color:${T.comment};font-style:italic">$1</span>$2`);
  out = out.replace(/(&quot;[^&]*?&quot;)/g, `<span style="color:${T.str}">$1</span>`);
  out = out.replace(/(?<![a-zA-Z_\-])(\d+)(?![^<>]*>)/g, `<span style="color:${T.num}">$1</span>`);
  out = out.replace(
    /\b(vector|string|map|set|unordered_map|unordered_set|pair|auto|const|int|long|bool|char|void)\b(?![^<>]*>)/g,
    `<span style="color:${T.type}">$1</span>`
  );
  out = out.replace(
    /\b(if|else|for|while|do|return|true|false|break|continue|struct|class|new|delete|nullptr|static|inline|template|typename|using|namespace|min|max|sort|fill|reverse|abs|swap|endl|push_back|emplace_back|size|begin|end|count|find)\b(?![^<>]*>)/g,
    `<span style="color:${T.kw}">$1</span>`
  );
  return out;
}

/* ═══════════════════════════════════════════════════════
   BACKEND CALLS
═══════════════════════════════════════════════════════ */
async function callBackend(problem, inputs) {
  const resp = await fetch(`${BACKEND}/solve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ problem, inputs }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || `HTTP ${resp.status}`);
  return data;
}

async function fetchSource(problem) {
  const resp = await fetch(`${BACKEND}/source/${problem}`);
  if (!resp.ok) throw new Error("Source not available");
  return resp.text();
}

/* ═══════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════ */
export default function DPTutor() {
  const [problem,       setProblem]       = useState("lcs");
  const [inputs,        setInputs]        = useState(PROBLEMS.lcs.defaultInputs);
  const [loading,       setLoading]       = useState(false);
  const [solution,      setSolution]      = useState(null);
  const [stepIdx,       setStepIdx]       = useState(0);
  const [playing,       setPlaying]       = useState(false);
  const [speed,         setSpeed]         = useState(700);
  const [tab,           setTab]           = useState("viz");
  const [cppSource,     setCppSource]     = useState("");
  const [backendStatus, setBackendStatus] = useState("checking");
  const [showSamples,   setShowSamples]   = useState(false);
  const [error,         setError]         = useState("");
  const timer = useRef(null);

  const steps      = solution?.steps ?? [];
  const totalSteps = steps.length;
  const curStep    = steps[stepIdx] ?? null;
  const progress   = totalSteps > 1 ? (stepIdx / (totalSteps - 1)) * 100 : 0;

  /* ── Health check ────────────────────────────────────── */
  useEffect(() => {
    fetch(`${BACKEND}/health`)
      .then(r => r.json())
      .then(d => setBackendStatus(d.status === "ok" ? "ok" : "partial"))
      .catch(() => setBackendStatus("error"));
  }, []);

  /* ── Autoplay ────────────────────────────────────────── */
  useEffect(() => {
    if (!playing || !solution) return;
    timer.current = setTimeout(() => {
      if (stepIdx < totalSteps - 1) setStepIdx(s => s + 1);
      else setPlaying(false);
    }, speed);
    return () => clearTimeout(timer.current);
  }, [playing, stepIdx, solution, speed, totalSteps]);

  /* ── Fetch C++ source when problem or solution changes ─ */
  useEffect(() => {
    if (!solution) return;
    setCppSource("");
    fetchSource(problem)
      .then(setCppSource)
      .catch(() => setCppSource("// Could not load source — is the server running?"));
  }, [solution, problem]);

  /* ── Actions ─────────────────────────────────────────── */
  const changeProblem = p => {
    setProblem(p); setInputs(PROBLEMS[p].defaultInputs);
    setSolution(null); setStepIdx(0); setPlaying(false);
    setError(""); setShowSamples(false); setCppSource("");
  };

  const handleSolve = useCallback(async () => {
    const err = PROBLEMS[problem].validate(inputs);
    if (err) return setError(err);
    setError(""); setPlaying(false); setStepIdx(0); setSolution(null); setLoading(true);
    try {
      const sol = await callBackend(problem, inputs);
      setSolution(sol); setTab("viz");
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [problem, inputs]);

  const jumpTo = i => { setStepIdx(i); setPlaying(false); };
  const nav    = d => jumpTo(Math.max(0, Math.min(totalSteps - 1, stepIdx + d)));

  /* ── Cell highlight helpers ─────────────────────────── */
  const style2D = (r, c) => {
    if (!curStep) return {};
    if (curStep.phase === "reconstruct" && curStep.path_cells?.some(p => p.r === r && p.c === c))
      return { bg: `${T.green}22`, border: T.green, col: T.green, fw: 700 };
    if (curStep.current_cell?.r === r && curStep.current_cell?.c === c)
      return { bg: `${T.cyan}28`, border: T.cyan, col: T.cyan, fw: 700, pulse: true };
    if (curStep.used_cells?.some(u => u.r === r && u.c === c))
      return { bg: `${T.amber}1a`, border: T.amber, col: T.amber };
    return {};
  };

  const style1D = i => {
    if (!curStep) return {};
    if (curStep.phase === "reconstruct" && curStep.path_cells?.some(p => p.i === i))
      return { bg: `${T.purple}28`, border: T.purple, col: T.purple, fw: 700 };
    if (curStep.current_cell?.i === i)
      return { bg: `${T.cyan}28`, border: T.cyan, col: T.cyan, fw: 700, pulse: true };
    if (curStep.used_cells?.some(u => u.i === i))
      return { bg: `${T.amber}1a`, border: T.amber, col: T.amber };
    return {};
  };

  /* ── Visualizations ──────────────────────────────────── */
  const render2D = () => {
    const dp = curStep?.dp_state;
    if (!dp?.length) return null;
    const { row_labels = [], col_labels = [] } = solution;
    const rows = dp.length, cols = dp[0]?.length ?? 0;
    const cs = Math.max(26, Math.min(44, Math.floor(Math.min(500 / cols, 420 / rows))));
    const fs = cs < 32 ? 10 : 12;

    return (
      <div style={{ overflowX: "auto" }}>
        <div style={{ display: "inline-block" }}>
          {/* Column headers */}
          <div style={{ display: "flex", gap: 2, marginBottom: 2 }}>
            <div style={{ width: cs + 4, flexShrink: 0 }} />
            {col_labels.map((ch, j) => (
              <div key={j} style={{ width: cs, textAlign: "center", fontFamily: "JetBrains Mono,monospace", fontWeight: 700, fontSize: fs, color: j === 0 ? T.textMid : T.amber }}>{ch}</div>
            ))}
          </div>
          {/* Rows */}
          {dp.map((row, r) => (
            <div key={r} style={{ display: "flex", gap: 2, marginBottom: 2, alignItems: "center" }}>
              <div style={{ width: cs + 4, textAlign: "right", paddingRight: 4, fontFamily: "JetBrains Mono,monospace", fontWeight: 700, fontSize: fs, color: r === 0 ? T.textMid : T.amber, flexShrink: 0 }}>
                {row_labels[r] || (r === 0 ? "ε" : "")}
              </div>
              {row.map((val, c) => {
                const s = style2D(r, c);
                return (
                  <div key={c} className={s.pulse ? "dp-pulse" : ""} style={{
                    width: cs, height: cs, display: "flex", alignItems: "center", justifyContent: "center",
                    background: s.bg || T.card, border: `1.5px solid ${s.border || T.border}`,
                    borderRadius: 4, color: s.col || T.text, fontSize: fs, fontWeight: s.fw || 400,
                    fontFamily: "JetBrains Mono,monospace", transition: "background .18s, border-color .18s, color .18s",
                    flexShrink: 0,
                  }}>{val}</div>
                );
              })}
            </div>
          ))}
          {/* Column indices */}
          <div style={{ display: "flex", gap: 2, paddingLeft: cs + 6, marginTop: 3 }}>
            {col_labels.map((_, j) => (
              <div key={j} style={{ width: cs, textAlign: "center", fontSize: 9, color: T.textMid }}>j={j}</div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const render1D = () => {
    const dp = curStep?.dp_state;
    if (!dp?.length) return null;
    const { arr_values, str_chars, problem_type } = solution;
    const isWB = problem_type === "wordbreak";
    const cw = Math.max(32, Math.min(52, Math.floor(520 / dp.length)));
    const fs = cw < 38 ? 10 : 12;

    return (
      <div>
        {arr_values && (
          <div style={{ display: "flex", gap: 2, marginBottom: 5 }}>
            {arr_values.map((v, i) => (
              <div key={i} style={{ width: cw, textAlign: "center", fontSize: 12, color: T.amber, fontFamily: "JetBrains Mono,monospace", fontWeight: 700 }}>{v}</div>
            ))}
          </div>
        )}
        {str_chars && (
          <div style={{ display: "flex", gap: 2, marginBottom: 5 }}>
            <div style={{ width: cw, textAlign: "center", fontSize: 10, color: T.textMid }}>ε</div>
            {str_chars.map((ch, i) => (
              <div key={i} style={{ width: cw, textAlign: "center", fontSize: 13, color: T.amber, fontFamily: "JetBrains Mono,monospace", fontWeight: 700 }}>{ch}</div>
            ))}
          </div>
        )}
        <div style={{ display: "flex", gap: 2 }}>
          {dp.map((v, i) => {
            const s = style1D(i);
            const bT = isWB && v === true, bF = isWB && v === false;
            return (
              <div key={i} className={s.pulse ? "dp-pulse" : ""} style={{
                width: cw, minHeight: 52, flexShrink: 0,
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                background: s.bg || (bT ? `${T.green}15` : bF ? `${T.red}12` : T.card),
                border: `1.5px solid ${s.border || T.border}`,
                borderRadius: 6, color: s.col || (bT ? T.green : bF ? T.red : T.text),
                fontFamily: "JetBrains Mono,monospace", fontSize: fs, fontWeight: s.fw || 500,
                transition: "background .18s, border-color .18s, color .18s",
              }}>
                <span style={{ fontSize: 8, color: s.col || T.textMid, marginBottom: 2, opacity: .65 }}>[{i}]</span>
                <span>{String(v)}</span>
              </div>
            );
          })}
        </div>
        {problem_type === "coinchange" && (
          <div style={{ display: "flex", gap: 2, marginTop: 4 }}>
            {dp.map((_, i) => (
              <div key={i} style={{ width: cw, textAlign: "center", fontSize: 9, color: T.textMid }}>{i}</div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderCode = () => {
    if (!cppSource) return (
      <div style={{ padding: 20, color: T.textMid, fontFamily: "JetBrains Mono,monospace", fontSize: 12 }}>
        Loading C++ source…
      </div>
    );

    const SECTION_MAP = {
      "// [INIT]":  "[INIT]",
      "// [FILL]":  "[FILL]",
      "// [RECON]": "[RECON]",
    };
    const ACTIVE_SEC = curStep
      ? { init: "[INIT]", fill: "[FILL]", reconstruct: "[RECON]" }[curStep.phase]
      : null;

    let activeSec = null;
    return (
      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 12, lineHeight: 1.68, padding: "8px 0 24px" }}>
        {cppSource.split("\n").map((line, i) => {
          const trimmed = line.trim();
          const isMarker = !!SECTION_MAP[trimmed];
          if (isMarker) activeSec = SECTION_MAP[trimmed];
          const isActive = ACTIVE_SEC && activeSec === ACTIVE_SEC;
          return (
            <div key={i} style={{
              display: "flex", alignItems: "flex-start", minHeight: "1.68em",
              background: isMarker ? `${T.accent}18` : isActive ? `${T.accent}09` : "transparent",
              borderLeft: isMarker
                ? `3px solid ${T.accent}`
                : isActive ? `3px solid ${T.accent}50` : "3px solid transparent",
              paddingLeft: 8,
            }}>
              <span style={{ minWidth: 30, textAlign: "right", paddingRight: 12, color: T.textMid, userSelect: "none", fontSize: 10, opacity: .5, flexShrink: 0 }}>{i + 1}</span>
              <span dangerouslySetInnerHTML={{ __html: cppHL(line) }} />
            </div>
          );
        })}
      </div>
    );
  };

  /* ── Backend status badge ────────────────────────────── */
  const statusBadge = {
    checking: { label: "Connecting…", dot: T.amber,  dimDot: T.amberDim },
    ok:       { label: "C++ Backend", dot: T.green,  dimDot: T.greenDim },
    partial:  { label: "Partial Build", dot: T.amber, dimDot: T.amberDim },
    error:    { label: "Backend offline", dot: T.red, dimDot: T.redDim },
  }[backendStatus];

  /* ── Render ───────────────────────────────────────────── */
  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&family=JetBrains+Mono:wght@400;500;600;700&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: ${T.surface}; }
        ::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 2px; }
        @keyframes dpPulse { 0%,100%{box-shadow:0 0 0 0 ${T.cyan}99} 50%{box-shadow:0 0 0 7px ${T.cyan}00} }
        @keyframes spin { to { transform: rotate(360deg) } }
        @keyframes fadeUp { from{opacity:0;transform:translateY(7px)} to{opacity:1;transform:translateY(0)} }
        .dp-pulse { animation: dpPulse 1.15s ease infinite !important; }
        .fade-up  { animation: fadeUp .28s ease both; }
        input:focus { outline: 1.5px solid ${T.accent} !important; }
        input[type=range] { accent-color: ${T.accent}; cursor: pointer; }
        button { cursor: pointer; font-family: 'DM Sans',sans-serif; transition: all .14s; }
        button:active:not(:disabled) { transform: scale(.95); }
        button:disabled { opacity: .3; cursor: default; }
      `}</style>

      <div style={{ height: "100vh", background: T.bg, color: T.text, display: "flex", flexDirection: "column", overflow: "hidden" }}>

        {/* ════ HEADER ════════════════════════════════════════════ */}
        <header style={{ background: T.surface, borderBottom: `1px solid ${T.border}`, padding: "0 16px", height: 46, display: "flex", alignItems: "center", gap: 14, flexShrink: 0 }}>
          <span style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 24, color: T.textBright, letterSpacing: ".1em" }}>
            DP<span style={{ color: T.accent }}>·</span>TUTOR
          </span>
          <div style={{ width: 1, height: 20, background: T.border }} />
          {Object.entries(PROBLEMS).map(([k, p]) => (
            <button key={k} onClick={() => changeProblem(k)} style={{
              padding: "4px 12px", borderRadius: 5, fontSize: 12, fontWeight: 600,
              background: problem === k ? T.accent : "transparent",
              color: problem === k ? "#fff" : T.textMid,
              border: `1px solid ${problem === k ? T.accent : T.border}`,
            }}>{p.label}</button>
          ))}
          <div style={{ flex: 1 }} />

          {/* Backend status pill */}
          <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "4px 11px", borderRadius: 5, background: T.card, border: `1px solid ${T.border}` }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: statusBadge.dot, flexShrink: 0, boxShadow: `0 0 6px ${statusBadge.dot}` }} />
            <span style={{ fontSize: 10, fontFamily: "JetBrains Mono,monospace", color: T.textMid }}>{statusBadge.label}</span>
          </div>
        </header>

        {/* ════ THREE-COLUMN BODY ══════════════════════════════════ */}
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "240px 1fr 272px", overflow: "hidden" }}>

          {/* ─── LEFT: Inputs ──────────────────────────────────── */}
          <aside style={{ borderRight: `1px solid ${T.border}`, background: T.surface, overflowY: "auto", padding: "14px 12px" }}>
            <div style={{ marginBottom: 14 }}>
              <span style={{ fontSize: 8, fontWeight: 700, color: T.accent, letterSpacing: ".08em", padding: "2px 6px", borderRadius: 3, background: `${T.accent}18`, border: `1px solid ${T.accent}44` }}>
                {PROBLEMS[problem].badge}
              </span>
              <div style={{ fontSize: 14, color: T.textBright, fontWeight: 700, margin: "6px 0 4px" }}>{PROBLEMS[problem].full}</div>
              <div style={{ fontSize: 11, color: T.textMid, lineHeight: 1.6 }}>{PROBLEMS[problem].desc}</div>
            </div>

            {PROBLEMS[problem].fields.map(f => (
              <div key={f.key} style={{ marginBottom: 10 }}>
                <label style={{ display: "block", fontSize: 9, color: T.textMid, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em", marginBottom: 4 }}>{f.label}</label>
                <input
                  value={inputs[f.key] || ""} placeholder={f.ph}
                  onChange={e => setInputs(inp => ({ ...inp, [f.key]: e.target.value }))}
                  onKeyDown={e => e.key === "Enter" && !loading && handleSolve()}
                  style={{ width: "100%", padding: "6px 9px", background: T.card, border: `1px solid ${T.border}`, borderRadius: 5, color: T.textBright, fontSize: 12, fontFamily: "JetBrains Mono,monospace" }}
                />
              </div>
            ))}

            {error && (
              <div style={{ fontSize: 11, marginBottom: 10, padding: "7px 9px", background: `${T.red}12`, borderRadius: 5, border: `1px solid ${T.red}33`, color: T.red, lineHeight: 1.55 }}>{error}</div>
            )}

            {backendStatus === "error" && (
              <div style={{ fontSize: 11, marginBottom: 10, padding: "7px 9px", background: `${T.amber}10`, borderRadius: 5, border: `1px solid ${T.amber}30`, color: T.amber, lineHeight: 1.6 }}>
                ⚠ Backend offline. Run:<br />
                <code style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10 }}>cd backend && npm install && node server.js</code>
              </div>
            )}

            {/* Solve button */}
            <button onClick={handleSolve} disabled={loading || backendStatus === "error"} style={{
              width: "100%", padding: "9px", marginBottom: 10,
              background: loading ? T.card : T.accent, color: loading ? T.textMid : "#fff",
              border: `1px solid ${loading ? T.border : T.accent}`,
              borderRadius: 6, fontSize: 13, fontWeight: 700,
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            }}>
              {loading ? (
                <>
                  <span style={{ width: 11, height: 11, border: `2px solid ${T.textMid}`, borderTopColor: T.textBright, borderRadius: "50%", animation: "spin .65s linear infinite", flexShrink: 0 }} />
                  Running C++ binary…
                </>
              ) : "⚙  Compile & Run C++"}
            </button>

            {/* Samples */}
            <button onClick={() => setShowSamples(s => !s)} style={{ width: "100%", padding: "5px 8px", background: "transparent", border: `1px solid ${T.border}`, borderRadius: 5, color: T.textMid, fontSize: 11, marginBottom: 6 }}>
              {showSamples ? "▲ Hide Samples" : "▼ Sample Inputs"}
            </button>
            {showSamples && SAMPLES[problem].map((s, i) => (
              <div key={i} onClick={() => { setInputs(s.inputs); setSolution(null); setShowSamples(false); }}
                onMouseEnter={e => e.currentTarget.style.borderColor = T.accent}
                onMouseLeave={e => e.currentTarget.style.borderColor = T.border}
                style={{ padding: "7px 9px", marginBottom: 4, background: T.card, border: `1px solid ${T.border}`, borderRadius: 5, cursor: "pointer", transition: "border-color .14s" }}>
                <div style={{ fontSize: 11, fontFamily: "JetBrains Mono,monospace", color: T.text, marginBottom: 2 }}>
                  {Object.values(s.inputs).join("  /  ")}
                </div>
                <div style={{ fontSize: 10, color: T.textMid }}>{s.note}</div>
              </div>
            ))}

            {/* Complexity + answer */}
            {solution && (
              <div style={{ marginTop: 12, padding: 11, background: T.card, borderRadius: 7, border: `1px solid ${T.border}` }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: T.textMid, textTransform: "uppercase", letterSpacing: ".07em", marginBottom: 8 }}>Complexity</div>
                {[["Time", solution.complexity?.time, T.cyan], ["Space", solution.complexity?.space, T.green]].map(([l, v, c]) => (
                  <div key={l} style={{ display: "flex", justifyContent: "space-between", marginBottom: 5, fontSize: 11 }}>
                    <span style={{ color: T.textMid }}>{l}</span>
                    <code style={{ color: c, fontFamily: "JetBrains Mono,monospace" }}>{v}</code>
                  </div>
                ))}
                <div style={{ borderTop: `1px solid ${T.border}`, marginTop: 8, paddingTop: 8 }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: T.textMid, textTransform: "uppercase", letterSpacing: ".07em", marginBottom: 5 }}>Answer (from C++)</div>
                  <div style={{ fontSize: 22, color: T.textBright, fontFamily: "JetBrains Mono,monospace", fontWeight: 700 }}>{String(solution.answer)}</div>
                  {solution.reconstruction != null && Array.isArray(solution.reconstruction) && solution.reconstruction.length > 0 && (
                    <div style={{ fontSize: 11, color: T.cyan, fontFamily: "JetBrains Mono,monospace", marginTop: 4, wordBreak: "break-all" }}>
                      [{solution.reconstruction.join(", ")}]
                    </div>
                  )}
                  {solution.reconstruction != null && !Array.isArray(solution.reconstruction) && solution.reconstruction !== "" && (
                    <div style={{ fontSize: 14, color: T.cyan, fontFamily: "JetBrains Mono,monospace", marginTop: 4 }}>
                      "{solution.reconstruction}"
                    </div>
                  )}
                </div>
              </div>
            )}
          </aside>

          {/* ─── CENTER: Viz / Code ───────────────────────────── */}
          <main style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
            {/* Progress bar */}
            <div style={{ height: 2, background: T.border, flexShrink: 0 }}>
              <div style={{ height: "100%", width: `${progress}%`, background: T.accent, transition: "width .3s ease" }} />
            </div>

            {/* Tab bar */}
            <div style={{ background: T.surface, borderBottom: `1px solid ${T.border}`, padding: "0 14px", display: "flex", alignItems: "center", flexShrink: 0, height: 38 }}>
              {[["viz","📊  Visualization"], ["code","⚙  C++ Source"]].map(([t, lbl]) => (
                <button key={t} onClick={() => setTab(t)} style={{
                  padding: "0 16px", height: 38, border: "none",
                  borderBottom: tab === t ? `2px solid ${T.accent}` : "2px solid transparent",
                  background: "transparent", color: tab === t ? T.textBright : T.textMid,
                  fontSize: 12, fontWeight: tab === t ? 700 : 400, marginBottom: "-2px",
                }}>{lbl}</button>
              ))}

              {curStep && (
                <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{
                    padding: "2px 7px", borderRadius: 3, fontSize: 9, fontWeight: 700, letterSpacing: ".06em",
                    background: `${PHASE_META[curStep.phase]?.color}18`,
                    color: PHASE_META[curStep.phase]?.color,
                    border: `1px solid ${PHASE_META[curStep.phase]?.color}44`,
                  }}>{PHASE_META[curStep.phase]?.label}</span>
                  <span style={{ fontSize: 10, color: T.textMid, fontFamily: "JetBrains Mono,monospace" }}>
                    {stepIdx + 1} / {totalSteps}
                  </span>
                </div>
              )}
            </div>

            {/* Content area */}
            <div style={{
              flex: 1, overflow: "auto",
              display: tab === "viz" ? "flex" : "block",
              alignItems: tab === "viz" ? "center" : undefined,
              justifyContent: tab === "viz" ? "center" : undefined,
              padding: tab === "viz" ? 24 : 0,
              background: tab === "code" ? "#030609" : "transparent",
            }}>
              {!solution && !loading && (
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 54, opacity: .07, marginBottom: 14 }}>◫</div>
                  <div style={{ fontSize: 14, color: T.textMid, fontWeight: 500 }}>
                    Enter inputs and click Compile &amp; Run C++
                  </div>
                  <div style={{ fontSize: 11, color: T.textMid, marginTop: 6, lineHeight: 1.7 }}>
                    React → Node.js → g++ → C++ binary → JSON → React<br />
                    No AI involved in computation
                  </div>
                </div>
              )}
              {loading && (
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 40, opacity: .1, animation: "spin 4s linear infinite", display: "inline-block", marginBottom: 14 }}>⚙</div>
                  <div style={{ fontSize: 13, color: T.textMid }}>Running C++ binary…</div>
                  <div style={{ fontSize: 10, color: T.textMid, marginTop: 5, fontFamily: "JetBrains Mono,monospace" }}>
                    g++ -O2 -std=c++17 cpp/{problem}.cpp | stdin → binary → JSON
                  </div>
                </div>
              )}
              {solution && tab === "viz" && (
                <div className="fade-up" key={`viz-${stepIdx}-${problem}`}>
                  {solution.table_type === "2d" ? render2D() : render1D()}
                </div>
              )}
              {solution && tab === "code" && (
                <div className="fade-up" key="code">
                  {renderCode()}
                </div>
              )}
            </div>

            {/* Playback controls */}
            <div style={{ borderTop: `1px solid ${T.border}`, padding: "9px 14px", background: T.surface, flexShrink: 0 }}>
              {solution ? (
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  {[
                    ["⏮", () => jumpTo(0),            stepIdx === 0],
                    ["◀",  () => nav(-1),               stepIdx === 0],
                    [playing ? "⏸" : "▶", () => setPlaying(p => !p), false, playing ? T.red : T.green],
                    ["▶",  () => nav(1),                stepIdx >= totalSteps - 1],
                    ["⏭", () => jumpTo(totalSteps - 1), stepIdx >= totalSteps - 1],
                  ].map(([lbl, fn, dis, bg], ki) => (
                    <button key={ki} onClick={fn} disabled={dis} style={{
                      padding: "5px 10px", borderRadius: 5, fontSize: 13, fontWeight: 700,
                      background: bg || "transparent", color: bg ? "#fff" : T.text,
                      border: bg ? "none" : `1px solid ${T.border}`,
                    }}>{lbl}</button>
                  ))}
                  <div style={{ flex: 1 }} />
                  <span style={{ fontSize: 10, color: T.textMid }}>Speed</span>
                  <input type="range" min={180} max={1500} step={50} value={speed} onChange={e => setSpeed(+e.target.value)} style={{ width: 72 }} />
                  <span style={{ fontSize: 10, color: T.textMid, minWidth: 42 }}>{speed}ms</span>
                  <span style={{ fontSize: 10, color: T.textMid, marginLeft: 8 }}>Jump</span>
                  <input type="range" min={0} max={totalSteps - 1} value={stepIdx}
                    onChange={e => jumpTo(+e.target.value)} style={{ width: 100, accentColor: T.cyan }} />
                </div>
              ) : (
                <div style={{ textAlign: "center", fontSize: 11, color: T.textMid }}>
                  Run a problem to enable playback controls
                </div>
              )}
            </div>
          </main>

          {/* ─── RIGHT: Step explanation ─────────────────────── */}
          <aside style={{ borderLeft: `1px solid ${T.border}`, background: T.surface, overflowY: "auto", padding: "14px 12px" }}>
            {curStep ? (
              <div className="fade-up" key={`exp-${stepIdx}`}>

                <div style={{ fontSize: 9, color: T.textMid, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em", marginBottom: 4 }}>Subproblem</div>
                <div style={{ fontSize: 12, color: T.textBright, fontWeight: 600, marginBottom: 13, lineHeight: 1.55 }}>{curStep.subproblem}</div>

                {/* Recurrence */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 9, color: T.textMid, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em", marginBottom: 4 }}>Recurrence</div>
                  <div style={{ padding: "8px 10px", background: T.card, border: `1px solid ${T.border}`, borderRadius: 5, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: T.cyan, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
                    {curStep.formula}
                  </div>
                </div>

                {/* Explanation */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 9, color: T.textMid, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em", marginBottom: 4 }}>Why this value?</div>
                  <div style={{ padding: "9px 10px", background: T.card, border: `1px solid ${T.border}`, borderRadius: 5, fontSize: 11.5, color: T.text, lineHeight: 1.75, whiteSpace: "pre-line" }}>
                    {curStep.explanation}
                  </div>
                </div>

                {/* Computed value */}
                {curStep.value !== null && curStep.value !== undefined && (
                  <div style={{ marginBottom: 13, padding: 10, background: T.card, border: `1px solid ${T.cyan}30`, borderRadius: 7, textAlign: "center" }}>
                    <div style={{ fontSize: 9, color: T.textMid, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em", marginBottom: 4 }}>Computed Value</div>
                    <div style={{ fontSize: 28, color: T.cyan, fontFamily: "JetBrains Mono,monospace", fontWeight: 700 }}>{String(curStep.value)}</div>
                  </div>
                )}

                {/* C++ active section indicator */}
                <div style={{ marginBottom: 12, padding: "8px 10px", background: T.card, border: `1px solid ${T.border}`, borderRadius: 5 }}>
                  <div style={{ fontSize: 9, color: T.textMid, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em", marginBottom: 7 }}>C++ Section Active</div>
                  <div style={{ display: "flex", gap: 5 }}>
                    {["[INIT]","[FILL]","[RECON]"].map(sec => {
                      const active = { init:"[INIT]", fill:"[FILL]", reconstruct:"[RECON]" }[curStep.phase] === sec;
                      return (
                        <span key={sec} style={{
                          padding: "2px 7px", borderRadius: 3, fontSize: 10, fontFamily: "JetBrains Mono,monospace", fontWeight: 700,
                          background: active ? `${T.accent}22` : "transparent",
                          color: active ? T.accent : T.textMid,
                          border: `1px solid ${active ? T.accent : T.border}`,
                        }}>// {sec}</span>
                      );
                    })}
                  </div>
                  {tab !== "code" && (
                    <button onClick={() => setTab("code")} style={{ marginTop: 7, width: "100%", padding: "4px", background: "transparent", border: `1px solid ${T.border}`, borderRadius: 4, color: T.textMid, fontSize: 10 }}>
                      View C++ source →
                    </button>
                  )}
                </div>

                {/* Legend */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 9, color: T.textMid, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em", marginBottom: 5 }}>Legend</div>
                  {[
                    [T.cyan,   "Active cell (current write)"],
                    [T.amber,  "Source cells (reads in recurrence)"],
                    [T.green,  "Match / LIS path cell"],
                    [T.purple, "Reconstruction backtrack"],
                  ].map(([c, l]) => (
                    <div key={l} style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 4, fontSize: 11 }}>
                      <div style={{ width: 12, height: 12, borderRadius: 3, background: `${c}22`, border: `1.5px solid ${c}`, flexShrink: 0 }} />
                      <span style={{ color: T.textMid }}>{l}</span>
                    </div>
                  ))}
                </div>

                {/* Final answer */}
                {curStep.phase === "reconstruct" && (
                  <div style={{ padding: 13, background: `${T.green}0e`, border: `1px solid ${T.green}30`, borderRadius: 8, textAlign: "center" }}>
                    <div style={{ fontSize: 22, marginBottom: 6 }}>🎯</div>
                    <div style={{ fontSize: 10, color: T.textMid, marginBottom: 4, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em" }}>C++ Output</div>
                    <div style={{ fontSize: 28, color: T.green, fontFamily: "JetBrains Mono,monospace", fontWeight: 700, marginBottom: 5 }}>{String(solution.answer)}</div>
                    {solution.reconstruction != null && Array.isArray(solution.reconstruction) && solution.reconstruction.length > 0 && (
                      <div style={{ fontSize: 11, color: T.cyan, fontFamily: "JetBrains Mono,monospace" }}>
                        [{solution.reconstruction.join(", ")}]
                      </div>
                    )}
                    {solution.reconstruction != null && !Array.isArray(solution.reconstruction) && solution.reconstruction !== "" && (
                      <div style={{ fontSize: 15, color: T.cyan, fontFamily: "JetBrains Mono,monospace" }}>
                        "{solution.reconstruction}"
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "36px 8px" }}>
                <div style={{ fontSize: 38, opacity: .1, marginBottom: 12 }}>📐</div>
                <div style={{ fontSize: 12, color: T.textMid, lineHeight: 1.7 }}>
                  Per-step recurrences, C++ section highlights, and the final answer appear here as you step through.
                </div>
              </div>
            )}
          </aside>

        </div>
      </div>
    </div>
  );
}