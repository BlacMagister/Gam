# Slaughterhouse

[Play on GitHub Pages](https://blacmagister.github.io/Gam/) · [Build status](https://github.com/BlacMagister/Gam/actions)

An original adult horror puzzle for a modern WebGL 2 + WebAssembly SIMD browser. Fictional monster gore, disturbing sounds and optional flashes. The first-launch dialog offers settings before entry. Photosensitive mode defaults on. It suppresses screen flashes, camera kicks, jump scares and cinematic rotation.

## Play

Drag any tray shape onto empty squares. Shapes cannot rotate. On touchscreens, aim about one square above your finger. Complete rows and columns disappear together. Use all three pieces for a new tray. A new deal guarantees at least one legal opening placement when any space exists. It does not guarantee a solution for all three shapes.

Each placed cell scores 1. Clearing L lines scores another 50 × L² × consecutive clearing moves. Double clears or consecutive clears grant a charge, up to nine. Choose a tool and tap its target. The grinder takes a column, chainsaw a row, rain a 3×3 patch, acid a radius of two cells, bone saw a descending diagonal, hook an original piece. Defibrillator undoes the last placement. Blood Moon clears everything and can save a lost round if you have a charge. Unlock flags, best score, age acknowledgement and settings stay in local storage.

## Build from source

Tested locally with Node 24, g++, Emscripten 4.0.12 (activate the SDK and source emsdk_env.sh), Rust 1.88 with wasm32-unknown-unknown, wasm-pack 0.13.1, Blender 4.3 with NumPy (install python3-numpy for Ubuntu packages) and KTX-Software 4.4.0. Put blender, emcc, toktx, cargo and wasm-pack on PATH. Use a Linux shell at the repository root.

```sh
npm ci
rustup target add wasm32-unknown-unknown
npm test
npm run native
npm run art
npm run build
npx playwright install --with-deps chromium
npm run e2e
npm run dev
```

Set CHROME to an existing Chromium executable to skip the browser download. The test uses the Vite dev server on port 5173. Serve dist/ over HTTP for production. Native and asset steps regenerate ignored files. Rerun the corresponding step after native or Blender edits.

## Architecture

```mermaid
flowchart LR
  P[Pointer input] --> T[TypeScript fixed step]
  T <--> C[C++ bitboard WASM]
  T <--> R[Rust WASM SIMD + Rapier]
  R -->|typed views| G[Three.js]
  C -->|state view| G
  B[Blender] --> M[meshopt + KTX2]
  M --> G
  G --> FX[Decals + postprocessing]
  T --> UI[DOM + canvas overlays]
  T --> A[Web Audio]
```

The C++ state view holds cells 0–63, tray masks 64–66, materials 67–69, score 70, streak 71, frenzy 72, line bits 73, charges 74, game-over flag 75 and placement counter 76. TypeScript snapshots the pre-move state once per action. Rust clips a convex bevelled extrusion against each cutting plane, builds cap triangles and drives a 64-body pool. Interior patterns use procedural shading. The decorative organ meshes are overlays. They do not undergo general triangle-mesh surgery. The particle pool has 2,048 slots. Memory views rebind after Rust memory growth.

## Profiling and limits

- Open the dev URL with ?profile for stats-gl and Tweakpane. Warm up a full tray, then record idle and simultaneous clears separately. Use 16.67 ms and 8.33 ms as frame budgets. Adaptive pixel ratio uses 90-frame windows. The fixed simulation runs at 60 Hz.
- In Spector.js capture the WebGL canvas during a cut and inspect instanced draws, the 768² stain target, geometry uploads and high-quality bloom. In RenderDoc use a separate local Chromium profile with GPU capture support and inspect the GPU process. DOM and Canvas 2D layers are composited separately.
- For Rapier debugging inspect poses in src/cut.ts after step(). Each ten-float record contains translation, quaternion, lifetime, vertex count and tissue. Compare the cuboid collision proxies and floor in sim/src/lib.rs with the rendered cuts. Use cargo test --manifest-path sim/Cargo.toml to exercise caps and physics.
- GPU timing on representative phones and 120 Hz desktops has not been certified. Overlay effects, controls and engine internals can allocate. Decals persist for one round. Several creature, cinematic and lens effects are stylized 2D treatments. Audio is synthesized in the browser. No external game art or sound samples are required.

## Publishing

GitHub Pages must use GitHub Actions as its source. Pull requests run verification. A push to main or a manual run from main builds, tests and deploys the dist artifact using the github-pages environment.
