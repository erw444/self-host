#!/usr/bin/env bash
# Convert rendered mp4 clips to boomerang GIFs (480 px wide, 12 fps).
# Usage: mp4_to_gif.sh [file.mp4 ...]   (default: all mp4s in ../output)
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT="${HERE}/../output"

shopt -s nullglob
FILES=("$@")
if [ ${#FILES[@]} -eq 0 ]; then
  FILES=("${OUT}"/*.mp4)
fi

for mp4 in "${FILES[@]}"; do
  base="$(basename "${mp4}" .mp4)"
  gif="${OUT}/${base}.gif"
  echo ">> ${mp4} -> ${gif}"
  ffmpeg -y -hide_banner -loglevel error -i "${mp4}" -filter_complex "\
[0:v]fps=12,scale=480:-2:flags=lanczos,split[s0][s1];\
[s1]reverse[s2];[s0][s2]concat=n=2:v=1[cc];\
[cc]palettegen=stats_mode=diff[p];\
[cc][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle" \
    -loop 0 "${gif}"
  ls -lh "${gif}"
done