#!/usr/bin/env python3
"""Queue one workflow against a running ComfyUI server and wait for its output.

Placeholders substituted in the workflow JSON text before posting:
  {{PROMPT}}  -> positive prompt text
  {{SEED}}    -> integer seed
  {{OUT_NAME}}-> output basename (no extension)

Usage:
  queue_workflow.py --workflow W.json --prompt-file P.txt --index N --out-dir D --tag TAG
  queue_workflow.py --workflow W.json --prompt "text" --out-dir D --tag TAG
"""
import argparse
import json
import random
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

SERVER = "http://127.0.0.1:8188"


def http_json(url, payload=None, timeout=30):
    data = None if payload is None else json.dumps(payload).encode()
    req = urllib.request.Request(url, data=data,
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode())


def wait_for_completion(prompt_id, timeout_s):
    t0 = time.time()
    while time.time() - t0 < timeout_s:
        try:
            hist = http_json(f"{SERVER}/history/{prompt_id}", timeout=10)
        except (urllib.error.URLError, TimeoutError, OSError):
            time.sleep(2)
            continue
        entry = hist.get(prompt_id)
        if entry:
            status = entry.get("status", {})
            if status.get("completed") or status.get("status_str") == "success":
                return entry, time.time() - t0
            if status.get("status_str") == "error" or status.get("completed") is False:
                raise RuntimeError(f"prompt failed: {json.dumps(status)[:500]}")
        time.sleep(2)
    raise TimeoutError(f"prompt {prompt_id} did not finish within {timeout_s}s")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--workflow", required=True)
    ap.add_argument("--prompt-file")
    ap.add_argument("--index", type=int, default=0)
    ap.add_argument("--prompt")
    ap.add_argument("--out-dir", required=True)
    ap.add_argument("--tag", required=True)
    ap.add_argument("--seed", type=int, default=-1)
    ap.add_argument("--timeout", type=int, default=1200)
    args = ap.parse_args()

    wf_text = Path(args.workflow).read_text()

    if args.prompt is not None:
        positive = args.prompt
    else:
        blocks = [b.strip() for b in Path(args.prompt_file).read_text().split("\n\n")]
        blocks = [b for b in blocks if b and not b.startswith("#")]
        if not (0 <= args.index < len(blocks)):
            sys.exit(f"prompt index {args.index} out of range (0..{len(blocks)-1})")
        positive = blocks[args.index]

    seed = args.seed if args.seed >= 0 else random.randrange(1, 2**31)
    wf_text = (wf_text
               .replace("{{PROMPT}}", positive)
               .replace("{{SEED}}", str(seed))
               .replace("{{OUT_NAME}}", args.tag))

    workflow = json.loads(wf_text)
    print(f"[{args.tag}] seed={seed} prompt={positive[:80]}...")

    t0 = time.time()
    resp = http_json(f"{SERVER}/prompt", {"prompt": workflow,
                                           "client_id": "tentomon-pipeline"})
    prompt_id = resp.get("prompt_id")
    if not prompt_id:
        sys.exit(f"server rejected prompt: {resp}")
    print(f"[{args.tag}] queued as {prompt_id}")

    entry, elapsed = wait_for_completion(prompt_id, args.timeout)
    outputs = entry.get("outputs", {})
    saved = []
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    for node_outputs in outputs.values():
        # Newer ComfyUI stores SaveVideo results under "images" (kind: video);
        # older ones used "videos". Check both.
        media = (node_outputs.get("videos") or []
                 + [m for m in (node_outputs.get("images") or [])
                    if (m.get("metadata") or {}).get("kind") == "video"])
        for videos in media:
            url = (f"{SERVER}/view?filename={videos['filename']}"
                   f"&subfolder={videos.get('subfolder', '')}"
                   f"&type={videos.get('type', 'output')}")
            dest = out_dir / f"{args.tag}.mp4"
            with urllib.request.urlopen(url, timeout=300) as r, open(dest, "wb") as f:
                f.write(r.read())
            saved.append(dest)
    if not saved:
        sys.exit(f"[{args.tag}] no video outputs in history: {json.dumps(outputs)[:300]}")
    print(f"[{args.tag}] done in {elapsed:.0f}s -> {[str(p) for p in saved]}")


if __name__ == "__main__":
    main()