#!/usr/bin/env bash
# Download the Wan2.2-TI2V-5B model stack for the Tentomon I2V pipeline (~11 GB).
# Targets: ComfyUI/models/{diffusion_models,clip,VAE} under comfyui/ComfyUI.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMFY="${HERE}/../ComfyUI"
MODELS="${COMFY}/models"

mkdir -p "${MODELS}/diffusion_models" "${MODELS}/clip" "${MODELS}/VAE"

# Resolve the latest revision of a repo file and download it with curl.
fetch() {
  local repo="$1" file="$2" dest="$3"
  local url="https://huggingface.co/${repo}/resolve/main/${file}"
  echo ">> ${repo}/${file}"
  curl -L --fail --retry 3 --retry-delay 5 -o "${dest}" "${url}"
  ls -lh "${dest}"
}

# 1) Diffusion model: Wan2.2-TI2V-5B GGUF Q4_K_M (~3.4 GB)
fetch "QuantStack/Wan2.2-TI2V-5B-GGUF" "Wan2.2-TI2V-5B-Q4_K_M.gguf" \
  "${MODELS}/diffusion_models/Wan2.2-TI2V-5B-Q4_K_M.gguf"

# 2) Text encoder: UMT5-XXL Q8_0 (~6.0 GB)
fetch "city96/umt5-xxl-encoder-gguf" "umt5-xxl-encoder-Q8_0.gguf" \
  "${MODELS}/clip/umt5-xxl-encoder-Q8_0.gguf"

# 3) VAE: Wan2.2 VAE (~1.4 GB)
fetch "QuantStack/Wan2.2-TI2V-5B-GGUF" "VAE/Wan2.2_VAE.safetensors" \
  "${MODELS}/VAE/Wan2.2_VAE.safetensors"

echo "All models downloaded."