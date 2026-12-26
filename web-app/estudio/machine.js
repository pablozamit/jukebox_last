import {rig,dancePose,rest,crown} from './djDance.js'
import * as T from 'three'
import {patchImage} from '../src/djLevels.mjs'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {createAvatar} from '../src/map/createAvatar.js'
import {solids} from './model.js'
import {paint,poster} from './art.js'
import {shadow,glowTexture} from './lighting.js'
import {dressed,disposeObject} from './guests.js'
import {quality} from './quality.js'

const pi=Math.PI
const gold=0xffc073, copper=0xb87133, body=0x561f1c, black=0x130f1b, sea=0x1afbd8, honey=0xffb946
const isMetal=c=>c===gold||c===copper
export function machine(){
  const group=new T.Group(),cabinet=new T.Group()
  group.position.set(2.035,0,10.48)
  group.rotation.y=-2.31
  group.add(cabinet)
  solids.push({x:2.035,z:10.48,w:1.55,d:1.55})
  shadow(2.035,10.48,1.9,1.75,.95)
  // Batch 0 lacquer cabinet, 1 polished metals, 2 emissive strips.
  const batches=[[],[],[]]
  function part(g,x,y,z,c,lit=false,rx=0,rz=0){
    if(rx)g.rotateX(rx)
    if(rz)g.rotateZ(rz)
    g.translate(x,y,z)
    const col=new T.Color(c)
    const count=g.attributes.position.count,colors=new Float32Array(count*3)
    for(let i=0;i<count;i++)col.toArray(colors,3*i)
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    batches[lit?2:isMetal(c)?1:0].push(g.index?g.toNonIndexed():g)
  }
  function block(x,y,z,w,h,d,c,lit=false,r=.01){
    part(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,c,lit)
  }
  function disk(x,y,z,r,d,col,lit=false){
    part(new T.CylinderGeometry(r,r,d,64),x,y,z,col,lit,pi/2)
  }
  function ring(x,y,z,r,d,col,lit=false,arc=2*pi){
    part(new T.TorusGeometry(r,d,10,64,arc),x,y,z,col,lit)
  }
  function flat(x,y,z,w,h,texture,boost=1.08){
    texture.colorSpace=T.SRGBColorSpace
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,color:new T.Color().setRGB(boost,boost*.98,boost*.95)}))
    mesh.position.set(x,y,z);cabinet.add(mesh);return mesh
  }
  function glow(x,y,z,w,h,c,opacity){
    const s=new T.Sprite(new T.SpriteMaterial({map:glowTexture,color:c,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
    s.position.set(x,y,z);s.scale.set(w,h,1);cabinet.add(s)
  }
  const neck=1.58
  block(0,.82,0,1.43,1.57,.684,body,false,.08)
  disk(0,neck,0,.714,.675,body)
  disk(0,neck,.342,.69,.038,copper)
  block(0,.827,.333,1.369,1.53,.036,copper)
  disk(0,neck,.373,.61,.039,black)
  block(0,.838,.372,1.211,1.508,.046,black)
  for(const [r,d,c,lit] of [[.691,.023,gold,false],[.646,.029,sea,true],[.606,.015,copper,false],[.557,.034,honey,true],[.544,.012,0xffedb5,true],[.502,.018,gold,false],[.469,.009,0xff7154,true]]){
    ring(0,neck,.41,r,d,c,lit,pi)
    for(const s of [-1,1])part(new T.CylinderGeometry(d,d,1.43,12),s*r,neck-.714,.41,c,lit)
  }
  for(const s of [-1,1]){
    for(const y of [.23,.96,1.57]){
      block(.592*s,y,.405,.263,.102,.164,copper,false,.023)
      block(.592*s,y,.492,.245,.023,.012,gold)
    }
    for(let i=0;i<5;i++){
      const a=i*.285+.12
      part(new T.BoxGeometry(.145,.015,.04),s*.602*Math.cos(a),neck+.602*Math.sin(a),.448,copper,false,0,s*a)
    }
    glow(s*.625,.83,.5,.3,1.87,sea,.38)
    glow(s*.324,2.025,.492,.56,.61,honey,.34)
    glow(s*.57,.025,.44,.66,.23,sea,.36)
  }
  disk(0,neck,.407,.43,.036,0x211321)
  for(let i=0;i<23;i++)ring(0,neck,.429,.173+.011*i,.0024,i%3?0x372535:0x694331)
  ring(0,neck,.44,.427,.012,gold)
  disk(0,neck,.44,.152,.025,0xd54732)
  ring(0,neck,.454,.128,.004,0xffc178,true)
  disk(0,neck,.461,.031,.011,gold)
  block(0,1.608,.46,1.04,.223,.053,gold,false,.024)
  const marquee=paint(1024,202,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#dfa04b');g.addColorStop(.52,'#fff6b8');g.addColorStop(1,'#ffb74c')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.fillStyle='#451621';c.textAlign='center';c.font='900 124px Georgia';c.fillText('J U K E B O X',512,144,793)
    c.font='70px Georgia';c.fillText('✦',61,130);c.fillText('✦',964,130)
  })
  flat(0,1.608,.49,.997,.182,marquee,1.04)
  block(0,1.29,.437,.997,.33,.111,0x783c27,false,.035)
  block(0,1.29,.494,.961,.291,.051,gold,false,.019)
  const lcd=flat(0,1.29,.525,.928,.253,paint(1024,280,()=>{}),1.16)
  function refresh(track){
    const c=lcd.material.map.image.getContext('2d')
    c.fillStyle='#07191f';c.fillRect(0,0,1024,280)
    c.textAlign='center';c.font='bold 34px Arial';c.fillStyle='#4cf7cb';c.fillText(track.status||'●   S O N A N D O   A H O R A',512,60)
    c.font='bold 84px Georgia';c.fillStyle='#ffe9be';c.fillText(track.song,512,161,934)
    c.font='45px Arial';c.fillStyle='#ffe1a3';c.fillText(track.artist,512,230,920)
    lcd.material.map.needsUpdate=true
  }
  block(0,1.003,.466,1.03,.168,.231,body,false,.026)
  for(let i=0;i<12;i++){
    block((i-5.5)*.078,1.023,.588,.063,.078,.073,i===0||i===11?0xf65c48:0xffde9b,true,.012)
  }
  block(0,.902,.52,1.027,.049,.138,gold)
  block(0,.546,.423,.872,.62,.081,0x180e15)
  for(let i=-13;i<=13;i++){
    const xx=i*.032
    block(xx,.542,.471,.009,.576,.018,copper,false,0)
  }
  for(let i=-6;i<=6;i++){
    for(const s of [-1,1]){
      const len=.641-Math.max(0,Math.abs(i)-3)*.131
      part(new T.BoxGeometry(.015,len,.016),i*.063,.545-s*Math.sign(i)*(.641-len)*.428,.492,gold,false,0,-s*.452)
    }
  }
  disk(0,.579,.513,.174,.046,black)
  ring(0,.579,.539,.145,.012,sea,true)
  disk(0,.579,.54,.117,.034,copper)
  disk(0,.579,.56,.089,.015,0x3a1521)
  disk(0,.579,.572,.043,.012,honey,true)
  block(0,.134,.02,1.51,.222,.951,black,false,.059)
  block(0,.169,.035,1.522,.046,.948,copper)
  block(0,.099,.035,1.5,.018,.952,sea,true)
  const lacquer=quality.tier==='low'
    ?new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.08,envMapIntensity:.85})
    :new T.MeshPhysicalMaterial({vertexColors:true,roughness:.34,metalness:.08,clearcoat:.62,clearcoatRoughness:.2,envMapIntensity:.8})
  const cabMats=[
    lacquer,
    new T.MeshStandardMaterial({vertexColors:true,roughness:.27,metalness:.9,envMapIntensity:1.0}),
    new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
  ]
  for(const [i,geos] of batches.entries()){
    const mesh=new T.Mesh(mergeGeometries(geos),cabMats[i])
    cabinet.add(mesh)
    geos.forEach(g=>g.dispose())
  }
  // Practical light spill from the glowing grille and marquee onto the floor.
  for(const [w,h,z,y,c,opacity] of [[2.5,1.65,.92,.006,0x28e6cf,.17],[1.9,1.05,.52,.009,0xffb45c,.12]]){
    const spill=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:glowTexture,color:c,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false}))
    spill.rotation.x=-pi/2;spill.position.set(0,y,z);spill.renderOrder=2
    group.add(spill)
  }
  const hero=new T.Group()
  const original=createAvatar(T,{top:'tee-teal',hair:'hair-short',colors:{top:'#24566a',hair:'#321f1e'}},false)
  hero.add(original)
  const gear=(geo,col,x,y,z,metal=0,rough=.6)=>{
    const obj=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,metalness:metal,roughness:rough}))
    obj.position.set(x,y,z);original.add(obj);return obj
  }
  gear(new T.SphereGeometry(.211,24,16),0x321f1e,0,1.142,-.042).scale.set(.987,.913,.895)
  gear(new T.TorusGeometry(.144,.041,8,32),0x203447,0,.864,0).rotation.x=pi/2
  for(const s of [-1,1]){
    gear(new T.CapsuleGeometry(.08,.247,5,14),0x24566a,s*.223,.631,0).rotation.x=.1
    gear(new T.SphereGeometry(.073,15,12),0xcd8963,s*.231,.419,.03)
    gear(new T.CylinderGeometry(.104,.104,.081,28),0x161426,s*.2,1.097,0,.75,.3).rotation.z=pi/2
    gear(new T.CylinderGeometry(.074,.074,.013,28),gold,s*.243,1.097,0,.9,.24).rotation.z=pi/2
    gear(new T.CylinderGeometry(.055,.055,.014,28),black,s*.251,1.097,0,.4,.3).rotation.z=pi/2
  }
  gear(new T.TorusGeometry(.24,.025,10,40,pi),black,0,1.145,0,.35,.32).scale.y=.956
  const badge=poster(0);badge.colorSpace=T.SRGBColorSpace
  const defaultPatch=new T.Mesh(new T.PlaneGeometry(.225,.318),new T.MeshBasicMaterial({map:badge}))
  defaultPatch.rotation.y=pi;defaultPatch.position.set(0,.595,-.17);original.add(defaultPatch)
  hero.rotation.y=pi-.455
  hero.position.set(-.759,.035,1.02)
  group.add(hero)
  const contact=new T.Mesh(new T.PlaneGeometry(1.11,.82),new T.MeshBasicMaterial({map:glowTexture,color:0x100d0f,transparent:true,opacity:.94,depthWrite:false}))
  contact.rotation.x=-pi/2;contact.position.y=-.028
  hero.add(contact)
  const key=new T.DirectionalLight(0xffdfb5,1.6);key.position.set(-2,4,3.6)
  group.add(new T.HemisphereLight(0xffe6d4,0x7d5262,.85),key)
  for(const [x,y,z,c,power] of [[-.58,1.19,.713,sea,.72],[.45,1.92,.932,honey,.86],[-1.2,2,.4,0xf57d56,1.25]]){
    const light=new T.PointLight(c,power,2.8)
    light.position.set(x,y,z);group.add(light)
  }
  const originalRig=rig(original)
  const patch=new T.Mesh(new T.PlaneGeometry(.292,.292),new T.MeshBasicMaterial({transparent:true,depthWrite:false}))
  patch.rotation.y=pi
  patch.position.set(0,.61,-.17)
  patch.visible=false
  hero.add(patch)
  let selectedPatch
  function setPatch(min,invalidate){
    if(min===selectedPatch)return
    selectedPatch=min
    patch.material.map?.dispose()
    const url=patchImage(min)
    defaultPatch.visible=!url
    patch.visible=!!url
    patch.material.map=url?new T.TextureLoader().load(url,invalidate):null
    if(url)patch.material.map.colorSpace=T.SRGBColorSpace
    patch.material.needsUpdate=true
  }
  let custom,appearance,joints=originalRig
  let leaderCrown,perform=false,dancing=false,busy=false,lastBeat=-Infinity
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  function celebrate(leader,dj){
    if(leader&&!leaderCrown){leaderCrown=crown();hero.add(leaderCrown)}
    if(leaderCrown)leaderCrown.visible=!!leader
    perform=!!dj
  }
  function stopDance(){
    if(!dancing)return false
    rest(custom||original,joints)
    patch.position.set(0,.61,-.17)
    patch.rotation.set(0,pi,0)
    dancing=false
    return true
  }
  function danceAt(now){
    if(busy||!perform||reduce.matches)return stopDance()
    if(document.hidden||now-lastBeat<1000/24)return false
    lastBeat=now
    dancing=true
    const body=custom||original
    dancePose(body,joints,now*.001)
    patch.position.set(0,.61,-.17).applyQuaternion(body.quaternion).add(body.position)
    patch.quaternion.copy(body.quaternion)
    patch.rotateY(pi)
    return true
  }
  function walk(phase,amount,sideways,punch=0){
    busy=amount>.001||punch>.001
    if(!busy&&dancing&&perform&&!reduce.matches)return
    stopDance()
    const body=custom||original
    body.position.y=.024*Math.abs(Math.sin(phase))*amount
    patch.position.y=.61+body.position.y
    for(const {pivot,side,arm} of joints){
      const swing=Math.sin(phase)*side*amount
      pivot.rotation.x=(arm&&side===-1?-punch*1.93:0)+swing*(arm ? .39:-.56)*Math.cos(sideways)
      pivot.rotation.z=swing*(arm?-.18:.4)*Math.sin(sideways)
    }
  }
  function dock(){
    walk(0,0,0)
    group.add(hero)
    hero.rotation.y=pi-.455
    hero.position.set(-.759,.035,1.02)
  }
  function equip(items){
    const key=JSON.stringify(items)
    if(key===appearance)return
    stopDance()
    appearance=key
    if(custom)disposeObject(custom)
    original.visible=!items
    custom=items?dressed(items):null
    joints=custom?rig(custom):originalRig
    if(custom)hero.add(custom)
  }
  return {group,cabinet,hero,refresh,equip,setPatch,walk,dock,danceAt,celebrate}
}
