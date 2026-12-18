import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {g,state} from './game'
import {cfg} from './settings'
const samples:T.InstancedMesh[]=[]
const temp=new T.Object3D()
export async function stream(scene:T.Scene){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const {scene:model}=await loader.loadAsync('./specimens.glb')
 for(const name of ['Muscle','Heart','Liver','Lung','Gut','Bone']){
 const mesh=model.getObjectByName(name) as T.Mesh
 const m=new T.InstancedMesh(mesh.geometry,new T.MeshPhysicalMaterial({color:name==='Bone'?0xd6b996:name==='Muscle'?0xbd1c21:0xc73b60,roughness:.31,clearcoat:1,normalMap:mesh.material instanceof T.MeshStandardMaterial?mesh.material.normalMap:null,vertexColors:!!mesh.geometry.attributes.color}),64)
 m.count=0;m.frustumCulled=false;samples.push(m);scene.add(m)
 }
}
export function organs(){
 if(!samples.length)return
 for(const m of samples)m.count=0
 if(cfg.gore&&cfg.quality)for(let i=0;i<64;i++)if(g[i]&&g[i]<=3){
 const m=samples[g[i]===1?0:g[i]===3?5:1+i%4]
 temp.position.set(i%8+.5,-(i>>3)-.5,.24);temp.rotation.z=Math.sin(i)*.6
 const s=.88+.05*Math.sin(state.time*6+i)
 temp.scale.set(s,s,.65);temp.updateMatrix();m.setMatrixAt(m.count++,temp.matrix)
 }
 for(const m of samples)m.instanceMatrix.needsUpdate=true
}
