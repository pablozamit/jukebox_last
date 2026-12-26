import * as T from 'three'
import {glowTexture} from './lighting.js'
import {units,shopTile} from './storefronts.js'
import {blocks,tables,trees,near,far,origin,parked} from './cadis.mjs'
import {buildings,leaves,paving,lamps} from './cadisArt.js'
import {extendStreet} from './alchemist.js'
import {beyondCadis,planters} from './sueca.mjs'

// Only four static meshes, no light or draw call per balcony or parked car.
function batch(group,map=null,cutout=false){
  const pos=[],colors=[],uv=[],faces=[]
  const ink=new T.Color()
  function quad(a,b,c,d,col,region=null){
    const i=pos.length/3
    faces.push(i,i+1,i+2,i,i+2,i+3)
    pos.push(...a,...b,...c,...d)
    ink.set(col)
    for(let n=0;n<4;n++)colors.push(ink.r,ink.g,ink.b)
    if(region){
      const [x,y,w,h]=region
      const u=(x+1)/2048,v=1-(y+h-1)/2048,U=(x+w-1)/2048,V=1-(y+1)/2048
      uv.push(u,v,U,v,U,V,u,V)
    }else if(map)uv.push(0,0,1,0,1,1,0,1)
  }
  function flush(){
    const geo=new T.BufferGeometry()
    geo.setIndex(faces)
    for(const [key,data,size] of [['position',pos,3],['color',colors,3],['uv',uv,2]]){
      if(data.length)geo.setAttribute(key,new T.Float32BufferAttribute(data,size))
    }
    const mat=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,toneMapped:false,alphaTest:cutout?.42:0})
    const mesh=new T.Mesh(geo,mat)
    if(cutout)mesh.raycast=()=>{}
    group.add(mesh)
  }
  return {quad,flush}
}
export function cadisStreet(){
  let seed=547
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const group=new T.Group()
  group.name='Carrer de Cadis · Russafa'
  // Match the distant haze to the dusk sky, even when the far plane cuts
  // through the continuation of the street on a long sightline.
  const skyGeo=new T.SphereGeometry(98,24,24)
  const rgb=[]
  for(let i=0;i<skyGeo.attributes.position.count;i++){
    const height=skyGeo.attributes.position.getY(i)
    const col=new T.Color(0x30293e).lerp(new T.Color(0x100f20),Math.min(1,Math.max(0,height/77)))
    rgb.push(col.r,col.g,col.b)
  }
  skyGeo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  const sky=new T.Mesh(skyGeo,new T.MeshBasicMaterial({side:T.BackSide,vertexColors:true,fog:false,toneMapped:false,depthWrite:false}))
  sky.raycast=()=>{}
  sky.renderOrder=-10
  group.add(sky)
  const shadow=new T.Mesh(new T.PlaneGeometry(1.7,1.36),new T.MeshBasicMaterial({map:glowTexture,color:0x100917,transparent:true,opacity:.91,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2
  shadow.raycast=()=>{}
  group.add(shadow)
  group.userData.setPlayer=(player,camera)=>{
    sky.position.copy(camera.position)
    shadow.visible=player.z< -3||beyondCadis(player.x,player.z)
    shadow.position.set(player.x,.014,player.z)
    updateTrail(player)
  }
  const solid=batch(group),art=batch(group,buildings(r)),leaf=batch(group,leaves(r),true)
  const floor=batch(group,paving(r))
  floor.quad([-40,-.012,-1],[88,-.012,-1],[88,-.012,-17],[-40,-.012,-17],0xffffff)
  const shade=(col,k)=>new T.Color(col).multiplyScalar(k)
  function box(x,y,z,w,h,d,col){
    const a=x-w/2,b=x+w/2,l=z-d/2,m=z+d/2,u=y+h/2,v=y-h/2
    const end=shade(col,.63)
    solid.quad([a,v,l],[b,v,l],[b,u,l],[a,u,l],col)
    solid.quad([a,v,m],[b,v,m],[b,u,m],[a,u,m],col)
    for(const q of [a,b])solid.quad([q,v,l],[q,v,m],[q,u,m],[q,u,l],end)
    solid.quad([a,u,l],[b,u,l],[b,u,m],[a,u,m],shade(col,1.42))
    if(v>.01)solid.quad([a,v,l],[b,v,l],[b,v,m],[a,v,m],shade(col,.44))
  }
  function face(x,y,z,w,h,s,rect,color=0xffffff){
    const a=x-s*w/2,b=x+s*w/2
    art.quad([a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],color,rect)
  }
  function plate(x,z,s,i){
    box(x,4.57,z,1.46,.46,.08,0x42343a)
    face(x,4.36,z+s*.05,1.42,.42,s,[i*512,1750,512,144])
  }
  function shop(a,b,z,s,key){
    if(b-a<=0)return
    const n=key?1:Math.ceil((b-a)/6),w=(b-a)/n
    for(let k=0;k<n;k++){
      const x=a+(k+.5)*w
      face(x,0,z,w,4.1,s,shopTile(key))
      const color={bella:0x154335,king:0x6a3720,estacion:0x75442d,camilo:0x234939,clinica:0xb8b3a5,
        farmacia:0x80afa0,petarderia:0x244290,parking:0x7d7770,bartleby:0xc2b09c,tiffany:0xdbc2a2}[key]??(key?0x302a2c:0x60595a)
      box(x,2.88,z+s*.08,w,.093,.21,color)
      for(const sign of [-1,1])box(x+sign*(w*.477),1.42,z+s*.044,.09,2.84,.12,color)
      if(!key)continue
      // Give projecting signs a readable edge even at a grazing angle.
      const [tx,ty,tw]=shopTile(key)
      box(x,3.456,z+s*.089,w*.99,1.116,.19,color)
      face(x,2.91,z+s*.19,w*.988,1.1,s,[tx+2,ty+4,tw-4,48])
      if(key==='farmacia'){
        const px=x-.95
        box(px,3.39,z+s*.55,.07,.07,1.18,0x383338)
        for(const [h,d] of [[.33,1.02],[1.02,.33]]){
          box(px,3.12,z+s*.97,.18,h,d,0x19bc74)
          box(px,3.12,z+s*.97,.2,h-.12,d-.12,0x8affbd)
        }
      }
      if(key==='tiffany'||key==='camilo'){
        for(let j=0;j<2;j++){
          const px=x+(j-.5)*w*.48
          box(px,2.83,z+s*.36,w*.47,.11,.73,0xd7bf99)
          box(px,2.71,z+s*.71,w*.47,.18,.04,0xbda381)
        }
      }
      if(key==='estacion'){
        const px=x-w*.37
        box(px,3.63,z+s*.47,.06,.07,1.07,0x251e21)
        for(let i=0;i<24;i++){
          const pt=(j,d)=>[px,3.2+Math.cos(j*Math.PI/12)*d,z+s*(.89+Math.sin(j*Math.PI/12)*d)]
          for(const [outer,inner,col] of [[.47,.37,0x19191b],[.37,.32,0xf3dec9],[.32,0,0x19191b]])
            solid.quad(pt(i,outer),pt(i+1,outer),pt(i+1,inner),pt(i,inner),col)
        }
      }
    }
  }
  for(const {x,z,parasol} of tables){
    box(x,.49,z,.085,.98,.085,0x231e21)
    box(x,.046,z,.55,.09,.55,0x38323a)
    box(x,1,z,.8,.09,.8,0x925332)
    if(!parasol)continue
    box(x,1.85,z,.055,1.62,.055,0x67533f)
    for(let i=0;i<8;i++){
      const edge=(j,y)=>[x+Math.cos(j*Math.PI/4)*1.21,y,z+Math.sin(j*Math.PI/4)*1.21]
      const peak=[x,2.75,z]
      solid.quad(peak,edge(i,2.36),edge(i+1,2.36),peak,i%2?0xd4b68e:0xc7af8f)
      solid.quad(edge(i,2.36),edge(i+1,2.36),edge(i+1,2.24),edge(i,2.24),0xaa876d)
    }
  }
  function upper(a,b,z,s,floors,i){
    const x=(a+b)/2,w=b-a
    for(let j=0;j<floors;j++){
      const y=4.07+j*3.06,k=(i+j*8)%16
      const tint=[0xffe6cf,0xe5ced0,0xb7afbd,0x9b95ab,0x8b889f,0x817d98,0x726f88][Math.min(j,6)]
      face(x,y,z,w,3.08,s,[k%4*512,Math.floor(k/4)*192,512,192],tint)
      box(x,y+.075,z+s*.085,w,.14,.26,j<2?0x947665:0x555061)
      if(j>=4)continue
      for(let m=-1;m<=1;m++){
        const bx=x+m*w/3,bw=Math.min(3.25,w*.27),edge=z+s*.8
        box(bx,y+.14,z+s*.43,bw,.14,.86,j<2?0x967467:0x514550)
        box(bx,y+1.13,edge,bw,.059,.055,0x29232a)
        box(bx,y+.33,edge,bw,.032,.04,0x352731)
        for(let p=0;p<=10;p++){
          const px=bx+bw*(p/10-.5)
          solid.quad([px-.018,y+.2,edge],[px+.018,y+.2,edge],[px+.018,y+1.13,edge],[px-.018,y+1.13,edge],0x211c25)
        }
        for(const sign of [-1,1])box(bx+sign*bw/2,y+1.13,z+s*.42,.05,.05,.82,0x211e29)
        if(r()<.4){
          box(bx-.24,y+.47,edge,.83,.26,.23,0x854d38)
          for(let t=0;t<4;t++)box(bx-.53+t*.19,y+.61,edge,.21,.18+r()*.21,.245,0x3e512f)
        }
      }
    }
    box(x,4.09+floors*3.06,z,w+.1,.33,.79,0x574755)
  }
  let index=0
  for(let side=0;side<2;side++){
    const s=side?1:-1,z=side?far:near
    for(const [left,right,num,door,levels] of blocks[side]){
      const a=left-origin,b=right-origin,x=door-origin
      const i=index++
      upper(a,b,z,s,levels-1,i)
      box(a,2,z+s*.08,.21,4.1,.19,0x79645b)
      const [low,high]=units[num]||[]
      if(num===54)box((x+3)/2,2,z+.14,x-3,4,.2,0x766253)
      else shop(a,x-.99,z,s,low)
      shop(x+.99,b,z,s,high)
      face(x,0,z+s*.11,2.02,4.09,s,[128*i,1490,128,256])
      for(const sign of [-1,1])box(x+sign,2,z+s*.14,.12,4,.23,0x907860)
      if(num===50)plate(b-.95,z-.13,s,0)
      if(num===45)plate(x-2.4,z+.18,s,1)
      if(num===62)plate(b-.85,z-.15,s,2)
      if(num===53)plate(b-1.3,z+.12,s,3)
    }
    for(const [a,b] of (side?[[83,92],[99,128]]:[[74,85.8],[105.7,128]])){
      const depth=z-s*(side&&a<90?6:0)
      upper(a-origin,b-origin,depth,s,6,3)
      shop(a-origin,b-origin,depth,s)
      if(side)box(a-origin,8,depth-s*6,.2,16,12,0x453944)
    }
  }
  // The oblique opening of Tomasos and the farther intersection.
  for(const [x,z,w] of [[-21,-25,24],[66,-27,34]]){
    const s=z<0?1:-1
    for(let i=-1;i<=1;i++){
      const a=x+(i-.5)*w/3,b=a+w/3
      upper(a,b,z,s,5,i+3)
      shop(a,b,z,s)
    }
    box(x,-.1,z+s*7,w,.12,15,0x443c44)
  }
  for(const [x,z] of [[-29.5,-15.31],[-12.36,-15.31],[55.1,-15.31]]){
    const sign=z<-10?-1:1
    box(x,9.5,z+sign*5,.18,19,10,0x554146)
    for(let j=0;j<6;j++)box(x,j*3+3.99,z+sign*5,.35,.2,10,0x927057)
  }
  for(const [a,b] of [[-39,-29],[-12,55],[72,88]]){
    box((a+b)/2,.022,-11.97,b-a,.056,.16,0xaaa19b)
  }
  box(6,.022,-6.55,61,.05,.16,0xaba196)
  // Lighted continuation beyond the playable block. Tomasos recedes obliquely.
  for(const dir of [-1,1]){
    const edge=dir<0?-40:88
    box(edge+dir*22,-.072,-9,45,.11,18,0x3e3843)
    for(const side of [-1,1]){
      const z=side<0?near:far
      for(let k=0;k<4;k++){
        const x=edge+dir*(5+k*10)
        upper(x-5,x+5,z,side,5+k%2,k+4)
        shop(x-5,x+5,z,side)
        box(x,3.54,z+side*.88,.45,.21,.4,0xffcb76)
        box(x,.02,z+side*3.1,10,.07,.18,0x857680)
      }
    }
    const x=edge+dir*39
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){
      const h=4.2+i*3,k=(i+j)%8,a=-27+j*12,b=a+12
      art.quad([x,h,a],[x,h,b],[x,h+3,b],[x,h+3,a],0x998ba1,[k%4*512,Math.floor(k/4)*192,512,192])
      if(!i)art.quad([x,0,a],[x,0,b],[x,h,b],[x,h,a],0x847587,shopTile())
    }
  }
  for(const [x,z,len,side] of [[-21,-18,18,1],[66,-20,22,1]]){
    box(x,-.11,z,len,.18,12,0x493f47)
    for(let j=0;j<5;j++)box(x+(j-2)*1.6,.001,z+side*2,.68,.018,2.4,0x958980)
  }
  for(const [i,{x,z,w,d}] of parked.entries()){
    const color=[0x484257,0x732f39,0x49556b,0xaca197,0x304846,0x827469][i]
    const layers=[
      [.22,-.48,.48,.46],[.36,-.5,.5,.5],[.68,-.49,.49,.5],
      [.83,-.46,.47,.488],[.91,-.301,.409,.471],
      [1.32,-.143,.286,.404],[1.39,-.10,.25,.365],[1.41,-.04,.22,.33]
    ]
    const outline=([h,a,b,r])=>{
      const A=x+a*w,B=x+b*w,L=z-r*d,R=z+r*d
      return [[A+.16,h,L],[B-.16,h,L],[B,h,L+.14],[B,h,R-.14],
        [B-.16,h,R],[A+.16,h,R],[A,h,R-.14],[A,h,L+.14]]
    }
    const rings=layers.map(outline)
    for(let k=1;k<rings.length;k++){
      const lo=rings[k-1],hi=rings[k]
      for(let j=0;j<8;j++){
        const next=(j+1)%8
        const base=k===5?0x263040:k===1?0x201e24:color
        solid.quad(lo[j],lo[next],hi[next],hi[j],shade(base,[.69,.88,1.3,1.6,1.85,1.35,.86][k-1]*(j%2?.83:1)))
      }
    }
    const top=rings.at(-1)
    solid.quad(top[0],top[1],top[4],top[5],shade(color,1.48))
    for(const sign of [-1,1]){
      const q=z+sign*d*.5
      box(x+.16,1.11,q-sign*.102,.079,.423,.075,0x181821)
      box(x-.94,.997,q+sign*.068,.184,.116,.153,color)
      box(x+.28,.878,q-sign*.024,w*.6,.019,.019,0x908679)
      for(const t of [-1,1]){
        const endX=x+t*(w*.49+.006)
        box(endX,.701,z+sign*.563,.049,.112,.415,t>0?0xd84738:0xffe6bc)
        box(endX,.627,z+sign*.654,.043,.046,.202,t>0?0x923330:0xf9ad50)
        box(x+t*w*.497,.465,z,.046,.112,.433,0xd3caba)
        box(x+t*w*.505,.465,z-.191,.028,.105,.044,0x243b80)
        if(t===-1){
          box(endX,.664,z,.021,.164,.63,0x17141c)
          for(let l=0;l<3;l++)box(endX-.016,.61+l*.05,z,.012,.014,.61,0x655f60)
        }
        box(x+.25+t*.51,.771,q,.17,.04,.027,0x9d8e82)
        const px=x+t*w*.318
        for(let k=0;k<14;k++){
          const pt=(j,rad,offset=.025)=>[px+Math.cos(j*Math.PI/7)*rad,.344+Math.sin(j*Math.PI/7)*rad,q+sign*offset]
          solid.quad(pt(k,.35),pt(k+1,.35),pt(k+1,.205),pt(k,.205),0x17141c)
          solid.quad(pt(k,.35),pt(k+1,.35),pt(k+1,.35,-.19),pt(k,.35,-.19),0x18151c)
          solid.quad(pt(k,.205),pt(k+1,.205),pt(k+1,0),pt(k,0),k%2?0x423e47:0x938a7e)
        }
      }
    }
  }
  for(const {x,z,small,pot} of [...trees,...planters.map(([x,z])=>({x,z,small:true,pot:true}))]){
    const h=pot?2.45+r()*.46:small?3.2:3.34+r()*.86
    box(x,h*.38,z,.195,h*.76,.194,0x48342c)
    for(let k=0;k<8;k++){
      const a=k*2.39,bx=x+Math.sin(a)*(small?.49:.84),bz=z+Math.cos(a)*.84
      solid.quad([x-.07,h*.5,z],[x+.07,h*.5,z],[bx+.05,h,bz],[bx-.05,h,bz],0x47332e)
      const y=h-.52+r()*1.28,size=pot?.89:small?.62:.88+r()*.54
      for(const [dx,dz] of [[Math.sin(a)*size,Math.cos(a)*size],[Math.cos(a)*size,-Math.sin(a)*size]]){
        leaf.quad([bx-dx,y,bz-dz],[bx+dx,y,bz+dz],[bx+dx+.38,y+size*1.76,bz+dz+.36],[bx-dx+.38,y+size*1.76,bz-dz+.36],k%2?0xb7b9b9:0xe9dcba)
      }
    }
  }
  const lampMat=new T.SpriteMaterial({map:glowTexture,color:0xffae59,opacity:.76,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  for(const s of [-1,1])for(const offset of lamps){
    const x=offset+(s>0?4:0),z=s<0?near:far
    if(s>0&&x>-29&&x<-12||x>46&&x<71)continue
    box(x,3.77,z+s*.56,.08,.08,1.23,0x312631)
    box(x,3.67,z+s*1.14,.42,.18,.4,0x29222a)
    box(x,3.52,z+s*1.14,.28,.16,.29,0xffe9ad)
    const lamp=new T.Sprite(lampMat)
    lamp.position.set(x,3.42,z+s*1.14)
    lamp.scale.set(2.5,2.3,1)
    lamp.raycast=()=>{}
    group.add(lamp)
  }
  // Distant pools of light keep the length of the street legible at night.
  const amber=new T.SpriteMaterial({map:glowTexture,color:0xffb76b,opacity:.76,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false})
  for(const dir of [-1,1])for(let i=0;i<6;i++){
    const x=(dir<0?-35:65)+dir*6*i
    const z=i%2?-13.45:-5.2
    box(x,2.1,z,.067,4.2,.067,0x44332f)
    box(x,4.21,z,.26,.23,.27,0xffd692)
    const halo=new T.Sprite(amber)
    halo.position.set(x,4.18,z)
    halo.scale.setScalar(3.54)
    halo.raycast=()=>{}
    group.add(halo)
  }
  const updateTrail=extendStreet({group,box,upper,shop,art,floor,solid,batch,r,lampMat})
  for(const layer of [solid,art,leaf,floor])layer.flush()
  return group
}
