import { bait } from "./wall";
import { waiting } from "./game";
import * as T from "three";
import init, { Sim } from "./pkg/viscera";
import { g, old, state as a, $, pos } from "./game";
import { blood, cfg } from "./settings";
import { stain, fx } from "./grade";
export const c = ($("fx") as HTMLCanvasElement).getContext("2d")!;
let sim: Sim,
  mem: WebAssembly.Memory,
  poses: Float32Array,
  particles: Float32Array;
const N = 2048,
  halves: T.Mesh<T.BufferGeometry, T.ShaderMaterial>[] = [];
const drops = new T.InstancedMesh(
  new T.SphereGeometry(1, 5, 4),
  new T.MeshStandardMaterial({ roughness: 0.23 }),
  N,
);
const obj = new T.Object3D(),
  tint = new T.Color();
const shades = [
  0, 0xc32129, 0xbf2350, 0xffdeb5, 0xf9af42, 0x93a339, 0xaf4e94, 0x311e32,
];
function bind() {
  if (poses?.buffer === mem.buffer) return;
  poses = new Float32Array(mem.buffer, sim.poses(), 640);
  particles = new Float32Array(mem.buffer, sim.particles(), 6 * N);
  const data = new Float32Array(mem.buffer, sim.mesh(), 384 * 64);
  for (let i = 0; i < 64; i++) {
    const geo = halves[i].geometry,
      buf = new T.InterleavedBuffer(data.subarray(i * 384, i * 384 + 384), 4);
    geo.setAttribute("position", new T.InterleavedBufferAttribute(buf, 3, 0));
    geo.setAttribute("cap", new T.InterleavedBufferAttribute(buf, 1, 3));
  }
}
export async function bootSim(scene: T.Scene) {
  mem = (await init()).memory;
  sim = new Sim();
  drops.frustumCulled = false;
  drops.count = 0;
  scene.add(drops);
  for (let i = 0; i < 64; i++) {
    const m = new T.Mesh(
      new T.BufferGeometry(),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { base: { value: new T.Color() }, kind: { value: 1 } },
        vertexShader: `attribute float cap; varying float face;varying vec3 p;void main(){p=position;face=cap;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying float face;varying vec3 p;uniform vec3 base;uniform float kind;
 void main(){float f=sin(82.*(p.x+p.y)+4.*sin(21.*p.z));vec3 inner=vec3(.61,.09,.054)+f*.095;
 if(kind==2.)inner*=smoothstep(.11,.18,length(p));
 if(kind==3.)inner=mix(vec3(.29,.01,.01),base,smoothstep(.13,.15,abs(p.z)));
 if(kind==4.)inner=vec3(.91,.62,.21)+.17*cos(p.z*46.);
 gl_FragColor=vec4(mix(base*(.8+.21*f),inner,face),1.);
 #include <colorspace_fragment>
 }`,
      }),
    );
    m.visible = false;
    m.frustumCulled = false;
    scene.add(m);
    halves.push(m);
  }
  bind();
}
const lens = new Float32Array(80);
let next = 0;
export function spray(
  x: number,
  y: number,
  k: number,
  angle: number,
  ratio = 1,
) {
  if (!cfg.gore) return;
  sim.spray(
    x,
    y,
    angle,
    Math.floor((4 + cfg.quality * 4) * cfg.gore * (1 + g[72] / 65) * ratio),
    k,
  );
  stain(x, y, 0.3 + Math.random() * 0.62, 1.3);
}
export function step() {
  sim.tick();
  bind();
  for (let i = 0; i < 64; i++) {
    const m = halves[i],
      j = i * 10,
      t = poses[j + 7];
    m.visible = t > 0 && !!cfg.gore;
    if (!m.visible) continue;
    m.position.fromArray(poses, j);
    m.quaternion.fromArray(poses, j + 3);
    m.scale.setScalar(Math.min(1, t * 2) * (1 + sim.jiggle(1.6 - t) * 0.08));
    if (t < 1 && m.position.y < 0 && Math.random() < 0.12)
      stain(m.position.x, -m.position.y, 0.14, 2);
  }
}
export function showDrops() {
  let n = 0;
  if (cfg.gore)
    for (let i = 0; i < N; i++) {
      const t = particles[i + 4 * N];
      if (t <= 0) continue;
      const k = particles[i + 5 * N],
        r = (0.015 + (i % 9) * 0.004) * Math.min(1, t * 6);
      obj.position.set(particles[i], -particles[i + N], 2);
      obj.rotation.z =
        k === 5
          ? Math.sin(t * 32)
          : Math.atan2(-particles[i + 3 * N], particles[i + 2 * N]);
      obj.scale.set(r * (k === 5 ? 3 : 1.8), r, r);
      obj.updateMatrix();
      drops.setMatrixAt(n, obj.matrix);
      drops.setColorAt(n++, tint.set(i % 4 === 0 ? shades[k] : blood()));
    }
  drops.count = n;
  drops.instanceMatrix.needsUpdate = true;
  if (drops.instanceColor) drops.instanceColor.needsUpdate = true;
  for (let i = 0; i < 80; i += 4)
    if (lens[i + 2] > a.time && cfg.gore) {
      const t = 3 - lens[i + 2] + a.time,
        r = lens[i + 3],
        x = lens[i],
        y = lens[i + 1] + t * t * 0.24;
      c.globalAlpha = 0.61 * (1 - t / 3);
      c.fillStyle = blood();
      c.beginPath();
      c.ellipse(x, y, r, r * 1.4, 0, 0, 7);
      c.fill();
      c.fillRect(x - r * 0.25, lens[i + 1], r * 0.5, y - lens[i + 1]);
      c.fillStyle = "#fff7";
      c.fillRect(x - r * 0.5, y - r, r * 0.29, r * 0.5);
      c.globalAlpha = 1;
    }
}
export function blade(
  type: number,
  x: number,
  y: number,
  angle: number,
  scale = 1,
) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  const steel = c.createLinearGradient(0, -0.85, 0, 0.12);
  steel.addColorStop(0, "#251914");
  steel.addColorStop(0.46, "#98836b");
  steel.addColorStop(0.81, "#483832");
  steel.addColorStop(1, "#fff6d4");
  c.fillStyle = "#48211b";
  c.fillRect(-1.5, -0.58, 1.1, 0.21);
  c.fillStyle = steel;
  c.strokeStyle = "#e7d4ac";
  c.lineWidth = 0.032;
  if (type === 2) {
    c.rotate(a.time * 21);
    c.beginPath();
    for (let j = 0; j < 60; j++) {
      let r = j % 2 ? 0.73 : 0.89;
      c.lineTo(
        Math.sin((j * Math.PI) / 30) * r,
        Math.cos((j * Math.PI) / 30) * r,
      );
    }
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = "#371215";
    c.beginPath();
    c.arc(0, 0, 0.2, 0, 7);
    c.fill();
  } else if (type === 6) {
    c.lineWidth = 0.11;
    c.beginPath();
    c.moveTo(-0.1, -2.5);
    c.lineTo(-0.1, -0.42);
    c.bezierCurveTo(-0.13, 0.42, 0.65, 0.34, 0.54, -0.33);
    c.stroke();
  } else if (type === 4) {
    c.beginPath();
    c.moveTo(-1, -1);
    c.lineTo(1, 1);
    c.stroke();
    for (let i = -0.9; i < 1; i += 0.28) c.fillRect(i, i, 0.17, 0.063);
  } else {
    const w = type === 1 ? 2.6 : type === 0 ? 1.27 : 2.05;
    c.beginPath();
    c.roundRect(-w / 2, -0.73, w, 0.78, type === 3 ? 0.35 : 0.06);
    c.fill();
    c.stroke();
    if (type === 3 || type === 5)
      for (let i = -0.85; i < 0.9; i += 0.11)
        c.fillRect(i + Math.sin(a.time * 60) * 0.06, 0, 0.071, 0.14);
    if (type === 1) {
      c.fillStyle = "#24150f";
      c.fillRect(-1.35, -0.91, 2.7, 0.18);
    }
    c.fillStyle = "#271413";
    c.beginPath();
    c.arc(0.38, -0.55, 0.082, 0, 7);
    c.fill();
    if (cfg.gore) {
      c.fillStyle = blood();
      for (let i = 0; i < 8; i++)
        c.fillRect(0.51 - i * 0.11, -0.13, 0.03, 0.22 * Math.sin(i * 6.8));
    }
  }
  c.restore();
}
const hits = new Float32Array(64),
  angles = new Float32Array(64),
  types = new Int8Array(16),
  born = new Float32Array(64);
export let duration = 0,
  kind = -1,
  target = 0;
let started = 0;
export function queue(k: number, at: number) {
  started = a.time;
  kind = k;
  target = at;
  hits.fill(10);
  born.fill(-10);
  duration = k >= 0 ? (cfg.skip ? 0.18 : 2.45) : 1.18;
  for (let j = 0; j < 16; j++)
    if ((g[73] >> j) & 1) {
      types[j] = Math.floor(Math.random() * 7);
      for (let i = 0; i < 8; i++) {
        const id = j < 8 ? 8 * j + i : 8 * i + j - 8;
        if (hits[id] > 0.12 + i * 0.105) {
          hits[id] = 0.12 + i * 0.105;
          angles[id] = j < 8 ? 0 : Math.PI / 2;
        }
      }
    }
  if (k >= 0)
    for (let i = 0; i < 64; i++)
      if (old[i] !== g[i]) {
        const f =
          k === 7
            ? i / 64
            : k === 1
              ? (i % 8) / 8
              : k === 5
                ? (i >> 3) / 8
                : k === 0
                  ? (i >> 3) / 8
                  : Math.random() * 0.55;
        hits[i] = duration * (0.27 + 0.55 * f);
        angles[i] = k === 5 ? Math.PI / 4 : k === 0 ? Math.PI / 2 : 0;
      }
  for (let i = 0; i < 64; i++) waiting[i] = hits[i] < 10 ? old[i] : 0;
  a.busy = true;
}
export function cuts(
  sound: (k: number, x: number) => void,
  cinema: (k: number, t: number, id: number) => void,
) {
  if (!a.busy) return;
  const t = a.time - started;
  if (kind >= 0 && !cfg.skip) cinema(kind, t / duration, target);
  for (let j = 0; j < 16; j++)
    if ((g[73] >> j) & 1) {
      const s = (t - 0.07) / 0.105;
      blade(
        types[j],
        j < 8 ? s : j - 7.5,
        j < 8 ? j + 0.5 : s,
        j < 8 ? 0 : Math.PI / 2,
        1 + g[72] / 180,
      );
    }
  for (let i = 0; i < 64; i++) {
    const x = (i % 8) + 0.5,
      y = (i >> 3) + 0.5,
      k = old[i],
      r = angles[i];
    if (hits[i] <= t) {
      waiting[i] = 0;
      hits[i] = 10;
      born[i] = t;
      fx.kick = k === 7 ? 2 : 0.65;
      if (cfg.gore && kind !== 4) {
        const id = sim.cut(x, y, r, k);
        bind();
        for (let j = id; j < id + 2; j++) {
          const m = halves[j];
          m.geometry.setDrawRange(0, poses[j * 10 + 8]);
          m.geometry.attributes.position.needsUpdate = true;
          m.material.uniforms.base.value.setHex(shades[k]);
          m.material.uniforms.kind.value = k;
        }
        spray(x, y, k, r);
        bait(x, y);
        lens[next++ % 80] = Math.random() * 10 - 1;
        lens[next++ % 80] = Math.random() * 9;
        lens[next++ % 80] = a.time + 3;
        lens[next++ % 80] = 0.04 + Math.random() * 0.11;
      }
      sound(k, x);
    }
    const age = t - born[i];
    if (age < 0.34 && cfg.gore) {
      c.save();
      c.translate(x, y);
      c.rotate(r);
      c.lineWidth = 0.026;
      c.strokeStyle = k === 3 ? "#ebd3a8" : "#ec6770";
      for (let j = -3; j <= 3; j++)
        if (age < 0.33 - Math.abs(j) * 0.05) {
          c.beginPath();
          c.moveTo(j * 0.1, -age * 2);
          c.quadraticCurveTo(j * 0.16, 0.17, j * 0.1, age * 2);
          c.stroke();
        }
      if (k === 7) {
        c.beginPath();
        c.arc(0, 0, age * 10, 0, 7);
        c.stroke();
      }
      c.restore();
    }
  }
  if (t >= duration) {
    a.busy = false;
    fx.roll = fx.zoom = fx.acid = 0;
  }
}
