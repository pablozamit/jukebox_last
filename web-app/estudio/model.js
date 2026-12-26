import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import layout from './layout.mjs'
import {surface,shadow,glowTexture} from './lighting.js'
import {screen,rand} from './art.js'
import {poolSign,chalkboard,coinPlate} from './venueSigns.js'
import {rods} from './tableMotion.mjs'
import {barSection} from './barDetail.js'
import {gigAtlas} from './venuePrints.js'
import {rotor} from './fanSecret.js'
import {frontage,rear} from './entrance.js'
import {seating,highStool,flyer} from './venueFurniture.js'

export const room=new T.Group()
export const solids=[]
export let poolChalk
const data=Object.fromEntries(layout.objects.map(o=>[o.name,o.position]))
export const tables=[
  {position:data['pool-table-blue'],bed:.894,name:'Billar',football:false},
  {position:data.foosball,bed:.887,name:'Futbolín',football:true},
]
export function localizePrices(lang){
  for(const table of tables){
    if(!table.plate||table.lang===lang)continue
    table.lang=lang
    const update=coinPlate(table.football,lang)
    table.plate.image=update.image
    table.plate.needsUpdate=true
    update.dispose()
  }
}
const black=0x18161c, steel=0xaaa6a4, brass=0xd2974d, oak=0x865434
const pi=Math.PI, batches=new Map()
function add(geo,x,y,z,color,m=0,rx=0,ry=0,rz=0,map=null){
  if(rx)geo.rotateX(rx)
  if(ry)geo.rotateY(ry)
  if(rz)geo.rotateZ(rz)
  geo.translate(x,y,z)
  const v=geo.attributes.position.count, rgb=new Float32Array(v*3)
  for(let i=0;i<v;i++){rgb[3*i]=(color>>16)/255;rgb[3*i+1]=((color>>8)&255)/255;rgb[3*i+2]=(color&255)/255}
  geo.setAttribute('tint',new T.BufferAttribute(rgb,3))
  geo.setAttribute('kind',new T.BufferAttribute(new Float32Array(v).fill(m),1))
  if(!batches.has(map))batches.set(map,[])
  batches.get(map).push(geo.index?geo.toNonIndexed():geo)
}
function box(x,y,z,w,h,d,col,m=0,round=0){
  add(round?new RoundedBoxGeometry(w,h,d,1,round):new T.BoxGeometry(w,h,d),x,y,z,col,m)
}
function cyl(x,y,z,r,h,col,m=0,top=r,axis='y',sides=18){
  add(new T.CylinderGeometry(top,r,h,sides),x,y,z,col,m,axis==='z'?pi/2:0,0,axis==='x'?pi/2:0)
}
function ball(x,y,z,r,col,m=0){
  add(new T.SphereGeometry(r,18,12),x,y,z,col,m)
}
function art(x,y,z,w,h,ang,map,m=8){
  add(new T.PlaneGeometry(w,h),x,y,z,0xffffff,m,0,ang,0,map)
}
function halo(x,y,z,color,size,opacity,height=size){
  const s=new T.Sprite(new T.SpriteMaterial({map:glowTexture,color,opacity:opacity*.72,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  s.position.set(x,y,z);s.scale.set(size,height,1);room.add(s)
}
function obstacle(x,z,w,d){
  solids.push({x,z,w,d})
  shadow(x,z,w+.32,d+.34,.84)
}
function foot(x,z,r=.14){shadow(x,z,r*1.65,r*1.65,.85)}
const ctx={add,box,cyl,ball,art,halo,shadow,obstacle,drink,bottle,data,highStool,prints:gigAtlas()}
function architecture(animated){
  box(0,-.08,8.5,6,.16,23,0xb7afa1,2)
  box(0,3.55,8.5,6,.16,23,0x1e1e21,4)
  for(const s of [-1,1]){
    box(3*s,1.75,8.5,.12,3.5,23,0x242426,4)
    box(2.917*s,.085,10,.045,.17,20,black)
    for(const z of [.22,7.96,11.19,19.5])box(s*2.85,1.735,z,.17,3.47,.182,0x222326,4)
    for(const z of [2.45,6.13,9.81,13.49,17.17]){
      if(s>0&&z>12)continue
      box(s*2.698,2.911,z,.222,.078,2.836,black)
      cyl(s*2.661,2.838,z,.033,2.67,0xffefda,7,.033,'z')
      halo(s*2.613,2.793,z,0xffcd87,1.29,.21,.53)
    }
  }
  cyl(.55,3.243,10,.163,19.96,0xaba9a4,3,.163,'z',32)
  for(let i=0;i<14;i++)cyl(.55,3.243,.55+i*1.43,.173,.032,0x858483,3,.173,'z',32)
  for(const z of [1.32,10.66,16.9]){
    cyl(-.59,3.31,z,.046,.36,black)
    cyl(-.59,3.13,z,.16,.17,0x493935,3)
    if(animated)room.add(rotor(-.59,3.15,z))
    else for(let i=0;i<4;i++)add(new T.BoxGeometry(.78,.04,.16).translate(.43,0,0),-.59,3.15,z,0x383538,0,0,i*pi/2+.5)
  }
  box(1.92,3.409,15,.054,.032,8.77,0xfffce9,7)
  // Acoustic foam over the high table facing the blue foosball table.
  box(-2.914,1.46,2.24,.05,.704,2.588,black)
  for(let i=0;i<29;i++)for(let j=0;j<8;j++){
    const g=new T.ConeGeometry(.062,.075,4).rotateY(pi/4)
    add(g,-2.852,1.152+j*.088,1.008+i*.088,0x303036,0,0,0,-pi/2)
  }
  function frame(s,z,n,w,y=2.04){
    const h=w*1.28
    box(2.86*s,y,z,.082,h+.09,w+.09,0x121214,0,.012)
    box(2.816*s,y,z,.005,h+.024,w+.024,0xc3b9ab)
    flyer(ctx,2.811*s,y,z,w,h,-s*pi/2,n)
  }
  for(const [i,z] of [1.11,2.24,3.37,6.23,7.31,8.69,9.84,10.77,11.91,13.04,14.18,15.32,16.46,17.6,18.74].entries())
    frame(-1,z,(i*7+1)%12,i<3?.676:i===7?.584:.857,i<3?2.301:2.064)
  for(const [i,z] of [1.09,2.21,3.33,4.52,5.74,6.96,8.69,9.86,10.73,11.947,12.99,19.037].entries())
    frame(1,z,(i*5+3)%12,i===8?.54:i===11?.59:.829)
  if(animated)room.add(rotor(-2.635,2.61,-2.56,true))
  frontage(ctx)
  rear(ctx)
  art(-.33,2.159,19.754,2.445,1.373,pi,screen(),9)
}
function coinSlot(table,x,y,z,angle){
  const {football}=table
  const w=football ? .62:.315,h=football ? .155:.158
  const sx=Math.sin(angle),sz=Math.cos(angle)
  const side=Math.abs(sx)>.5
  if(!table.plate){table.plate=coinPlate(football,'es');table.lang='es'}
  const span=w+.148
  box(x,y,z,side ? .06:span,h+.039,side?span:.06,steel,3,.016)
  const dx=x-sz*(w/2+.006),dz=z+sx*(w/2+.006)
  cyl(dx+sx*.034,y,dz+sz*.034,.053,.015,brass,3,.053,side?'x':'z',24)
  box(dx+sx*.044,y,dz+sz*.044,side ? .01:.014,.076,side ? .014:.01,black)
  art(x+sx*.032+sz*.063,y,z+sz*.032-sx*.063,w,h,angle,table.plate,9)
}
function billiards(animated){
  const z=data['pool-table-blue'][2]
  obstacle(0,z,1.54,2.8)
  for(const x of [-.57,.57])for(const a of [-1.08,1.08]){
    cyl(x,.26,z+a,.115,.45,black,0,.152)
    cyl(x,.05,z+a,.128,.09,steel,3)
    foot(x,z+a,.25)
  }
  box(0,.61,z,1.44,.45,2.72,0x482f23,1,.065)
  box(0,.498,z,1.454,.028,2.75,0xaf7946,3,.012)
  box(0,.817,z,1.54,.125,2.83,black,0,.036)
  box(0,.882,z,1.42,.024,2.66,0x0878a7,5)
  for(const s of [-1,1]){
    box(s*.745,.88,z,.124,.088,2.81,0x72422b,1,.021)
    box(s*.697,.898,z,.07,.054,2.67,0x074f6b,5,.021)
    box(0,.88,z+1.382*s,1.58,.088,.12,0x73432a,1,.018)
    box(0,.898,z+1.331*s,1.36,.052,.075,0x074f6b,5,.02)
    box(0,.62,z+s*1.364,.58,.21,.03,steel,3,.014)
    box(0,.625,z+s*1.384,.546,.166,.024,0x0b0b0d)
    box(0,.56,z+s*1.4,.51,.018,.02,steel,3)
    coinSlot(tables[0],s*.728,.635,z-.49,s*pi/2)
    coinSlot(tables[0],s*.49,.635,z+s*1.371,s===1?0:pi)
    for(let i=-3;i<=3;i++)if(i!==0)cyl(.756*s,.925,z+i*.33,.009,.005,0xf2d9a8)
    for(const a of [-1.325,0,1.325]){
      cyl(.706*s,.925,z+a,.082,.01,0x33262b)
      cyl(.706*s,.932,z+a,.065,.01,0x06080c)
    }
  }
  if(!animated)staticBalls(z)
  poolLightsAndSigns(z)
}
// Static geometry for the offline GLB exporter.
function staticBalls(z){
  const palette=[0xffbd20,0x2243ce,0xe93126,0x702c9b,0xff6623,0x03643e,0x941b24,0x090912,0xe9aa1c,0x2f4acf,0xe1302c,0xfcf1dc]
  const pts=[[.16,.13],[-.42,.65],[.38,-.4],[-.06,.9],[.16,.52],[.28,.56],[-.43,-.44],[.08,.54],[.22,.46],[-.29,.19],[.24,.63],[-.13,-.77]]
  pts.forEach(([x,a],i)=>{
    const l=z+a,r=.036
    cyl(x,.895,l,.04,.001,0x084461)
    ball(x,.931,l,r,palette[i])
    if(i>7&&i!==11)cyl(x,.932,l,.036,.027,0xfff2d6)
    if(i!==11)ball(x,.951,l-.022,.011,0xfff4df)
    ball(x-.008,.963,l-.012,.005,0xfff9e3,7)
  })
}
function poolLightsAndSigns(z){
  cyl(.765,.938,z-.27,.012,1.43,0xdfb075,1,.006,'z')
  cyl(.765,.938,z-.756,.014,.47,0x2f1714,1,.012,'z')
  cyl(0,2.48,z,.025,2.22,brass,3,.025,'z')
  for(const a of [-.86,0,.86]){
    cyl(0,2.93,z+a,.012,1.12,black)
    cyl(0,2.4,z+a,.068,.15,brass,3)
    cyl(0,2.28,z+a,.282,.206,0x23514c,3,.072)
    cyl(0,2.175,z+a,.286,.025,brass,3)
    cyl(0,2.157,z+a,.264,.017,0xffefbf,7)
    halo(0,2.107,z+a,0xffc878,1.46,.35,.7)
  }
  // The wall bay formerly occupied by CALAVERA, between the pillar and ROCK & ROLL.
  box(-2.861,1.38,4.458,.09,1.86,.45,0x38211c,1,.018)
  for(const y of [.56,1.76]){
    box(-2.766,y,4.458,.192,.066,.486,oak,1,.012)
    box(-2.661,y,4.458,.017,.024,.484,brass,3)
  }
  for(let i=0;i<5;i++){
    const z=4.28+i*.09
    cyl(-2.74,.877,z,.025,.59,[0x541e19,0x282630,0x894327,0x153439,0x832825][i],1,.019)
    cyl(-2.74,1.675,z,.019,1.01,0xf2cc87,1,.009)
    for(const y of [.64,1.12,1.157])cyl(-2.74,y,z,.025,.017,brass,3)
    cyl(-2.74,2.188,z,.011,.024,0x67d3e8)
  }
  poolChalk=chalkboard()
  for(const [y,h,artwork] of [[2.24,.63,poolSign()],[1.375,.921,poolChalk]]){
    box(-2.851,y,5.147,.134,h+.072,.84,0x68391f,1,.014)
    box(-2.78,y,5.147,.015,h+.03,.795,brass,3)
    art(-2.766,y,5.147,.767,h,pi/2,artwork,9)
  }
  box(-2.717,.891,5.147,.21,.052,.856,oak,1)
  cyl(-2.675,.932,5.27,.016,.136,0xffefd7,0,.016,'z')
}
function foosball(){
  const [x,,z]=data.foosball
  obstacle(x,z,2.1,1.42)
  for(const a of [-.77,.77])for(const b of [-.41,.41]){
    box(x+a,.36,z+b,.11,.73,.11,black)
    foot(x+a,z+b)
  }
  box(x,.757,z,1.99,.23,1.08,0x141820,0,.045)
  box(x,.877,z,1.84,.02,.97,0x1686cc,5)
  box(x,.889,z,.01,.004,.94,0xefffff)
  add(new T.TorusGeometry(.164,.007,6,32),x,.89,z,0xffffff,0,pi/2)
  for(const s of [-1,1]){
    box(x+s*.97,.94,z,.106,.23,1.1,0x2c3245,3,.018)
    box(x,.945,z+s*.514,1.92,.17,.061,0x334151,3)
    box(x,.976,z+s*.477,1.85,.016,.018,0x38afff,7)
    coinSlot(tables[1],x+s*.49,.758,z+s*.555,s===1?0:pi)
    cyl(x+s*.94,1.21,z,.028,.42,steel,3)
  }
  for(let i=0;i<8;i++){
    const a=x+(i-3.5)*.226,s=[1,1,-1,1,-1,1,-1,-1][i]
    cyl(a,.977,z+.085*s,.012,1.47,steel,3,.012,'z')
    cyl(a,.977,z+.79*s,.033,.22,black,0,.033,'z')
    const count=rods[i]
    for(let j=0;j<count;j++){
      const b=z+(j-(count-1)/2)*.84/count
      box(a,.966,b,.048,.125,.043,s>0?0xffdb44:0xe63449)
      ball(a,1.046,b,.028,0xf6e1bb)
    }
  }
  box(x,1.42,z,1.95,.067,.083,0x1d3754,3,.018)
  box(x,1.383,z,1.92,.012,.075,0xaeedff,7)
  halo(x,1.31,z,0x2172ff,2.45,.62,.75)
}

function drink(x,y,z){
  cyl(x,y+.075,z,.039,.15,0xb85c14,6,.05)
  cyl(x,y+.151,z,.05,.021,0xffdda7,5)
  cyl(x,y+.164,z,.051,.005,0xfff6d8,3)
  cyl(x,y+.003,z,.068,.005,0xb9a57c)
}
function bottle(x,y,z,s=1){
  const color=[0x336148,0x54644a,0x9b4720,0x2a4139,0x8a834e,0x5c2d18][Math.floor(rand()*6)]
  cyl(x,y+.111*s,z,.045,.222*s,color,6,.045,'y',10)
  cyl(x,y+.241*s,z,.045,.04*s,color,6,.016,'y',10)
  cyl(x,y+.303*s,z,.016,.085*s,color,6,.016,'y',10)
  cyl(x,y+.346*s,z,.019,.018*s,rand()>.5?0xc94120:brass,3,.019,'y',10)
  cyl(x,y+.117*s,z,.046,.094*s,[0xf4dfa3,0xba4d26,0xeeeece,0x222522][Math.floor(rand()*4)],0,.046,'y',10)
  for(const a of [.079,.154])cyl(x,y+a*s,z,.0466,.005*s,brass,3,.0466,'y',10)
  cyl(x-.046,y+.117*s,z,.022*s,.004,0x752d19,0,.022*s,'x',9)
}
export function buildModel(animated=false){
  const sections=[['Sala',architecture],['Billar',billiards],['Futbolín',foosball],['Barra',()=>barSection(ctx)],['Mesas',()=>seating(ctx)]]
  for(const [name,build] of sections){
    build(animated)
    flush(name)
  }
  return room
}
function flush(name){
  for(const [map,geos] of batches){
    const geometry=mergeGeometries(geos)
    const mesh=new T.Mesh(geometry,surface(map))
    mesh.name=map?'Gráfica':name
    room.add(mesh)
    geos.forEach(g=>g.dispose())
  }
  batches.clear()
}

