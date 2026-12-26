import {sprayer} from './nightActors.js'
import * as T from 'three'
import {dressed} from './guests.js'
import {paint} from './art.js'
import {room,solids} from './model.js'

export function venueTag(parent,kind,x,y,z){
  const tag=new T.Sprite(new T.SpriteMaterial({depthWrite:false}))
  tag.position.set(x,y,z)
  parent.add(tag)
  let previous
  function update(d,lang){
    const scale=T.MathUtils.clamp(d*.218,.76,1.64)
    tag.scale.set(scale,scale/3,1)
    if(previous===lang)return
    previous=lang
    const pool=kind==='pool'
    const stats=kind==='stats'
    const label=stats?(lang==='en'?'Charts':'Ranking'):pool?(lang==='en'?'Pool':'Billar'):(lang==='en'?'Menu':'Carta')
    const image=paint(480,160,c=>{
      c.beginPath();c.roundRect(5,5,470,150,74)
      c.fillStyle='#182523';c.fill()
      c.strokeStyle=stats?'#ffcd70':'#89efd1';c.lineWidth=7;c.stroke()
      c.fillStyle=stats?'#ffe2a7':'#b7ffe7';c.font='bold 76px Arial';c.textAlign='center'
      c.fillText(label,stats?288:278,108,stats?272:293)
      c.lineWidth=8;c.lineJoin='round';c.lineCap='round'
      if(stats){
        for(const [i,h] of [42,80,61].entries())c.fillRect(51+i*29,119-h,20,h)
      }else if(pool){
        c.beginPath();c.arc(93,80,48,0,Math.PI*2);c.stroke()
        c.font='bold 85px Arial';c.fillText('8',93,109)
      }else{
        c.beginPath();c.moveTo(60,47);c.lineTo(129,47);c.lineTo(95,83);c.closePath()
        c.moveTo(95,83);c.lineTo(95,113);c.moveTo(75,113);c.lineTo(115,113);c.stroke()
      }
    })
    image.colorSpace=T.SRGBColorSpace
    tag.material.map?.dispose()
    tag.material.map=image;tag.material.needsUpdate=true
  }
  return {tag,update}
}

// A staff character distinct from the DJs. No presence record or player identity.
export function waitress(){
  const root=new T.Group()
  // Service aisle between the counter edge (1.60) and the cupboards (2.26).
  root.position.set(1.92,0,15.92)
  const model=dressed({top:'tee-cream',hair:'hair-short',bottom:'jeans',shoes:'boots',
    colors:{skin:'#ce8968',hair:'#18141e',top:'#15131c',bottom:'#302e3a',shoes:'#17121c'}})
  model.position.y=.375
  model.scale.setScalar(1.13)
  root.add(model)
  const platform=new T.Mesh(new T.BoxGeometry(.61,.281,1.55),new T.MeshStandardMaterial({color:0x372729}))
  platform.position.y=.14
  root.add(platform)
  const red=0xe4253f,gold=0xf5b451,ink=0x14111c,silver=0xddd8de
  function piece(geo,color,x,y,z){
    const part=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.65}))
    part.position.set(x,y,z);model.add(part)
    return part
  }
  function orb(x,y,z,r,color){return piece(new T.SphereGeometry(r,14,10),color,x,y,z)}
  function tube(x,y,z,r,h,color,top=r){return piece(new T.CylinderGeometry(top,r,h,22),color,x,y,z)}
  // Long black hair, cherry-red bandana and a side knot.
  orb(0,1.059,-.12,.228,ink).scale.set(1.16,1.52,.61)
  orb(0,1.214,-.047,.221,ink).scale.set(1.11,.85,.85)
  tube(0,1.277,-.016,.246,.082,red,.224).scale.z=.95
  orb(-.207,1.295,.104,.052,red)
  for(const s of [-1,1])orb(-.245+s*.035,1.348,.092,.058,red).scale.set(.7,1.44,.52)
  for(let i=-2;i<=2;i++)orb(.229*Math.sin(i*.4),1.277,-.016+.225*Math.cos(i*.4),.012,0xffefcf)
  for(const s of [-1,1]){
    orb(.217*s,1.052,-.015,.083,ink).scale.set(.69,2.95,1.2)
    orb(.237*s,1.011,.052,.041,0xa61336).scale.set(.52,3.98,.62)
    orb(.102*s,1.183,.126,.103,ink).scale.set(1,.47,.68)
    piece(new T.TorusGeometry(.045,.009,6,18),silver,.204*s,.998,.112)
    piece(new T.BoxGeometry(.064,.013,.012),ink,.102*s,1.106,.193).rotation.z=s*.27
  }
  // Studded leather lapels, choker and a skull print on the shirt.
  tube(0,.889,0,.151,.049,ink).scale.z=.87
  piece(new T.TorusGeometry(.027,.006,6,16),silver,0,.861,.14)
  for(const s of [-1,1]){
    piece(new T.BoxGeometry(.098,.323,.063),0x383541,s*.151,.698,.123).rotation.z=-s*.32
    for(let i=0;i<3;i++)orb(s*(.19-.018*i),.812-.055*i,.167,.016,silver)
    orb(.226*s,.769,.012,.097,0x262330).scale.set(1,.78,1.05)
  }
  orb(0,.762,.17,.086,0xffedd6).scale.set(1,.83,.21)
  piece(new T.BoxGeometry(.096,.056,.019),0xffedd6,0,.696,.175)
  for(const s of [-1,1])orb(.034*s,.757,.189,.023,ink).scale.z=.4
  piece(new T.OctahedronGeometry(.013),ink,0,.725,.19)
  // Bend one forearm beneath the tray.
  const arm=model.children.find(m=>m.geometry?.type==='CapsuleGeometry'&&m.position.x>.21)
  const hand=model.children.find(m=>m.position.x>.23&&m.position.y===.417)
  if(arm&&hand){
    arm.position.set(.273,.683,.032);arm.rotation.z=.45
    hand.position.set(.424,.794,.236)
    const elbow=new T.Vector3(.332,.55,.055)
    const axis=hand.position.clone().sub(elbow)
    const forearm=piece(new T.CapsuleGeometry(.062,axis.length()-.049,4,10),ink,0,0,0)
    forearm.position.copy(elbow).addScaledVector(axis,.5)
    forearm.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
  }
  tube(.43,.87,.236,.192,.024,ink)
  tube(.43,.89,.236,.194,.016,gold)
  tube(.43,.907,.236,.064,.016,0xe3e6dc)
  tube(.43,.98,.236,.011,.14,0xf7ebd8)
  tube(.43,1.111,.236,.023,.14,0xf65538,.121)
  tube(.43,1.19,.236,.123,.02,0xffddb5)
  tube(.513,1.21,.236,.052,.022,0x94cb45).rotation.x=Math.PI/2
  const lit=new Set()
  model.traverse(({material:m})=>{
    if(!m?.emissive||lit.has(m))return
    m.emissive.copy(m.color).multiplyScalar(.28)
    lit.add(m)
  })

  const menu=venueTag(root,'menu',-.18,2.218,0)
  root.visible=false
  room.add(root)
  solids.push({x:root.position.x,z:root.position.z,w:.61,d:1.55})
  const point=root.position.clone();point.y=1.56
  function update(camera,lang){
    const d=camera.position.distanceTo(point)
    root.visible=d>1&&d<10
    if(!root.visible)return
    menu.tag.visible=d<7.7
    const a=Math.atan2(camera.position.z-point.z,point.x-camera.position.x)
    model.rotation.y=-Math.PI/2+T.MathUtils.clamp(a,-.42,.42)
    menu.update(d,lang)
  }
  return {point,update,root,tag:menu.tag,spray:sprayer(model)}
}
