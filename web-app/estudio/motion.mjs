import {outsideClear,start,end,near,far} from './cadis.mjs'
import {beyondCadis,suecaClear,viaStreets} from './sueca.mjs'

// Distances in metres. The player's path is independent of the follow camera.
export function cameraReach(p,sin,cos,desired){
  // Keep the lens inside the walls, doorway, shelves and tall cabinet.
  for(let d=.05;d<=desired+.05;d+=.05){
    const x=p.x-d*sin,z=p.z-d*cos
    if(beyondCadis(x,z)){
      if(!suecaClear(x,z,.12))return Math.max(0,d-.05)
      continue
    }
    if((z<near-.16?x<start-2.8||x>end+2.8||z<far+.16:
        z<19.71?Math.abs(x)>2.72:
        z<23.13?x<1.08||x>2.23:x<-.79||x>3.62||z>26.97)||
       (z> -1.32&&z<.24&&Math.abs(x)>1.33)||
       (z>13.3&&z<18.7&&x>2.13)||
       (Math.abs(x-2.035)<.84&&Math.abs(z-10.48)<.84))return Math.max(0,d-.05)
  }
  return desired
}

export function joystick(x,y,radius){
  const length=Math.hypot(x,y)
  const amount=Math.min(1,Math.max(0,(length-4)/(radius-4)))
  const scale=amount*(.6+.4*amount)/Math.max(1,length)
  return {x:x*scale,y:y*scale}
}

export function approach(current,target,step){
  return current+Math.max(-step,Math.min(step,target-current))
}

export function angleTo(from,to){
  return Math.atan2(Math.sin(to-from),Math.cos(to-from))
}

export function stride(speed,side,forward,yaw,dt){
  const amount=Math.hypot(side,forward)
  if(!amount)return {speed:0,dx:0,dz:0}
  const next=approach(speed,1.65*Math.min(1,amount),dt*8)
  const step=(speed+next)*.5*dt/amount
  return {speed:next,dx:(Math.sin(yaw)*forward-Math.cos(yaw)*side)*step,
    dz:(Math.cos(yaw)*forward+Math.sin(yaw)*side)*step}
}

export function walkable(solids,x,z){
  if(beyondCadis(x,z))return suecaClear(x,z)
  // Narrow the passage beside the kegs, keeping clearance around both door frames.
  if(z<near-.34)return outsideClear(x,z)
  const inside=z<19.59
    ?Math.abs(x)<2.51&&(z> -3.2||Math.abs(x)<2.39)&&(z< -1.37||z>.32||Math.abs(x)<1.22)&&(z<13.26||z>18.73||x<2.1)
    :z<23.24?x>1.24&&x<2.08&&(x>1.63||z<20.08||z>22.01)
    :x>-.7&&x<3.52&&z<26.9
  return inside&&
    !solids.some(b=>Math.abs(x-b.x)<b.w/2+.198&&Math.abs(z-b.z)<b.d/2+.198)
}

// Shorten the grid path only along clear sightlines, including the player's radius.
export function pathTo(start,goal,free){
  const route=[]
  for(const target of [...viaStreets(start,goal),goal]){
    const last=route.at(-1)||start
    if(Math.hypot(last.x-target.x,last.z-target.z)<.001)continue
    const part=leg(last,target,free)
    route.push(...part)
    if(!part.length||Math.hypot(part.at(-1).x-target.x,part.at(-1).z-target.z)>.02)break
  }
  return route
}
function leg(start,goal,free){
  const cell=.14,queue=[{x:start.x,z:start.z,parent:null,cost:0,rank:0}],seen=new Set([0])
  let best=queue[0],distance=Infinity
  const steps=[[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]]
  function clear(a,b){
    const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/.035)
    for(let i=1;i<=n;i++)if(!free(a.x+dx*i/n,a.z+dz*i/n))return false
    return true
  }
  if(free(goal.x,goal.z)&&clear(start,goal))return [{x:goal.x,z:goal.z}]
  // A priority queue keeps a walk back across the block cheap on a phone.
  // Stop looking once the nearest reachable point is close to a blocked tap.
  let visits=0
  while(queue.length&&visits++<22000){
    const a=queue[0],tail=queue.pop()
    if(queue.length){
      let i=0
      while(i*2+1<queue.length){
        let j=i*2+1
        if(j+1<queue.length&&queue[j+1].rank<queue[j].rank)j++
        if(queue[j].rank>=tail.rank)break
        queue[i]=queue[j];i=j
      }
      queue[i]=tail
    }
    const d=Math.hypot(goal.x-a.x,goal.z-a.z)
    if(d<distance){distance=d;best=a}
    if(d<cell&&free(goal.x,goal.z)&&clear(a,goal)){best={...goal,parent:a};break}
    if(a.cost>distance+best.cost+5&&distance<1.5)break
    for(const [dx,dz] of steps){
      const x=a.x+cell*dx,z=a.z+cell*dz
      const k=Math.round((x-start.x)/cell)*1024+Math.round((z-start.z)/cell)
      if(seen.has(k)||!free(x,z)||!free(a.x,z)||!free(x,a.z))continue
      seen.add(k)
      const cost=a.cost+(dx&&dz?Math.SQRT2:1)*cell
      const next={x,z,parent:a,cost,rank:cost+1.12*Math.hypot(goal.x-x,goal.z-z)}
      let i=queue.length
      while(i&&queue[(i-1)>>1].rank>next.rank){
        queue[i]=queue[(i-1)>>1];i=(i-1)>>1
      }
      queue[i]=next
    }
  }
  const route=[]
  for(let a=best;a.parent;a=a.parent)route.unshift(a)
  const result=[]
  for(let i=0;i<route.length;){
    const origin=result.at(-1)||start
    let j=route.length-1
    while(j>i&&!clear(origin,route[j]))j--
    result.push({x:route[j].x,z:route[j].z})
    i=j+1
  }
  return result
}
