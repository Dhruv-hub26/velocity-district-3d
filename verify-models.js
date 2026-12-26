import fs from 'node:fs'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'
import * as T from './vendor/three.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
global.self=global
global.createImageBitmap=async()=>({width:1,height:1})
const source=fs.readFileSync('game.js','utf8')
const prepare=Function('T','mergeGeometries','scene',source.slice(source.indexOf('// Batch static'),source.indexOf('}).catch(err')))
for(let i=0;i<11;i++){
 const bytes=fs.readFileSync(fs.existsSync('models/'+i+'.glb')?'models/'+i+'.glb':'public/vehicles/playable/'+i+'.glb')
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 const root=prepare(T,mergeGeometries,scene),size=new T.Box3().setFromObject(root).getSize(new T.Vector3())
 if(Math.abs(size.z-4.55)>.01)throw Error('Unexpected scale')
 {
 const probe=Function('T','root','vehicle','world','shadow','platform',
 source.slice(source.indexOf('function mount('),source.indexOf('let traffic='))+
 source.slice(source.indexOf('function swap('),source.indexOf('function unveil('))+
 source.slice(source.indexOf('function ready('),source.indexOf("$('replay').onclick"))+
 'const originals=true,player=mount(0),$=()=>({}),s=null,reduced=false,showPolice=false;player.rotation.y=2.27; swap(player,root);ready();return Math.max(...profile)')
 const fitted=probe(T,root,()=>new T.Group(),new T.Scene(),new T.Mesh(new T.PlaneGeometry(3,5)),new T.Group())
 if(fitted<size.y||fitted>size.y+.16)throw Error('Loaded body fit failed '+i+' '+fitted)

 const cover=Function('T','body',source.slice(source.indexOf('const profile=new'),source.indexOf('function unveil'))+';fitCover(body);return {profile,half}')(T,root)
 if(!cover.profile.every(Number.isFinite)||Math.max(...cover.profile)<1||cover.half>1.6)throw Error('Invalid cover fit')
 }
 let count=0;root.traverse(m=>count+=Number(!!m.isMesh));console.log(i,size.toArray().map(n=>n.toFixed(2)),count)
}
