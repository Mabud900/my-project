# DP Tutor — Dynamic Programming Visualizer

> **A competitive-programming study tool where C++ does all computation.**  
> React handles UI and animation. Node.js bridges them. C++ binaries run the actual algorithms.

```
┌─────────────────────────────────────────────────────────────────┐
│                    REAL EXECUTION PIPELINE                       │
│                                                                  │
│   React UI  →  POST /solve  →  Node.js  →  g++ binary  →  JSON  │
│      ↑                                                    │      │
│      └────────────── step-by-step trace ──────────────────┘      │
└─────────────────────────────────────────────────────────────────┘
```

No AI is used for computation. Every answer, every DP table cell, every
reconstruction path comes from a compiled C++ executable.

---

## Table of Contents

1. [Project Structure](#1-project-structure)
2. [Architecture](#2-architecture)
3. [Algorithms Implemented](#3-algorithms-implemented)
4. [Quick Start](#4-quick-start)
5. [How Each Layer Works](#5-how-each-layer-works)
6. [C++ Solver Protocol](#6-c-solver-protocol)
7. [API Reference](#7-api-reference)
8. [Running Tests](#8-running-tests)
9. [Tech Stack Justification](#9-tech-stack-justification)
10. [Resume Summary](#10-resume-summary)

---

## 1. Project Structure

```
dp-tutor/
│
├── cpp/                        ← C++ source (ALL algorithm logic lives here)
│   ├── lcs.cpp                 ← Longest Common Subsequence  (O(mn))
│   ├── coinchange.cpp          ← Minimum Coin Change         (O(amount × |coins|))
│   ├── lis.cpp                 ← Longest Increasing Subseq.  (O(n²))
│   └── wordbreak.cpp           ← Word Break                  (O(n²))
│
├── bin/                        ← Compiled executables (git-ignored)
│   ├── lcs
│   ├── coinchange
│   ├── lis
│   └── wordbreak
│
├── client/                     ← React frontend (Vite / CRA)
│   ├── src/
│   │   ├── App.jsx             ← Root — problem selector, layout
│   │   ├── DPTutor.jsx         ← Main component (dp-tutor-v3.jsx)
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
│
├── server.js                   ← Node.js / Express bridge
├── package.json                ← Backend dependencies
├── Makefile                    ← Build targets for C++ solvers
├── setup.sh                    ← Linux / macOS one-time setup
├── setup.bat                   ← Windows one-time setup
├── .gitignore
└── README.md
```

---

## 2. Architecture

### Why this separation?

| Layer    | Responsibility                                                  | Why here?                                                     |
|----------|-----------------------------------------------------------------|---------------------------------------------------------------|
| C++      | DP table computation, recurrence logic, reconstruction          | Speed, correctness, competitive-programming authenticity      |
| Node.js  | Compile binaries at startup, route requests, spawn child procs  | Cross-platform process management, REST API for React         |
| React    | Input forms, DP table rendering, step animation, UI state       | Declarative UI, smooth animation, fast iteration on visuals   |

### Data flow

```
1. User enters input in React form
2. React sends:   POST http://localhost:5000/solve
                  Body: { "problem": "lcs", "inputs": { "s1": "ABCBDAB", "s2": "BDCAB" } }

3. Node.js:       Converts inputs → stdin string
                  Spawns:  bin/lcs  (compiled C++ binary)
                  Writes stdin, reads stdout

4. C++ binary:    Reads from stdin
                  Runs bottom-up DP (no recursion, no memoization wrapper)
                  Writes full JSON trace to stdout (one object, no streaming)

5. Node.js:       Parses JSON, sends response to React

6. React:         Stores steps[], renders dp_state at stepIdx
                  Highlights current_cell, used_cells, path_cells
                  Plays back at adjustable speed
```

---

## 3. Algorithms Implemented

### LCS — Longest Common Subsequence

- **Input:**  Two strings `s1`, `s2`
- **Table:**  `dp[i][j]` = LCS length of `s1[0..i-1]` and `s2[0..j-1]`
- **Recurrence:**
  ```
  if s1[i-1] == s2[j-1]:   dp[i][j] = dp[i-1][j-1] + 1
  else:                     dp[i][j] = max(dp[i-1][j], dp[i][j-1])
  ```
- **Reconstruction:** Backtrack from `dp[m][n]`, follow diagonal on matches
- **Complexity:** Time `O(m × n)` · Space `O(m × n)`

---

### Coin Change — Minimum Coins

- **Input:**  Coin denominations `[]int`, target `amount`
- **Table:**  `dp[i]` = minimum coins to make exactly amount `i`
- **Recurrence:**
  ```
  dp[0] = 0
  dp[i] = min(dp[i - c] + 1)  for each coin c where i >= c and dp[i-c] != INF
  ```
- **Reconstruction:** `from[]` parent array tracks which coin was used at each amount
- **Complexity:** Time `O(amount × |coins|)` · Space `O(amount)`

---

### LIS — Longest Increasing Subsequence  *(O(n²) DP)*

- **Input:**  Integer array `arr[]`
- **Table:**  `dp[i]` = length of LIS ending at index `i`
- **Recurrence:**
  ```
  dp[i] = 1   (base)
  dp[i] = max(dp[j] + 1)  for all j < i where arr[j] < arr[i]
  ```
- **Reconstruction:** `parent[]` array, follow back from `argmax(dp[])`
- **Complexity:** Time `O(n²)` · Space `O(n)`

---

### Word Break

- **Input:**  String `s`, dictionary `words[]`
- **Table:**  `dp[i]` = `true` if `s[0..i-1]` can be segmented into dict words
- **Recurrence:**
  ```
  dp[0] = true
  dp[i] = true  if ∃ j < i : dp[j] == true AND s[j..i-1] ∈ dict
  ```
- **Reconstruction:** `from[]` stores the split point that made each `dp[i]` true
- **Complexity:** Time `O(n²)` · Space `O(n)`

---

## 4. Quick Start

### Prerequisites

| Tool    | Version  | Purpose                        |
|---------|----------|--------------------------------|
| `g++`   | ≥ 9      | Compile C++ solvers            |
| `node`  | ≥ 18     | Run Express backend            |
| `npm`   | ≥ 9      | Install Node dependencies      |

**Install g++ (if missing):**
```bash
# Ubuntu / Debian
sudo apt install build-essential

# macOS (installs clang++ as g++)
xcode-select --install

# Windows — download MinGW-w64 from https://winlibs.com
```

---

### Linux / macOS

```bash
# 1. Clone
git clone https://github.com/yourname/dp-tutor.git
cd dp-tutor

# 2. One-time setup: installs npm deps + compiles all C++
chmod +x setup.sh && ./setup.sh

# 3. Start backend (terminal 1)
node server.js

# 4. Start React (terminal 2)
cd client && npm install && npm run dev

# 5. Open http://localhost:5173
```

---

### Windows

```bat
REM 1. Clone and enter directory
git clone https://github.com/yourname/dp-tutor.git
cd dp-tutor

REM 2. One-time setup
setup.bat

REM 3. Backend (terminal 1)
node server.js

REM 4. Frontend (terminal 2)
cd client && npm install && npm run dev
```

---

### Manual compile (if setup scripts fail)

```bash
mkdir -p bin

g++ -O2 -std=c++17 -o bin/lcs        cpp/lcs.cpp
g++ -O2 -std=c++17 -o bin/coinchange  cpp/coinchange.cpp
g++ -O2 -std=c++17 -o bin/lis         cpp/lis.cpp
g++ -O2 -std=c++17 -o bin/wordbreak   cpp/wordbreak.cpp
```

---

## 5. How Each Layer Works

### C++ Solvers

Each solver in `cpp/` follows this structure:

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    // 1. Read input from stdin
    cin >> ...;

    // [INIT]
    // Initialize dp array/table with base cases

    // [FILL]
    // Bottom-up DP loops — compute all subproblems

    // [RECON]
    // Backtrack using parent/from arrays

    // Output: single JSON object to stdout
    cout << "{ ... }";
    return 0;
}
```

Each solver outputs a single JSON document with this shape:

```json
{
  "problem_type": "lcs",
  "table_type": "2d",
  "answer": 4,
  "reconstruction": "BCAB",
  "complexity": { "time": "O(m × n)", "space": "O(m × n)" },
  "steps": [ ... ]
}
```

The three comment markers `// [INIT]`, `// [FILL]`, `// [RECON]` are parsed by
React to **highlight the active section** in the C++ source view as you step
through.

---

### Node.js Server (`server.js`)

- **Startup:** Compiles all `cpp/*.cpp` into `bin/` using `exec("g++ ...")`
- **`POST /solve`:** Validates request → builds stdin string → `spawn(binary)` → returns JSON
- **`GET /source/:problem`:** Serves raw `.cpp` file for the source-code viewer
- **`GET /health`:** Returns which binaries compiled successfully

Spawning strategy:

```js
const proc = spawn(binPath, [], { timeout: 15000 });
proc.stdin.write(stdinStr);
proc.stdin.end();
proc.stdout.on("data", chunk => { stdout += chunk; });
proc.on("close", code => res.json(JSON.parse(stdout)));
```

---

### React Frontend (`DPTutor.jsx`)

State managed locally with `useState`:

| State        | Type      | Purpose                                    |
|--------------|-----------|--------------------------------------------|
| `solution`   | object    | Full JSON from C++ binary                  |
| `stepIdx`    | number    | Which step is currently displayed          |
| `playing`    | bool      | Whether autoplay is active                 |
| `speed`      | number    | Milliseconds between autoplay steps        |
| `tab`        | string    | `"viz"` or `"code"` (active center panel)  |
| `cppSource`  | string    | Raw `.cpp` source for the syntax viewer    |

The visualization reads `solution.steps[stepIdx].dp_state` on every render —
no recomputation happens in JavaScript.

---

## 6. C++ Solver Protocol

### stdin format

| Problem     | stdin                                    |
|-------------|------------------------------------------|
| `lcs`       | `s1\ns2\n`                               |
| `coinchange` | `n\nc1 c2 ... cn\namount\n`              |
| `lis`       | `n\na1 a2 ... an\n`                       |
| `wordbreak` | `str\nn\nw1\nw2\n...\nwn\n`              |

### Step object schema

```json
{
  "phase":        "init | fill | reconstruct",
  "subproblem":   "human-readable description of what is being solved",
  "formula":      "dp[i][j] = dp[i-1][j-1] + 1 = 0 + 1 = 1",
  "explanation":  "multi-line why this value is correct",
  "current_cell": { "r": 2, "c": 3 },
  "used_cells":   [{ "r": 1, "c": 2 }, { "r": 2, "c": 2 }],
  "path_cells":   [],
  "dp_state":     [[0,0,0],[0,1,0],[0,1,1]],
  "value":        1
}
```

- `current_cell` → rendered with **cyan pulse animation**
- `used_cells`   → rendered with **amber highlight** (cells read in recurrence)
- `path_cells`   → rendered with **green / purple highlight** (reconstruction)

---

## 7. API Reference

### `POST /solve`

```
Body:     { "problem": "lcs" | "coinchange" | "lis" | "wordbreak",
            "inputs":  { ...problem-specific fields... } }

Returns:  Full solver JSON (see Section 6)

Errors:   400  Unknown problem / invalid inputs
          503  Binary not compiled yet
          500  C++ runtime error
```

### `GET /source/:problem`

```
Returns:  Raw C++ source as text/plain
```

### `GET /health`

```json
{
  "status":   "ok",
  "compiled": ["lcs", "coinchange", "lis", "wordbreak"],
  "missing":  []
}
```

---

## 8. Running Tests

The C++ solvers can be tested directly from the command line:

```bash
# LCS — expected answer: 4, LCS: "BCAB"
printf "ABCBDAB\nBDCAB\n" | bin/lcs | python3 -m json.tool | grep '"answer"'

# Coin Change — expected: 2 coins (5 + 6)
printf "4\n1 5 6 9\n11\n" | bin/coinchange | python3 -m json.tool | grep '"answer"'

# Coin Change impossible — expected: -1
printf "1\n2\n3\n" | bin/coinchange | python3 -m json.tool | grep '"answer"'

# LIS — expected: 4, path [2,5,7,101]
printf "8\n10 9 2 5 3 7 101 18\n" | bin/lis | python3 -m json.tool | grep '"answer"'

# Word Break — expected: true
printf "leetcode\n2\nleet\ncode\n" | bin/wordbreak | python3 -m json.tool | grep '"answer"'

# Word Break impossible — expected: false
printf "catsandog\n4\ncats\ndog\nand\ncat\n" | bin/wordbreak | python3 -m json.tool | grep '"answer"'
```

Run all at once with Make:

```bash
make test
```

---

## 9. Tech Stack Justification

### Why C++ for the algorithms?

- C++ is the standard language for competitive programming (Codeforces, ICPC, LeetCode contests)
- `#include <bits/stdc++.h>` gives access to the full STL in one line
- Bottom-up DP in C++ runs in microseconds even for large inputs
- Parent arrays (`from[]`, `parent[]`) for reconstruction are idiomatic C++
- This project demonstrates you can write clean, readable competitive code — not just pass tests

### Why not compute the steps in JavaScript?

Because then the project is a JavaScript DP project with a C++ label.
The claim "C++ backend computes all DP logic" is only true when a real binary runs.

### Why Node.js for the bridge (not Python/Go/Rust)?

- Same ecosystem as React — one `npm install` sets up both
- `child_process.spawn` is battle-tested for this exact pattern
- No additional runtime to install; students already have Node.js

### Why React for the frontend?

- `useState` + `useEffect` cleanly model step playback as derived state from `stepIdx`
- No framework overhead needed — just hooks
- CSS transitions on DP cells are smooth and declarative

---

## 10. Resume Summary

```
Dynamic Programming Visualizer — C++ / Node.js / React
──────────────────────────────────────────────────────
• Built 4 competitive-programming DP solvers in C++ (LCS, Coin Change,
  LIS, Word Break) using bottom-up tabulation and parent-array reconstruction.

• Each C++ solver outputs a full step-by-step JSON trace (dp_state snapshots,
  current cell, used cells, and reconstruction path) for every subproblem.

• Designed a Node.js/Express server that compiles C++ source at startup
  (g++ -O2) and spawns binaries per request via child_process.spawn —
  React never performs any algorithmic computation.

• React frontend renders the DP table with animated cell highlighting
  (active cell, source cells, reconstruction path), a synchronized C++
  source viewer, and playback controls with adjustable step speed.

Tech: C++17 · STL · Node.js · Express · React · Vite
```

---

## .gitignore

```gitignore
# Compiled binaries
bin/

# Node
node_modules/
client/node_modules/

# Build output
client/dist/

# OS
.DS_Store
Thumbs.db
```

---

## Makefile

```makefile
CXX      = g++
CXXFLAGS = -O2 -std=c++17
SRCDIR   = cpp
BINDIR   = bin

PROBLEMS = lcs coinchange lis wordbreak

.PHONY: all clean test

all: $(addprefix $(BINDIR)/, $(PROBLEMS))

$(BINDIR)/%: $(SRCDIR)/%.cpp | $(BINDIR)
	$(CXX) $(CXXFLAGS) -o $@ $<
	@echo "  compiled $@"

$(BINDIR):
	mkdir -p $(BINDIR)

clean:
	rm -rf $(BINDIR)

test: all
	@echo "\n--- LCS (expect 4, BCAB) ---"
	@printf "ABCBDAB\nBDCAB\n" | $(BINDIR)/lcs | python3 -c \
	  "import sys,json; d=json.load(sys.stdin); print('answer='+str(d['answer'])+' recon='+str(d['reconstruction']))"

	@echo "\n--- Coin Change (expect 2, [5,6]) ---"
	@printf "4\n1 5 6 9\n11\n" | $(BINDIR)/coinchange | python3 -c \
	  "import sys,json; d=json.load(sys.stdin); print('answer='+str(d['answer'])+' coins='+str(d['reconstruction']))"

	@echo "\n--- Coin Change impossible (expect -1) ---"
	@printf "1\n2\n3\n" | $(BINDIR)/coinchange | python3 -c \
	  "import sys,json; d=json.load(sys.stdin); print('answer='+str(d['answer']))"

	@echo "\n--- LIS (expect 4, [2,5,7,101]) ---"
	@printf "8\n10 9 2 5 3 7 101 18\n" | $(BINDIR)/lis | python3 -c \
	  "import sys,json; d=json.load(sys.stdin); print('answer='+str(d['answer'])+' lis='+str(d['reconstruction']))"

	@echo "\n--- Word Break (expect true) ---"
	@printf "leetcode\n2\nleet\ncode\n" | $(BINDIR)/wordbreak | python3 -c \
	  "import sys,json; d=json.load(sys.stdin); print('answer='+str(d['answer'])+' segs='+str(d['reconstruction']))"

	@echo "\n--- Word Break impossible (expect false) ---"
	@printf "catsandog\n4\ncats\ndog\nand\ncat\n" | $(BINDIR)/wordbreak | python3 -c \
	  "import sys,json; d=json.load(sys.stdin); print('answer='+str(d['answer']))"

	@echo "\nAll tests done."
```