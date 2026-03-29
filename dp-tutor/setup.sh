#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════
#  DP Tutor — One-time setup
#  Run once, then: node server.js
# ═══════════════════════════════════════════════════════
set -e

echo ""
echo "  DP Tutor — Backend Setup"
echo "══════════════════════════════════"

# 1. Check g++
if ! command -v g++ &> /dev/null; then
  echo "  ❌  g++ not found."
  echo "      Ubuntu/Debian: sudo apt install build-essential"
  echo "      macOS:         xcode-select --install"
  exit 1
fi
echo "  ✅  g++ found: $(g++ --version | head -1)"

# 2. Check Node.js
if ! command -v node &> /dev/null; then
  echo "  ❌  Node.js not found. Install from https://nodejs.org"
  exit 1
fi
echo "  ✅  node found: $(node --version)"

# 3. Install npm deps
echo ""
echo "  📦  Installing npm dependencies..."
npm install

# 4. Pre-compile all C++ solvers
echo ""
echo "  🔧  Pre-compiling C++ solvers..."
mkdir -p bin

PROBLEMS=("lcs" "coinchange" "lis" "wordbreak")
for p in "${PROBLEMS[@]}"; do
  g++ -O2 -std=c++17 -o "bin/$p" "cpp/$p.cpp" && echo "  ✅  $p" || echo "  ❌  $p failed"
done

echo ""
echo "  🚀  Setup complete!"
echo ""
echo "  Start backend:   node server.js"
echo "  Then open your React app pointing to http://localhost:5000"
echo ""