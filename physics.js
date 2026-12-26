// SI units. Simplified power limit, friction circle and lateral velocity response.
export const specs=[
 // mass kg, wheel power kW, drag area, grip, limiter km/h, paint
 [1570,220,.65,1.02,250,0x56afff],[1550,211,.62,.98,250,0xe65322],
 [1540,290,.63,1.12,305,0xd7e4f4],[1940,438,.89,.93,290,0xa077ff],
 [1888,640,.79,1.09,407,0x2471fe],[1620,530,.76,1.16,350,0xb2da3f],
 [1660,675,.78,1.22,320,0xfa243a],[1995,1080,.8,1.15,445,0x22caca]]
// Assisted steering. Limit lateral demand by wheelbase and the tyre friction circle.
const wheelbase=[2.73,2.55,2.45,2.95,2.71,2.7,2.65,2.74]
export function step(s,id,k,dt){
 const [m,p,cd,mu,limit]=specs[id]
 const smooth=(a,b,t)=>b+((a??0)-b)*Math.exp(-dt/t)
 const axis=Number(!!k.right)-Number(!!k.left)
 s.steer=smooth(s.steer,axis,axis?.11:.065)
 s.gas=smooth(s.gas,k.up&&!k.down?1:0,.11)
 s.brake=smooth(s.brake,k.down?1:0,.065)
 const boost=k.boost&&k.up&&!k.down&&s.fuel>0&&s.v<limit/3.6
 s.fuel=Math.max(0,s.fuel-(boost?dt:0))
 const grip=mu*9.81
 const drive=Math.min(grip*.86,1000*p*(boost?1.45:1)/(m*Math.max(1,s.v)))
 const desired=s.steer*Math.min(6.3,s.v*.42,9/(1+s.v*.009))
 const steeringLimit=s.v*s.v*Math.tan(.48)/wheelbase[id]
 const ay=Math.max(-steeringLimit,Math.min(steeringLimit,(desired-s.dx)*5.8))
 const lateral=Math.max(-grip*.92,Math.min(grip*.92,ay))
 const available=Math.sqrt(grip*grip-lateral*lateral)
 const force=s.gas*drive*(1-s.brake)-grip*s.brake
 const drag=.6125*cd*s.v*s.v/m+.014*9.81
 s.ax=Math.max(-available,Math.min(available,force))-drag
 s.ay=lateral
 s.v=Math.max(0,Math.min(limit/3.6,s.v+s.ax*dt))
 const maxSide=.48*s.v
 s.dx=Math.max(-maxSide,Math.min(maxSide,s.dx+lateral*dt))
 s.x+=s.dx*dt
 if(Math.abs(s.x)>8){
 const impact=Math.abs(s.dx)
 s.x=Math.sign(s.x)*8;s.dx*=-.12
 s.v=Math.max(0,s.v-impact*.48-3*dt)
 }
 s.d+=s.v*dt
}
