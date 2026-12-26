import {hood} from '../../shared/night.mjs'

const clamp=x=>Math.max(0,Math.min(1,x))
const entry=[-.34,-1.85]
const board=[-2.27,5.08]
const tiles=[3.09,25.39]
const aisle=[[-1.33,7.92],[-.49,10.38],[-.49,18.48],[-.21,18.98],[1.68,19.36],[1.81,19.71],[1.81,23.36],[2.25,24.26],tiles]
const threshold=[entry,[-.5,.4],[-1.04,2.1],[-1.27,3.54]]
function path(points){
  let length=0
  const legs=points.slice(1).map(([x,z],i)=>{
    const [a,b]=points[i],d=Math.hypot(x-a,z-b)
    const start=length
    length+=d
    return {start,d,a,b,dx:x-a,dz:z-b}
  })
  function at(dist){
    const l=legs.find(l=>l.start+l.d>=dist)||legs.at(-1)
    const k=clamp((dist-l.start)/l.d)
    return {x:l.a+l.dx*k,z:l.b+l.dz*k}
  }
  return {length,sample(f){
    const d=length*clamp(f),a=at(d-.2),b=at(d+.2)
    return {...at(d),yaw:Math.atan2(b.x-a.x,b.z-a.z),stride:d}
  }}
}
const arrive=path([...threshold,[-2.07,4.29],board])
const onward=path([board,[-1.42,5.84],...aisle])
const out=path([[0,0],...threshold.slice(1),[-1.34,4.64],...aisle].reverse())
const turn=(from,to,f)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*clamp(f)
function pause(route,next,angle,age,duration){
  const pos=route.sample(1)
  pos.yaw=turn(turn(pos.yaw,angle,age/550),next.sample(0).yaw,1-(duration-age)/520)
  pos.stride=0
  return pos
}
export function location(t){
  if(t<hood.board)return arrive.sample(t/hood.board)
  if(t<hood.leave)return pause(arrive,onward,-Math.PI/2,t-hood.board,hood.leave-hood.board)
  if(t<hood.bathroom)return onward.sample((t-hood.leave)/(hood.bathroom-hood.leave))
  if(t<hood.escape)return pause(onward,out,Math.PI/2,t-hood.bathroom,hood.escape-hood.bathroom)
  if(t<hood.end)return out.sample((t-hood.escape)/(hood.end-hood.escape))
  const beyond=(t-hood.end)/510
  return {x:0,z:-beyond,yaw:Math.PI,stride:out.length+beyond}
}

// Retrace the same clear aisle, even if the suspect has already started to leave.
export function arrestRoute(caught){
  const stop=location(caught)
  const waypoints=caught<hood.leave?[...threshold,[-2.07,4.29],board]:
    caught<hood.escape?[...threshold,[-1.38,4.7],[-1.34,5.84],...aisle]:[...threshold,[-1.34,4.64],...aisle]
  let nearest=Infinity,cut=0
  for(let i=1;i<waypoints.length;i++){
    const [x,z]=waypoints[i-1],dx=waypoints[i][0]-x,dz=waypoints[i][1]-z
    const f=clamp(((stop.x-x)*dx+(stop.z-z)*dz)/(dx*dx+dz*dz))
    const d=Math.hypot(stop.x-x-f*dx,stop.z-z-f*dz)
    if(d<nearest){nearest=d;cut=i}
  }
  const route=path([[entry[0],entry[1]-1.5],...waypoints.slice(0,cut),[stop.x,stop.z]]
    .filter(([x,z],i,all)=>!i||Math.hypot(x-all[i-1][0],z-all[i-1][1])>.001))
  const met=850+(route.length-.73)*320,walk=met+1350,end=walk+route.length*510
  return {end,sample(age){
    const d=Math.max(0,(age-walk)/510)
    const suspect=route.sample(1-d/route.length)
    const officer=route.sample((Math.min(route.length-.73,Math.max(0,(age-850)/320))-d)/route.length)
    suspect.yaw=turn(stop.yaw,suspect.yaw+Math.PI,(age-met)/940)
    officer.yaw+=Math.PI*clamp((age-met-650)/680)
    if(age<walk)suspect.stride=0
    if(age>=met&&age<walk)officer.stride=0
    return {suspect,officer,met:age>=met,walk:age>=walk,visible:age>=850&&age<end}
  }}
}
