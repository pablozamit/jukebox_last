import * as T from 'three'
import {part,box} from './nightActors.js'
import {paint} from './art.js'
import {poolChalk,room} from './model.js'
import {hood} from '../../shared/night.mjs'

const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const strokes=[
  [[40,100],[102,32],[85,139],[157,47],[118,202],[181,139]],
  [[173,123],[220,46],[212,168],[181,200],[168,189],[204,147],[251,135]],
  [[275,82],[289,88],[300,76],[312,105],[289,122],[268,109],[275,82]],
  [[41,231],[125,209],[231,196],[331,150],[295,189]],
  [[106,234],[251,217],[208,235]]
]
const segments=strokes.flatMap(line=>line.slice(1).map((b,i)=>({a:line[i],b,first:i===0})))
function point(i,k){
  const {a,b}=segments[i]
  return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]
}
function wipePoint(t){
  const pass=t*5.99999,row=Math.floor(pass),x=(pass-row)
  return [63+554*(row%2?1-x:x),66+row*137+Math.sin(x*Math.PI*2)*8]
}
export function props(actor){
  const hand=new T.Vector3(),home=new T.Vector3(.26,.55,-.16)
  const sponge=box(actor,0xeebc79,0,0,0,.187,.134,.061)
  box(sponge,0x4f5354,0,0,.041,.19,.14,.026)
  const can=new T.Group()
  actor.add(can)
  part(can,new T.CylinderGeometry(.047,.047,.177,14),0xc7d2dc,0,.017,0)
  part(can,new T.CylinderGeometry(.049,.049,.107,14),0xff2671,0,.025,0)
  part(can,new T.CylinderGeometry(.02,.045,.033,10),0x212333,0,.122,0)
  box(can,0xff5682,0,.146,.017,.024,.024,.048)
  const board=poolChalk.image,ctx=board.getContext('2d')
  const original=document.createElement('canvas')
  original.width=board.width;original.height=board.height
  original.getContext('2d').drawImage(board,0,0)
  const ink=paint(360,270,()=>{})
  const c=ink.image.getContext('2d')
  const tag=new T.Mesh(new T.PlaneGeometry(.94,.705),new T.MeshBasicMaterial({map:ink,transparent:true,depthWrite:false}))
  tag.rotation.y=-Math.PI/2
  tag.position.set(3.742,1.228,25.17)
  room.add(tag)
  const count=38,coords=new Float32Array(count*3),geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(coords,3))
  const mist=new T.Points(geometry,new T.PointsMaterial({color:0xff418b,size:.017,transparent:true,opacity:.61,depthWrite:false}))
  mist.frustumCulled=false;actor.add(mist)
  let wiped=0,painted=-1
  function erase(f){
    const steps=Math.floor(240*f)
    if(steps===wiped)return
    if(steps<wiped){ctx.drawImage(original,0,0);wiped=0}
    ctx.fillStyle='#102b27'
    for(;wiped<steps;wiped++){
      const [x,y]=wipePoint(wiped/239)
      ctx.fillRect(x-91,y-82,182,164)
    }
    poolChalk.needsUpdate=true
  }
  function draw(f){
    const progress=f*segments.length
    if(painted!==progress){
      painted=progress
      c.clearRect(0,0,360,270)
      c.lineCap=c.lineJoin='round'
      for(const [color,width] of [['#491c50',20],['#fa2672',13],['#ffac72',3]]){
        c.strokeStyle=color;c.lineWidth=width;c.beginPath()
        for(let i=0;i<progress;i++){
          if(segments[i].first)c.moveTo(...segments[i].a)
          c.lineTo(...point(i,Math.min(progress-i,1)))
        }
        c.stroke()
      }
      ink.needsUpdate=true
    }
    const index=Math.min(segments.length-1,Math.floor(progress))
    return point(index,progress-index)
  }
  function update(t,working){
    const wipe=clamp((t-hood.wipe)/(hood.leave-hood.wipe-650))
    const spray=clamp((t-hood.spray)/(hood.finish-hood.spray))
    erase(wipe)
    const [u,v]=draw(spray)
    tag.visible=spray>0
    sponge.visible=working&&t>=hood.board+270&&t<hood.leave-310
    can.visible=working&&t>=hood.bathroom+430&&t<hood.escape-460
    mist.visible=can.visible&&spray>0&&spray<1
    if(sponge.visible){
      const [x,y]=wipePoint(wipe)
      const k=smooth((t-hood.board-270)/430)*smooth((hood.leave-310-t)/340)
      hand.set((5.147+.767*(.5-x/680)-5.08)/1.115,(1.375+.921*(.5-y/820)-.041)/1.115,.385)
      hand.lerp(home,1-k)
      sponge.position.copy(hand);sponge.position.z+=.039
      return hand
    }
    if(can.visible){
      const k=smooth((t-hood.bathroom-430)/1170)*smooth((hood.escape-460-t)/640)
      hand.set((25.39-25.17-.94*(u/360-.5))/1.115,(1.228+.705*(.5-v/270)-.041)/1.115-.146,.392)
      hand.lerp(home,1-k)
      can.position.copy(hand);can.position.z+=.048
      if(mist.visible){
        for(let i=0;i<count;i++){
          const a=(t*.007+i/count)%1
          geometry.attributes.position.setXYZ(i,hand.x+.046*a*Math.sin(i*17),hand.y+.146+.049*a*Math.cos(i*13),.486+.098*a)
        }
        geometry.attributes.position.needsUpdate=true
      }
      return hand
    }
    return null
  }
  return {update}
}
