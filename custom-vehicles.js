import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
import * as T from './vendor/three.js'

const shared = {
  tire: new T.MeshStandardMaterial({ color: 0x111318, roughness: 0.82, metalness: 0.08 }),
  rim: new T.MeshStandardMaterial({ color: 0xd0d6e0, roughness: 0.22, metalness: 0.88 }),
  disc: new T.MeshStandardMaterial({ color: 0x8a929e, roughness: 0.35, metalness: 0.85 }),
  caliper: new T.MeshStandardMaterial({ color: 0xe62429, roughness: 0.3, metalness: 0.5 }),
  carbon: new T.MeshStandardMaterial({ color: 0x171a21, roughness: 0.42, metalness: 0.35 }),
  chrome: new T.MeshStandardMaterial({ color: 0xe8edf5, roughness: 0.14, metalness: 0.95 }),
  glass: new T.MeshPhysicalMaterial({ color: 0x101c2e, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.89, clearcoat: 1 }),
  interior: new T.MeshStandardMaterial({ color: 0x15171e, roughness: 0.85, metalness: 0.05 }),
  headlight: new T.MeshBasicMaterial({ color: 0xf4f9ff }),
  taillight: new T.MeshBasicMaterial({ color: 0xff1e38 }),
  policeWhite: new T.MeshPhysicalMaterial({ color: 0xf2f5fa, roughness: 0.22, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }),
  policeBlack: new T.MeshPhysicalMaterial({ color: 0x12151c, roughness: 0.26, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 })
}

function paintMat(hex) {
  return new T.MeshPhysicalMaterial({
    color: hex,
    metalness: 0.62,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07
  })
}

function buildWheel(radius = 0.36, width = 0.28) {
  const g = new T.Group()
  g.userData.isWheel = true

  const tire = new T.Mesh(new T.CylinderGeometry(radius, radius, width, 24), shared.tire)
  tire.rotation.z = Math.PI / 2
  g.add(tire)

  const rim = new T.Mesh(new T.CylinderGeometry(radius * 0.75, radius * 0.75, width * 1.02, 40), shared.carbon)
  rim.rotation.z = Math.PI / 2
  g.add(rim)

  const disc = new T.Mesh(new T.CylinderGeometry(radius * 0.65, radius * 0.65, width * 1.04, 32), shared.disc)
  disc.rotation.z = Math.PI / 2
  g.add(disc)

  const caliper = new T.Mesh(new T.BoxGeometry(width * 1.06, radius * 0.36, radius * 0.26), shared.caliper)
  caliper.position.set(0, radius * 0.18, radius * 0.3)
  g.add(caliper)

  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2
    const spoke = new T.Mesh(new T.BoxGeometry(width * 1.08, radius * 1.42, 0.026), shared.rim)
    spoke.rotation.x = angle
    g.add(spoke)
  }
  for(const side of [-1,1]){
    const lip=new T.Mesh(new T.TorusGeometry(radius*.742,.012,6,48),shared.chrome)
    lip.rotation.y=Math.PI/2;lip.position.x=side*width*.545;g.add(lip)
    const hub=new T.Mesh(new T.CylinderGeometry(.061,.061,.02,20),shared.carbon)
    hub.rotation.z=Math.PI/2;hub.position.x=side*width*.55;g.add(hub)
  }
  return g
}

// Cross sections run from the centreline over the fenders and down to the sill.
function surface(parent,mat,rows,cols,point){
  const xyz=[],indices=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    xyz.push(...point(j/rows,i/cols))
    const a=j*(cols+1)+i,b=a+cols+1
    if(j<rows&&i<cols)indices.push(a,b,a+1,a+1,b,b+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mat.side=T.DoubleSide
  parent.add(new T.Mesh(geo,mat))
}
function sculpt(parent,c,paint,id,low){
  const {frontZ:f,rearZ:r,wbFront:a,wbRear:b,wheelR:R,roofY:h}=c
  const w=c.width/2,muscle=id===3||id===8,mid=id===4||id===7||id===10
  const mix=(a,b,t)=>a+(b-a)*t
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
  const width=z=>w*(1-(muscle?.09:.19)*smooth((f+.69-z)/.69)-.11*smooth((z-r+.55)/.55)-.055*Math.exp(-3*z*z))
  const deck=z=>mix(mix(c.noseY,c.hoodY,smooth((z-f)/1.35)),c.deckY,smooth((z+.7)/2.1))-(c.deckY-c.rearY)*smooth((z-b)/(r-b))
  const arch=z=>Math.min(Math.abs(z-a),Math.abs(z-b))
  function section(z,i){
    const q=width(z),y=deck(z),d=arch(z),radius=R+.048
    const lip=d<radius?R+Math.sqrt(radius**2-d*d):.155
    const crest=Math.max(y+.012,2*R+.145-.44*d*d)
    const shoulder=Math.max(crest-.09,lip+.025)
    return [[0,y],[.34*q,y-.009],[.59*q,y-.038],[.76*q,mix(y,crest,.56)],[.875*q,crest],[.96*q,crest-.024],[q,shoulder],[q*.99,mix(shoulder,lip,.45)],[q*.959,mix(shoulder,lip,.7)],[q*.98,lip],[q*.67,lip-.012]][i]
  }
  const front=mid?-1.22:muscle?-.91:-.95,back=muscle?1.28:1.65
  const topF=mid?-.48:-.22,topB=muscle?.82:.56
  function canopy(t,u){
    const z=mix(front,back,t),rise=Math.min(smooth((z-front)/(topF-front+.24)),smooth((back-z)/(back-topB+.3)))
    const y=mix(deck(z)-.035,h-.042*z*z,rise)
    return [w*(.86-.19*rise)*u,y-.066*u*u-.026*u**8,z]
  }
  const gl=shared.glass.clone()
  gl.transparent=false;gl.opacity=1;gl.color.setHex(0x172435);gl.metalness=.46;gl.roughness=.15
  surface(parent,gl,low?22:65,low?8:24,(t,u)=>canopy(t,u*2-1))
  surface(parent,c.police?shared.policeWhite:paint,12,16,(t,u)=>{
    const [x,y,z]=canopy((mix(topF+.08,topB-.04,t)-front)/(back-front),u*2-1)
    return [x,y+.012,z]
  })
  for(const side of [-1,1]){
    surface(parent,paint,low?70:190,10,(t,u)=>{
      const z=mix(f,r,t),[x,y]=section(z,Math.round(u*10))
      return [side*x,y,z]
    })
    for(const z of [f,r])surface(parent,paint,9,1,(t,u)=>{
      const [x,y]=section(z,Math.round(t*9))
      return [side*x,mix(y,.155,u),z]
    })
    function sideGlass(t,u){
      const [x,y,z]=canopy(t,1)
      return [side*mix(x,width(z)*.875,u),mix(y,deck(z)-.04,u),z]
    }
    surface(parent,gl,48,4,sideGlass)
    for(const [start,end] of [[.04,.085],[muscle?.61:.67,muscle?.645:.695],[.79,.98]]){
      surface(parent,paint,12,5,(t,u)=>{
        const [x,y,z]=sideGlass(mix(start,end,t),u)
        return [x+side*.009,y+.004,z]
      })
    }
    if(!low){
      for(const z of [a,b]){
        surface(parent,shared.carbon,48,1,(t,u)=>{
          const p=t*Math.PI,zz=z+Math.cos(p)*(R+.039)
          return [side*width(zz)*(.97-.26*u),R+Math.sin(p)*(R+.039),zz]
        })
      }
    }
  }
}
const PROFILES = {
  1: { name: 'Kuroda Supra GT', color: 0xe65322, width: 1.82, frontZ: -2.22, rearZ: 2.22, noseY: 0.56, hoodY: 0.74, roofY: 1.24, deckY: 0.92, rearY: 0.84, wbFront: -1.35, wbRear: 1.35, wheelR: 0.35, wing: 'gt', scoop: 'twin' },
  3: { name: 'Vanguard Rebel V8', color: 0xa077ff, width: 1.94, frontZ: -2.28, rearZ: 2.28, noseY: 0.68, hoodY: 0.88, roofY: 1.36, deckY: 0.98, rearY: 0.92, wbFront: -1.42, wbRear: 1.42, wheelR: 0.38, wing: 'lip', scoop: 'shaker' },
  4: { name: 'Aurelia Zenith 16', color: 0x2471fe, width: 1.96, frontZ: -2.25, rearZ: 2.25, noseY: 0.48, hoodY: 0.68, roofY: 1.18, deckY: 0.88, rearY: 0.78, wbFront: -1.38, wbRear: 1.38, wheelR: 0.36, wing: 'active', scoop: 'side' },
  7: { name: 'Veloce Orbit RS', color: 0x22caca, width: 1.98, frontZ: -2.28, rearZ: 2.28, noseY: 0.44, hoodY: 0.65, roofY: 1.15, deckY: 0.86, rearY: 0.76, wbFront: -1.4, wbRear: 1.4, wheelR: 0.36, wing: 'gt', scoop: 'fin' },
  8: { name: 'Nova Bay Interceptor', color: 0x12151c, width: 1.92, frontZ: -2.28, rearZ: 2.28, noseY: 0.66, hoodY: 0.86, roofY: 1.38, deckY: 0.98, rearY: 0.9, wbFront: -1.42, wbRear: 1.42, wheelR: 0.37, police: true, pushbar: true },
  9: { name: 'Nova Bay Viper Patrol', color: 0x12151c, width: 1.94, frontZ: -2.22, rearZ: 2.22, noseY: 0.52, hoodY: 0.72, roofY: 1.22, deckY: 0.9, rearY: 0.82, wbFront: -1.36, wbRear: 1.36, wheelR: 0.36, police: true, wing: 'lip' },
  10: { name: 'Nova Bay Diablo Pursuit', color: 0x12151c, width: 1.98, frontZ: -2.24, rearZ: 2.24, noseY: 0.44, hoodY: 0.64, roofY: 1.14, deckY: 0.86, rearY: 0.78, wbFront: -1.38, wbRear: 1.38, wheelR: 0.36, police: true, wing: 'gt' }
}

const library=new Map()
export function createCustomVehicle(id,isTraffic=false){
  const key=id+'-'+isTraffic
  if(!library.has(key))library.set(key,assemble(id,isTraffic))
  return library.get(key).clone()
}
function assemble(id,isTraffic){
  const cfg = PROFILES[id] || PROFILES[1]
  const root = new T.Group()
  const bodyMat = cfg.police ? shared.policeBlack : paintMat(cfg.color)

  sculpt(root,cfg,bodyMat,id,isTraffic)
  function panel(w,h,d,x,y,z,material) {
    const mesh = new T.Mesh(new T.BoxGeometry(w,h,d),material)
    mesh.position.set(x,y,z)
    root.add(mesh)
    return mesh
  }
  const {width,roofY,hoodY,deckY,frontZ}=cfg
  panel(width*.61,.17,.065,0,.32,frontZ-.012,shared.carbon)
  for(const side of [-1,1]){
    panel(.14,.028,.32,side*width*.48,.58,.48,shared.carbon)
    if(cfg.police){
      panel(.035,.34,1.43,side*(width/2+.041),.58,0,shared.policeWhite)
      panel(.04,.07,1.44,side*(width/2+.044),.51,0,shared.policeBlack)
      panel(.49,.105,.23,side*.26,roofY+.095,.15,new T.MeshBasicMaterial({color:side>0?0x146aff:0xff1633}))
    }
  }

  // Front splitter & rear diffuser
  const splitter = new T.Mesh(new T.BoxGeometry(cfg.width * .86, 0.045, 0.32), shared.carbon)
  splitter.position.set(0, 0.18, cfg.frontZ + 0.1)
  root.add(splitter)

  const diffuser = new T.Mesh(new T.BoxGeometry(cfg.width * .91, 0.12, 0.28), shared.carbon)
  diffuser.position.set(0, 0.22, cfg.rearZ - 0.08)
  root.add(diffuser)

  // Side skirts
  for (const side of [-1, 1]) {
    const skirt = new T.Mesh(new T.BoxGeometry(0.10, 0.08, 1.86), shared.carbon)
    skirt.position.set(side * (cfg.width * 0.445), 0.19, 0)
    root.add(skirt)

    if (!isTraffic) {
      const mirror = new T.Mesh(new T.BoxGeometry(0.18, 0.09, 0.14), bodyMat)
      mirror.position.set(side * (cfg.width * 0.47), cfg.hoodY + 0.14, -0.52)
      root.add(mirror)
      panel(.19,.038,.055,side*width*.407,cfg.hoodY+.11,-.52,shared.carbon)
      panel(.045,.13,.06,side*width*.423,cfg.hoodY+.055,-.52,shared.carbon)
    }
  }

  // Headlights & Taillights
  for (const side of [-1, 1]) {
    const hl = new T.Mesh(new T.BoxGeometry(0.35, 0.038, 0.055), shared.headlight)
    hl.position.set(side * (cfg.width * 0.29), cfg.noseY - 0.06, cfg.frontZ - 0.008)
    root.add(hl)
    panel(.41,.097,.04,side*width*.29,cfg.noseY-.062,frontZ-.01,shared.carbon)
    panel(.32,.11,.045,side*width*.325,.275,frontZ-.012,shared.carbon)
    if(!isTraffic)for(let k=0;k<3;k++)panel(.29,.009,.04,side*width*.325,.235+.04*k,frontZ-.022,shared.disc)

    const tl = new T.Mesh(new T.BoxGeometry(0.46, 0.09, 0.08), shared.taillight)
    tl.position.set(side * (cfg.width * 0.33), cfg.rearY - 0.08, cfg.rearZ - 0.005)
    root.add(tl)
  }

  // Exhaust tips
  for (const ex of [-0.52, -0.38, 0.38, 0.52]) {
    const tip = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.16, 10), shared.chrome)
    tip.rotation.x = Math.PI / 2
    tip.position.set(ex, 0.24, cfg.rearZ + 0.04)
    root.add(tip)
  }

  // Distinct aero & body details
  if (cfg.wing === 'gt') {
    const wing = new T.Mesh(new T.BoxGeometry(cfg.width + 0.06, 0.05, 0.28), shared.carbon)
    wing.position.set(0, cfg.deckY + 0.26, cfg.rearZ - 0.18)
    root.add(wing)
    for (const sx of [-0.48, 0.48]) {
      const strut = new T.Mesh(new T.BoxGeometry(0.04, 0.26, 0.16), shared.carbon)
      strut.position.set(sx, cfg.deckY + 0.13, cfg.rearZ - 0.18)
      root.add(strut)
    }
  } else if (cfg.wing === 'active' || cfg.wing === 'lip') {
    const lip = new T.Mesh(new T.BoxGeometry(cfg.width * 0.88, 0.05, 0.16), shared.carbon)
    lip.position.set(0, cfg.deckY + 0.05, cfg.rearZ - 0.12)
    root.add(lip)
  }

  if (cfg.scoop === 'shaker') {
    const scoop = new T.Mesh(new T.BoxGeometry(0.46, 0.12, 0.65), shared.carbon)
    scoop.position.set(0, cfg.hoodY + 0.06, -1.2)
    root.add(scoop)
  } else if (cfg.scoop === 'fin') {
    const fin = new T.Mesh(new T.BoxGeometry(0.04, 0.18, 0.85), shared.carbon)
    fin.position.set(0, cfg.roofY + 0.08, 0.85)
    root.add(fin)
  }

  if (cfg.pushbar) {
    const bar = new T.Mesh(new T.BoxGeometry(0.88, 0.34, 0.12), shared.carbon)
    bar.position.set(0, 0.46, cfg.frontZ - 0.06)
    root.add(bar)
  }

  // Wheels
  const track = cfg.width * 0.44
  for (const side of [-1, 1]) {
    for (const z of [cfg.wbFront, cfg.wbRear]) {
      const w = buildWheel(cfg.wheelR, 0.28)
      w.position.set(side * track, cfg.wheelR, z)
      root.add(w)
    }
  }

  // Batch by finish once. Clones share immutable geometry and materials.
  const groups=new Map()
  root.updateMatrixWorld(true)
  root.traverse(m=>{
    if(!m.isMesh)return
    const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
    geo.deleteAttribute('uv')
    if(!groups.has(m.material))groups.set(m.material,[])
    groups.get(m.material).push(geo.applyMatrix4(m.matrixWorld))
  })
  root.clear()
  for(const [mat,geos] of groups)root.add(new T.Mesh(mergeGeometries(geos),mat))
  return root
}
