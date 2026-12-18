set -eu
g++ -std=c++17 -O2 tests/game.cpp -o /tmp/slab-tests
/tmp/slab-tests
cargo test --manifest-path sim/Cargo.toml
