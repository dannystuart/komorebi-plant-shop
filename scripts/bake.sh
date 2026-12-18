#!/bin/sh
set -eu
: "${BAKE_DIR:=.checks/bake}"
export BAKE_DIR
mkdir -p "$BAKE_DIR"
./node_modules/.bin/tsx scripts/export.ts
if [ ! -x "$BAKE_DIR/transport" ] || [ scripts/transport.cpp -nt "$BAKE_DIR/transport" ]; then
  c++ -std=c++17 -O3 -ffast-math -pthread scripts/transport.cpp -o "$BAKE_DIR/transport"
fi
"$BAKE_DIR/transport" "$BAKE_DIR/model.bin" "$BAKE_DIR/light.bin" "${1:-96}" "${2:-5}" "${3:-4}"
"$BAKE_DIR/transport" "$BAKE_DIR/model-open.bin" "$BAKE_DIR/light-open.bin" "${1:-96}" "${2:-5}" "${3:-4}"
./node_modules/.bin/tsx scripts/cache.ts
