import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {paint} from './art.js'

const pi=Math.PI
const ease=t=>t*t*(3-2*t)
const clamp=t=>Math.max(0,Math.min(1,t))

// Keep each set of blades in one draw call, rotating about its own hub.
export function rotor(x,y,z,wall=false){
  const blades=[]
  for(let i=0;i<4;i++){
    const blade=wall?new T.BoxGeometry(.21,.02,.114).translate(.171,0,0):
      new T.BoxGeometry(.78,.04,.16).translate(.43,0,0)
    blades.push(blade.rotateY(i*pi/2+.5))
  }
  const mesh=new T.Mesh(mergeGeometries(blades),new T.MeshStandardMaterial({
    color:wall?0x635852:0x383538,roughness:.7,emissive:0x130e0c
  }))
  mesh.position.set(x,y,z)
  mesh.name='fan-rotor'
  mesh.userData.wall=wall
  if(wall)mesh.rotation.set(0,0,-pi/2,'ZYX')
  for(const blade of blades)blade.dispose()
  return mesh
}

function paper(){
  const map=paint(256,342,(c,w,h)=>{
    c.fillStyle='#ffedb9';c.fillRect(0,0,w,h)
    c.strokeStyle='#6b3521';c.lineWidth=5;c.strokeRect(12,12,w-24,h-24)
    c.textAlign='center';c.fillStyle='#402125'
    c.font='bold 29px Georgia';c.fillText('LA CATRINA',128,67)
    c.font='bold 110px Georgia';c.fillText('02',128,190)
    c.fillStyle='#a33128';c.font='84px Georgia';c.fillText('♣',128,289)
    c.fillStyle='#8c402e28';c.fillRect(0,170,w,4)
  })
  map.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(new T.PlaneGeometry(.315,.42,5,10),
    new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false}))
  mesh.visible=false
  return mesh
}

export function fanSecret(room,pause,refresh){
  const fans=room.children.filter(o=>o.name==='fan-rotor').map(mesh=>{
    const wall=mesh.userData.wall,r=wall ? .36:.84
    const target=new T.Mesh(new T.CylinderGeometry(r,r,wall ? .18:.24,20))
    target.position.copy(mesh.position)
    target.rotation.copy(mesh.rotation)
    target.updateMatrixWorld()
    return {mesh,target,wall}
  })
  const blockers=room.children.filter(o=>o.isMesh&&!o.material.transparent&&o.name!=='fan-rotor')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const note=paper(),from=new T.Vector3(),to=new T.Vector3()
  room.add(note)
  const dialog=document.createElement('dialog')
  dialog.id='paper-02'
  dialog.setAttribute('aria-labelledby','paper-head')
  document.body.append(dialog)
  const english=()=>document.documentElement.lang==='en'
  let active=null,started=0,angle=0
  function read(){
    if(active||!note.visible||dialog.open)return
    pause()
    const en=english()
    dialog.innerHTML=`<article>
      <div class="paper-num">LA CATRINA &nbsp; ◆ &nbsp; ${en?'SECRET':'SECRETO'} 02</div>
      <div class="paper-seal">♣</div>
      <h2 id="paper-head">${en?'Between the blades':'Entre las aspas'}</h2>
      <p>${en?'You found my note. The clue to the second secret is still unwritten.':'Has encontrado mi nota. La pista del segundo secreto aún está por escribir.'}</p>
      <div class="paper-sign">La Catrina</div>
      <button>${en?'Fold the note':'Doblar el papel'}</button>
    </article>`
    dialog.querySelector('button').onclick=()=>dialog.close()
    dialog.showModal()
  }
  dialog.onclose=()=>{note.visible=false;refresh()}

  function tap(ray,camera){
    if(note.visible&&!active&&ray.intersectObject(note)[0]?.distance<7){read();return true}
    let best=null,depth=7
    for(const fan of fans){
      const hit=ray.intersectObject(fan.target)[0]
      if(hit&&hit.distance<depth){best=fan;depth=hit.distance}
    }
    if(!best||ray.intersectObjects(blockers,false)[0]?.distance<depth-.12)return false
    if(active)return true
    pause()
    note.visible=false
    active=best
    started=performance.now()
    angle=best.mesh.rotation.y
    from.copy(best.mesh.position)
    from.y-=best.wall ? .27:.1
    if(best.wall)from.x+=.12
    to.set(best.wall?-1.52:-.64,.018,from.z+(best.wall ? .6:.24))
    // Let the paper drift off the central sightline instead of into the avatar.
    if(!best.wall&&camera.position.x>from.x)to.x-=.22
    refresh()
    return true
  }
  function tick(now){
    if(!active)return false
    const ms=Math.max(0,now-started)
    const spin=clamp(ms/(reduced.matches?420:1530))
    active.mesh.rotation.y=angle+(reduced.matches ? .47:pi*1.72)*(1-(1-spin)**3)
    const t=clamp((ms-(reduced.matches?100:310))/(reduced.matches?440:2120))
    if(t>0){
      note.visible=true
      const flutter=reduced.matches?0:Math.sin(pi*t)
      const wave=pi*t*4.4
      note.position.lerpVectors(from,to,ease(t))
      note.position.x+=flutter*.29*Math.sin(wave)
      note.position.z+=flutter*.19*Math.cos(wave)
      note.rotation.set(-pi/2+flutter*(.92+.59*Math.sin(wave)),flutter*.62*Math.cos(wave),.31+flutter*.82*Math.sin(wave+.7))
      const pos=note.geometry.attributes.position
      for(let i=0;i<pos.count;i++)pos.setZ(i,flutter*.034*Math.sin(13*pos.getY(i)+wave*2)+.004*Math.abs(pos.getY(i)*5))
      pos.needsUpdate=true
    }
    if(t===1){active=null;refresh()}
    return true
  }
  function action(player){
    if(!active&&note.visible&&Math.hypot(player.x-to.x,player.z-to.z)<6.5)
      return {label:english()?'Read note':'Leer papel',run:read}
    return null
  }
  return {tap,tick,action,open:()=>dialog.open}
}
