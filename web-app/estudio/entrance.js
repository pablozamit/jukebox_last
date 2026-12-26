import {restroom} from './restroom.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {paint} from './art.js'
import {exitSign,hoursSign} from './venueSigns.js'
import {guitarist,horns,frontSign} from './venuePrints.js'
import {terraceTables,flyer} from './venueFurniture.js'

const pi=Math.PI,white=0xe6ddc9,iron=0x202126,oak=0x855634
function menuBoard(){
  return paint(320,480,c=>{
    c.fillStyle='#efe1bc';c.fillRect(0,0,320,480)
    c.fillStyle='#29222a';c.textAlign='center'
    c.font='bold 34px Georgia';c.fillText('MOCKTAILS',160,70)
    for(let i=0;i<5;i++){
      c.font='bold 19px Georgia';c.fillText(['Mojito','Piña Colada','San Francisco','Virgin Mary','Margarita'][i],160,125+i*60)
      c.fillRect(74,140+i*60,172,1)
    }
    c.font='bold 22px Georgia';c.fillText('LA CATRINA',160,438)
  })
}
function notices(){
  return paint(256,512,c=>{
    c.fillStyle='#252728';c.fillRect(0,0,256,512)
    for(const [i,t] of ['LA CATRINA','CONSUMICIÓN','OBLIGATORIA','Wi-Fi','VISA'].entries()){
      c.fillStyle=['#e3cf9b','#f4e3ba','#f4e3ba','#327450','#fbfbfd'][i];c.fillRect(8,20+i*96,240,90)
      c.font='bold 26px Arial';c.fillStyle=i===3?'white':'#1c232f';c.textAlign='center';c.fillText(t,128,75+i*96,225)
    }
  })
}
// The white leaves swing out onto the terrace. Keep them clear of the
// third-person camera as well as the avatar while crossing the threshold.
export function entryDoors(room){
  const doorFinish=new T.MeshStandardMaterial({color:0xfff2d6,roughness:.48,emissive:0x897964})
  const glass=new T.MeshBasicMaterial({color:0x87a9b5,opacity:.115,transparent:true,side:T.DoubleSide,depthWrite:false})
  const leaves=[]
  for(const s of [-1,1]){
    const pieces=[]
    const beam=(x,y,z,w,h,d)=>pieces.push(new T.BoxGeometry(w,h,d).translate(x,y,z))
    for(const x of [.041,1.255])beam(-s*x,1.373,0,.079,2.705,.074)
    for(const y of [.067,1.057,2.681])beam(-s*.65,y,0,1.164,.09,.078)
    for(const side of [-1,1]){
      const arc=new T.TorusGeometry(.221,.024,8,24,pi).rotateZ(-s*pi/2)
      pieces.push(arc.translate(-s*1.233,1.146,side*.114))
      for(const y of [.925,1.367])beam(-s*1.233,y,side*.076,.04,.04,.085)
    }
    const frame=new T.Mesh(mergeGeometries(pieces),doorFinish)
    frame.position.set(s*1.298,0,-.026)
    const pane=new T.Mesh(new T.PlaneGeometry(1.165,2.542),glass)
    pane.position.set(-s*.65,1.374,0)
    frame.add(pane)
    if(s===-1){
      const texture=paint(384,512,c=>{
        c.fillStyle='#160f20';c.fillRect(0,0,384,512)
        c.strokeStyle=c.fillStyle='#ffd18d';c.lineWidth=7;c.strokeRect(10,10,364,492)
        c.strokeRect(23,23,338,466);c.textAlign='center'
        c.font='900 39px Georgia';c.fillText('01  ◆  02',192,94)
        c.shadowBlur=30;c.shadowColor='#ff3152';c.fillStyle='#ffae57'
        c.font='bold 206px Georgia';c.fillText('♠',192,308)
        c.shadowBlur=0;c.fillStyle='#150e1c';c.font='bold 77px Georgia';c.fillText('?',192,260)
        c.fillStyle='#ffe0b0';c.font='bold 36px Georgia';c.fillText('EASTER EGGS',192,396)
        c.font='26px Arial';c.fillText('TOCA  /  TAP',192,453)
      })
      texture.colorSpace=T.SRGBColorSpace
      const poster=new T.Mesh(new T.PlaneGeometry(.76,1.015),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}))
      poster.name='night-secret'
      poster.position.set(.66,1.836,.064)
      frame.add(poster)
    }else{
      const map=hoursSign()
      map.colorSpace=T.SRGBColorSpace
      const panel=new T.Group()
      panel.name='bar-hours'
      panel.position.set(-.65,1.836,0)
      const geo=new T.PlaneGeometry(.91,1.066)
      const material=new T.MeshBasicMaterial({map,toneMapped:false})
      for(const side of [-1,1]){
        const face=new T.Mesh(geo,material)
        face.rotation.y=side<0?pi:0
        face.position.z=side*.064
        panel.add(face)
      }
      frame.add(panel)
    }
    room.add(frame)
    leaves.push({frame,s})
  }
  let angle=0
  return (player,camera,dt,visitor=false)=>{
    const a=player.z,b=camera.position.z
    const target=visitor||Math.max(a,b)>-1.6&&Math.min(a,b)<1.36?pi/2:0
    if(angle===target)return false
    angle+=T.MathUtils.clamp(target-angle,-dt*3.35,dt*4.8)
    for(const {frame,s} of leaves)frame.rotation.y=-s*angle
    return true
  }
}
export function frontage(ctx){
  const {add,box,cyl,ball,halo,art,obstacle}=ctx
  // White door surround and translucent glass blocks.
  for(const s of [-1,1]){
    box(s*2.15,1.71,0,1.58,3.42,.16,0x29272b)
    box(s*1.345,1.41,0,.108,2.82,.234,white)
  }
  box(0,3.11,0,2.88,.75,.19,0x333333)
  box(0,2.78,0,2.87,.125,.23,white)
  box(0,.01,0,2.68,.016,.195,0xa7a299,3)
  box(0,2.986,.119,1.61,.357,.062,iron)
  art(0,2.986,.154,1.56,.326,0,exitSign(),9)
  const stickers=notices()
  art(1.59,1.54,-.093,.393,.806,pi,stickers,8)
  art(1.59,1.54,.093,.393,.806,0,stickers,8)
  for(const s of [-1,1])for(let i=0;i<5;i++)for(let j=0;j<12;j++)
    box(1.923+i*.214,.157+j*.21,s*.096,.206,.203,.082,[0x658383,0x647883,0x849292][(3*j+i+j*j)%3],6,.021)
  // Recessed terrace with its own low tiled soffit, mural and wall fan.
  box(0,3.095,-1.575,5.99,.186,3.16,0xa59c8c)
  for(let i=-4;i<=4;i++)box(i*.663,2.995,-1.57,.013,.012,3.14,0x746e61)
  for(let j=1;j<=4;j++)box(0,2.995,-.63*j,5.96,.012,.013,0x746e61)
  cyl(0,2.875,-1.426,.016,.247,iron)
  ball(0,2.724,-1.426,.071,0xffdb91,7);halo(0,2.712,-1.426,0xffba57,1.21,.86)
  art(-2.906,1.493,-1.48,2.825,2.968,pi/2,guitarist(),9)
  box(-2.753,1.022,-1.42,.287,.068,2.54,iron)
  for(const z of [-.377,-2.445])box(-2.784,.529,z,.057,1,.053,iron)
  box(-2.862,2.619,-2.574,.16,.29,.12,iron)
  cyl(-2.675,2.61,-2.56,.086,.15,white,0,.076,'x')
  for(let i=1;i<=5;i++)add(new T.TorusGeometry(.063*i,.006,4,36),-2.599,2.61,-2.56,0xcacbd0,3,0,pi/2)
  for(let i=0;i<6;i++)add(new T.BoxGeometry(.012,.63,.009),-2.599,2.61,-2.56,white,0,i*pi/6)
  flyer(ctx,2.899,1.74,-1.6,2.5,2.76,-pi/2,5)
  terraceTables(ctx)
  // The rest of the block is constructed on approach in street.js.
  box(0,3.534,-3.015,6.12,1.1,.318,iron)
  art(0,3.535,-3.181,5.79,.925,pi,frontSign(),9)
  for(const s of [-1,1]){
    box(s*4.549,1.96,-2.93,3.15,4.2,.23,0x545353,4)
    box(s*3.04,1.5,-3,.272,3,.342,0x60564a)
    for(let i=0;i<4;i++)box(s*3.336,.37+i*.751,-3.066,.388,.75,.035,[0x298670,0x19979c,0xe29d3a,0xc5ac4a][i])
    for(let i=0;i<8;i++)box(s*(3.74+.27*i),1.6,-3.07,.043,3.2,.064,iron)
    halo(s*1.844,3.52,-3.192,0xa2caff,2.2,.29,.86)
  }
  box(-1.32,.696,-4.73,.614,1.275,.12,oak)
  art(-1.32,.742,-4.796,.532,1.017,pi,menuBoard(),9)
  for(const s of [-1,1])box(-1.32+s*.3,.68,-4.74,.073,1.36,.205,oak)
  ctx.shadow(-1.32,-4.73,.91,.39)
  obstacle(-2.775,-1.462,.27,2.47)
}
export function rear(ctx){
  const {art,box,cyl,halo,add}=ctx
  // Service passage behind the painted door.
  box(-1.022,1.75,20.05,3.994,3.5,.14,0x252326,4)
  box(2.694,1.75,20.05,.707,3.5,.14,0x252326,4)
  box(1.66,2.96,20.05,1.46,1.1,.14,0x252326,4)
  restroom(ctx)
  box(1.66,-.053,21.5,2,.1,3.1,0x555154,4)
  box(1.66,2.61,21.5,2,.1,3.1,white,4)
  for(const s of [-1,1]){
    box(1.656+s*.755,1.259,21.493,.1,2.585,3.1,0x943124,4)
    box(1.653+s*.73,1.2,19.975,.091,2.44,.115,iron)
  }
  for(const z of [20.51,21.05,21.58]){
    cyl(1.189,.343,z,.209,.68,0x9ba2a3,3)
    for(const y of [.05,.178,.49,.652])cyl(1.189,y,z,.223,.045,0xabb4b6,3)
  }
  add(new T.BoxGeometry(1.424,2.36,.065),2.544,1.177,19.384,iron,0,-1.31)
  art(2.584,1.179,19.376,1.422,2.358,-1.31,horns(),9)
  cyl(2.443,1.086,18.897,.022,.21,0xa28f6f,3,.022,'z')
  box(2.536,1.082,18.976,.18,.036,.034,iron)
  box(-.33,2.159,19.818,2.613,1.51,.114,iron,0,.035)
  halo(-.33,2.15,19.62,0xff436e,3.64,.16)
  flyer(ctx,-2.109,2.11,19.88,.718,1.041,pi,11)
  flyer(ctx,.691,1.293,19.89,.494,.766,pi,6)
}
