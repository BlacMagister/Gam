import { cfg } from "./settings";
import { cell } from "./game";
import { organs } from "./specimens";
import { skin, traits, breathe, pulse } from "./flesh";
import { setup, render } from "./grade";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { g, state as a, pos as p, size, rules, $, measure } from "./game";
export const renderer = new T.WebGLRenderer({
    canvas: $("view"),
    alpha: true,
    antialias: true,
  }),
  scene = new T.Scene(),
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
cam.position.z = 20;
const geo = new RoundedBoxGeometry(0.96, 0.96, 0.55, 2, 0.14);
geo.setAttribute("tissue", traits);
const blocks = new T.InstancedMesh(geo, skin, 110),
  obj = new T.Object3D(),
  color = new T.Color();
const light = new T.DirectionalLight(0xffdfc4, 3);
light.position.set(-3, 5, 6);
scene.add(blocks, light, new T.AmbientLight(0xe9b4a5, 1));
setup(renderer, scene, cam);
blocks.frustumCulled = false;
export function resize() {
  measure();
  renderer.setSize(innerWidth, innerHeight, false);
  Object.assign(cam, {
    left: -p.left / p.u,
    right: (innerWidth - p.left) / p.u,
    top: p.top / p.u,
    bottom: (p.top - innerHeight) / p.u,
  });
  cam.updateProjectionMatrix();
}
const colors = [
  0, 0xd32c32, 0xad4172, 0xe5d8af, 0xef9828, 0x8baa34, 0x9955bc, 0x41364d,
];
let count = 0;
function block(x: number, y: number, k: number, s = 1, z = 0, id = -1) {
  obj.position.set(x, -y, z);
  const age = a.time - pulse[id],
    w = id >= 0 ? Math.exp(-age * 6) * Math.cos(age * 24) * 0.23 : 0;
  obj.scale.set(s * (1 + w), s * (1 - w), s);
  traits.setXYZ(count, k, id >= 0 ? id : count, z);
  obj.updateMatrix();
  blocks.setMatrixAt(count, obj.matrix);
  blocks.setColorAt(count++, color.setHex(colors[k]));
}
export function draw() {
  count = 0;
  light.color.setRGB(1, 0.86 - a.fill * 0.45, 0.72 - a.fill * 0.46);
  light.intensity =
    3 + g[72] * 0.007 + (cfg.safe ? 0 : 0.23 * Math.sin(a.time * 7));
  organs();
  breathe();
  for (let i = 0; i < 64; i++)
    if (cell(i)) block((i % 8) + 0.5, (i >> 3) + 0.5, cell(i), 1, 0, i);
  for (let j = 0; j < 3; j++) {
    const shape = g[64 + j],
      z = size(shape),
      drag = a.slot === j,
      ok = drag && rules.valid(j, a.x, a.y),
      s = drag ? 1 : 0.49;
    const x = drag
      ? ok
        ? a.x
        : a.mx - (z % 10) / 2
      : ((j + 0.5) * 8) / 3 - ((z % 10) * s) / 2;
    const y = drag
      ? ok
        ? a.y
        : a.my - Math.floor(z / 10) / 2
      : p.tray - (Math.floor(z / 10) * s) / 2;
    for (let i = 0; i < 16; i++)
      if ((shape >> i) & 1)
        block(
          x + ((i % 4) + 0.5) * s,
          y + ((i >> 2) + 0.5) * s,
          g[67 + j],
          s,
          drag ? 2 : 0,
        );
  }
  blocks.count = count;
  blocks.instanceMatrix.needsUpdate = true;
  if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;
  render(scene, cam);
}
