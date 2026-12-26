import * as T from 'three'
import {joystick,stride,cameraReach,walkable,pathTo,approach,angleTo} from './motion.mjs'
import {cadisStreet} from './street.js'
import {roadTimer} from './traffic.mjs'
import {streetScene} from './streetCar.js'
import {start,end as streetEnd} from './cadis.mjs'
import {beyondCadis,inCocktailBar} from './sueca.mjs'
import {entryDoors} from './entrance.js'
import {buildModel,solids} from './model.js'
import {captureEnvironment,setAnisotropy} from './lighting.js'
import {createAtmosphere} from './atmosphere.js'
import {quality} from './quality.js'
import {tableGames} from './tableGames.js'
import {guardControls} from './touchSelection.js'

guardControls(document)
const el=id=>document.getElementById(id)
let station=null
const locked=()=>station?.active()
const stage=el('stage')
const scene=new T.Scene()
const eye=1.585,player=new T.Vector3()
const camera=new T.PerspectiveCamera(68,1,.028,110)
camera.rotation.order='YXZ'
const canvas=document.createElement('canvas')
const antialias=quality.preset.aa
if(!canvas.getContext('webgl2',{antialias,alpha:false,powerPreference:'high-performance'})){
  stage.textContent='Este recorrido necesita WebGL 2. Activa la aceleración gráfica del navegador y vuelve a abrirlo.'
  stage.style.padding='130px 12%'
  throw Error('WebGL 2 requerido')
}
const renderer=new T.WebGLRenderer({canvas,antialias,powerPreference:'high-performance'})
stage.appendChild(canvas)
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.12
setAnisotropy(Math.min(renderer.capabilities.getMaxAnisotropy(),quality.preset.aniso))
scene.background=new T.Color(0x15121a)
if(window.frameElement?.hasAttribute('srcdoc'))window.parent.catrinaLoad?.(73,'Encendiendo las luces…','Turning on the lights…')
const room=buildModel(true)
let exterior
const haze=new T.FogExp2(0x30293e,.024)
const swingDoors=entryDoors(room)
scene.add(room)
// One-time cube capture of the finished room feeds reflections on the room
// shader and image-based lighting on standard materials (hero, guests, jukebox).
const envRT=captureEnvironment(renderer,scene,{size:quality.preset.env})
scene.environment=envRT.texture
scene.environmentIntensity=1
const atmosphere=createAtmosphere()
atmosphere.setQuality(quality.preset)
scene.add(atmosphere.group)

// x, z, dirección horizontal hacia +Z, inclinación
const views=[[-.62,.57,.086,-.073],[-.61,3.54,.545,-.184],[.12,8.48,-.41,-.09],[-1.034,12.12,.53,-.093],[.52,-2.14,-1.34,-.038],[1.71,24.58,0,-.045]]
let yaw=0,pitch=0,dirty=true,drag=null,speed=0,guide=null,zoom=null
const pointer=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0)
const marker=new T.Mesh(new T.RingGeometry(.14,.19,40),new T.MeshBasicMaterial({color:0x79ffdc,side:T.DoubleSide}))
marker.rotation.x=-Math.PI/2
marker.visible=false
scene.add(marker)
const surfaces=room.children.filter(o=>o.isMesh&&!o.material.transparent)
const games=tableGames(scene,football=>visit(1,football?[1.03,3.8,Math.PI-.18,-.27,.89]:station?.view?.(1)||views[1]))
let tableView=null,push=null,lastSpray=-5000,punchAt=-5000,punchYaw=0
function splash(side){
  if(!station||performance.now()-lastSpray<1700)return
  lastSpray=performance.now()
  cancelGuide();stopPad();keys.clear();drag=null;speed=0
  push={dx:side?0:-1,dz:side}
  station.spray.fire()
  station.splash()
  dirty=true
}
const frontButton=el('front-view')
const outside=()=>player.z< -2.95||beyondCadis(player.x,player.z)
const returnInside=()=>{exterior?.userData.direction(true);visit(0,[0,1.9,0,-.08])}
const streetWalk=()=>visit(0,[4.4,-4.47,Math.PI/2+.26,-.05])
frontButton.onclick=()=>outside()?returnInside():streetWalk()
function updateFrontButton(){
  const outdoors=outside()
  const hide=!outdoors&&player.z>2.12
  if(frontButton.hidden!==hide)frontButton.hidden=hide
  if(hide)return
  const en=document.documentElement.lang==='en'
  const label=outdoors?(en?'Back to La Catrina':'Volver a La Catrina'):(en?'Walk outside':'Salir a la calle')
  if(frontButton.textContent!==label)frontButton.textContent=label
}
function walkToTap(e){
  const tap={x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2}
  pointer.setFromCamera(tap,camera)
  const surface=pointer.intersectObjects(surfaces,false)[0]
  const streetHit=exterior?.visible?pointer.intersectObjects(exterior.children,false)[0]:null
  if(games.hit(surface,player)){dirty=true;return}
  // Walk to the reachable edge of other furniture and walls.
  const goal=(streetHit&&(!surface||streetHit.distance<surface.distance)?streetHit.point:surface?.point)||pointer.ray.intersectPlane(floor,new T.Vector3())
  if(goal&&goal.z< -3&&!beyondCadis(goal.x,goal.z)){goal.z=Math.max(-14.86,Math.min(-3.64,goal.z));goal.x=Math.max(start+.2,Math.min(streetEnd-.2,goal.x))}
  if(goal&&beyondCadis(player.x,player.z)&&Math.hypot(goal.x-player.x,goal.z-player.z)>36)return
  if(player.z<19.99&&goal?.z>19.85&&goal.x>.96&&goal.x<2.35&&goal.y<3.04){visit(5);return}
  if(!goal||goal.y>2.65)return
  if(station&&goal.x>.59&&goal.z>13.54&&goal.z<18.45&&player.x<.6&&player.z>13.32&&player.z<18.72&&player.x>-.83){
    splash(0);return
  }
  const path=pathTo(player,goal,free)
  const end=path.at(-1)
  if(!end||Math.hypot(end.x-player.x,end.z-player.z)<.06)return
  cancelGuide()
  guide={path,tap:true}
  marker.position.set(end.x,.025,end.z)
  marker.visible=true
  if(!reduced.matches){
    const pulse=document.createElement('span')
    pulse.style.cssText='position:fixed;pointer-events:none;border:2px solid #79ffdc;border-radius:50%;width:32px;height:32px;box-shadow:0 0 10px #19483e'
    pulse.style.left=e.clientX-16+'px'
    pulse.style.top=e.clientY-16+'px'
    stage.append(pulse)
    pulse.animate([{transform:'scale(.4)'},{transform:'scale(1.6)',opacity:0}],450).onfinish=()=>pulse.remove()
  }
  dirty=true
}
function cancelGuide(){
  if(marker.visible||zoom)dirty=true
  marker.visible=false
  if(guide){guide=null;speed=0;select(-1)}
  zoom=null
}
const buttons=[...document.querySelectorAll('nav button:not(#return)')]
function select(i){
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
}
function visit(i,destination){
  if(locked()||inTraffic)return
  if(guide?.index===i&&!destination){cancelGuide();return}
  cancelGuide();stopPad();keys.clear();drag=null
  const [x,z,a,b,lift]=destination||station?.view?.(i)||views[i]
  tableView=lift?{x,z,lift}:null
  guide={index:i,path:pathTo(player,{x,z},free),yaw:a,pitch:b}
  select(i)
}
buttons.forEach((btn,i)=>btn.onclick=()=>visit(i))
player.set(views[0][0],eye,views[0][1])
yaw=views[0][2];pitch=views[0][3]
select(0)
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.fov=camera.aspect<1?Math.min(96,72/camera.aspect**.38):Math.max(58,72/Math.sqrt(camera.aspect/1.26))
  if(locked())station.compose(camera)
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(quality.pixelRatio(devicePixelRatio,innerWidth,innerHeight))
  renderer.setSize(innerWidth,innerHeight,false)
  atmosphere.setPixelRatio(renderer.getPixelRatio())
  dirty=true
}
resize()
addEventListener('resize',resize)
quality.onChange(q=>{atmosphere.setQuality(q.preset);resize()})
const free=(x,z)=>walkable(solids,x,z)
function move(dx,dz){
  const p=player
  if(free(p.x+dx,p.z))p.x+=dx
  if(free(p.x,p.z+dz))p.z+=dz
  select(-1);dirty=true
}
function steer(a,b,dt){
  const delta=angleTo(yaw,a)
  yaw+=approach(0,delta,dt*2.35)
  pitch=approach(pitch,b,dt*.95)
  dirty=true
  return Math.abs(delta)<.002&&Math.abs(pitch-b)<.002
}
function follow(dt){
  const p=player,goal=guide.path[0]
  if(!goal){
    speed=0
    if(guide.tap){cancelGuide();return}
    if(steer(guide.yaw,guide.pitch,dt))guide=null
    return
  }
  const dx=goal.x-p.x,dz=goal.z-p.z,dist=Math.hypot(dx,dz)
  const final=guide.path.length===1
  const heading=Math.atan2(dx,dz)
  const arriving=!guide.tap&&final&&dist<.65
  steer(arriving?guide.yaw:heading,arriving?guide.pitch:-.08,dt)
  const pace=outside()&&!inCocktailBar(p.x,p.z)?(guide.tap?2.45:3.75):1.95
  const limit=final?Math.min(pace,Math.sqrt(8*dist)):pace
  const movingAway=dist>.65&&Math.abs(angleTo(yaw,heading))>1.1
  speed=approach(speed,movingAway?0:limit,dt*6)
  const factor=dist===0?1:Math.min(1,speed*dt/dist)
  const x=p.x+factor*dx,z=p.z+factor*dz
  if(!free(x,z)){cancelGuide();return}
  p.x=x;p.z=z
  if(factor===1)guide.path.shift()
}
const keys=new Set(),stick={x:0,y:0}
function hideUI(){
  for(const s of ['header','footer','#controls'])document.querySelector(s).style.visibility=document.querySelector('header').dataset.hidden?'':'hidden'
  const head=document.querySelector('header')
  if(head.dataset.hidden)delete head.dataset.hidden
  else head.dataset.hidden='1'
  setHelp(false)
}
addEventListener('keydown',e=>{
  if(locked()||inTraffic)return
  if(e.code==='KeyH'&&!e.repeat)hideUI()
  if(e.code==='Escape'){cancelGuide();setHelp(false)}
  if(e.code==='KeyE'&&!e.repeat)interact()
  if(e.code.startsWith('Arrow'))e.preventDefault()
  if(['KeyW','KeyS','KeyA','KeyD'].includes(e.code)||e.code.startsWith('Arrow'))cancelGuide()
  keys.add(e.code)
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();stopPad();drag=null;cancelGuide()})
canvas.onpointerdown=e=>{
  if(drag)return
  canvas.setPointerCapture(e.pointerId)
  setHelp(false)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false}
  if(!locked()&&guide)cancelGuide()
}
canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.abs(dx)+Math.abs(dy)>5)drag.moved=true
  if(!drag.moved||locked())return
  zoom=null
  yaw=drag.yaw-dx*2.35/Math.max(540,innerWidth)
  pitch=T.MathUtils.clamp(drag.pitch+dy*1.35/innerHeight,station?-.55:-1.28,station ? .16 : 1.14)
  dirty=true
}
canvas.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  const tapped=!drag.moved&&!touch
  drag=null
  if(tapped&&!station?.hit(e,camera)&&!locked()){
    if(zoom)cancelGuide()
    else walkToTap(e)
  }
}
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null}
const pad=el('pad'),thumb=pad.querySelector('i'),action=el('interact')
let touch=null,choice=null
function updateAction(){
  games.update(camera,player,zoom)
  const tableAction=games.action()
  choice=outside()?null:
    player.z>=20?{label:document.documentElement.lang==='en'?'Back to bar':'Volver al bar',run:()=>visit(3)}:
    station?.interaction?.(camera,player,tableAction)||tableAction
  action.hidden=!choice
  if(choice&&action.textContent!==choice.label){
    action.textContent=choice.label
    action.title=choice.label
  }
}
function interact(){
  if(locked()||!choice)return
  const run=choice.run
  keys.clear();drag=null;stopPad()
  if(guide)cancelGuide()
  setHelp(false)
  run()
}
action.onclick=interact
function movePad(e){
  if(!touch||touch.id!==e.pointerId)return
  const v=joystick(e.clientX-touch.x,touch.y-e.clientY,touch.radius)
  stick.x=v.x;stick.y=v.y
  thumb.style.transform='translate('+v.x*touch.radius+'px,'+ -v.y*touch.radius+'px)'
  pad.classList.toggle('moving',!!(v.x||v.y))
}
function stopPad(){
  touch=null;speed=0;stick.x=stick.y=0;thumb.style.transform='';pad.classList.remove('moving')
}
pad.onpointerdown=e=>{
  if(touch||e.button!==0||locked())return
  e.preventDefault()
  const r=pad.getBoundingClientRect()
  const x=r.left+r.width/2,y=r.top+r.height/2
  const onThumb=Math.hypot(e.clientX-x,e.clientY-y)<=r.width*.24
  touch={id:e.pointerId,x:onThumb?e.clientX:x,y:onThumb?e.clientY:y,radius:r.width*.34}
  cancelGuide();setHelp(false);pad.setPointerCapture(e.pointerId);movePad(e)
}
pad.oncontextmenu=e=>e.preventDefault()
pad.onpointermove=movePad
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===touch?.id)stopPad()}
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();stopPad();cancelGuide();drag=null}})
function setHelp(open){
  el('help').hidden=!open
  el('info').setAttribute('aria-expanded',String(open))
}
el('info').onclick=()=>setHelp(el('help').hidden)
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#help,#info'))setHelp(false)})
document.addEventListener('keydown',e=>{if(e.code==='Escape'&&!el('help').hidden){setHelp(false);e.stopPropagation()}})
if(!document.fullscreenEnabled)el('fs').hidden=true
el('fs').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
let hintTimer
let last=performance.now()
const down=(...codes)=>Number(codes.some(k=>keys.has(k)))
let phase=0,amount=0,sideways=0,reach=Infinity,lift=0
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function followCamera(dt,dx,dz){
  const sin=Math.sin(yaw),cos=Math.cos(yaw)
  const step=Math.hypot(dx,dz)
  if(step>.00001){
    phase+=step*6.8
    sideways=Math.atan2(dx,dz)-yaw
  }
  const before=amount
  amount=approach(amount,reduced.matches?0:Math.min(1,step/Math.max(.001,dt)),dt*8)
  const fov=camera.fov*Math.PI/180
  updateFrontButton()
  const goal=cameraReach(player,sin,cos,Math.max(1.95,1.92/Math.tan(fov/2)))
  const previous=reach
  reach=Math.min(goal,reach+dt*3)
  // Ease up over the avatar's shoulder as we arrive at either game.
  const previousLift=lift
  const distance=tableView?Math.hypot(player.x-tableView.x,player.z-tableView.z):Infinity
  const target=tableView?tableView.lift*(1-T.MathUtils.smoothstep(distance,.12,1)):0
  lift=approach(lift,target,dt*1.65)
  if(before!==amount||previous!==reach||previousLift!==lift)dirty=true
  if(!dirty)return
  const {hero,walk}=station
  hero.visible=!zoom
  hero.position.set(player.x,.035,player.z)
  station.position?.(player.x,player.z)
  hero.rotation.y=yaw
  const strike=Math.sin(Math.PI*T.MathUtils.clamp((performance.now()-punchAt)/460,0,1))
  hero.position.x+=Math.sin(punchYaw)*strike*.32;hero.position.z+=Math.cos(punchYaw)*strike*.32
  hero.rotation.y+=angleTo(yaw,punchYaw)*Math.min(1,strike*3)
  walk(phase,amount,sideways,strike)
  if(zoom)return
  const height=Math.min(!outside()&&(player.z>19.4||player.z-cos*reach>19.7)?2.06:2.94,1.87+lift+Math.max(0,1.95-reach)*.62)
  camera.position.set(player.x-sin*reach,height,player.z-cos*reach)
  // Frame the head below the horizon, keeping the shoes above mobile controls.
  const tilt=-Math.atan2(height-.74,reach)+Math.atan(.30*Math.tan(fov/2))
  camera.rotation.set(tilt+(pitch+.08)*.55,Math.PI+yaw,0,'YXZ')
}
const onRoad=roadTimer()
let accident=null,inTraffic=false
function stopMovement(){
  cancelGuide();stopPad();keys.clear();drag=null;speed=amount=sideways=0
  push=tableView=null;lift=0;reach=Infinity
  select(-1)
}
function respawn(){
  inTraffic=false
  stopMovement()
  const [x,z,a,b]=station.view(3)
  player.set(x,eye,z);yaw=a;pitch=b
  select(3)
  dirty=true
}
document.addEventListener('visibilitychange',()=>{
  last=performance.now()
  onRoad(0,0,0,true)
})
function frame(now){
  const elapsed=Math.max(0,Math.min(.25,(now-last)/1000))
  const dt=Math.max(0,Math.min(.045,(now-last)/1000))
  last=now
  if(inTraffic){
    if(!document.hidden){
      if(accident.tick(elapsed,camera,player,station.hero,reduced.matches))respawn()
      else{
        exterior.userData.setPlayer(player,camera)
        renderer.render(scene,camera)
      }
    }
    if(inTraffic){requestAnimationFrame(frame);return}
  }
  if(locked()){
    onRoad(0,0,0,true)
    quality.noteRender(now,false)
    if(station.danceAt?.(now))dirty=true
    if(dirty){
      atmosphere.update(now)
      renderer.render(scene,camera)
      station.positionNotes(camera)
      dirty=false
    }
    requestAnimationFrame(frame)
    return
  }
  const oldX=player.x,oldZ=player.z
  const f=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+stick.y
  const side=down('KeyD')-down('KeyA')+stick.x
  const turn=down('ArrowLeft')-down('ArrowRight')
  if(turn){yaw+=turn*dt*1.67;dirty=true}
  const sinceSpray=now-lastSpray
  if(push&&sinceSpray<1030){
    if(sinceSpray>315)move(push.dx*dt*1.52,push.dz*dt*1.52)
  }else if(guide)follow(dt)
  else{
    const step=stride(speed,side,f,yaw,dt)
    speed=step.speed
    if(speed){
      move(step.dx,step.dz)
      if(player.z>13.58&&player.z<18.46&&player.x>.36&&player.x<.6&&step.dx>.002)splash(0)
    }
    if(zoom&&(Math.abs(angleTo(yaw,zoom.yaw))>.0001||pitch!==zoom.pitch))steer(zoom.yaw,zoom.pitch,dt)
  }
  if(player.x>1.62&&player.x<3&&player.z>13.53&&player.z<18.49)splash(player.z<16?-1:1)
  if(punchAt>0){dirty=true;if(now-punchAt>500)punchAt=-5000}
  const targetZoom=zoom?zoom.factor:1
  if(camera.zoom!==targetZoom){
    camera.zoom=approach(camera.zoom,targetZoom,dt*4.5)
    camera.updateProjectionMatrix()
    dirty=true
  }
  if(!exterior&&(player.z<6||player.z<12&&Math.cos(yaw)<.2)){
    exterior=cadisStreet()
    scene.add(exterior)
    dirty=true
  }
  if(exterior)exterior.visible=outside()||player.z<13&&(player.z<4||Math.cos(yaw)<.6)
  scene.fog=outside()?haze:null
  if(station){
    const street=onRoad(player.x,player.z,elapsed,document.hidden||outside()&&station.streetPaused())
    if(street){
      stopMovement()
      station.walk(phase,0,0,0)
      accident??=streetScene(scene)
      accident.start(street,player)
      inTraffic=true
      requestAnimationFrame(frame)
      return
    }
  }
  if(station)followCamera(dt,player.x-oldX,player.z-oldZ)
  if(dirty&&(!station||zoom)){
    camera.position.copy(player)
    camera.rotation.set(pitch,Math.PI+yaw,0,'YXZ')
  }
  if(swingDoors(player,camera,dt,station?.mystery.door()))dirty=true
  if(dirty){
    camera.updateMatrixWorld()
    if(exterior?.visible)exterior.userData.setPlayer(player,camera)
  }
  const continuous=dirty
  const rolling=games.tick(now)
  const visiting=station?.mystery.tick(now,games.pool)
  const guestsMoving=station?.tick?.(now,camera,dirty,guide?.yaw)
  const spraying=station?.spray.tick(now,player)
  if(guestsMoving||dirty||rolling||visiting||spraying){
    if(dirty){updateAction();station?.positionNotes(camera)}
    atmosphere.update(now)
    renderer.render(scene,camera)
    dirty=false
  }
  quality.noteRender(now,continuous)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

export function attachStation(extension){
  station=extension
  scene.add(extension.group)
  player.set(.56,eye,8.59)
  yaw=.092;pitch=-.095
  select(-1)
  let saved=null
  return {
    punch(target){
      cancelGuide();stopPad();keys.clear();drag=null
      punchAt=performance.now();punchYaw=Math.atan2(target.x-player.x,target.z-player.z);dirty=true
    },
    streetWalk,
    get zoomed(){return !!zoom},
    pause(){
      cancelGuide();stopPad();keys.clear();drag=null
      setHelp(false)
    },
    meetAt(type){
      if(zoom){zoom=null;camera.zoom=1;camera.updateProjectionMatrix()}
      if(type==='foosball')visit(1,[1.03,3.8,Math.PI-.18,-.27,.89])
      else visit(type==='pool'?1:3)
    },
    focusTV(){
      if(zoom){zoom=null;dirty=true;return}
      cancelGuide();stopPad();keys.clear();drag=null
      const dx=-.33-player.x,dz=19.74-player.z,d=Math.hypot(dx,dz)
      zoom={yaw:Math.atan2(dx,dz),pitch:Math.atan2(2.159-eye,d),factor:Math.max(1.15,Math.min(3,d*.4))}
      dirty=true
    },
    show(){
      marker.visible=false
      if(!saved)saved={p:player.clone(),yaw,pitch,zoom}
      if(!zoom)camera.zoom=1
      keys.clear();stopPad();cancelGuide();drag=null
      setHelp(false)
      if(document.querySelector('header').dataset.hidden)hideUI()
      resize()
    },
    explore(){
      scene.add(station.hero)
      station.hero.scale.setScalar(1)
      reach=Infinity
      amount=0
      clearTimeout(hintTimer)
      el('tip').style.opacity=1
      hintTimer=setTimeout(()=>{el('tip').style.opacity=0},5500)
      camera.clearViewOffset()
      if(saved){
        player.copy(saved.p);yaw=saved.yaw;pitch=saved.pitch;zoom=saved.zoom;camera.zoom=zoom?.factor||1;saved=null
      }
      resize()
    },
    invalidate(){dirty=true},
  }
}
