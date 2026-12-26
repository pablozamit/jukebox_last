import {rig,dancePose,rest,crown} from './djDance.js'
import * as T from 'three'
import {createAvatar} from '../src/map/createAvatar.js'
import {CATALOG_BY_ID,DEFAULT_EQUIPPED} from '../../shared/socialCatalog.mjs'
import {paint} from './art.js'
import {glowTexture} from './lighting.js'
import {room,solids} from './model.js'
import {walkable} from './motion.mjs'

// Registered DJs keep their chosen zone. Guests use their virtual position.
const spots={
  terrace:[[.1,-4.2],[-.65,-5.7],[.44,-5.79],[-1.85,-3.84],[-2.85,-4.74]],
  entrance:[[.85,.86],[-1.11,1.08],[1.61,.91],[-1.69,.75],[.91,1.42],[-1.29,1.59]],
  foosball:[[.81,3.54],[1.53,3.7],[2.12,3.45],[-.16,2.4],[2.28,1.14],[-.68,2.9]],
  pool:[[1.3,5.86],[1.56,6.65],[-1.43,6.7],[-1.41,5.1],[1.6,4.87],[-1.37,7.58],[.62,8],[-.54,8.05]],
  tables:[[-1,10.36],[-.68,13.3],[-.65,17.1],[-1.52,11.53],[-.68,15.2],[-1.06,9.54],[-.7,18.8]],
  bar:[[-.19,14.61],[-.24,18.11],[-.18,17.19],[.56,11.76],[.67,18.94],[.03,13.19]],
}
export function disposeObject(obj){
  obj.removeFromParent()
  obj.traverse(child=>{
    if(!child.isSprite)child.geometry?.dispose()
    const mat=child.material
    if(mat?.map&&mat.map!==glowTexture)mat.map.dispose()
    mat?.dispose()
  })
}
export function dressed(equipped){
  const person=createAvatar(T,equipped,false)
  if(!equipped.hair||equipped.hair==='hair-short'){
    const color=equipped.colors?.hair||CATALOG_BY_ID[DEFAULT_EQUIPPED.hair].color
    const hair=new T.Mesh(new T.SphereGeometry(.21,18,14),new T.MeshStandardMaterial({color}))
    hair.position.set(0,1.14,-.043);hair.scale.set(.98,.89,.92);person.add(hair)
  }
  const smile=new T.Mesh(new T.TorusGeometry(.041,.006,6,16,Math.PI*.78),new T.MeshBasicMaterial({color:0x49271e}))
  smile.position.set(0,1.044,.18);smile.rotation.z=Math.PI*1.11;person.add(smile)
  for(const s of [-1,1]){
    for(const [slot,geometry,x,y] of [
      ['top',new T.CapsuleGeometry(.076,.224,4,10),s*.223,.63],
      ['skin',new T.SphereGeometry(.068,10,8),s*.237,.417],
    ]){
      const piece=CATALOG_BY_ID[equipped[slot]]
      const color=equipped.colors?.[slot]||(piece?.style==='bowling'?piece.trim:piece?.color)||CATALOG_BY_ID[DEFAULT_EQUIPPED[slot]].color
      const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color}))
      mesh.position.set(x,y,0);person.add(mesh)
    }
  }
  return person
}
function visitor(p){
  const root=new T.Group()
  const model=dressed(p.equipped||DEFAULT_EQUIPPED)
  const tag=paint(512,104,(ctx,w,h)=>{
    ctx.fillStyle='#160f17ee';ctx.beginPath();ctx.roundRect(2,2,w-4,h-4,46);ctx.fill()
    ctx.strokeStyle='#e7ae65';ctx.lineWidth=4;ctx.stroke()
    ctx.font='600 52px Segoe UI';ctx.textAlign='center';ctx.fillStyle='#ffe2ad'
    ctx.fillText(p.name||'DJ',256,69,445)
  })
  tag.colorSpace=T.SRGBColorSpace
  const label=new T.Sprite(new T.SpriteMaterial({map:tag,transparent:true,depthWrite:false}))
  label.position.y=p.guest?1.84:1.75;label.scale.set(1.02,.207,1)
  const foot=new T.Mesh(new T.PlaneGeometry(1.03,.82),new T.MeshBasicMaterial({map:glowTexture,color:0x100d0f,transparent:true,opacity:.93,depthWrite:false}))
  foot.rotation.x=-Math.PI/2;foot.position.y=.008
  model.position.y=.04
  root.add(model,label,foot)
  room.add(root)
  return {root,model,label,joints:rig(model),name:p.name||'DJ'}
}

// When several people arrive at the same preset, leave the local avatar
// in the centre and place visitors alongside it on unobstructed floor.
function place(member,occupied,hero,arrivalYaw){
  const {x,z}=member.point
  const clear=(a,b)=>walkable(solids,a,b)&&occupied.every(p=>(a-p.x)**2+(b-p.z)**2>.42)
  if(clear(x,z)){
    member.heading=null
    return member.target.set(x,0,z)
  }
  // Keep the offset stable when the local player turns to look at a guest.
  member.heading=arrivalYaw??member.heading??hero.rotation.y
  for(const distance of [.89,1.62,2.37,3.12,3.87,4.62,5.37,6.12,6.87,7.62,8.37,9.12]){
    const steps=Math.ceil(2*Math.PI*distance/.73)
    for(let i=0;i<steps;i++){
      const a=member.heading+(i%2?-1:1)*(Math.floor(i/2)+1)*2*Math.PI/steps
      const px=x+Math.sin(a)*distance,pz=z+Math.cos(a)*distance
      if(clear(px,pz))return member.target.set(px,0,pz)
    }
  }
  return member.target.set(x,0,z)
}

export function crowd(select){
  const members=new Map()
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const projection=new T.Vector3()
  let last=0,playing=false,paused=false,layoutDirty=true,hx=Infinity,hz=Infinity
  return {
    sync({people,paused:pause,leaderId,djId},dancing){
      playing=dancing;paused=pause
      const keep=new Set(),offsets={}
      for(const p of people){
        const zone=spots[p.zone]||spots.tables
        const index=offsets[p.zone]||0,slot=zone[index%zone.length]
        if(!p.guest)offsets[p.zone]=index+1
        const signature=JSON.stringify([p.name,p.equipped])
        let member=members.get(p.uid)
        if(member?.signature!==signature){
          if(member)disposeObject(member.root)
          member={...visitor(p),signature,phase:members.size*1.86}
          members.set(p.uid,member)
        }
        const leader=leaderId===p.uid
        if(leader&&!member.badge){member.badge=crown();member.root.add(member.badge)}
        if(member.badge)member.badge.visible=leader
        member.label.position.y=leader?2.08:p.guest?1.84:1.75
        member.dj=djId===p.uid
        const point=p.guest?p:{x:slot[0],z:slot[1]}
        if(member.point?.x!==point.x||member.point?.z!==point.z)layoutDirty=true
        member.point=point
        member.target??=new T.Vector3()
        keep.add(p.uid)
      }
      for(const [uid,member] of members)if(!keep.has(uid)){
        disposeObject(member.root);members.delete(uid);layoutDirty=true
      }
    },
    dock(){
      for(const {root} of members.values())root.visible=false
    },
    tick(ms,camera,moving,hero,arrivalYaw){
      if(!members.size||paused||document.hidden)return false
      if(!moving&&(reduce.matches||ms-last<1000/18))return false
      const step=Math.min(.3,(ms-last)*.00235)
      last=ms
      let visible=false
      const arrange=layoutDirty||Math.abs(hero.position.x-hx)+Math.abs(hero.position.z-hz)>.1
      const occupied=arrange?[hero.position]:null
      if(arrange){layoutDirty=false;hx=hero.position.x;hz=hero.position.z}
      for(const member of members.values()){
        const {root,model,label,phase}=member
        let walking=false
        if(member.point){
          const target=arrange?place(member,occupied,hero,arrivalYaw):member.target
          if(arrange)occupied.push(target)
          const distance=target.distanceTo(root.position)
          if(!member.placed||reduce.matches||distance>4||distance<=step){
            root.position.copy(target)
            member.placed=true
          }else{
            root.position.lerp(target,step/distance)
            walking=true
          }
        }
        const d=root.position.distanceTo(camera.position)
        projection.copy(root.position)
        projection.y+=.92
        projection.project(camera)
        root.visible=d>.96&&d<14&&projection.z<1&&projection.z>0&&Math.abs(projection.x)<1+1.6/d&&Math.abs(projection.y)<1+1.6/d
        if(!root.visible)continue
        const dx=camera.position.x-root.position.x,dz=camera.position.z-root.position.z
        // Keep the sight line from the chase camera to the player clear.
        const eyeX=camera.position.x-hero.position.x,eyeZ=camera.position.z-hero.position.z
        const reach=Math.hypot(eyeX,eyeZ)
        const along=reach?(dx*eyeX+dz*eyeZ)/reach:0
        if(reach && along<reach-.1 && Math.abs(dx*eyeZ-dz*eyeX)<reach*.5){
          root.visible=false
          continue
        }
        if(member.dj&&playing&&!walking&&!reduce.matches){
          dancePose(model,member.joints,ms*.001,.04,Math.atan2(dx,dz))
          member.dancing=true
        }else{
          if(member.dancing){rest(model,member.joints);member.dancing=false}
          model.rotation.y=walking?Math.atan2(member.target.x-root.position.x,member.target.z-root.position.z):Math.atan2(dx,dz)
          const t=ms*.0035+phase
          model.rotation.z=reduce.matches?0:Math.sin(t)*(playing ? .068 : .013)
          model.position.y=.04+(walking ? .04*Math.abs(Math.sin(ms*.009)) : playing&&!reduce.matches ? .033*Math.abs(Math.sin(t)) : 0)
        }
        label.scale.setScalar(Math.min(1.9,Math.max(.82,d*.22)))
        label.scale.y*=.205
        visible=true
      }
      return visible&&!reduce.matches
    },
    tag(id,visible){
      const guest=members.get(id)
      if(guest)guest.label.visible=visible
    },
    anchor(id,camera){
      const guest=members.get(id)
      if(!guest?.root.visible)return null
      projection.copy(guest.root.position)
      projection.y=guest.label.position.y
      projection.project(camera)
      return {x:(1+projection.x)*innerWidth/2,y:(1-projection.y)*innerHeight/2}
    },
    nearby(consider){
      for(const [id,{root,name}] of members)if(root.visible){
        const pos=root.position.clone()
        pos.y=1.14
        consider(pos,id,name)
      }
    },
    hit(ray){
      let nearest=Infinity,selected
      for(const [id,{root}] of members)if(root.visible){
        const pick=ray.intersectObject(root,true)[0]
        if(pick&&pick.distance<nearest){nearest=pick.distance;selected=id}
      }
      if(!selected)return false
      const blockers=room.children.filter(o=>o.isMesh&&o.name!=='Gráfica')
      if(ray.intersectObjects(blockers,false)[0]?.distance<nearest)return false
      select(selected)
      return true
    },
  }
}

export function television(){
  const image=paint(1024,576,()=>{})
  image.colorSpace=T.SRGBColorSpace
  const tv=new T.Mesh(new T.PlaneGeometry(2.42,1.36),new T.MeshBasicMaterial({map:image}))
  tv.position.set(-.33,2.159,19.74);tv.rotation.y=Math.PI
  room.add(tv)
  let previous=''
  const update=(track,progress)=>{
    const key=JSON.stringify([track,progress])
    if(key===previous)return
    previous=key
    const c=image.image.getContext('2d')
    const g=c.createLinearGradient(0,0,1000,530)
    g.addColorStop(0,'#1b243e');g.addColorStop(.54,'#441d43');g.addColorStop(1,'#a43043')
    c.fillStyle=g;c.fillRect(0,0,1024,576)
    c.textAlign='center'
    c.fillStyle='#ffd492';c.font='bold 46px Georgia';c.fillText('✦  L A   C A T R I N A  ✦',512,95)
    c.fillStyle='#86fbe5';c.font='bold 32px Segoe UI';c.fillText(track.status,512,187)
    c.fillStyle='#fff7e2';c.font='bold 83px Georgia';c.fillText(track.song,512,307,943)
    c.fillStyle='#ffcb9c';c.font='600 54px Segoe UI';c.fillText(track.artist,512,387,910)
    c.fillStyle='#331427';c.fillRect(65,481,894,14)
    c.fillStyle='#70ebca';c.fillRect(65,481,894*progress,14)
    image.needsUpdate=true
  }
  return {update,position:tv.position,hit:ray=>ray.intersectObject(tv).length>0}
}
