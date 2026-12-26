import {rig,dancePose} from './djDance.js'
import * as T from 'three'
import { dressed, disposeObject } from './guests.js'

// Render on the existing TV context. The bar and its moving camera keep running.
export function tvPortrait(renderer){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,12)
  const turntable=new T.Group()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const key=new T.DirectionalLight(0xffebd0,2.1)
  key.position.set(1.7,3,4)
  const edge=new T.DirectionalLight(0xff6fa2,3.8)
  edge.position.set(-2,2,-3)
  const cool=new T.DirectionalLight(0x71fff2,2.4)
  cool.position.set(2,1,-2)
  scene.add(turntable,key,edge,cool,new T.HemisphereLight(0xfff1de,0xd19389,1.3))
  camera.position.set(0,0,5)

  // A backlit disc frames the silhouette, independently of the background shot.
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')
  ctx.translate(256,256)
  const gradient=ctx.createRadialGradient(0,0,0,0,0,253)
  for(const [at,color] of [[0,'#a13d39'],[.56,'#442034'],[.81,'#22111c'],[.82,'#e05b264d'],[1,'#da671000']])gradient.addColorStop(at,color)
  ctx.fillStyle=gradient;ctx.fillRect(-256,-256,512,512)
  for(let i=72;i<209;i+=6){
    ctx.strokeStyle=i===204?'#ffcd88':'#ffb08527'
    ctx.lineWidth=i===204?3:1
    ctx.beginPath();ctx.arc(0,0,i,0,Math.PI*2);ctx.stroke()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const halo=new T.Mesh(new T.PlaneGeometry(1.46,1.46),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
  halo.position.set(0,.82,-.78)
  scene.add(halo)
  for(const [radius,height,y,color] of [[.5,.075,-.045,0x21171e],[.505,.015,-.029,0xffbc65],[.42,.012,-.004,0x56352e]]){
    const deck=new T.Mesh(new T.CylinderGeometry(radius,radius,height,60),new T.MeshStandardMaterial({color}))
    deck.position.y=y
    turntable.add(deck)
  }
  let actor,look,joints
  function mount(outfit){
    if(actor)disposeObject(actor)
    actor=null;look=outfit
    if(!outfit)return
    actor=dressed(outfit)
    joints=rig(actor)
    turntable.add(actor)
  }
  return (outfit,time)=>{
    if(look!==outfit)mount(outfit)
    if(!actor)return
    const aspect=innerWidth/innerHeight,portrait=aspect<=1
    const x=portrait?.223:.162,y=portrait?.442:.559
    const height=portrait?Math.min(.37,.45*aspect):Math.min(.64,.32*aspect)
    const units=1.67/height
    camera.left=-x*aspect*units;camera.right=(1-x)*aspect*units
    camera.top=.74+y*units;camera.bottom=.74-(1-y)*units
    camera.updateProjectionMatrix()
    const t=reduced.matches?3:time
    const arrive=Math.min(1,t/1.1)
    dancePose(actor,joints,t,0,.2+.17*Math.sin(t*1.55)-1.4*(1-arrive)**3)
    halo.scale.setScalar(1+.045*Math.sin(t*Math.PI*112/30))
    turntable.rotation.x=.14
    turntable.position.y=.018*Math.sin(t*4.5)
    renderer.autoClear=false
    try{
      renderer.clearDepth()
      renderer.render(scene,camera)
    }finally{renderer.autoClear=true}
  }
}
