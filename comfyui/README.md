# Tentomon I2V pipeline

Generates animated GIFs of Tentomon (Digimon) from a single reference image using
ComfyUI + Wan2.2-TI2V-5B (GGUF Q4_K_M) on an RTX 2070 SUPER 8 GB.

## Stack

- **Diffusion model:** `QuantStack/Wan2.2-TI2V-5B-GGUF` → `Wan2.2-TI2V-5B-Q4_K_M.gguf` (~3.4 GB)
- **Text encoder:** `city96/umt5-xxl-encoder-gguf` → `umt5-xxl-encoder-Q8_0.gguf` (~6.0 GB)
- **VAE:** `QuantStack/Wan2.2-TI2V-5B-GGUF` → `VAE/Wan2.2_VAE.safetensors` (~1.4 GB)
- **Custom nodes:** [ComfyUI-GGUF](https://github.com/city96/ComfyUI-GGUF)
- **Runtime:** uv-managed CPython 3.12 venv, torch 2.x+cu126 (ships sm_75 kernels),
  ComfyUI launched with `--lowvram`.

Wan 2.2 is Apache 2.0 — fully open weights, fine for self-hosting.

## Layout

```
comfyui/
  .venv/                  # uv venv (python 3.12, torch cu126)
  ComfyUI/                # upstream clone + custom_nodes/ComfyUI-GGUF
  prompts/tentomon_i2v_pilot.txt   # I2V prompts (blank-line separated blocks)
  workflows/tentomon_i2v.json       # API-format workflow (placeholders)
  scripts/
    download_models.sh     # fetch the 3 model files (~11 GB)
    run_comfyui.sh         # start the server on 127.0.0.1:8188 (--lowvram)
    queue_workflow.py      # POST one workflow, wait, fetch the mp4
    batch_i2v.sh           # render prompts [FIRST..LAST] sequentially
    mp4_to_gif.sh          # boomerang GIFs: 480 px, 12 fps
  output/                  # rendered clips + GIFs
  tmp/                     # logs, pid
```

## Usage

```bash
# 1. one-time: models
scripts/download_models.sh

# 2. server (leave running; ~7.7 GB VRAM peak during generation)
scripts/run_comfyui.sh

# 3. render clips — keep batches to ~2 per foreground call.
#    ollama reloads the assistant model (~6.5 GB) on every inference;
#    overlapping that with a ComfyUI job OOM-kills it in ~2 s.
scripts/batch_i2v.sh 0 1
scripts/batch_i2v.sh 2 3

# 4. GIFs (boomerang, 480 px, 12 fps)
scripts/mp4_to_gif.sh
```

## Workflow settings (from the official Wan 2.2 5B TI2V template)

- 704×704, 81 frames (4n+1, ≈3.4 s @ 24 fps), batch 1
- KSampler: 20 steps, cfg 5, `uni_pc` / `simple`, denoise 1.0
- `ModelSamplingSD3` shift 8; `Wan22ImageToVideoLatent` for the I2V start image
- Input: `ComfyUI/input/tentomon_input.png` — frame 0 of `Tentomon.gif`,
  upscaled 200→704 lanczos, transparency flattened onto white.

Per-clip render ≈ 4.5–5.5 min, peak VRAM ≈ 7.7 GB.
