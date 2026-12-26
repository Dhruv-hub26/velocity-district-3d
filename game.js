import * as T from './vendor/three.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'
import {specs,step} from './physics.js'
import {createCustomVehicle} from './custom-vehicles.js'
const $=id=>document.getElementById(id),cars=$('cars'),demo=!!document.querySelector('#attribution a')
const originals=document.documentElement?.dataset.originals==='true' && ['127.0.0.1','localhost','[::1]'].includes(location.hostname)
const GLB_IDS=new Set(originals?Array.from({length:11},(_,i)=>i):[0,2,5,6])
let renderer
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch(e){$('status').textContent='WebGL 2 unavailable. Enable hardware acceleration or try another browser.';throw e}
document.body.append(renderer.domElement)
const world=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.08,650)
world.fog=new T.FogExp2(0xf49b87,.006)
const sky=document.createElement('canvas');sky.width=1024;sky.height=512
const ctx=sky.getContext('2d'),grad=ctx.createLinearGradient(0,0,0,330)
;['#172155','#7652a4','#ed7183','#ffb36b','#ffe7b5'].forEach((c,i)=>grad.addColorStop(i/4,c))
ctx.fillStyle=grad;ctx.fillRect(0,0,1024,512);ctx.fillStyle='#fff5ce';ctx.beginPath();ctx.arc(694,201,62,0,7);ctx.fill()
world.background=new T.CanvasTexture(sky);world.background.colorSpace=T.SRGBColorSpace
const sunset=world.background
const studio=document.createElement('canvas')
studio.width=1536;studio.height=960
const paint=studio.getContext('2d')
function backdrop(tall){
 const x=tall?768:1020,y=tall?460:370
 const wash=paint.createRadialGradient(x,y,0,x,y,840)
 ;['#ce9970','#74543e','#302729','#101014'].forEach((c,i)=>wash.addColorStop([0,.32,.65,1][i],c))
 paint.fillStyle=wash;paint.fillRect(0,0,1536,960)
 const floor=paint.createLinearGradient(0,y+85,0,910)
 floor.addColorStop(0,'#514239');floor.addColorStop(.28,'#241f20');floor.addColorStop(1,'#0a0a0c')
 paint.fillStyle=floor;paint.fillRect(0,y+85,1536,960)
 paint.fillStyle='#ffdaa788';paint.fillRect(0,y+84,1536,1)
 // Fixed studio light strips, drawn only on resize.
 paint.save()
 paint.translate(x,y-130)
 paint.scale(tall?.75:1,1)
 paint.shadowBlur=28;paint.shadowColor='#ffc688'
 paint.fillStyle='#fff0d8'
 for(const side of [-1,1]){
 paint.save();paint.translate(side*355,0);paint.rotate(side*.62)
 paint.fillRect(-190,-3,380,6);paint.fillRect(-190,11,380,1);paint.restore()
 }
 paint.restore()
 studioMap.needsUpdate=true
}
const studioMap=new T.CanvasTexture(studio);studioMap.colorSpace=T.SRGBColorSpace
const platform=new T.Group()
world.add(platform)
const rimLight=new T.DirectionalLight(0xffc487,4.1)
rimLight.position.set(-3,3,-6);platform.add(rimLight)
const shadow=new T.Mesh(new T.PlaneGeometry(3.1,5.6),new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:'varying vec2 pos;void main(){pos=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 pos;void main(){vec2 r=pos*pos;float d=dot(r,r);gl_FragColor=vec4(.005,.009,.02,.85*(1.-smoothstep(.1,1.,d)));}'
}))
shadow.rotation.x=-Math.PI/2;shadow.position.y=.022
const hemi=new T.HemisphereLight(0xfff6ff,0x949ddf,2),sun=new T.DirectionalLight(0xffdbc4,3)
sun.position.set(5,9,4);world.add(hemi,sun)
const env=new T.Scene();env.background=new T.Color(0x7987ab)
const cube=new T.BoxGeometry(),mats=new Map()
function box(parent,c,x,y,z,w,h,l,lit=false){
 let key=c+'-'+lit
 if(!mats.has(key))mats.set(key,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,metalness:.32,roughness:.37}))
 let a=new T.Mesh(cube,mats.get(key));a.scale.set(w,h,l);a.position.set(x,y,z);parent.add(a);return a
}
for(const x of [-7,7]){
 box(env,0xffffff,x,3,0,1,2,18,true)
 box(env,0x272231,x,.3,0,1,1.7,18,true)
}
box(env,0xffefd8,0,6,-3,12,.2,1.3,true)
box(env,0xe1eeff,0,6,3,12,.2,2,true)
box(env,0x17182a,0,-3,0,30,1,30,true)
const generator=new T.PMREMGenerator(renderer)
world.environment=generator.fromScene(env).texture;generator.dispose?.()
const road=new T.Group();world.add(road)
box(road,0x25283b,0,-.15,-110,90,.3,320)
const pieces=[]
for(let i=0;i<30;i++){
 let a=new T.Group();road.add(a);pieces.push(a)
 for(let x of [-4.5,0,4.5])box(a,0xcac5d6,x,.008,0,.105,.012,4,true)
 for(let side of [-1,1]){
 box(a,0xffc15b,side*8.7,.01,0,.14,.01,10,true)
 box(a,0x494864,side*9.5,.38,0,.5,.76,10)
 box(a,0xff844e,side*9.22,.65,0,.04,.09,9.7,true)
 if(i%3===0){
 box(a,0x21233d,side*10,4,0,.16,8,.16)
 box(a,0xfff4d5,side*8.55,8,0,3.1,.14,.32,true)}
 }}
// Repeat a 30 m module so posts and dashes wrap at the same point.
const strips=new T.InstancedMesh(cube,new T.MeshBasicMaterial(),400)
let stripCount=0
pieces.forEach((a,i)=>{
 a.position.z=25-i*10;a.updateMatrixWorld()
 for(const b of a.children){
 strips.setMatrixAt(stripCount,b.matrixWorld)
 strips.setColorAt(stripCount++,b.material.color)
 }
 road.remove(a)
})
strips.count=stripCount;road.add(strips)
// Batch the skyline into one draw call.
const towers=new T.InstancedMesh(cube,new T.MeshBasicMaterial(),2400)
let index=0,seed=97
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function block(x,y,z,w,h,d,c){
 towers.setMatrixAt(index,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));towers.setColorAt(index++,new T.Color(c))}
for(let i=0;i<100;i++){
 let side=i%2?1:-1,x=side*(23+random()*65),z=17-random()*238,h=6+random()*random()*54
 block(x,h/2,z,9,h,9,i%3?0x202443:0x383659)
 for(let y=2;y<h;y+=2.8){
 block(x-side*4.52,y,z,.06,.23,7,i%4?0xffb878:0x7acfff)
 block(x,y,z+4.52,7,.24,.05,i%4?0xffb878:0x7acfff)}
}
towers.count=index;world.add(towers)
const farCity=towers.clone();world.add(farCity)
const wheel=new T.CylinderGeometry(.38,.38,.32,24),tire=new T.MeshStandardMaterial({color:0x10121c})
function vehicle(id){
 const a=new T.Group(),c=specs[id]?.[5]??0x172340
 box(a,c,0,.58,0,1.94,.58,4.42)
 box(a,0x101625,0,.31,0,2,.12,4.51)
 box(a,0x132039,0,1.04,.18,1.67,.49,2.16)
 box(a,c,0,1.31,.18,1.68,.08,1.94)
 for(const side of [-1,1]){
 box(a,0xff203c,side*.59,.71,2.22,.69,.115,.06,true)
 box(a,0xf3ffff,side*.61,.7,-2.22,.61,.14,.06,true)
 box(a,c,side*.81,1,.35,.065,.56,.11)
 box(a,c,side*.66,.95,1.84,.09,.33,.11)
 for(const z of [-1.39,1.39]){
 let w=new T.Mesh(wheel,tire);w.rotation.z=Math.PI/2;w.position.set(side*.89,.38,z);a.add(w)
 const rim=w.clone();rim.material=mats.get(c+'-false');rim.scale.set(.6,1.08,.6);a.add(rim)}
 }
 box(a,c,0,1.13,1.86,2,.07,.32)
 box(a,0xe7edff,0,.5,2.23,.44,.14,.04,true)
 if(id<8){
 const profile=[1.08,.93,.9,1.12,.87,.8,.83,.86][id]
 a.scale.set([1,.98,.99,1.06,1.04,1.08,1.05,1.08][id],profile,1)
 if(id%2===1)for(const side of [-1,1])box(a,0x151c28,side*.29,.88,-1.65,.22,.03,1.08)
 if(id>=4)for(const side of [-1,1])box(a,0x0a101e,side*.98,.58,.48,.07,.37,.82)
 }
 return a
}
const templates=new Map()
function parseTraffic(buf){
 const length=new Uint32Array(buf,0,1)[0],data=new Float32Array(buf,4,length)
 const g=new T.BufferGeometry(),pos=[],rgb=[]
 for(let i=0;i<length;i+=6){
 pos.push(data[i],data[i+1],data[i+2]);rgb.push(data[i+3],data[i+4],data[i+5])
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(new T.BufferAttribute(new Uint32Array(buf,4+4*length),1))
 g.computeVertexNormals();g.computeBoundingSphere()
 return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.35}))
}
function loadTraffic(n){
 if(!originals&&n!==5)return Promise.resolve(createCustomVehicle(n,true))
 if(!templates.has(n))templates.set(n,fetch('public/vehicles/traffic/traffic-'+n+'.bin').then(r=>{
 if(!r.ok)throw Error('Traffic unavailable: '+r.status)
 return r.arrayBuffer()
 }).then(parseTraffic).catch(e=>{templates.delete(n);console.error('Failed to load traffic-5.bin:',e);throw e}))
 return templates.get(n)
}
function civilian(n){
 const root=mount(n)
 if(n===5||originals)loadTraffic(n).then(mesh=>swap(root,mesh.clone())).catch(()=>{})
 return root
}
function mount(id){
 const root=new T.Group();world.add(root)
 root.body=GLB_IDS.has(id)?vehicle(id):createCustomVehicle(id)
 root.add(root.body)
 root.add(shadow.clone())
 return root
}
let traffic=[],fleet=[],camX=0,acc=0,quality=1.2,avg=1/60,check=0
let id=0,mode=0,player,actors=[],run=false,s,keys={},time=0,hit=0,turn=0,drag=null
const loader=new GLTFLoader(),cache=new Map()
async function model(i){
 if(!GLB_IDS.has(i))return createCustomVehicle(i)
 const url='public/vehicles/'+(i>=8?'police':'playable')+'/'+i+'.glb'
 if(!cache.has(i))cache.set(i,loader.loadAsync(url).then(({scene})=>{
 // Batch static meshes sharing a material, preserving separate glass and paint.
 scene.updateMatrixWorld(true)
 const batches=new Map()
 scene.traverse(m=>{
 if(!m.isMesh||m.isSkinnedMesh||m.isInstancedMesh||m.morphTargetInfluences||Array.isArray(m.material)||m.matrixWorld.determinant()<0)return
 const key=m.material.uuid+Object.keys(m.geometry.attributes).sort().join()+!!m.geometry.index
 if(!batches.has(key))batches.set(key,[])
 batches.get(key).push(m)
 })
 for(const group of batches.values()){
 if(group.length<4||group.some(m=>m.children.length))continue
 const merged=mergeGeometries(group.map(m=>m.geometry.clone().applyMatrix4(m.matrixWorld)))
 if(!merged)continue
 group.forEach(m=>m.removeFromParent())
 scene.add(new T.Mesh(merged,group[0].material))
 }
 const b=new T.Box3().setFromObject(scene),mid=b.getCenter(new T.Vector3()),scale=4.55/(b.max.z-b.min.z)
 const root=new T.Group();root.scale.setScalar(scale);root.rotation.y=Math.PI
 scene.position.sub(new T.Vector3(mid.x,b.min.y,mid.z));root.add(scene)
 scene.traverse(o=>{if(o.isMesh&&o.material.transmission){o.material.transmission=0;o.material.transparent=true;o.material.opacity=.42}})
 return root
 }).catch(err=>{cache.delete(i);throw err}))
 const asset=await cache.get(i)
 if(i<8&&i!==id)return
 return asset.clone()
}
function release(root){
 root.traverse(m=>{if(m.isMesh){m.geometry.dispose();for(const t of Object.values(m.material))if(t?.isTexture)t.dispose();m.material.dispose()}})
}
function swap(root,obj){if(obj){root.remove(root.body);root.body=obj;root.add(obj)}}
// Fit a draped grid to the highest points of each longitudinal slice.
const cloth=new T.Mesh(new T.PlaneGeometry(1,1,56,88),
 new T.MeshStandardMaterial({color:0x524f53,roughness:.51,metalness:.19,transparent:true,side:T.DoubleSide}))
cloth.frustumCulled=false
platform.add(cloth)
const fabric=cloth.geometry.attributes.position
const profile=new Float32Array(89)
const surface=new Float32Array(89*57)
const ease=T.MathUtils.smoothstep
function coverHeight(x,z){
 if(!loaded)return 1.52
 const r=Math.max(0,Math.min(87.999,(z+2.65)*88/5.3))
 const c=Math.max(0,Math.min(55.999,x*22+28))
 const index=Math.floor(r)*57+Math.floor(c)
 const u=c%1,v=r%1
 return (surface[index]*(1-u)+surface[index+1]*u)*(1-v)+(surface[index+57]*(1-u)+surface[index+58]*u)*v
}
let half=1.13,opening=0,automatic=false,loaded=false,previous=-1
function fitCover(body){
 profile.fill(0);surface.fill(0);half=1.02
 const point=new T.Vector3()
 body.updateWorldMatrix(true,true)
 const inverse=body.parent.matrixWorld.clone().invert()
 body.traverse(node=>{
 if(!node.isMesh)return
 const matrix=new T.Matrix4().multiplyMatrices(inverse,node.matrixWorld)
 const pos=node.geometry.attributes.position
 for(let i=0;i<pos.count;i++){
 point.fromBufferAttribute(pos,i).applyMatrix4(matrix)
 const slice=Math.round((point.z+2.65)*88/5.3)
 if(slice<0||slice>88)continue
 profile[slice]=Math.max(profile[slice],point.y+.075)
 const col=Math.max(0,Math.min(56,Math.round(point.x*22+28)))
 const n=slice*57+col
 surface[n]=Math.max(surface[n],point.y+.095)
 half=Math.max(half,Math.abs(point.x)+.055)
 }
 })
 // Spread roof and mirror support across adjacent cells, then relax creases.
 for(const stride of [1,57]){
 for(let pass=0;pass<2;pass++){
 const dir=pass?-stride:stride
 for(let k=0;k<surface.length;k++){
 const n=pass?surface.length-1-k:k,prev=n-dir
 if(prev<0||prev>=surface.length||stride===1&&Math.floor(prev/57)!==Math.floor(n/57))continue
 surface[n]=Math.max(surface[n],surface[prev]-(stride===1?.049:.052))
 }
 }
 }
 const samples=profile.slice()
 for(let j=0;j<89;j++){
 for(let k=0;k<89;k++)profile[j]=Math.max(profile[j],samples[k]-Math.max(0,Math.abs(k-j)-2)*.044)
 }
 for(let n=0;n<surface.length;n++)surface[n]=Math.max(surface[n],profile[Math.floor(n/57)]-.32)
 for(let pass=0;pass<5;pass++){
 const copy=surface.slice()
 for(let n=58;n<surface.length-58;n++)surface[n]=.5*copy[n]+.125*(copy[n-1]+copy[n+1]+copy[n-57]+copy[n+57])
 }
 previous=-1
}
function unveil(dt){
 if(automatic&&loaded&&!$('panel').open){
 opening=Math.min(1,opening+dt/2.95)
 if(opening===1)automatic=false
 }
 const t=opening
 cloth.visible=loaded&&t<1
 cloth.rotation.y=player.rotation.y
 if(previous===t)return
 previous=t
 $('reveal').value=Math.round(t*1000)
 $('reveal').hidden=t>=1||!loaded
 const label=!loaded?'Loading…':automatic?'Skip':t>=1?'↻  Replay':'▷  Reveal'
 if($('replay').textContent!==label)$('replay').textContent=label
 cloth.material.opacity=1-ease(t,.94,1)
 if(t>=1||!loaded)return
 // Pull the front hem over the hood. Behind the trunk, gravity
 // gathers the surplus into overlapping pleats instead of lifting it skyward.
 const pull=6.3*ease(t,.055,.995)
 const tension=ease(t,.02,.24)
 for(let j=0;j<=88;j++){
 const start=5.3*(j/88-.5)
 const endSkirt=ease(Math.abs(start),2.32,2.65)
 for(let i=0;i<=56;i++){
 const u=i/28-1,edge=Math.abs(u)
 const side=ease(edge,.74,1)
 const lag=tension*(.47*edge*edge+.11*u+.045*Math.sin(6*u))
 const slide=Math.max(0,pull-lag)
 const z=start+slide
 const excess=Math.max(0,z-2.34)
 const bunch=ease(excess,0,1.45)
 const folds=Math.sin(start*10+3*u)+.48*Math.sin(19*start-5*u)
 const ripple=Math.sin(12*u+start*2.7+slide*1.4)
 const x=u*(half+.38)+side*(.055*folds+.04*Math.sin(6*z))
 const leading=ease(slide,0,.36)*(1-ease(start,-2.65,-1.6))
 const skirt=Math.max(side*(1-.44*leading),endSkirt*(start<0?1-ease(slide,0,.32):1))
 const rest=coverHeight(x,z)+.012*folds+.012*ripple
 const raised=.023+(1-skirt)*rest+leading*(.13+.028*ripple+.065*(1-edge*edge))+.018*side*(1+folds*.6)
 const pleat=excess*6.5+u*2.6+folds*.5
 const pile=.065+.035*(1+Math.sin(pleat))+.026*(1+ripple)+.022*excess
 const y=raised*(1-bunch)+pile*bunch
 const back=z-excess*.77+.09*bunch*Math.sin(pleat)+.025*endSkirt*ripple
 fabric.setXYZ(j*57+i,x*(1-.34*bunch)+.09*bunch*folds,y,back)
 }
 }
 fabric.needsUpdate=true;cloth.geometry.computeVertexNormals()
}
function ready(){
 fitCover(player.body)
 loaded=true;player.visible=true;$('start').disabled=showPolice
 $('replay').disabled=$('reveal').disabled=false
 opening=reduced||s||showPolice?1:0;automatic=opening===0
}
$('replay').onclick=()=>{if(automatic){opening=1;automatic=false}else{if(opening>=1)opening=0;automatic=true}previous=-1}
$('reveal').oninput=e=>{automatic=false;opening=Number(e.target.value)/1000;previous=-1}

let loadTimer,showPolice=false,unitIndex=0
const namesPolice=originals?['Dodge Charger SRT','Dodge Viper GTS','Lamborghini Diablo SV']:['Nova Bay Interceptor','Nova Bay Viper Patrol','Nova Bay Diablo Pursuit']
const unitButtons=namesPolice.map((name,i)=>{
 const b=$('unit'+i)
 b.onclick=()=>select(i)
 return b
})
function level(police){
 if(s||showPolice===police)return
 showPolice=police
 $('garage').setAttribute('data-police',police)
 $('civil').setAttribute('aria-pressed',!police)
 $('police').setAttribute('aria-pressed',police)
 for(const k of ['picker','races','start','spec'])$(k).hidden=police
 for(const k of ['unit','fleetPanel','returnGarage','viewOnly'])$(k).hidden=!police
 rimLight.color.set(police?0x639cff:0xffc487)
 select(police?unitIndex:id)
}
$('civil').onclick=$('returnGarage').onclick=()=>level(false)
$('police').onclick=()=>level(true)
function browse(delta){select((showPolice?unitIndex:id)+delta)}

function select(i){
 clearTimeout(loadTimer)
 loaded=automatic=false;opening=0;previous=-1
 $('replay').disabled=$('reveal').disabled=true
 profile.fill(1.49);half=1.16
 if(showPolice){
 unitIndex=(i+3)%3
 unitButtons.forEach((b,j)=>b.setAttribute('aria-pressed',unitIndex===j))
 $('count').textContent='POLICE   /   0'+(unitIndex+1)+' — 03'
 $('unit').textContent=['Patrol','Highway patrol','Interceptor'][unitIndex]
 $('nameplate').textContent=namesPolice[unitIndex]
 }else{
 if(id!==(i+8)%8&&cache.has(id)){
 const old=cache.get(id);cache.delete(id);old.then(release).catch(()=>{})
 }
 id=(i+8)%8;cars.selectedIndex=id
 $('count').textContent='GARAGE   /   0'+(id+1)+' — 08'
 $('nameplate').textContent=cars.value
 }
 const displayId=showPolice?8+unitIndex:id
 $('nameplate').animate?.([{transform:'translateY(12px)',opacity:.25},{transform:'translateY(0)',opacity:1}],{duration:reduced?0:380,easing:'ease-out'})
 let [m,p,,,v]=specs[id]
 $('limit').textContent=v;$('power').textContent=p;$('mass').textContent=m.toLocaleString('en-US')
 if(player)world.remove(player)
 for(const key of cache.keys())if(key>=8&&key!==displayId){
   const old=cache.get(key);cache.delete(key);old.then(release).catch(()=>{})
 }
 let target=player=mount(displayId);turn=0;target.rotation.y=2.27;target.visible=!GLB_IDS.has(displayId)
 $('start').disabled=true;$('status').textContent=GLB_IDS.has(displayId)?'Loading 3D model…':'Drag the car to rotate'
 if(!GLB_IDS.has(displayId)){ready();return}
 loadTimer=setTimeout(()=>model(displayId).then(obj=>{if(player===target){swap(target,obj);ready();$('status').textContent='Drag the car to rotate'}}).catch(err=>{console.error('Vehicle model load failed:',displayId,err);if(player===target){swap(target,createCustomVehicle(displayId));ready();$('status').textContent='Model unavailable · using custom backup'}}),60)
}
const modes=[...$('modes').children]
function choose(i){
 mode=i;modes.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 $('info').textContent=['Beat three rivals over 3 km.','Dodge three patrols over 3 km. Three hits end the run.','Drive the endless expressway at your own pace.'][i]
}
modes.forEach((b,i)=>b.onclick=()=>choose(i));cars.onchange=()=>select(cars.selectedIndex)
$('prev').onclick=()=>browse(-1);$('next').onclick=()=>browse(1)
$('garage').onpointerdown=e=>{if(!e.target.closest('button,select,a,input,label,.picker'))drag=e.clientX}
window.onpointermove=e=>{if(drag!==null){turn+=(e.clientX-drag)*.012;drag=e.clientX}}
window.onpointercancel=window.onpointerup=()=>drag=null
function clear(){fleet=[];traffic.forEach(a=>world.remove(a.root));traffic=[];actors.forEach(a=>world.remove(a.root));actors=[]}
function start(){
 if(!loaded||showPolice||id>=8)return
 player.visible=true;drag=null;opening=1;automatic=false;previous=-1;clear();camX=acc=0;player.rotation.set(0,0,0);s={v:0,d:0,x:0,dx:0,fuel:5,px:0,pd:0};time=hit=0;keys={};run=true
 $('event').textContent=['Sprint','Pursuit','Cruise'][mode]+'  /  Nova Bay'
 $('distance').hidden=mode===2
 lastHud=-Infinity
 $('garage').hidden=true;$('hud').hidden=false
 const pool=[1,3,4,5].filter(n=>n!==id)
 if(mode!==1)for(let i=0;i<5;i++)traffic.push({root:civilian(pool[(i+1)%pool.length]),d:140+i*95,x:[2,-6,6,-2,2][i],v:16+i*2})
 if(mode!==2)for(let i=0;i<3;i++){
 let police=mode===1,n=police?8+i:pool[i],root=police?mount(n):civilian(n)
 let a={root,d:police?80+i*95:7+i*4,x:[-6,-2,6][i],v:police?19:0}
 actors.push(a)
 if(police){
 a.light=box(root,0xff1535,0,1.63,0,1.2,.14,.25,true)
 model(n).then(obj=>swap(root,obj)).catch(()=>{})
 }
 }
 fleet=actors.concat(traffic)
 for(const a of fleet){a.px=a.x;a.pd=a.d}
}
$('start').onclick=start
function panel(title,msg,action){
 run=false;keys={};$('title').textContent=title;$('message').textContent=msg
 $('resume').textContent=action;$('resume').onclick=()=>{$('panel').close();if(action==='Retry')start();else if(action==='Resume')run=true}
 $('attribution').hidden=action!=='Close'||!demo
 $('back').hidden=action==='Close'
 $('panel').showModal()
}
$('panel').oncancel=e=>{e.preventDefault();$('resume').click()}
$('help').onclick=()=>panel('Controls','WASD or arrows to steer, accelerate and brake. Hold Shift for up to five seconds of boost. Use ← and → to browse either level. Level 2 is a view-only police showroom. Press P to pause and F to toggle estimated FPS. On touchscreens hold Gas and steer with the arrows. Vehicle stats are estimates.','Close')
$('back').onclick=()=>{$('panel').close();clear();player.rotation.set(0,2.27+turn,0);s=null;run=false;$('garage').hidden=false;$('hud').hidden=true}
function pause(){if(run)panel('Paused','Nova Bay Expressway','Resume')}
$('pause').onclick=pause;window.onblur=pause
const bindings={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',ShiftLeft:'boost',ShiftRight:'boost'}
let stats=false
window.onkeydown=e=>{
 if(e.target?.tagName==='INPUT')return
 if(!s&&!$('panel').open&&e.target?.tagName!=='SELECT'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
 if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();browse(e.code==='ArrowRight'?1:-1);return}
 }
 if(run){if(e.code==='KeyF'&&!e.repeat)stats=!stats;if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();pause()}else if(bindings[e.code]){e.preventDefault();keys[bindings[e.code]]=true}}}
window.onkeyup=e=>keys[bindings[e.code]]=false
document.querySelectorAll('[data-k]').forEach(b=>{
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.k]=true}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>keys[b.dataset.k]=false
})
function collision(a){
 const gap=a.d-s.d,side=a.x-s.x
 if(Math.abs(gap)>5||Math.abs(side)>2.3)a.touched=false
 if(Math.abs(gap)>=4.45||Math.abs(side)>=2.02)return
 if(!a.touched){
 hit++;a.touched=true
 const closing=Math.max(0,(s.v-a.v)*Math.sign(gap))
 if(gap>0)s.v=Math.max(0,s.v-.72*closing)
 s.dx=(side>0?-1:1)*Math.min(4,1+closing*.12)
 }
 if(gap>0&&gap>2.6){s.d=a.d-4.45;s.v=Math.min(a.v,s.v)}
 else if(gap< -2.6){a.d=s.d-4.45;a.v=Math.min(a.v,s.v)}
 else s.x=Math.max(-8,Math.min(8,a.x+(side>0?-2.02:2.02)))
}
function tick(dt){
 s.px=s.x;s.pd=s.d
 for(const a of fleet){a.px=a.x;a.pd=a.d}
 step(s,id,keys,dt);time+=dt
 traffic.forEach((a,i)=>{
 a.v=Math.min(16+i*2,a.v+2*dt)
 a.d+=a.v*dt
 if(a.d<s.d-12||a.d>s.d+620){a.d=s.d+440+i*24;a.x=4*Math.floor(random()*4)-6;a.touched=false;a.pd=a.d;a.px=a.x}
 collision(a)
 })
 actors.forEach((a,i)=>{
 if(mode===0)a.v=Math.min(46+4*i,a.v+dt*(5+i*.4))
 else{
 a.v=Math.min(19,a.v+3*dt)
 if(a.d-s.d<90)a.x+=Math.sign(s.x-a.x)*dt*(1.2+i*.4) * Math.min(1,Math.max(0,(a.d-s.d-18)/20))
 a.light.material.color.set(Math.floor(time*6+i)%2?0xff1030:0x1888ff)
 }
 a.d+=dt*a.v
 collision(a)
 if(mode&&a.d<s.d-12){a.d=s.d+170+i*30;a.x=random()*14-7;a.touched=false;a.pd=a.d;a.px=a.x}
 })
 if(mode!==2&&(s.d>=3000||mode&&hit>=3)){
 const rank=1+actors.filter(a=>a.d>s.d).length
 const win=mode?hit<3:rank===1
 let key='vd-'+mode+'-'+cars.value,best=''
 try{if(win){let t=Math.min(Number(localStorage.getItem(key))||Infinity,time);localStorage.setItem(key,t);best=' · Best '+t.toFixed(2)+' s'}}catch{}
 panel(mode?(win?'Escaped':'Busted'):'Place '+rank+' / 4',cars.value+' · '+time.toFixed(2)+' s'+best,'Retry')
 }
}
let lastHud=-Infinity,displayRace=null
const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
function setScene(racing){
 displayRace=racing
 road.visible=towers.visible=farCity.visible=racing
 platform.visible=!racing
 world.background=racing?sunset:studioMap
 if(racing)camera.clearViewOffset()
 else{
 const tall=camera.aspect<=1
 camera.setViewOffset(innerWidth,innerHeight,tall?0:-innerWidth*.18,innerHeight*(tall?-.022:.04),innerWidth,innerHeight)
 }
}
function resize(){
 camera.aspect=innerWidth/innerHeight
 backdrop(camera.aspect<=1);setScene(!!s);camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,quality,Math.sqrt(2500000/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight)
}
window.onresize=resize;resize();select(0);choose(0)
if(typeof location!=='undefined'&&location.protocol?.startsWith('http'))loadTraffic(5).catch(()=>{})
renderer.compile?.(world,camera)
document.onvisibilitychange=()=>{if(document.hidden)pause();last=performance.now()}
renderer.domElement?.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();$('message').textContent='Graphics interrupted. Wait for the browser to restore the display.'})
renderer.domElement?.addEventListener('webglcontextrestored',()=>{if(s)$('message').textContent='Display restored. Resume when ready.'})
let last=performance.now(),lastDraw=-Infinity
const fixed=1/120
function frame(now){
 if(!run&&now-lastDraw<(s?95:drag===null&&!automatic?30:0)&&displayRace===!!s){requestAnimationFrame(frame);return}
 lastDraw=now
 const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now
 if(run){
 avg+=(dt-avg)*.05
 if(now-check>2500){
 check=now
 const next=avg>.023?Math.max(.7,quality-.15):avg<.0175?Math.min(1.2,quality+.1):quality
 if(quality!==next){quality=next;resize()}
 }
 acc+=dt
 while(run&&acc+1e-10>=fixed){tick(fixed);acc-=fixed}
 }
 if(displayRace!==!!s)setScene(!!s)
 if(s){
 const t=Math.min(1,Math.max(0,acc/fixed))
 const x=T.MathUtils.lerp(s.px,s.x,t),d=T.MathUtils.lerp(s.pd,s.d,t)
 const follow=1-Math.exp(-dt*10)
 player.position.set(x,0,0)
 player.rotation.y+=(-Math.atan2(s.dx,Math.max(12,s.v))-player.rotation.y)*follow
 player.rotation.z+=((s.ay||0)*.003-player.rotation.z)*follow
 player.rotation.x+=((s.ax||0)*.0018-player.rotation.x)*follow
 player.traverse(o=>{if(o.userData?.isWheel)o.rotation.x-=(s.v*dt)/.36})
 camX+=(x-camX)*follow
 camera.position.set(camX,3.15,7.6+s.v*.006);camera.lookAt(camX*.7+x*.3,.65,-4)
 strips.position.z=d%30
 towers.position.z=d%240;farCity.position.z=towers.position.z-240
 for(const a of fleet){
 const z=d-T.MathUtils.lerp(a.pd,a.d,t)
 a.root.visible=z<9&&z>-225
 a.root.position.set(T.MathUtils.lerp(a.px,a.x,t),0,z)
 }
 if(now-lastHud>=65||!run){
 lastHud=now
 $('speed').textContent=Math.round(s.v*3.6)
 $('distance').value=Math.min(3000,s.d);$('nitro').value=s.fuel
 const length=mode===2?(s.d/1000).toFixed(2)+' km':Math.max(0,Math.ceil(3000-s.d))+' m left'
 const place=mode===1?'Hits '+hit+' / 3':mode===0?'Place '+(1+actors.filter(a=>a.d>s.d).length)+' / 4':''
 $('progress').textContent=length+'   ·   '+time.toFixed(1)+' s'+(place?'\n'+place:'')+(stats?'   ·   '+Math.round(1/avg)+' FPS':'')
 }
 }else{
 const tall=camera.aspect<=1
 const distance=tall?Math.max(7.7,6.15/camera.aspect):Math.max(5.5,10/camera.aspect)
 camera.position.set(0,.83+distance*.114,distance)
 camera.lookAt(0,.72,0)
 player.position.set(0,0,0)
 const angle=2.27+turn+(reduced||drag!==null||turn!==0?0:Math.sin(now*.00048)*.21)
 player.rotation.y+=(angle-player.rotation.y)*(reduced?1:1-Math.exp(-dt*14))
 unveil(dt)
 strips.position.z=towers.position.z=0;farCity.position.z=-240
 }
 renderer.render(world,camera)
 requestAnimationFrame(frame)
}
frame(last)
