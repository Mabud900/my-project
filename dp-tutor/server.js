// ═══════════════════════════════════════════════════════════════════
//  DP Tutor Backend  —  Node.js / Express
//  Compiles C++ at startup, runs binaries per request
//  Pipeline: React → POST /solve → spawn binary → JSON → React
// ═══════════════════════════════════════════════════════════════════
const express  = require("express");
const cors     = require("cors");
const { exec, spawn } = require("child_process");
const path     = require("path");
const fs       = require("fs");

const app = express();
app.use(cors());
app.use(express.json());

// ── Paths ────────────────────────────────────────────────────────
const CPP_DIR = path.join(__dirname, "cpp");
const BIN_DIR = path.join(__dirname, "bin");

if (!fs.existsSync(BIN_DIR)) fs.mkdirSync(BIN_DIR, { recursive: true });

const IS_WIN = process.platform === "win32";
const BIN_EXT = IS_WIN ? ".exe" : "";

const PROBLEMS = ["lcs", "coinchange", "lis", "wordbreak"];

// ── Compile all C++ files at startup ─────────────────────────────
const binaries = {};

function compile(problem) {
  return new Promise((resolve, reject) => {
    const src = path.join(CPP_DIR, `${problem}.cpp`);
    const bin = path.join(BIN_DIR, `${problem}${BIN_EXT}`);

    if (!fs.existsSync(src)) {
      return reject(new Error(`Source not found: ${src}`));
    }

    const cmd = `g++ -O2 -std=c++17 -o "${bin}" "${src}"`;
    exec(cmd, (err, _stdout, stderr) => {
      if (err) {
        reject(new Error(`[${problem}] Compile error:\n${stderr}`));
      } else {
        fs.chmodSync(bin, 0o755);
        binaries[problem] = bin;
        resolve(bin);
      }
    });
  });
}

// Compile all on startup — don't block the event loop
(async () => {
  console.log("\n🔧  Compiling C++ solvers...\n");
  for (const p of PROBLEMS) {
    try {
      await compile(p);
      console.log(`  ✅  ${p}.cpp  →  bin/${p}${BIN_EXT}`);
    } catch (e) {
      console.error(`  ❌  ${e.message}`);
    }
  }
  console.log("\n🚀  Build complete. Server ready.\n");
})();

// ── Build stdin string per problem ───────────────────────────────
function buildStdin(problem, inputs) {
  switch (problem) {
    case "lcs": {
      const s1 = (inputs.s1 || "").trim().toUpperCase();
      const s2 = (inputs.s2 || "").trim().toUpperCase();
      return `${s1}\n${s2}\n`;
    }
    case "coinchange": {
      const coins = (inputs.coins || "")
        .split(",").map(x => x.trim()).filter(Boolean);
      const amount = parseInt(inputs.amount) || 0;
      return `${coins.length}\n${coins.join(" ")}\n${amount}\n`;
    }
    case "lis": {
      const arr = (inputs.arr || "")
        .split(",").map(x => x.trim()).filter(Boolean);
      return `${arr.length}\n${arr.join(" ")}\n`;
    }
    case "wordbreak": {
      const str   = (inputs.str  || "").trim().toLowerCase();
      const words = (inputs.dict || "")
        .split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
      return `${str}\n${words.length}\n${words.join("\n")}\n`;
    }
    default:
      throw new Error(`Unknown problem: ${problem}`);
  }
}

// ── POST /solve ───────────────────────────────────────────────────
app.post("/solve", (req, res) => {
  const { problem, inputs } = req.body;

  if (!PROBLEMS.includes(problem)) {
    return res.status(400).json({ error: `Unknown problem: ${problem}` });
  }

  const bin = binaries[problem];
  if (!bin || !fs.existsSync(bin)) {
    return res.status(503).json({
      error: `Binary for '${problem}' not ready. Check that g++ is installed and restart the server.`,
    });
  }

  let stdin;
  try {
    stdin = buildStdin(problem, inputs);
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }

  let stdout = "";
  let stderr = "";

  const proc = spawn(bin, [], { timeout: 15000 });

  proc.stdout.on("data", (d) => { stdout += d.toString(); });
  proc.stderr.on("data", (d) => { stderr += d.toString(); });

  proc.stdin.write(stdin);
  proc.stdin.end();

  proc.on("close", (code) => {
    if (code !== 0) {
      return res.status(500).json({
        error: `C++ binary exited with code ${code}`,
        stderr: stderr.slice(0, 500),
        stdin_used: stdin,
      });
    }
    try {
      const data = JSON.parse(stdout);
      res.json(data);
    } catch (e) {
      res.status(500).json({
        error: "C++ output is not valid JSON",
        raw: stdout.slice(0, 800),
      });
    }
  });

  proc.on("error", (e) => {
    res.status(500).json({ error: `Failed to spawn binary: ${e.message}` });
  });
});

// ── GET /source/:problem — serve C++ source ───────────────────────
app.get("/source/:problem", (req, res) => {
  const { problem } = req.params;
  if (!PROBLEMS.includes(problem)) {
    return res.status(404).json({ error: "Not found" });
  }
  const src = path.join(CPP_DIR, `${problem}.cpp`);
  if (!fs.existsSync(src)) {
    return res.status(404).json({ error: "Source file not found" });
  }
  res.type("text/plain").sendFile(src);
});

// ── GET /health ────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  const compiled = PROBLEMS.filter(p => binaries[p] && fs.existsSync(binaries[p]));
  res.json({
    status: compiled.length === PROBLEMS.length ? "ok" : "partial",
    compiled,
    missing: PROBLEMS.filter(p => !compiled.includes(p)),
  });
});

// ── Start ──────────────────────────────────────────────────────────
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`\n  DP Tutor Backend  →  http://localhost:${PORT}`);
  console.log(`  POST /solve       →  runs C++ binary, returns JSON`);
  console.log(`  GET  /source/:p   →  serves C++ source code`);
  console.log(`  GET  /health      →  compilation status\n`);
});