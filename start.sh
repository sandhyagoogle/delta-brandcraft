#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "Starting BrandCraft Studio BFF on http://127.0.0.1:8787 ..."
(cd "$ROOT_DIR/backend" && uv run uvicorn app.main:app --host 127.0.0.1 --port 8787) &
BACKEND_PID=$!

cleanup() {
  kill "$BACKEND_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "Starting BrandCraft Studio UI on http://127.0.0.1:5173 ..."
cd "$ROOT_DIR/frontend"
npm run dev
