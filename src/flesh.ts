import * as T from "three";
import { cfg } from "./settings";
import { state, g } from "./game";
import { fx } from "./grade";
const info = new Float32Array(110 * 3);
export const traits = new T.InstancedBufferAttribute(info, 3);
export const pulse = new Float32Array(64).fill(-10);
const load = new T.TextureLoader();
export const skin = new T.ShaderMaterial({
  uniforms: {
    clock: { value: 0 },
    gore: { value: 1 },
    normalTex: { value: load.load("./normal.png") },
    ao: { value: load.load("./ao.png") },
    acid: { value: 0 },
    danger: { value: 0 },
  },
  vertexShader: `
 attribute vec3 tissue; varying vec3 info,N,P,base;
 uniform float clock,danger,acid;
 void main(){
 info=tissue;P=position;N=normal;base=instanceColor;
 float t=clock*(2.+danger*3.+tissue.x*.3)+tissue.y;
 vec3 v=position;
 v.xy*=1.+.017*sin(t)+tissue.z*.05*sin(clock*29.);
 if(tissue.x==4.)v.x+=.035*sin(t+v.y*6.);
 if(tissue.x==7.)v.y+=.04*cos(t+v.x*9.);
 v.y-=acid*.13*(1.+sin(v.x*15.+t));
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(v,1.);}`,
  fragmentShader: `
 varying vec3 info,N,P,base;uniform sampler2D normalTex,ao;uniform float clock,gore,acid,danger;
 float ring(float d,float r){return 1.-smoothstep(r,r+.012,abs(d));}
 void main(){
 vec2 p=P.xy;float k=info.x,t=clock+info.y;
 vec2 uv=p+.5;uv.x+=.09*sin(p.y*6.+t);
 vec3 n=normalize(N+(texture2D(normalTex,uv).xyz*2.-1.)*.52);
 float a=texture2D(ao,uv).r;
 float wave=p.x+.08*sin(p.y*7.+t)+.2*p.y;
 float veins=ring(sin(21.*wave+sin(p.y*9.)),.035+.02*sin(t*4.)+.08*info.z);
 vec3 col=base*(.78+.36*a);
 if(gore>.1){
 if(k==1.)col*=.74+.25*sin(wave*72.)+.24*sin(wave*31.);
 if(k==2.){
 float v=mod(info.y,4.);float q=v<1.?length(p+vec2(.0,.18*abs(p.x))):v<2.?length(p*vec2(.8,1.4)):v<3.?abs(p.x):wave;
 col*=.87+.25*sin(q*28.+sin(t*5.));col=mix(col,vec3(.13,.004,.04),veins*.77);}
 if(k==3.){col=mix(col,vec3(.46,.036,.018),ring(length(p*vec2(1.2,.84)),.16));col*=1.-.56*ring(p.x-.12*sin(p.y*12.)-.02*sin(p.y*55.),.009);}
 if(k==4.){vec2 q=fract(uv*4.+.14*sin(t+uv.yx*11.))-.5;col+=vec3(.14,.10,.04)*smoothstep(.25,.5,length(q));}
 if(k==5.){col*=.68+.32*sin(p.x*30.+cos(p.y*15.));for(int i=0;i<4;i++){
 float b=float(i)*2.+t*.68;vec2 q=p-vec2(sin(b),cos(b*2.))*.26;q.y+=.025*cos(q.x*36.+b*8.);
 col=mix(col,vec3(.9,.69,.36),ring(length(q*vec2(.43,1.)),.035));}}
 if(k==6.||k==7.){
 vec2 q=p-vec2(.05*sin(t*2.),.04*cos(t));
 q.y/=max(.04,min(1.,abs(sin(t*1.2))*6.));float l=length(q*vec2(.8,1.));
 col=mix(col,vec3(.92,.68,.53),ring(l,.217));col=mix(col,k==6.?vec3(.93,.28,.02):vec3(.62,.01,.06),ring(l,.136));
 col=mix(col,vec3(.004),ring(l,.08));col+=ring(length(q-vec2(-.055,.066)),.031);
 if(p.y<-.24&&abs(p.x)<.3&&abs(fract(p.x*10.)-.5)<(-p.y-.23)*2.)col=vec3(.83,.7,.48);}
 col*=1.-.28*veins; }
 float light=.65+.53*max(0.,dot(n,normalize(vec3(-.5,.64,.7))));
 float wet=pow(max(0.,dot(n,normalize(vec3(-.23,.3,1.)))),38.);
 col=col*light+vec3(.49,.41,.36)*wet+vec3(.14,.018,.01)*pow(1.-max(n.z,0.),2.);
 col+=vec3(.07,.56,.015)*acid;
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
});
export function breathe() {
  const u = skin.uniforms;
  u.clock.value = state.time;
  u.gore.value = cfg.gore;
  u.acid.value = fx.acid;
  u.danger.value = state.fill + g[72] / 100;
  traits.needsUpdate = true;
}
