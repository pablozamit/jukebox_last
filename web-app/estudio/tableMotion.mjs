// Metres relative to the centre of each playing surface.
export const radius=.036
export const footballRadius=.032
export const rods=[1,2,3,5,5,3,2,1]
const feet=rods.flatMap((count,i)=>Array.from({length:count},(_,j)=>({
  x:(i-3.5)*.226,z:(j-(count-1)/2)*.84/count
})))
const ball=(x,z)=>({x,z,vx:0,vz:0})

export function rack(){
  const balls=[ball(0,-.76)]
  for(let row=0;row<5;row++){
    for(let i=0;i<=row;i++)balls.push(ball((i-row/2)*.073,.22+row*.073*Math.sqrt(.75)))
  }
  return balls
}

export function tableState(football=false){
  return {football,balls:football?[ball(0,0)]:rack(),shots:0,moving:false}
}

export function strike(state,x,z){
  const {balls,football}=state
  const first=state.shots++===0
  // Open the rack with the cue ball. Later taps play the nearest ball
  // towards the centre, with a different angle on subsequent shots.
  const target=football||first?balls[0]:balls.reduce((a,b)=>
    Math.hypot(b.x-x,b.z-z)<Math.hypot(a.x-x,a.z-z)?b:a)
  let dx=-target.x,dz=-target.z
  if(football){dx=x-target.x;dz=z-target.z}
  if(Math.hypot(dx,dz)<.08){dx=state.shots%2?1:-1;dz=.47}
  const angle=first&&!football ? .008:Math.atan2(dx,dz)+.19*Math.sin(state.shots*2.4)
  const speed=football?2.45:first?4.7:2.85
  target.vx=Math.sin(angle)*speed
  target.vz=Math.cos(angle)*speed
  state.moving=true
}

function contact(a,b,span,fixed){
  const dx=b.x-a.x,dz=b.z-a.z
  if(Math.abs(dx)>=span||Math.abs(dz)>=span)return
  const d=Math.hypot(dx,dz)
  if(d>=span)return
  const nx=d?dx/d:1,nz=d?dz/d:0
  const depth=(span-d)*(fixed?1:.5)
  a.x-=nx*depth;a.z-=nz*depth
  if(!fixed){b.x+=nx*depth;b.z+=nz*depth}
  const approaching=(a.vx-(b.vx||0))*nx+(a.vz-(b.vz||0))*nz
  if(approaching<=0)return
  const impulse=approaching*(fixed?1.82:.97)
  a.vx-=impulse*nx;a.vz-=impulse*nz
  if(!fixed){b.vx+=impulse*nx;b.vz+=impulse*nz}
}

function rail(a,w,h){
  if(Math.abs(a.x)>w){
    const side=Math.sign(a.x)
    a.x=side*w;a.vx=-side*Math.abs(a.vx)*.84
  }
  if(Math.abs(a.z)>h){
    const side=Math.sign(a.z)
    a.z=side*h;a.vz=-side*Math.abs(a.vz)*.84
  }
}

export function advance(state,seconds){
  if(!state.moving||seconds<=0)return
  const {football,balls}=state
  const w=football ? .917-footballRadius:.662-radius
  const h=football ? .468-footballRadius:1.293-radius
  // Never travel more than a ball radius per substep, even on slow phones.
  const steps=Math.ceil(seconds*180),dt=seconds/steps
  for(let k=0;k<steps;k++){
    for(const a of balls){
      a.x+=a.vx*dt;a.z+=a.vz*dt
      const speed=Math.hypot(a.vx,a.vz)
      const drag=speed?Math.max(0,1-(football ? .66:.43)*dt/speed):0
      a.vx*=drag;a.vz*=drag
    }
    if(football){
      for(const foot of feet)contact(balls[0],foot,footballRadius+.023,true)
    }else{
      for(let i=0;i<balls.length;i++){
        for(let j=i+1;j<balls.length;j++)contact(balls[i],balls[j],radius*2,false)
      }
    }
    for(const a of balls)rail(a,w,h)
  }
  state.moving=balls.some(a=>a.vx!==0||a.vz!==0)
}
