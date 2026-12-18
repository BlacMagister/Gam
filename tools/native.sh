set -eu
emcc logic/game.cpp -O3 --no-entry -sSTANDALONE_WASM -sFILESYSTEM=0 -o public/rules.wasm
RUSTFLAGS="-C target-feature=+simd128" wasm-pack build sim --release --target web --out-dir ../src/pkg
