import {visitor} from './nightActors.js'
import {withTagger} from './tagger.js'
import {arrestRoute,location} from './hoodRoute.mjs'
import {entryDoors} from './entrance.js'
import {ballMeshes} from './tableGames.js'
import {tables} from './model.js'

function shot(event,arrest){
  const t=event.elapsed
  if(event.kind==='flame'){
    if(t>=6100&&t<14600){
      const push=Math.min(1,(t-6100)/2600)
      return [1.55-.23*push,1.44,5.63-.1*push,.35,1.08,4.59,51-5*push]
    }
    const step=Math.min(1,(t>14500?21000-t:t)/6500)
    const z=-1.7+6.01*step
    return [-.73,1.7,Math.max(2,z+2.25),-.32+.51*step,.87,z,51]
  }
  const action=arrest?.sample(t-event.caught)
  const {x,z}=action?.suspect||location(t)
  if(z>23.7)return [1.79,1.64,24,x,.87,z,62]
  if(z>19.65)return [1.81,1.8,z>21.6?19.54:23.62,x,.92,z,59]
  if(z>16.9)return [.04,1.85,15.2,x,.89,z,48]
  if(z>8.5)return [-.19,1.73,z+2.6,x,.86,z,51]
  if(z>5.7)return [-.5,1.86,z+2.28,x,.88,z,52]
  if(z>4.1)return action?[-.33,1.8,4.98,x,.87,z-.27,58]:[-1.42,1.65,6.63,x-.17,1.08,z,52]
  return [-.69,1.66,Math.max(2,z+2.45),x,.84,z,51]
}

// Reuse the playable scene. The TV can observe a capture but cannot send one.
export function secretCamera(scene,room){
  const doors=entryDoors(room)
  const [pool]=tables.map(table=>ballMeshes(scene,table))
  let event,arrest,prior
  const actors=withTagger(visitor({
    elapsed:()=>event?.kind==='flame'?event.elapsed:-1,notify(){}
  },{dynamicLight:false}),{
    hoodElapsed:()=>event?.kind==='hood'?event.elapsed:-1,
    arrest:()=>event?.caught??null
  })
  return (camera,next,time,dt)=>{
    event=next
    actors.tick(time,pool)
    if(event){
      if(event.caught!==prior){
        prior=event.caught
        arrest=prior!=null&&event.kind==='hood'?arrestRoute(prior):null
      }
      const [x,y,z,a,b,c,fov]=shot(event,arrest)
      camera.position.set(x,y,z)
      camera.lookAt(a,b+(camera.aspect<1?-.14:0),c)
      camera.fov=fov+Math.max(0,1.25-camera.aspect)*24
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    }else prior=arrest=null
    doors({z:9},camera,dt,actors.door())
  }
}
