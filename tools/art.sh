set -eu
mkdir -p public
blender -b -t 2 -P tools/bake.py
gltf-transform meshopt public/raw.glb public/specimens.glb
gltf-transform uastc public/specimens.glb public/specimens-ktx.glb
rm -f public/raw.glb
