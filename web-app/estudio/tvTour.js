import * as T from 'three'
import { buildModel } from './model.js'
import { captureEnvironment, setAnisotropy } from './lighting.js'
import { createAtmosphere } from './atmosphere.js'
import { quality } from './quality.js'
import { machine } from './machine.js'
import { waitress } from './host.js'
import { crowd } from './guests.js'
import { secretCamera } from './tvSecret.js'
import { tvPortrait } from './tvPortrait.js'
import { barScene } from './tvBar.js'
import { loopSeconds } from '../src/tvStory.mjs'

// A short loop of three dolly shots. Frames are in room coordinates,
// [eye x,y,z, target x,y,z, vertical field of view].
const shots = [
  [8, [-1.72,1.83,7.12, 1.03,1.01,10.9,48],[-1.16,1.65,7.66, 1.22,.96,10.88,50]],
  [8, [1.73,2.38,2.24, .12,.98,5.98,54],[-.36,2.02,2.59, -.09,1,6.08,54]],
  [9, [-1.59,1.84,12.42, 1.26,1.25,15.86,52],[-1.28,1.59,15.2, 1.76,1.25,16.36,53]]
]
const duration = shots.reduce((total,[seconds]) => total+seconds,0)
function frameCamera(camera, seconds) {
  let t = seconds % duration
  for (const [length, from, to] of shots) {
    if (t >= length) { t -= length; continue }
    const u = .5-.5*Math.cos(Math.PI*t/length)
    const [x,y,z,a,b,c,fov] = from.map((v,i)=>T.MathUtils.lerp(v,to[i],u))
    camera.position.set(x,y,z)
    camera.lookAt(a,b,c)
    camera.fov = fov + Math.max(0,1.4-camera.aspect)*25
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    break
  }
}

export function startTour(stage, story, display) {
  const renderer = new T.WebGLRenderer({antialias:quality.preset.aa, powerPreference:'high-performance'})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.12
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,1,.028,60)
  scene.background=new T.Color(0x15121a)
  setAnisotropy(Math.min(renderer.capabilities.getMaxAnisotropy(),quality.preset.aniso))
  const room=buildModel(true)
  scene.add(room)
  scene.environment=captureEnvironment(renderer,scene,{size:quality.preset.env}).texture
  const focus=secretCamera(scene,room)
  const atmosphere=createAtmosphere()
  const station=machine()
  station.hero.visible=false
  scene.add(atmosphere.group,station.group,new T.HemisphereLight(0xffeccf,0xe49d87,.82))
  const host=waitress(), guests=crowd()
  function resize(){
    camera.aspect=innerWidth/innerHeight
    const ratio=quality.pixelRatio(devicePixelRatio,innerWidth,innerHeight)
    atmosphere.setQuality(quality.preset)
    atmosphere.setPixelRatio(ratio)
    renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth,innerHeight,false)
  }
  resize()
  quality.onChange(resize)
  window.addEventListener('resize',resize)
  let origin, last=0, previousLanguage,portrait,bar
  let shown = !display, lastReport = 0, frames = 0
  if(display) display.listen(() => {
    if(shown || !display.online()) return
    shown = true
    origin = undefined
    lastReport = 0
  })
  function frame(now){
    if(document.hidden) return
    // Reserve GPU time for video decoding on the bar PC.
    if(now-last<31) return
    const dt=Math.min(.25,(now-last)/1000)
    last=now
    const elapsed=shown?Math.max(0,now-(origin??now))/1000:0
    // Keep the selected language through the Windows viewer's final fade.
    const seconds=display?Math.min(elapsed*loopSeconds/(story.duration||loopSeconds),loopSeconds-.001)+(display.english?loopSeconds:0):elapsed
    frameCamera(camera,seconds)
    const english=story(seconds)
    if (english!==previousLanguage) {
      previousLanguage=english
      station.refresh({status:'LA CATRINA',song:'Jukebox',artist:english?'Request & vote':'Propón y vota'})
    }
    focus(camera,story.secret,now,dt)
    if(story.bar&&!bar)bar=barScene(scene,host)
    bar?.(camera,story.bar?seconds%loopSeconds:null)
    if(filming!==!!(story.secret||story.bar)){
      filming=!!(story.secret||story.bar)
      renderPeople()
    }
    host.update(camera,'es')
    host.tag.visible=false
    // At zero chase distance the crowd renderer leaves sightlines unfiltered.
    guests.tick(now,camera,true,camera)
    atmosphere.update(now)
    renderer.render(scene,camera)
    if(story.portrait&&!portrait)portrait=tvPortrait(renderer)
    portrait?.(story.portrait,seconds%loopSeconds)
    if(shown) origin ??= performance.now()
    if(display && ++frames>=3 && now-lastReport>=500) {
      lastReport=now
      if(display.online()) display.notify(shown?'playing':'ready')
      else if(shown) display.notify('offline')
    }
  }
  const canvas=renderer.domElement
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault()
    canvas.style.visibility='hidden'
    stage.classList.add('lost')
    renderer.setAnimationLoop(null)
  })
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
  stage.append(canvas)
  renderer.setAnimationLoop(frame)
  let filming=false,people=[]
  function renderPeople(){
    guests.sync({people:filming?[]:people,paused:false},true)
    if(!filming)for(const person of people)guests.tag(person.uid,false)
  }
  return next=>{people=next;renderPeople()}
}
