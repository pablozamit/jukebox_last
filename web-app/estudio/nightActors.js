import * as T from 'three'
import {dressed} from './guests.js'
import {flameSprite,waterMaterial} from './nightEffects.js'
import {room} from './model.js'

const pi=Math.PI
const clamp=t=>Math.max(0,Math.min(1,t))
export function part(parent,geometry,color,x,y,z,glow=false){
  const material=glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.5,emissive:color,emissiveIntensity:.23})
  const m=new T.Mesh(geometry,material)
  parent.add(m);m.position.set(x,y,z)
  return m
}
export const box=(p,c,x,y,z,w,h,d)=>part(p,new T.BoxGeometry(w,h,d),c,x,y,z)
export const orb=(p,c,x,y,z,r,glow)=>part(p,new T.SphereGeometry(r,12,10),c,x,y,z,glow)

export function visitor(night,{dynamicLight=true}={}){
  let actor,fire,glow,arm,lighter,legs,head,hitAt=-1e6
  const ink=0x1b1123,gold=0xffbd68
  function create(){
    actor=dressed({hair:'hair-bob',top:'tee-cream',bottom:'jeans',shoes:'boots',
      colors:{skin:'#c58465',hair:'#381a2e',top:'#9e192f',bottom:'#181525',shoes:'#161120'}})
    room.add(actor)
    actor.scale.setScalar(1.11)
    orb(actor,ink,0,1.08,-.13,.218).scale.set(1.12,1.58,.74)
    for(const s of [-1,1]){
      orb(actor,0x601630,s*.2,1.04,-.01,.082).scale.set(.7,3.8,1.1)
      orb(actor,gold,s*.09,1.117,.18,.1).scale.set(1,.74,.36)
      orb(actor,0x090c16,s*.09,1.117,.193,.094).scale.set(1,.71,.36)
      box(actor,0xb6cfe0,s*.09,1.144,.226,.06,.008,.005).rotation.z=.51
      part(actor,new T.TorusGeometry(.046,.009,5,14),gold,s*.213,.988,.082)
    }
    box(actor,ink,0,1.129,.207,.04,.019,.02)
    box(actor,ink,0,.54,.005,.456,.06,.34)
    box(actor,gold,0,.54,.184,.073,.054,.018)
    head=new T.Group();head.position.y=.95
    for(const mesh of [...actor.children])if(mesh.position.y>.96){
      mesh.position.y-=.95
      head.add(mesh)
    }
    actor.add(head)
    legs=[]
    for(const side of [-1,1]){
      const leg=new T.Group()
      leg.position.set(side*.1,.37,0)
      for(const m of [...actor.children])if(m.position.x*side>0&&m.position.y<.34){
        m.position.sub(leg.position);leg.add(m)
      }
      legs.push(leg);actor.add(leg)
    }
    arm=new T.Group()
    arm.position.set(.225,.785,0);actor.add(arm)
    for(const m of [...actor.children])if(m!==arm&&m.position.x>.219&&m.position.y<.72){
      m.position.sub(arm.position);arm.add(m)
    }
    lighter=new T.Group();arm.add(lighter)
    lighter.position.set(.015,-.439,0)
    box(lighter,0xb9a68d,0,0,0,.072,.113,.048)
    box(lighter,ink,0,-.057,0,.077,.028,.053)
    fire=flameSprite()
    lighter.add(fire)
    glow=new T.PointLight(0xff7623,.56,.9)
    // Adding a point light mid-shot can recompile every lit surface on the TV.
    if(dynamicLight)fire.add(glow)
    const shadow=part(actor,new T.CircleGeometry(.25,18),ink,0,.006,0)
    shadow.rotation.x=-pi/2;shadow.material.transparent=true;shadow.material.opacity=.4
  }
  function tick(time,game){
    const t=night.elapsed()/1000
    if(t<0||t>=21){
      if(!actor?.visible)return false
      actor.visible=false
      return true
    }
    if(!actor)create()
    actor.visible=true
    const returning=t>14.5
    const step=clamp((returning?21-t:t)/6.5)
    actor.position.set(-.32+.51*step,-.002,-1.7+6.01*step)
    actor.rotation.y=returning?pi*clamp((t-14.5)/.83):0
    head.rotation.y=.98*clamp(t-6)*clamp(15-t)
    head.rotation.x=.14*clamp(t-6)*clamp(15-t)
    legs.forEach((leg,i)=>leg.rotation.x=step<1?Math.sin(step*34+i*pi)*.47:0)
    const lift=clamp((t-6.65)/1.82)*clamp((14.48-t)/.98)
    arm.rotation.x=-lift*1.61
    arm.rotation.z=-.29*(1-lift)-.32*lift
    arm.scale.y=1+.44*lift
    lighter.visible=lift>.16
    lighter.rotation.x=lift*(1.61-pi)
    fire.visible=t>=8.5&&t<13.5
    fire.material.uniforms.seconds.value=t
    glow.intensity=.62+.17*Math.sin(time*.047)
    if(t>=8.5&&t<13.5&&hitAt===-1e6){hitAt=-1e5;night.notify(document.documentElement.lang==='en'?'The flame is lit!':'¡El mechero está encendido!')}
    actor.rotation.z=-.26*Math.sin(pi*clamp((time-hitAt)/440))
    // Bring the real cue ball to the near cushion for the trick.
    if(t>=6.5&&t<13.5){
      const b=game.state.balls[0],k=clamp((t-6.5)/1.82)
      b.x+=(.36-b.x)*k;b.z+=(-1.113-b.z)*k
      b.vx=b.vz=0;game.sync()
    }
    return true
  }
  function tap(ray,hero,punch){
    if(!actor?.visible||!ray.intersectObject(actor,true).length)return false
    const t=night.elapsed(),en=document.documentElement.lang==='en'
    if(t<8500||t>=13500){night.notify(en?'Wait for the flame':'Espera a la llama');return true}
    if(hero.position.distanceTo(actor.position)>1.65){night.notify(en?'Get closer!':'¡Acércate más!');return true}
    if(performance.now()-hitAt<1200)return true
    hitAt=performance.now()
    punch(actor.position)
    night.hit()
    return true
  }
  return {tick,tap,door:()=>{const t=night.elapsed();return t>=0&&(t<3300||t>17400&&t<21000)}}
}

export function sprayer(model){
  const bottle=new T.Group()
  model.add(bottle)
  bottle.position.set(-.265,.78,.312)
  orb(bottle,0x29bada,0,-.073,0,.073).scale.set(.9,1.57,.9)
  box(bottle,0xedf5e7,0,.054,.042,.063,.06,.148)
  box(bottle,0x197e96,0,.054,.13,.048,.045,.045)
  orb(bottle,0xd18b63,.013,-.012,-.052,.065)
  part(bottle,new T.CapsuleGeometry(.061,.26,4,9),0x1a161e,.014,-.079,-.18).rotation.x=1.09
  bottle.visible=false
  const count=82
  const drops=new T.InstancedMesh(new T.SphereGeometry(.021,5,4),waterMaterial(),count)
  drops.frustumCulled=false;drops.visible=false;room.add(drops)
  const p=new T.Vector3(),start=new T.Vector3(),m=new T.Matrix4()
  let started=-1e5
  return {
    fire(){started=performance.now()},
    tick(time,player){
      const age=(time-started)/1000
      if(age>1.24){
        if(!drops.visible)return false
        drops.visible=bottle.visible=false
        return true
      }
      drops.visible=bottle.visible=true
      model.rotation.y=Math.atan2(player.x-1.92,player.z-15.92)
      bottle.localToWorld(start.set(0,.054,.15))
      for(let i=0;i<count;i++){
        const f=(age-i/count*.77)/.46
        if(f<0||f>1){drops.setMatrixAt(i,m.makeScale(0,0,0));continue}
        p.copy(start).lerp(player,f)
        p.y+=f*(.65-1.26*f)+Math.cos(i*5)*f*.19
        p.x+=Math.cos(i*7)*f*.31
        p.z+=Math.sin(i*12)*f*.29
        drops.setMatrixAt(i,m.makeScale(1,1.5,1).setPosition(p))
      }
      drops.instanceMatrix.needsUpdate=true
      return true
    }
  }
}
