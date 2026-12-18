import * as T from "three";
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  BloomEffect,
  ChromaticAberrationEffect,
  NoiseEffect,
  VignetteEffect,
  BlendFunction,
} from "postprocessing";
import { cfg, blood } from "./settings";
import { state, g } from "./game";
export const fx = { kick: 0, acid: 0, zoom: 0, roll: 0, hit: 0 };
let composer: EffectComposer;
let gl: T.WebGLRenderer;
const map = new T.WebGLRenderTarget(768, 768, { depthBuffer: false }),
  brush = new T.Scene(),
  camera = new T.OrthographicCamera(0, 8, 0, 8, 0.1, 10);
const ink = new T.ShaderMaterial({
  side: T.DoubleSide,
  transparent: true,
  depthTest: false,
  uniforms: { tint: { value: new T.Color() } },
  vertexShader: `
varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `
varying vec2 v;uniform vec3 tint;void main(){float r=length(v)+.13*sin(v.x*30.)*sin(v.y*21.);gl_FragColor=vec4(tint,.73*(1.-smoothstep(.52,1.,r)));}`,
});
const dot = new T.Mesh(new T.PlaneGeometry(), ink);
export function setup(r: T.WebGLRenderer, s: T.Scene, c: T.Camera) {
  gl = r;
  camera.position.z = 3;
  brush.add(dot);
  const layer = new T.Mesh(
    new T.PlaneGeometry(8, 8),
    new T.MeshBasicMaterial({
      map: map.texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  layer.position.set(4, -4, -0.6);
  layer.renderOrder = -10;
  s.add(layer);
  composer = new EffectComposer(r, { alpha: true });
  const noise = new NoiseEffect({ blendFunction: BlendFunction.SOFT_LIGHT });
  noise.blendMode.opacity.value = 0.16;
  composer.addPass(new RenderPass(s, c));
  composer.addPass(
    new EffectPass(
      c,
      new BloomEffect({
        intensity: 0.34,
        luminanceThreshold: 0.8,
        mipmapBlur: true,
      }),
      noise,
      new VignetteEffect({ darkness: 0.35 }),
      new ChromaticAberrationEffect({
        radialModulation: true,
        modulationOffset: 0.1,
        offset: new T.Vector2(0.0006, 0.0003),
      }),
    ),
  );
}
export function stain(x: number, y: number, r = 0.5, smear = 1) {
  if (!cfg.gore) return;
  ink.uniforms.tint.value.set(blood()).multiplyScalar(0.5);
  dot.position.set(x, y, 0);
  dot.scale.set(r, r * smear, 1);
  gl.autoClear = false;
  gl.setRenderTarget(map);
  gl.render(brush, camera);
  gl.setRenderTarget(null);
  gl.autoClear = true;
}
export function clean() {
  gl.setRenderTarget(map);
  gl.clear();
  gl.setRenderTarget(null);
}
export function resolution(scale: number) {
  gl.setPixelRatio(scale);
  composer.setSize(innerWidth, innerHeight);
}
export function render(s: T.Scene, c: T.OrthographicCamera) {
  const k = cfg.safe ? 0 : fx.kick * (1 + g[72] / 100);
  c.zoom = 1 + fx.zoom + k * 0.015;
  c.rotation.z = fx.roll;
  c.position.x = (Math.random() - 0.5) * k * 0.2;
  c.position.y = (Math.random() - 0.5) * k * 0.2;
  c.updateProjectionMatrix();
  if (cfg.quality > 1 && state.busy) composer.render();
  else gl.render(s, c);
}
