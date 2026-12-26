import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {dressed} from './guests.js'
import {part,box,orb} from './nightActors.js'
import {paint} from './art.js'

const navy=0x142444,ink=0x171526,uniform=0x143169,hoodie=0x452a69,lemon=0xe0ff53
const down=new T.Vector3(0,-1,0),aim=new T.Vector3()
function patch(person,z,text,color){
  const map=paint(256,64,c=>{
    c.fillStyle=color;c.fillRect(0,0,256,64)
    c.font='900 48px Arial';c.fillStyle='#fff';c.textAlign='center';c.fillText(text,128,50,239)
  })
  const badge=new T.Mesh(new T.PlaneGeometry(.315,.079),new T.MeshBasicMaterial({map}))
  badge.position.set(0,.66,z);if(z<0)badge.rotation.y=Math.PI
  person.add(badge)
}
function uniformDetails(person){
  const badge=0xffcf46
  orb(person,0x382922,0,1.169,-.064,.207).scale.set(1,.9,.82)
  part(person,new T.CylinderGeometry(.243,.217,.137,18),navy,0,1.275,0)
  box(person,ink,0,1.214,.196,.362,.033,.221)
  box(person,badge,0,1.277,.237,.061,.061,.015).rotation.z=Math.PI/4
  for(const s of [-1,1]){
    box(person,lemon,s*.132,.72,0,.062,.293,.277)
    box(person,lemon,s*.2,.805,0,.136,.047,.165)
    box(person,ink,s*.119,.514,.116,.099,.085,.097)
  }
  box(person,lemon,0,.589,0,.433,.039,.334)
  box(person,ink,0,.475,0,.467,.057,.341)
  box(person,badge,0,.475,.178,.08,.04,.021)
  for(const z of [-.182,.182])patch(person,z,'POLICÍA','#142444')
}
function disguise(p){
  const plum=0x6a4899,orange=0xf18734
  orb(p,hoodie,0,1.128,-.082,.275).scale.set(.99,1.17,.92)
  const rim=part(p,new T.TorusGeometry(.221,.051,9,24),plum,0,1.107,.046)
  rim.scale.set(.94,1.14,1)
  orb(p,hoodie,0,1.293,.035,.23).scale.set(1.08,.56,.77)
  part(p,new RoundedBoxGeometry(.316,.125,.103,3,.035),ink,0,1.005,.161)
  for(const y of [.987,1.012])box(p,0x443854,0,y,.214,.23,.008,.004)
  for(const s of [-1,1]){
    box(p,0x28192a,s*.074,1.142,.189,.076,.014,.025).rotation.z=s*.21
    box(p,0xe5ccab,s*.071,.796,.158,.012,.164,.013).rotation.z=s*.1
    box(p,ink,s*.164,.692,.112,.061,.383,.098).rotation.z=s*.12
    box(p,orange,s*.164,.694,.165,.053,.045,.02)
  }
  // Canvas pack with a zipped pocket, grab handle, and stitched diamond.
  part(p,new T.TorusGeometry(.064,.015,6,12),ink,0,.894,-.239)
  part(p,new RoundedBoxGeometry(.416,.493,.228,3,.064),0x935027,0,.639,-.217)
  part(p,new RoundedBoxGeometry(.359,.224,.103,2,.034),orange,0,.552,-.338)
  box(p,ink,0,.608,-.392,.318,.017,.007)
  box(p,0xffd48c,.111,.584,-.399,.025,.048,.01)
  box(p,0xfdd584,0,.762,-.342,.096,.096,.015).rotation.z=Math.PI/4
  for(const s of [-1,1])box(p,ink,s*.018,.762,-.352,.011,.05,.009)
}
export function walker(police=false){
  const person=dressed({hair:'hair-none',top:'tee-cream',bottom:'jeans',shoes:police?'boots':'sneakers',
    colors:{skin:police?'#bf825d':'#d1976c',top:police?uniform:hoodie,bottom:police?navy:ink,shoes:police?ink:'#eae3db'}})
  const arms=[],legs=[]
  for(const s of [-1,1]){
    for(const arm of [true,false]){
      const joint=new T.Group()
      joint.position.set(s*(arm ? .223 : .1),arm ? .785 : .37,0)
      for(const m of [...person.children])if(m.isMesh&&m.position.x*s>0&&
        (arm?Math.abs(m.position.x)>.219&&m.position.y<.72:m.position.y<.34)){
        m.position.sub(joint.position);joint.add(m)
      }
      person.add(joint)
      if(arm){
        box(joint,police?lemon:0x8055af,0,-.268,0,.15,.047,.135)
        arms.push(joint)
      }else legs.push(joint)
    }
  }
  if(police)uniformDetails(person)
  else disguise(person)
  person.scale.setScalar(police?1.18:1.115)
  const shadow=part(person,new T.CircleGeometry(.262,16),ink,0,0,0)
  shadow.rotation.x=-Math.PI/2;shadow.material.transparent=true;shadow.material.opacity=.44
  shadow.raycast=()=>{}
  function move(pos,fast=false){
    const step=Math.sin(pos.stride*6.05)*(fast ? .68 : .49)
    person.position.set(pos.x,.041+.046*Math.abs(step),pos.z)
    person.rotation.set(0,pos.yaw,0,'YXZ')
    shadow.position.y=(.008-person.position.y)/person.scale.y
    for(let i=0;i<2;i++){
      const side=i?1:-1
      legs[i].rotation.x=side*step
      arms[i].rotation.set(-side*step*.77,0,side*.084)
      arms[i].scale.y=1
    }
  }
  function reach(hand,index=1){
    const a=arms[index]
    aim.copy(hand).sub(a.position)
    a.scale.y=aim.length()/.368
    a.quaternion.setFromUnitVectors(down,aim.normalize())
  }
  return {person,move,reach}
}
