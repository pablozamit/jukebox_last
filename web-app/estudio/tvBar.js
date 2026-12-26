import * as T from 'three'
import {dressed} from './guests.js'
import {paint} from './art.js'

// The bar on TV is staged. The cast never enters Firestore or the playable room.
const cast=[
  [.04,13.43,1.08,'curly','bolt','#482131','#9c5037'],
  [.05,14.64,1.16,'bun','bowling','#da6536','#e7a377'],
  [.04,15.92,1.05,'short','bones','#282132','#c3764c'],
  [.05,17.19,1.10,'ponytail','sunset','#ff5087','#e9a47c'],
  [.07,18.43,1.13,'mohawk','blaze','#32b9b8','#a85b47'],
  [-.52,13.98,1.01,'bob','mariner','#d2a84d','#df9469'],
  [-.58,15.16,1.03,'mohawk','rider','#d23044','#81422e'],
  [-.63,16.62,1.04,'curly','eight','#30222d','#ca805c'],
  [-.54,17.84,1.07,'mid','encore','#8b396f','#eca178']
]

function order(beer){
  const map=paint(160,168,c=>{
    c.fillStyle='#ffefd2'
    c.beginPath();c.roundRect(6,5,148,132,46);c.fill()
    c.beginPath();c.moveTo(60,128);c.lineTo(72,163);c.lineTo(96,128);c.fill()
    c.lineCap=c.lineJoin='round';c.lineWidth=8
    c.strokeStyle='#291421'
    if(beer){
      c.beginPath();c.roundRect(78,56,41,40,9);c.stroke()
      c.fillStyle='#ffae2c';c.beginPath();c.roundRect(45,42,51,70,6);c.fill();c.stroke()
      c.beginPath();c.moveTo(63,68);c.lineTo(63,96);c.moveTo(79,68);c.lineTo(79,96);c.lineWidth=5;c.stroke()
      c.lineWidth=7;c.fillStyle='#fff'
      c.beginPath();c.moveTo(44,55);c.bezierCurveTo(30,46,43,27,56,32);c.bezierCurveTo(63,17,84,21,86,33);c.bezierCurveTo(104,30,110,56,96,55);c.closePath();c.fill();c.stroke()
    }else{
      c.beginPath();c.moveTo(80,80);c.lineTo(80,112);c.moveTo(58,112);c.lineTo(102,112);c.stroke()
      c.beginPath();c.moveTo(38,42);c.lineTo(122,42);c.lineTo(80,86);c.closePath()
      c.fillStyle='#ff4f63';c.fill();c.stroke()
      c.beginPath();c.arc(112,38,16,0,Math.PI*2);c.fillStyle='#92dc92';c.fill();c.stroke()
    }
  })
  map.colorSpace=T.SRGBColorSpace
  return new T.SpriteMaterial({map,toneMapped:false,depthWrite:false})
}

function patron(row,i,parent,orders){
  const [x,z,height,hair,top,color,skin]=row
  const body=dressed({hair:'hair-'+hair,top:'look-'+top,shoes:'boots',bottom:'jeans',
    colors:{skin,hair:color,bottom:'#302735',shoes:'#201925'}})
  body.scale.setScalar(height)
  body.position.set(x,.04,z)
  const bubble=new T.Sprite(orders[i%2])
  parent.add(body,bubble)
  const side=i%2?-1:1
  const arm=new T.Group()
  arm.position.set(.22*side,.776,0)
  // The sleeve and hand rotate together around the shoulder.
  for(const piece of [...body.children]){
    if(piece.position.x*side>.21&&[.63,.417].includes(piece.position.y)){
      piece.position.sub(arm.position)
      arm.add(piece)
    }
    const mat=piece.material
    if(mat?.emissive&&!mat.map)mat.emissive.copy(mat.color).multiplyScalar(.26)
    if(mat?.map&&mat.emissive){mat.emissiveMap=mat.map;mat.emissive.setScalar(.3)}
  }
  body.add(arm)
  return (time,active,phase)=>{
    const beat=i*2.83+time*2.42
    const lift=active?T.MathUtils.smoothstep(phase,0,.19)*(1-T.MathUtils.smoothstep(phase,.72,1)):0
    const wave=lift*Math.sin(time*8)
    arm.rotation.z=side*(.10+lift*2.38+.20*wave)
    arm.rotation.x=-.19-lift*.23
    body.rotation.y=Math.atan2(1.9-x,15.92-z)+.16*Math.sin(beat*.41)
    body.rotation.x=.06+.036*Math.cos(beat)+.12*lift
    body.position.y=.045+.027*Math.sin(beat)+.053*lift
    bubble.visible=lift>.04
    if(bubble.visible){
      bubble.position.set(x+.15,1.94+.08*Math.sin(beat),z)
      bubble.scale.set(.42,.45,1).multiplyScalar(lift)
    }
  }
}

const shots=[
  [[-2.37,2.1,13.36, .51,1.30,15.88,54],[-2.35,1.97,15.19, .58,1.26,15.94,55]],
  [[1.89,2.16,14.32, -.21,1.23,15.83,65],[1.92,1.89,14.84, -.32,1.21,15.99,64]],
  [[-1.8,2.05,18.79, .53,1.21,16.22,57],[-2.48,1.90,16.38, .68,1.25,15.89,55]]
]
export function barScene(scene,host){
  const group=new T.Group(),orders=[order(false),order(true)]
  const actors=cast.map((row,i)=>patron(row,i,group,orders))
  scene.add(group)
  return (camera,time)=>{
    group.visible=time!=null
    if(time==null){host.root.position.z=15.92;return}
    const sequence=[1,7,2,6,0,3,8,2,5,4]
    const slot=Math.floor(time/2.5),current=sequence[slot%sequence.length]
    const phase=time/2.5-slot
    actors.forEach((animate,i)=>animate(time,i===current,phase))
    host.root.position.z=15.92+.48*Math.sin(time*.91)
    const shot=time<8?0:time<15?1:2
    const u=shot===0?time/8:shot===1?(time-8)/7:(time-15)/10
    const [start,end]=shots[shot]
    const [x,y,z,a,b,c,fov]=start.map((v,i)=>T.MathUtils.lerp(v,end[i],u))
    camera.position.set(x,y,z)
    camera.lookAt(a,b,c)
    camera.fov=fov+Math.max(0,1.35-camera.aspect)*24
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
}
