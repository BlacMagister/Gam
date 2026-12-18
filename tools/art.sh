set -eu
mkdir -p public
blender -b -t 2 --python-exit-code 1 -P tools/bake.py
gltf-transform meshopt public/raw.glb public/specimens.glb
gltf-transform uastc public/specimens.glb public/specimens-ktx.glb
rm -f public/raw.glb
mkdir -p public/basis
cp node_modules/three/examples/jsm/libs/basis/basis_transcoder.* public/basis/
