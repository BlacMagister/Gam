import * as T from "three";
import { pos, state } from "./game";
import { cfg, blood } from "./settings";
const spots = new Float32Array(80);
const data = new T.InstancedBufferAttribute(spots, 4);
const geometry = new T.InstancedBufferGeometry();
const plane = new T.PlaneGeometry(1, 1);
geometry.index = plane.index;
geometry.setAttribute("position", plane.attributes.position);
geometry.setAttribute("spot", data);
geometry.instanceCount = 20;
const uniforms = {
  time: { value: 0 },
  units: { value: new T.Vector2() },
  pigment: { value: new T.Color() },
};
const material = new T.ShaderMaterial({
  uniforms,
  depthTest: false,
  depthWrite: false,
  transparent: true,
  vertexShader: `
 attribute vec4 spot;
 uniform vec2 units;
 uniform float time;
 varying vec2 q;varying float fade,trail;
 void main(){
 float t=clamp(time-spot.z,0.,3.);
 fade=1.-smoothstep(.5,3.,t);
 trail=t*t*.25;
 float radius=spot.w;
 vec2 p=vec2(position.x*radius*2.4,position.y*(trail+3.*radius)-trail*.5);
 q=vec2(p.x,p.y+trail)/max(radius,.001);
 trail/=max(radius,.001);
 gl_Position=vec4(spot.xy+units*p,0.,1.);
 }`,
  fragmentShader: `
 uniform vec3 pigment;
 varying vec2 q;varying float fade,trail;
 void main(){
 vec2 p=q;p.y*=.78;
 float body=length(p);
 float streak=length(vec2(q.x+.065*sin(q.y*2.),q.y-clamp(q.y,0.,trail)));
 float alpha=max(1.-smoothstep(.92,1.,body),.47*(1.-smoothstep(.13,.31,streak)));
 vec3 col=pigment*(.28+.72*smoothstep(.18,.98,body));
 col+=vec3(.95,.8,.67)*pow(max(0.,1.-distance(p,vec2(-.38,.52))),12.);
 gl_FragColor=vec4(col,alpha*fade*.88);
 #include <colorspace_fragment>
 }`,
});
export const glass = new T.Mesh(geometry, material);
glass.frustumCulled = false;
glass.renderOrder = 100;
let head = 0,
  end = 0;
export function splash() {
  spots[head++ % 80] = Math.random() * 2 - 1;
  spots[head++ % 80] = Math.random() * 1.6 - 0.6;
  spots[head++ % 80] = state.time;
  spots[head++ % 80] = 0.045 + Math.random() * 0.16;
  data.needsUpdate = true;
  end = state.time + 3;
}
export function lensFrame() {
  glass.visible = !!cfg.gore && state.time < end;
  if (!glass.visible) return;
  uniforms.time.value = state.time;
  uniforms.units.value.set((2 * pos.u) / innerWidth, (2 * pos.u) / innerHeight);
  uniforms.pigment.value.set(blood());
}
