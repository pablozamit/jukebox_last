import * as T from 'three'
import {door,planters,stools,trail,inCocktailBar} from './sueca.mjs'
import {shopTile} from './storefronts.js'

function canvasMap(w,h,draw){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
function plaque(c,w,h,title,small){
  c.fillStyle='#072828';c.fillRect(0,0,w,h)
  c.strokeStyle='#e6b866';c.lineWidth=5;c.strokeRect(9,9,w-18,h-18)
  c.lineWidth=2;c.strokeRect(18,18,w-36,h-36)
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#ffe2a4';c.shadowColor='#f69839';c.shadowBlur=9
  c.font='bold '+Math.round(h*(small?.39:.47))+'px Georgia'
  c.fillText(title,w/2,h*(small?.4:.51),w*.88)
  if(small){
    c.fillStyle='#fff4d7';c.font='bold '+Math.round(h*.189)+'px Arial'
    c.fillText(small,w/2,h*.75,w*.85)
  }
}
function trailSigns(group){
  // Faded paint on the pavement. Taps pass straight through to the street.
  const map=canvasMap(128,192,c=>{
    c.lineJoin='round'
    c.lineCap='round'
    c.strokeStyle='#ffedbd'
    c.lineWidth=21
    c.beginPath()
    c.moveTo(20,81);c.lineTo(64,22);c.lineTo(108,81)
    c.moveTo(64,24);c.lineTo(64,168)
    c.stroke()
  })
  const paint=new T.MeshBasicMaterial({map,opacity:.76,transparent:true,depthWrite:false,toneMapped:false})
  const tile=new T.PlaneGeometry(.89,1.42),marks=[]
  for(let i=1;i<trail.length;i++){
    const [x,z]=trail[i-1],[u,v]=trail[i]
    const dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
    const count=Math.ceil(len/11)
    for(let j=0;j<count;j++){
      // Leave space beyond the avatar's head in the portrait exit view.
      const t=(j+(i===1?.7:.38))/count
      const arrow=new T.Mesh(tile,paint)
      arrow.position.set(x+dx*t,.012,z+dz*t)
      arrow.raycast=()=>{}
      marks.push([arrow,Math.atan2(dx,dz)])
      group.add(arrow)
    }
  }
  let returning
  function direction(back){
    if(returning===back)return
    returning=back
    for(const [obj,a] of marks)obj.rotation.set(-Math.PI/2,a+(back?0:Math.PI),0,'YXZ')
  }
  group.userData.direction=direction
  direction(false)
  return p=>{
    if(inCocktailBar(p.x,p.z)&&p.z<113.6)direction(true)
    if(p.x<2)direction(false)
    for(const [obj] of marks){
      const d=Math.hypot(obj.position.x-p.x,obj.position.z-p.z)
      obj.visible=d<22&&d>1.3
    }
  }
}
export function extendStreet({group,box,upper,shop,art,floor,solid,batch,r,lampMat}){
  // Continue the existing street atlas around the two corners.
  floor.quad([58,-.014,-1],[58,-.014,114.3],[77.9,-.014,114.3],[77.9,-.014,-1],0xffffff)
  floor.quad([-9,-.015,134],[119,-.015,134],[119,-.015,114.3],[-9,-.015,114.3],0xffffff)
  box(68,-.08,150,20,.12,33,0x443b44)
  for(const z of [1,111])for(let i=0;i<9;i++)box(64+i,.005,z,.47,.02,2.68,0xb6aaa3)
  function avenue(x,z0,z1,s){
    const n=Math.ceil((z1-z0)/12),w=(z1-z0)/n
    for(let i=0;i<n;i++){
      const lo=z0+w*i,hi=lo+w,facade=Math.floor(r()*8)
      const plane=(a,b,y,h,uv,col)=>art.quad([x,y,a],[x,y,b],[x,y+h,b],[x,y+h,a],col,uv)
      for(let j=0;j<6;j++){
        const k=facade+8*(j%2),y=4.07+j*3.06
        plane(lo,hi,y,3.08,[k%4*512,Math.floor(k/4)*192,512,192],j<2?0xffeadf:0xb1a3b2)
        box(x+s*.11,y,lo+w/2,.27,.15,w,0x897068)
        if(j>=3)continue
        for(let l=0;l<3;l++){
          const z=lo+(l+.5)*w/3,edge=x+s*.67
          box(x+s*.34,y+.09,z,.7,.15,2.48,0x846b61)
          box(edge,y+1,z,.05,.058,2.48,0x221f2c)
          for(let k=-4;k<=4;k++){
            const t=z+k*.3
            solid.quad([edge,y,t],[edge,y,t+.04],[edge,y+1,t+.04],[edge,y+1,t],0x29212b)
          }
        }
      }
      plane(lo,lo+w*.41,0,4.09,shopTile(),0xcbbdc3)
      plane(lo+w*.59,hi,0,4.09,shopTile(),0xb5b0ab)
      plane(lo+w*.41,lo+w*.59,0,4.09,[128*(i%13),1490,128,256],0xffe6d0)
      for(const d of [0,.41,.59])box(x+s*.08,2,lo+w*d,.28,4,.2,0x826b65)
      const z=lo+w*.72
      box(x+s*.61,3.77,z,1.3,.085,.085,0x24202b)
      box(x+s*1.14,3.59,z,.36,.25,.36,0xffd798)
      const lamp=new T.Sprite(lampMat)
      lamp.position.set(x+s*1.14,3.45,z);lamp.scale.setScalar(3.7)
      lamp.raycast=()=>{};group.add(lamp)
    }
  }
  for(const [x,s] of [[58,1],[77.9,-1]]){
    avenue(x,-3.18,114.3,s)
    avenue(x,134,168,s)
  }
  for(const [a,b,z,s] of [[-9,door-5,114.3,1],[door+5,58,114.3,1],[77.9,119,114.3,1],[-9,58,134,-1],[77.9,119,134,-1],[45,91,166,-1]]){
    const n=Math.ceil((b-a)/13),w=(b-a)/n
    for(let i=0;i<n;i++){
      upper(a+w*i,a+w*(i+1),z,s,5,i+1)
      shop(a+w*i,a+w*(i+1),z,s)
    }
  }
  for(const [x,z] of planters){
    box(x,.31,z,1.16,.63,1.16,0x884a37)
    box(x,.62,z,1.22,.11,1.22,0xc28357)
    box(x,.69,z,1.09,.043,1.09,0x35222a)
  }
  const atlas=canvasMap(2048,2048,c=>{
    for(const [i,title] of ['THE ALCHEMIST','LITERAT AZORÍN','CARRER DE SUECA','CARRER DE CADIS','51'].entries()){
      c.save();c.translate(0,i*320)
      plaque(c,i===4?320:1536,320,title,i?null:'C O C K T A I L   B A R    ·    S U E C A   5 1')
      c.restore()
    }
  })
  const labels=batch(group,atlas)
  const board=(x,y,z,w,h,i)=>labels.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],0xffffff,[0,i*320,i===4?320:1536,320])
  for(const z of [2.4,110.5]){
    const x=58.27
    labels.quad([x,3,z+1.6],[x,3,z-1.6],[x,3.67,z-1.6],[x,3.67,z+1.6],0xffffff,[0,320,1536,320])
  }
  board(55,3.06,114.55,3.5,.74,2)
  labels.quad([57.6,3,-3.45],[54.1,3,-3.45],[54.1,3.74,-3.45],[57.6,3.74,-3.45],0xffffff,[0,960,1536,320])
  upper(door-5,door+5,114.3,1,6,2)
  lounge({group,box,solid,board,lampMat,r})
  labels.flush()
  return trailSigns(group)
}

// A walk-in, open-front cocktail lounge. Geometry is baked into street batches.
function lounge({group,box,solid,board,lampMat,r}){
  const brass=0xd59950,gold=0xffdb8b,oak=0x613326,green=0x123639
  function lathe(x,y,z,rings,col,n=10){
    const p=(j,[h,w])=>[x+Math.cos(j*2*Math.PI/n)*w,y+h,z+Math.sin(j*2*Math.PI/n)*w]
    for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
      const a=rings[i-1],b=rings[i]
      solid.quad(p(j,a),p(j+1,a),p(j+1,b),p(j,b),new T.Color(col).multiplyScalar(.69+.43*Math.cos((j+1)*Math.PI*2/n)+(j===2?.86:0)))
    }
  }
  function light(x,y,z,d){
    const halo=new T.Sprite(lampMat)
    halo.position.set(x,y,z);halo.scale.setScalar(d)
    halo.raycast=()=>{};group.add(halo)
  }
  box(door,-.07,108,10,.12,12.6,0x23151b)
  for(let i=0;i<20;i++)for(let j=0;j<20;j++){
    const x=door-4.75+i*.5,z=104.53+j*.5
    const light=Math.max(.16,1.08-.13*Math.abs(x-door)-.1*Math.abs(z-106))
    solid.quad([x-.247,0,z-.247],[x+.247,0,z-.247],[x+.247,0,z+.247],[x-.247,0,z+.247],
      new T.Color((i+j)%2?0x664238:0x9a6545).multiplyScalar(light))
  }
  box(door,4.14,108,10,.16,12.6,0x301b20)
  box(door,2,102.2,10,4.2,.25,0x180f18)
  for(const s of [-1,1]){
    const x=door+s*4.97
    box(x,2,108.2,.12,4.11,12.2,green)
    for(let j=0;j<6;j++){
      box(x-s*.09,2,103+j*2,.21,4,.09,oak)
      box(x-s*.19,2.4,104+j*2,.09,1.25,1.23,brass)
      box(x-s*.25,2.4,104+j*2,.05,1.18,1.16,0x1d1521)
      for(let i=0;i<5;i++)box(x-s*.29,2.4,103.61+j*2+i*.19,.01,.23+r()*.74,.085,0xc58254)
    }
    box(x-s*.34,.41,108.5,.7,.62,6.42,0x762530)
    for(let j=0;j<20;j++)box(x-s*.19,1,105.49+j*.316,.35,.81,.294,0x942e36)
    for(let j=0;j<3;j++){
      const a=x-s*1.03,b=106.14+j*2.35
      lathe(a,0,b,[[0,.26],[.05,.26],[.11,.05],[.73,.05],[.74,.44],[.81,.44],[.81,0]],brass)
      lathe(a,.81,b,[[0,.066],[.15,.058],[.17,0]],gold)
      light(a,1,b,.84)
    }
    const a=door+s*3.16
    box(a,2,114.21,3.68,4.13,.18,0x092a2b)
    box(a,1.68,114.325,2.78,2.25,.04,brass)
    box(a,1.68,114.36,2.7,2.17,.04,0x102124)
    for(let j=-3;j<=3;j++)box(a+j*.39,1.68,114.4,.035,2.2,.05,0x906239)
    for(const y of [.48,2.88])box(a,y,114.43,3.6,.083,.32,brass)
    for(const dx of [1.32,4.91]){
      box(door+s*dx,2,114.31,.16,4.06,.24,brass)
      box(door+s*dx,2,114.45,.09,3.9,.05,green)
    }
    box(door+s*1.67,2.28,114.59,.18,.61,.18,gold)
    light(door+s*1.67,2.38,114.77,2.24)
  }
  box(door,3.53,114.34,10,1.13,.37,green)
  board(door,2.99,114.55,7.23,1.08,0)
  board(door+2.35,1.63,114.51,.59,.59,4)
  // Backlit amber shelves and fluted walnut counter.
  box(door,2,102.56,8.44,3.96,.28,oak)
  box(door,1.95,102.72,8.22,3.61,.08,0x884331)
  board(door,2.87,102.93,5.08,1.02,0)
  const glass=[0x206555,0xb85d21,0x6a2c28,0x326875,0xb78445]
  for(let k=0;k<3;k++){
    const y=1+k*.61
    box(door,y,102.99,8.2,.09,.59,oak)
    box(door,y+.06,102.85,8.06,.061,.14,gold)
    for(let j=0;j<34;j++){
      const x=door-3.85+j*.234,h=.28+r()*.17
      lathe(x,y+.054,103.11,[[0,.073],[h*.65,.073],[h*.79,.028],[h,.028],[h,0]],glass[Math.floor(r()*5)],6)
      box(x,y+.2,103.187,.101,.108,.008,j%3?0xffdda2:0xb8a79a)
    }
  }
  box(door,.52,104.89,7.51,1.04,.84,oak)
  for(let j=0;j<68;j++)box(door-3.68+j*.11,.52,105.315,.06,.93,.053,0x9b5330)
  box(door,1.09,104.89,7.76,.14,1.08,0xb1774e)
  box(door,1.03,105.444,7.72,.035,.04,gold)
  for(const x of stools){
    lathe(x,0,106.2,[[0,.25],[.05,.24],[.14,.06],[.69,.06],[.73,.266]],brass)
    lathe(x,.73,106.2,[[0,.28],[.09,.28],[.13,.24],[.13,0]],0x892b3c)
    lathe(x,1.16,105.08,[[0,.066],[.015,.009],[.13,.009],[.22,.11],[.22,0]],0xffb467)
    box(x,3.33,104.94,.027,1.44,.027,brass)
    lathe(x,2.46,104.94,[[0,.28],[.17,.22],[.27,.064],[.32,.04]],brass)
    lathe(x,2.33,104.94,[[0,0],[.06,.084],[.15,.073]],gold)
    light(x,2.38,105.06,2.6)
  }
  for(const z of [106,109,112]){
    box(door,3.96,z,10,.25,.19,oak)
    for(const s of [-1,1]){
      const x=door+s*2.57
      box(x,3.45,z,.022,1,.022,brass)
      lathe(x,2.66,z,[[0,0],[.08,.16],[.24,.15],[.3,.04]],gold)
      light(x,2.77,z,2.7)
    }
  }
}
