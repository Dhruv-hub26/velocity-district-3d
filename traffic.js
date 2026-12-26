// Offline vertex clustering for shared non-player geometry. Run with Node 22+.
import fs from 'node:fs'
import * as T from './vendor/three.js'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'
global.self=global;global.createImageBitmap=async()=>({width:1,height:1})
for(const id of [1,3,4,5]){
 const data=fs.readFileSync('models/'+id+'.glb')
 const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'')
 const bounds=new T.Box3().setFromObject(scene),center=bounds.getCenter(new T.Vector3())
 center.y=bounds.min.y
 const scale=4.55/(bounds.max.z-bounds.min.z)
 const points=[],indices=[],cells=new Map(),v=new T.Vector3()
 scene.traverse(m=>{
 if(!m.isMesh)return
 const name=m.material.name.toLowerCase()
 if(/interior|inerior|engine|seat|stitch|button/.test(name))return
 const color=/red|tail_light|brake_light/.test(name)?0xff1530:
 /^(paint|body|body_2|carpaint|carpaint_n)$/.test(name)?({1:0xff531f,3:0x8842ff,4:0x168fff,5:0xc0eb24})[id]:
 /plate|license|chrome|rim|badge|head_light|day_light/.test(name)?0xbbc4cd:
 /glass|window|windwos/.test(name)?0x21354b:0x242533
 const c=new T.Color(color),g=m.geometry,map=[]
 for(let i=0;i<g.attributes.position.count;i++){
 v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m.matrixWorld).sub(center).multiplyScalar(scale)
 const key=[color,Math.round(v.x*28),Math.round(v.y*28),Math.round(v.z*28)].join()
 if(!cells.has(key)){cells.set(key,points.length/6);points.push(-v.x,v.y,-v.z,c.r,c.g,c.b)}
 map.push(cells.get(key))
 }
 const src=g.index.array
 for(let i=0;i<src.length;i+=3){
 const a=map[src[i]],b=map[src[i+1]],d=map[src[i+2]]
 if(a!==b&&b!==d&&d!==a)indices.push(a,b,d)
 }
 })
 console.log(id,points.length/6,indices.length/3)
 fs.writeFileSync('models/traffic-'+id+'.bin',Buffer.concat([Buffer.from(new Uint32Array([points.length]).buffer),Buffer.from(new Float32Array(points).buffer),Buffer.from(new Uint32Array(indices).buffer)]))
}
