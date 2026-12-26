import * as T from 'three'
import {hood,hoodInReach} from '../../shared/night.mjs'
import {room,solids} from './model.js'
import {walkable} from './motion.mjs'
import {arrestRoute,location} from './hoodRoute.mjs'
import {walker} from './taggerCast.js'
import {props} from './taggerArt.js'

function clearReach(a,b){
  if(Math.hypot(a.x-b.x,a.z-b.z)>1.65)return false
  for(let i=1;i<12;i++)
    if(!walkable(solids,a.x+(b.x-a.x)*i/12,a.z+(b.z-a.z)*i/12))return false
  return true
}

export function withTagger(flame,night){
  let boy,cop,kit,arrest,active=false,door=false,pending=false,claimed=null,hitAt=-Infinity
  const raised=new T.Vector3(),hand=new T.Vector3()
  function reset(){
    if(!active)return false
    active=door=false
    boy.person.visible=false
    if(cop)cop.person.visible=false
    kit.update(0,false)
    claimed=arrest=null
    return true
  }
  function tick(){
    const t=night.hoodElapsed()
    if(t<0||t>=hood.cleanup)return reset()
    const caught=night.arrest()
    if(caught!==null&&caught!==claimed){
      claimed=caught
      arrest=arrestRoute(caught)
    }
    const age=t-caught
    if(arrest?age>=arrest.end:t>=hood.end+1600)return reset()
    if(!boy){
      boy=walker()
      room.add(boy.person)
      kit=props(boy.person)
    }
    active=boy.person.visible=true
    const action=arrest?.sample(age)
    const pos=action?.suspect||location(t)
    boy.move(pos,!arrest&&t>=hood.escape)
    const tool=kit.update(caught??t,!arrest)
    if(tool)boy.reach(tool)
    if(action){
      if(!cop){cop=walker(true);room.add(cop.person)}
      cop.person.visible=action.visible
      cop.move(action.officer,!action.met)
      if(!action.walk){
        const lift=Math.min(1,Math.max(0,age/550))
        boy.person.rotation.z=-.29*Math.sin(Math.PI*lift)
        for(let i=0;i<2;i++)boy.reach(raised.set((i?1:-1)*.321,.42+lift*.716,.092),i)
      }else{
        for(let i=0;i<2;i++)boy.reach(raised.set((i?1:-1)*.094,.485,.18),i)
      }
      if(action.met)cop.reach(action.walk?hand.set(.205,.52,-.35):hand.set(.132,.773,.45))
    }
    door=Math.abs(pos.z)<1.9||!!(action?.visible&&Math.abs(action.officer.z)<2.2)
    return true
  }
  function tap(ray,hero,punch){
    if(!active||!ray.intersectObject(boy.person,true).length)return false
    if(night.arrest()!==null||pending)return true
    const t=night.hoodElapsed(),en=document.documentElement.lang==='en'
    if(!hoodInReach(t)){
      night.notify(t<hood.wipe?(en?'Wait until he starts erasing':'Espera a que empiece a borrar'):(en?'He got away':'Se ha escapado'))
      return true
    }
    if(!clearReach(hero.position,boy.person.position)){
      night.notify(en?'Get closer!':'¡Acércate más!')
      return true
    }
    if(performance.now()-hitAt<950)return true
    hitAt=performance.now()
    punch(boy.person.position)
    pending=true
    night.catchHood().finally(()=>{pending=false})
    return true
  }
  return {
    tick(time,game){const changed=flame.tick(time,game);return tick()||changed},
    tap:(...args)=>tap(...args)||flame.tap(...args),
    door:()=>door||flame.door()
  }
}
