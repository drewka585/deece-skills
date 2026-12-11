#!/usr/bin/env bash
# Encode a clip so it scrubs under the scroll wheel.
#
#   encode.sh in.mp4 out.mp4                 desktop: 1080p, keyframe every 8 frames, crf 20
#   encode.sh in.mp4 out-m.mp4 mobile        phone:   720p,  keyframe every 4 frames, crf 24
#   encode.sh in.mp4 out.mp4 desktop 23      fourth argument overrides crf (grainy footage: 22 to 23)
#   SCROLLCRAFT_CRF=23 encode.sh in.mp4 out.mp4
#
# Why: a browser seeking to an arbitrary time decodes forward from the last keyframe. Web
# encodes put keyframes seconds apart, so they play smoothly and scrub badly. Close keyframes
# make the file bigger and the scrub immediate. The audio track is dropped because a scrubbed
# clip is never heard, and an audio track only adds weight and autoplay restrictions.
#
# Set SCROLLCRAFT_FFMPEG to a specific binary if the one on PATH is a cut-down build.
set -euo pipefail

usage() { echo "usage: encode.sh <in> <out> [desktop|mobile] [crf]" >&2; exit 2; }
[ $# -ge 2 ] || usage
IN="$1"; OUT="$2"; MODE="${3:-desktop}"
[ -f "$IN" ] || { echo "no such input: $IN" >&2; exit 2; }

# A cut-down ffmpeg (bundled by some apps) lacks the scale filter and fails with a confusing
# parse error, so prefer a binary that actually lists it.
find_ffmpeg() {
  local c
  for c in "${SCROLLCRAFT_FFMPEG:-}" "$(command -v ffmpeg 2>/dev/null || true)" \
           /opt/homebrew/bin/ffmpeg /usr/local/bin/ffmpeg /usr/bin/ffmpeg; do
    [ -n "$c" ] && [ -x "$c" ] || continue
    if "$c" -hide_banner -filters 2>/dev/null | grep -q ' scale '; then echo "$c"; return 0; fi
  done
  echo "encode.sh: no ffmpeg with the scale filter found. Install a full build or set SCROLLCRAFT_FFMPEG." >&2
  return 1
}
FF="$(find_ffmpeg)"

case "$MODE" in
  mobile)  HEIGHT=720;  GOP=4; CRF_DEFAULT=24 ;;
  desktop) HEIGHT=1080; GOP=8; CRF_DEFAULT=20 ;;
  *) usage ;;
esac
CRF="${4:-${SCROLLCRAFT_CRF:-$CRF_DEFAULT}}"
[[ "$CRF" =~ ^[0-9]+$ ]] && [ "$CRF" -ge 10 ] && [ "$CRF" -le 40 ] || { echo "crf must be 10 to 40, got $CRF" >&2; exit 2; }

mkdir -p "$(dirname "$OUT")"
"$FF" -hide_banner -loglevel error -y -i "$IN" \
  -an \
  -vf "scale=-2:'min(${HEIGHT},ih)':flags=lanczos,format=yuv420p" \
  -c:v libx264 -preset slow -crf "$CRF" \
  -g "$GOP" -keyint_min "$GOP" -sc_threshold 0 -bf 0 \
  -movflags +faststart \
  "$OUT"

bytes=$(wc -c < "$OUT" | tr -d ' ')
echo "encoded $OUT ($MODE, keyframe every $GOP frames, crf $CRF, $((bytes / 1024)) KB)"
