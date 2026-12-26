import * as T from 'three'
import {glowTexture} from './lighting.js'
import {lane} from './traffic.mjs'

// A compact two-tone hatchback. Built once, only on the first encounter.
function hatchback(){
  const car=new T.Group(),tyres=[]
  const cube=new T.BoxGeometry(),disc=new T.CylinderGeometry(1,1,1,20)
  disc.rotateX(Math.PI/2)
  const paint=new Map()
  function part(geometry,color,x,y,z,w,h,d,parent=car){
    if(!paint.has(color))paint.set(color,new T.MeshBasicMaterial({color,toneMapped:false}))
    const mesh=new T.Mesh(geometry,paint.get(color))
    mesh.position.set(x,y,z)
    mesh.scale.set(w,h,d)
    parent.add(mesh)
    return mesh
  }
  const box=(...args)=>part(cube,...args)
  const ink=0x181724,chrome=0xc6bdb0,gold=0xf5a333,glass=0x29354a
  // Chamfered corners, raked windscreen and contrasting roof.
  const rings=[
    [.19,-1.7,1.66,.72],[.34,-1.82,1.82,.84],[.72,-1.8,1.8,.85],
    [.86,-1.74,1.74,.81],[.96,-1.64,.98,.79],[1.45,-1.34,.4,.69],[1.53,-1.26,.33,.6]
  ].map(([y,l,r,d])=>[[l+.19,y,-d],[r-.19,y,-d],[r,y,.16-d],[r,y,d-.16],
    [r-.19,y,d],[l+.19,y,d],[l,y,d-.16],[l,y,.16-d]])
  const pos=[],rgb=[]
  function quad(a,b,c,d,hex,shade){
    const color=new T.Color(hex).multiplyScalar(shade)
    for(const v of [a,b,c,a,c,d]){pos.push(...v);rgb.push(color.r,color.g,color.b)}
  }
  for(let i=1;i<rings.length;i++)for(let j=0;j<8;j++){
    const a=rings[i-1],b=rings[i],k=(j+1)%8
    const base=[ink,0xbd611f,gold,0xffbb4e,j%2?ink:glass,0xffedc9][i-1]
    quad(a[j],a[k],b[k],b[j],base,j%2?.77:j===2?1.16:1)
  }
  const roof=rings.at(-1)
  quad(roof[0],roof[1],roof[4],roof[5],0xffedc9,1)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  car.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})))
  box(ink,1.81,.55,0,.065,.285,1.4)
  for(const y of [.46,.54,.62])box(0x675758,1.85,y,0,.015,.022,.66)
  box(chrome,1.842,.335,0,.105,.07,1.51)
  box(0xf8e8ce,1.914,.34,0,.04,.135,.44)
  box(0x36557b,1.937,.34,-.19,.01,.126,.046)
  box(0x83a4b3,.72,1.222,0,.7,.018,.985).rotation.z=-.702
  function pool(x,z,w,d,color,opacity,additive=false){
    const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
      map:glowTexture,color,opacity,transparent:true,depthWrite:false,toneMapped:false,
      blending:additive?T.AdditiveBlending:T.NormalBlending}))
    m.rotation.x=-Math.PI/2;m.position.set(x,.023,z);car.add(m)
  }
  pool(0,0,6.6,3.8,0x0b0810,1)
  for(const s of [-1,1]){
    box(ink,-.41,1.2,s*.744,.084,.5,.04).rotation.x=-s*.20
    box(chrome,0,.9,s*.821,2.88,.027,.02)
    box(ink,-.26,.8,s*.84,.177,.04,.035)
    box(ink,.7,1.02,s*.889,.2,.11,.21)
    box(0xff5634,-1.793,.673,s*.55,.056,.127,.225)
    for(const x of [-1.12,1.11]){
      const wheel=new T.Group()
      wheel.position.set(x,.322,s*.792);car.add(wheel);tyres.push(wheel)
      part(disc,0x12101a,0,0,0,.327,.327,.205,wheel)
      part(disc,chrome,0,0,s*.105,.195,.195,.03,wheel)
      part(disc,ink,0,0,s*.127,.078,.078,.017,wheel)
      for(let j=0;j<5;j++){
        const a=j*Math.PI*.4
        part(disc,0x524c50,.132*Math.cos(a),.132*Math.sin(a),s*.125,.034,.034,.013,wheel)
      }
    }
    for(const [x,r,c] of [[1.85,.158,chrome],[1.879,.132,0xffdc89],[1.9,.101,0xfffee2]])
      part(disc,c,x,.584,s*.511,r,r,.03).rotation.y=Math.PI/2
    const flare=new T.Sprite(new T.SpriteMaterial({map:glowTexture,color:0xffe6ae,transparent:true,
      depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}))
    flare.scale.set(1.63,1.63,1);flare.position.set(1.97,.584,s*.511);car.add(flare)
    pool(3.43,s*.62,6.6,2.4,0xffcb74,.53,true)
  }
  return {car,tyres}
}

const hit=1.72,notice=hit+.77,duration=notice+5.8
export function streetScene(scene){
  const {car,tyres}=hatchback()
  const screen=document.createElement('dialog')
  screen.className='road-scene'
  screen.setAttribute('aria-labelledby','road-title')
  screen.innerHTML='<section hidden><svg viewBox="0 0 64 58" aria-hidden="true"><path d="M28 6 Q32 -1 36 6 L61 49 Q64 55 56 55 H8 Q0 55 3 49 Z" fill="#ffbf52" stroke="#291724" stroke-width="3"/><path d="M32 20v14m0 9v1" stroke="#291724" stroke-width="6" stroke-linecap="round"/></svg><h2 id="road-title"></h2><p></p><button type="button"></button></section>'
  document.body.append(screen)
  const card=screen.firstElementChild,button=card.querySelector('button')
  let age=0,route,skip=false
  button.onclick=()=>{skip=true}
  screen.oncancel=e=>{e.preventDefault();if(!card.hidden)skip=true}
  return {
    start(street,p){
      age=0;skip=false
      route=lane(street,p.x,p.z)
      car.rotation.y=route.alongZ?-Math.PI/2:0
      scene.add(car)
      card.hidden=true
      const en=document.documentElement.lang==='en'
      card.querySelector('h2').textContent=en?'Drink in moderation.':'Bebe con moderación.'
      card.querySelector('p').textContent=en?'Your mum should have taught you to look both ways before crossing the street.':'Tu madre te debería haber enseñado a mirar a los dos lados cuando cruzas la calle.'
      button.textContent=en?'Back to the bar':'Volver a la barra'
      screen.showModal()
    },
    tick(dt,camera,p,hero,reduced){
      age+=dt
      const {alongZ,side,shift}=route
      const t=age-hit
      const distance=t<0?8*t:4*(1-Math.exp(-2*t))
      const x=distance-2.03
      car.position.set(p.x+(alongZ?shift:x),.004,p.z+(alongZ?x:shift))
      for(const wheel of tyres)wheel.rotation.z=-distance/.327
      const u=Math.min(1,Math.max(0,t/.73))
      const bump=reduced?0:Math.sin(Math.PI*u)
      hero.position.copy(p)
      hero.position.y=.035+bump*.84
      hero.position[alongZ?'z':'x']+=Math.max(0,distance)+u*.82
      hero.rotation.set(0,alongZ?Math.PI:-Math.PI/2,0)
      hero.rotateX(-bump*.83)
      const span=camera.aspect<1?4.65:5.25
      const lead=span+(reduced?0:Math.max(-1.3,Math.min(3.2,distance*.79)))
      const offset=side*(camera.aspect<1?1.56:2.2)
      camera.position.set(p.x+(alongZ?offset:lead),1.85+bump*.12,p.z+(alongZ?lead:offset))
      const look=lead-span-.62
      camera.lookAt(p.x+(alongZ?0:look),.82,p.z+(alongZ?look:0))
      if(age>=notice&&card.hidden){card.hidden=false;button.focus({preventScroll:true})}
      button.style.setProperty('--remaining',String(Math.min(1,(duration-age)/(duration-notice))))
      if(!skip&&age<duration)return false
      scene.remove(car)
      screen.close()
      hero.rotation.set(0,0,0)
      return true
    }
  }
}
