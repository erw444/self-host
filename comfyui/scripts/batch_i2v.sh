#!/usr/bin/env bash
# Render a subset of the pilot prompts sequentially (foreground).
# Usage: batch_i2v.sh [FIRST_INDEX] [LAST_INDEX]   (0-based, inclusive; default: all)
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROMPTS="${HERE}/../prompts/tentomon_i2v_pilot.txt"
WORKFLOW="${HERE}/../workflows/tentomon_i2v.json"
OUT="${HERE}/../output"
LOG="${HERE}/../tmp/vram.log"

mkdir -p "${OUT}" "${HERE}/../tmp"

FIRST="${1:-0}"
LAST="${2:-999}"

# Free VRAM held by ollama (keep-alive would otherwise starve ComfyUI on the 8 GB card).
# It reloads on demand for the next assistant turn.
if command -v ollama >/dev/null 2>&1; then
  for m in $(ollama ps 2>/dev/null | awk 'NR>1 {print $1}'); do
    ollama stop "$m" >/dev/null 2>&1 || true
    echo "stopped ollama model: $m"
  done
  sleep 2
fi

# Track peak VRAM while jobs run.
( nvidia-smi --query-gpu=memory.used --format=csv,noheader,nounits -l 5 \
    > "${LOG}" 2>/dev/null ) &
SMI_PID=$!
trap 'kill ${SMI_PID} 2>/dev/null || true' EXIT

for ((i=FIRST; i<=LAST; i++)); do
  TAG="$(printf 'clip_%02d' "$i")"
  echo "=== prompt ${i} -> ${TAG}.mp4"
  "${HERE}/../.venv/bin/python" "${HERE}/queue_workflow.py" \
    --workflow "${WORKFLOW}" --prompt-file "${PROMPTS}" --index "$i" \
    --out-dir "${OUT}" --tag "${TAG}"
done

echo "Peak VRAM this run: $(sort -n "${LOG}" | tail -1) MiB"