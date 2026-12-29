#!/usr/bin/env bash
# Launch ComfyUI for the Tentomon pipeline (low-VRAM mode for the 8 GB card).
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMFY="${HERE}/../ComfyUI"
VENV="${HERE}/../.venv"
LOG="${HERE}/../tmp/comfyui.log"

mkdir -p "${HERE}/../tmp"

# Kill any previous instance on the port.
pkill -f "ComfyUI.*--port 8188" 2>/dev/null || true
sleep 1

source "${VENV}/bin/activate"
cd "${COMFY}"
nohup python main.py --lowvram --listen 127.0.0.1 --port 8188 \
  > "${LOG}" 2>&1 &
echo $! > "${HERE}/../tmp/comfyui.pid"
echo "ComfyUI starting (pid $(cat "${HERE}/../tmp/comfyui.pid")), log: ${LOG}"