#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
OUT="${1:-"$ROOT/build/slower-glitched-crown-5s.zip"}"

mkdir -p "$(dirname -- "$OUT")"
rm -f "$OUT"

(
  cd "$ROOT"
  zip -q -j "$OUT" metadata.xml main.lua cycle_timer.lua
)

printf 'Created: %s\n' "$OUT"
