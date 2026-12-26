import assert from 'node:assert/strict'
import {step,specs} from './physics.js'
import fs from 'node:fs'
import * as Three from './vendor/three.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
const checkOriginals=process.argv.includes('--originals')
const productionAssets=[
 'public/vehicles/playable/0.glb',
 'public/vehicles/playable/2.glb',
 'public/vehicles/playable/5.glb',
 'public/vehicles/playable/6.glb',
 'public/vehicles/traffic/traffic-5.bin'
]
if(checkOriginals){
 const manifest=JSON.parse(fs.readFileSync('dist/assets-manifest.json'))
 assert.equal(manifest.vehicles.length,11)
 assert(fs.readFileSync('dist/index.html','utf8').includes('data-originals="true"'))
 for(const v of manifest.vehicles){
   const file='public/vehicles/'+(v.playable?'playable':'police')+'/'+v.id+'.glb'
   assert.equal(file,v.modelPath)
   assert(fs.readFileSync('dist/'+file).equals(fs.readFileSync(fs.existsSync(v.localDemoPath)?v.localDemoPath:v.modelPath)),file)
   productionAssets.push(file)
 }
}
for(const path of productionAssets){
 if(checkOriginals)continue
 const bytes=fs.readFileSync(path)
 assert(bytes.length>12,path)
 if(path.endsWith('.glb'))assert.equal(bytes.readUInt32LE(0),0x46546c67,path)
}
for(let id=0;id<8;id++){
 const s={x:0,dx:0,d:0,v:0,fuel:5}
 for(let i=0;i<9000;i++)step(s,id,{up:true,boost:true},1/90)
 assert(s.d>3000&&s.v<=specs[id][4]/3.6&&s.fuel===0)
 for(let i=0;i<1800;i++)step(s,id,{down:true},1/90)
 assert.equal(s.v,0)
}
const T={...Three,WebGLRenderer:class{setPixelRatio(){}setSize(){}render(){}},PMREMGenerator:class{fromScene(){return {}}}}
const make=()=>({setAttribute(){},close(){},showModal(){},click(){this.onclick()},children:[]})
const els=new Proxy({modes:{children:[make(),make(),make()]}},{get:(m,k)=>m[k]??=make()})
const document={documentElement:{dataset:{originals:String(checkOriginals)}},getElementById:i=>els[i],querySelector:()=>null,querySelectorAll:()=>[],body:{append(){}},createElement:()=>({getContext:()=>({save(){},restore(){},translate(){},rotate(){},scale(){},createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},arc(){},fill(){}})})}
const window={}
const game=fs.readFileSync(checkOriginals?'dist/game.js':'game.js','utf8').replace(/^import .*$/gm,'')
class TestGLTFLoader{
 async loadAsync(url){
  assert(productionAssets.includes(url),url)
  const scene=new Three.Group()
  scene.add(new Three.Mesh(new Three.BoxGeometry(2,1,4),new Three.MeshStandardMaterial()))
  return{scene}
 }
}
const requestedAssets=[]
const fetch=async url=>{
 assert(checkOriginals?/traffic-[1345]\.bin$/.test(url):url==='public/vehicles/traffic/traffic-5.bin')
 requestedAssets.push(url)
 const bytes=fs.readFileSync(checkOriginals?'dist/'+url:url)
 return{ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}
}
const api=Function('T','mergeGeometries','document','window','specs','step','GLTFLoader','createCustomVehicle','requestAnimationFrame','innerWidth','innerHeight','devicePixelRatio','fetch',game+';return {cloth,platform,unveil,tick,frame,parseTraffic,loadTraffic,collision,state:()=>({run,s,id,actors,player,hit,traffic,world,loaded})}')(T,mergeGeometries,document,window,specs,step,TestGLTFLoader,()=>new Three.Group(),()=>{},1280,720,1,fetch)
const waitForModel=async()=>{
 for(let attempt=0;attempt<100&&!api.state().loaded;attempt++)await new Promise(resolve=>setTimeout(resolve,10))
 assert(api.state().loaded,'Selected showroom vehicle did not load')
}
for(let i=0;i<8;i++){
 els.cars.selectedIndex=i;els.cars.onchange()
 if(checkOriginals||[0,2,5,6].includes(i)){
   assert(els.start.disabled)
   els.start.click()
   assert(!api.state().run)
 }
 await waitForModel()
 assert(!els.start.disabled)
 els.start.click()
 assert.equal(api.state().id,i);assert.equal(api.state().actors.length,3)
 window.onkeydown({code:'KeyW',preventDefault(){}})
 for(let j=0;j<13500&&api.state().run;j++)api.tick(1/90)
 assert(api.state().s.d>=3000);assert(!api.state().run)
 els.back.click()
}
els.modes.children[1].click();els.start.click()
assert(api.state().actors.every(a=>a.light))
els.pause.click();assert(!api.state().run);els.resume.click();assert(api.state().run)
els.back.click();els.modes.children[2].click();els.start.click();assert(!api.state().actors.length)
api.frame(performance.now())
console.log('Physics, eight selections, sprint finish, patrols, pause/resume and cruise passed with mocked DOM and renderer.')
const hasDemo=fs.existsSync('models/0.glb')
if(hasDemo)for(const n of [1,3,4,5]){
 const b=fs.readFileSync('models/traffic-'+n+'.bin')
 const mesh=api.parseTraffic(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))
 const g=mesh.geometry
 assert(g.boundingSphere.radius>2&&g.boundingSphere.radius<3.5)
 assert(g.index.count%3===0&&g.index.count<150000)
 assert(g.index.array.every(i=>i<g.attributes.position.count))
 assert(g.attributes.normal.array.every(Number.isFinite))
}
for(let i=0;i<8;i++){
 const s={v:35,d:0,x:0,dx:0,fuel:5}
 for(let j=0;j<40;j++)step(s,i,{down:true,right:true},1/120)
 assert(s.dx>0&&s.v<34)
 for(let j=0;j<600;j++)step(s,i,{down:true},1/120)
 assert.equal(s.v,0);assert(Math.abs(s.x)<=8)
 for(let j=0;j<24000;j++){
 step(s,i,{up:true,right:j%755<300,left:j%755>=400,boost:j%7===0},1/120)
 assert(Number.isFinite(s.d)&&Math.abs(s.x)<=8&&s.v>=0&&s.fuel>=0)
 }
}
let now=performance.now()+1000
const distances=[]
for(const rate of [30,60,90,120,144]){
 els.back.click();api.frame(now);els.start.click()
 api.state().traffic.length=0
 window.onkeydown({code:'KeyW',preventDefault(){}})
 for(let j=1;j<=rate*8;j++)api.frame(now+j*1000/rate)
 now+=8000
 distances.push(api.state().s.d)
}
console.log('8s distance in m, 30/60/90/120/144Hz',distances)
assert(Math.max(...distances)-Math.min(...distances)<.01)
const state=api.state(),a={x:0,d:state.s.d+4,v:12}
api.collision(a);api.collision(a);assert.equal(api.state().hit,1)
els.back.click()
const count=state.world.children.length
for(let i=0;i<120;i++){
 els.modes.children[i%3].click();els.start.click()
 for(let j=0;j<60;j++)api.tick(1/120)
 els.back.click();assert.equal(state.world.children.length,count)
}
console.log(hasDemo?'Traffic geometry passed.':'Local demo geometry skipped.','Corner braking, bounds, collision debounce and 120 restart cycles passed.')
const html=fs.readFileSync('index.html','utf8')
for(const [,id] of game.matchAll(/\$\('([^']+)'\)/g))assert(html.includes('id="'+id+'"'),id)
for(let i=0;i<64;i++)els.next.click()
await waitForModel()
assert.equal(api.state().id,7)
assert.equal(api.state().world.children.length,count)
for(const [i,label] of ['Sprint','Pursuit','Cruise'].entries()){
 els.modes.children[i].click();els.start.click();now+=50;api.frame(now)
 assert(els.event.textContent.includes(label))
 assert.equal(els.distance.hidden,i===2)
 assert.equal(els.nitro.value,5)
 document.hidden=true;document.onvisibilitychange()
 assert(!api.state().run)
 document.hidden=false;document.onvisibilitychange()
 assert(!api.state().run)
 els.resume.click();assert(api.state().run)
 els.pause.click();els.back.click();now+=100;api.frame(now)
 assert.equal(els.garage.hidden,false)
}
console.log('Control IDs, 64 garage switches, HUD modes, visibility pause and return checks passed.')
for(let i=0;i<8;i++){
 els.next.click()
 await waitForModel()
 for(const amount of [0,250,500,750,1000]){
 els.reveal.oninput({target:{value:amount}})
 api.unveil(.016)
 assert.equal(api.cloth.visible,amount<1000)
 assert(api.cloth.geometry.attributes.position.array.every(Number.isFinite))
 }
 els.replay.click();api.unveil(.05);assert(api.cloth.visible)
 els.start.click();now+=100;api.frame(now);assert(!api.platform.visible)
 els.pause.click();els.back.click();now+=100;api.frame(now);assert(!api.cloth.visible)
}
console.log('Reveal, slider, replay and mid-reveal start passed.')
els.next.click()
await waitForModel()
api.unveil(.02)
assert.equal(els.replay.textContent,'Skip')
els.replay.click();api.unveil(.01)
assert(els.reveal.hidden&&!api.cloth.visible)
els.replay.click()
for(let i=0;i<180;i++)api.unveil(1/60)
assert.equal(els.replay.textContent,'↻  Replay')
assert(els.reveal.hidden&&!api.cloth.visible)
els.help.click();assert(els.back.hidden);els.resume.click()
console.log('Skip, replay completion and controls panel passed.')
const chosen=api.state().id
els.police.click()
for(let n=0;n<3;n++){
 els['unit'+n].click()
 await waitForModel()
 assert(els.start.hidden&&els.start.disabled&&els.races.hidden)
 els.start.click()
 assert(!api.state().run&&api.state().id===chosen)
 assert.equal(els['nameplate'].textContent,(checkOriginals?['Dodge Charger SRT','Dodge Viper GTS','Lamborghini Diablo SV']:['Nova Bay Interceptor','Nova Bay Viper Patrol','Nova Bay Diablo Pursuit'])[n])
}
els.returnGarage.click()
await waitForModel()
assert(!els.start.hidden&&!els.start.disabled&&api.state().id===chosen)
els.start.click();assert(api.state().run);els.pause.click();els.back.click()
console.log('View-only unit controls and player selection preservation passed.')
const trafficMesh=await api.loadTraffic(5)
assert(requestedAssets.includes('public/vehicles/traffic/traffic-5.bin'))
assert(trafficMesh.geometry.boundingSphere.radius>2&&trafficMesh.geometry.boundingSphere.radius<3.5)
assert(trafficMesh.geometry.index.count%3===0)
assert(trafficMesh.geometry.attributes.position.array.every(Number.isFinite))
console.log('Production GLB signatures and traffic asset loading passed.')
