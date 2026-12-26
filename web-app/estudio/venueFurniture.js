import * as T from 'three'
import {remapUV,tube} from './barGeo.js'

const iron=0x26262b,edge=0x434346,black=0x141418
const pi=Math.PI

function sleeve(g,index,full=true){
  const u=(index%4)/4,v=(2-Math.floor(index/4))/3
  return remapUV(g,[u+.003,v+(full?.003:.035),u+.247,v+(full?.33:.304)])
}
export function flyer(ctx,x,y,z,width,height,angle,index){
  const g=sleeve(new T.PlaneGeometry(width,height),index)
  ctx.add(g,x,y,z,0xffffff,8,0,angle,0,ctx.prints)
}
function rod(ctx,a,b,r,color){
  const p=new T.Vector3(...a),d=new T.Vector3(...b).sub(p)
  const g=new T.CylinderGeometry(r,r,d.length(),7)
  const center=p.addScaledVector(d,.5)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()))
  ctx.add(g,center.x,center.y,center.z,color)
}
export function highStool(ctx,x,z){
  const {box,shadow}=ctx
  shadow(x,z,.51,.51,.85)
  // Pressed steel seat with handhold, splayed feet and cross braces.
  box(x,.734,z,.35,.055,.35,iron,0,.022)
  box(x,.758,z,.323,.016,.323,edge,0,.008)
  box(x,.768,z,.11,.005,.033,0x08070b)
  for(const s of [-1,1]){
    box(x,.28,z+s*.174,.36,.026,.023,edge)
    box(x+s*.174,.28,z,.023,.026,.36,edge)
    for(const t of [-1,1]){
      const a=x+s*.197,b=z+t*.197
      rod(ctx,[a,.02,b],[x+s*.134,.714,z+t*.134],.024,iron)
      box(a,.022,b,.049,.043,.049,black)
    }
  }
}
function chair(ctx,x,z,angle){
  const {box,add,shadow}=ctx
  const p=(u,y,v)=>[x+Math.cos(angle)*u+Math.sin(angle)*v,y,z+Math.cos(angle)*v-Math.sin(angle)*u]
  box(x,.447,z,.436,.059,.418,iron,0,.023)
  shadow(x,z,.53,.49,.82)
  for(const s of [-1,1]){
    for(const t of [-1,1])rod(ctx,p(s*.205,.015,t*.209),p(s*.161,.451,t*.15),.015,edge)
    rod(ctx,p(s*.19,.43,.153),p(s*.215,.821,.223),.019,iron)
  }
  add(tube([p(-.215,.805,.221),p(0,.84,.268),p(.215,.805,.221)],.028,6,8),0,0,0,iron)
  for(let i=-3;i<=3;i++)rod(ctx,p(i*.049,.59,.214),p(i*.053,.817,.25-i*i*.002),.014,iron)
  add(tube([p(-.2,.602,.192),p(0,.602,.226),p(.2,.602,.192)],.021,5,8),0,0,0,iron)
}
function table(ctx,x,z,height,w,d,index,round=false){
  const {add,cyl,box,obstacle}=ctx
  obstacle(x,z,w,d)
  cyl(x,height/2,z,.046,height-.04,iron)
  box(x,.032,z,w*.63,.058,d*.57,iron,0,.012)
  if(round)cyl(x,height-.03,z,w/2,.055,edge,0,w/2,'y',32)
  else box(x,height-.032,z,w,.06,d,index===2?0xb63b25:iron,0,.011)
  const g=round?new T.CircleGeometry(w/2-.006,32):new T.PlaneGeometry(w-.013,d-.013)
  sleeve(g,index,false).rotateX(-pi/2)
  add(g,x,height,z,0xffffff,8,0,pi,0,ctx.prints)
}
export function seating(ctx){
  const {box,obstacle,drink,bottle,shadow}=ctx
  // The long bench starts after the single square table, opposite the taps.
  box(-2.627,.237,15.28,.568,.45,6.65,0x211c1a)
  obstacle(-2.63,15.28,.58,6.65)
  for(let i=0;i<6;i++){
    const z=12.52+i*1.1
    box(-2.75,.836,z,.226,.82,1.097,0x643a2d,5,.06)
    box(-2.609,.47,z,.579,.141,1.097,0x593126,5,.042)
    box(-2.638,.56,z,.012,.44,1.061,0x48251e)
  }
  for(const [i,z] of [12.42,13.43,14.44,15.45,16.46,17.47,18.48].entries()){
    table(ctx,-1.91,z,.784,.814,.95,[9,4,0,8,3,7,2][i])
    const x=-1.24+(i%3)*.035
    chair(ctx,x,z+(i%2?.055:-.05),pi/2)
    obstacle(x,z,.43,.49)
    if(i===2||i===5){drink(-2,.784,z+.31);bottle(-1.77,.784,z-.22,.82)}
  }
  table(ctx,-2.085,10.02,.77,.858,.858,2)
  for(const s of [-1,1]){
    chair(ctx,-2.09,10.02+.692*s,s>0?0:pi)
    obstacle(-2.09,10.02+.692*s,.445,.425)
  }
  drink(-2.18,.77,10.18)
  // Narrow high tables on either side of the games.
  for(const [x,z,w,d] of [[-2.53,2.25,.62,1.86],[2.324,11.965,.74,1.28]]){
    box(x,1.023,z,w,.06,d,0x302725,1,.02)
    obstacle(x,z,w,d)
    for(const s of [-1,1]){
      for(const t of [-1,1])box(x+s*(w/2-.05),.5,z+t*(d/2-.06),.05,1,.05,iron)
      const sx=x+(x<0?.575:-.593),sz=z+s*d*.297
      highStool(ctx,sx,sz);obstacle(sx,sz,.377,.377)
      if(x<0){
        const g=sleeve(new T.PlaneGeometry(w-.02,d*.48),s===1?10:4).rotateX(-pi/2)
        ctx.add(g,x,1.055,z+s*d/4,0xffffff,8,0,pi/2,0,ctx.prints)
      }
    }
    drink(x,1.055,z+.24)
    shadow(x,z,w,d)
  }
  for(const [i,x] of [.622,1.452].entries()){
    table(ctx,x,13.083,1.085,.787,.787,i?1:5,true)
    highStool(ctx,x,12.524)
    obstacle(x,12.524,.36,.36)
  }
}
export function terraceTables(ctx){
  table(ctx,-2,-1.92,.767,.818,.818,1,true)
  table(ctx,2.15,-2.08,.76,.696,.696,9,true)
  table(ctx,2.144,-1,.76,.7,.86,6)
  for(const [x,z,a] of [[-2.02,-1.24,0],[-1.385,-1.914,pi/2],[1.525,-2.05,-pi/2],[1.55,-1.16,-pi/2]]){
    chair(ctx,x,z,a);ctx.obstacle(x,z,.42,.42)
  }
  for(const [i,z] of [-3.93,-5.24].entries()){
    table(ctx,1.603,z,1.057,.86,.906,i?11:3)
    for(const s of [-1,1])highStool(ctx,1.603+s*.61,z+.178*s)
  }
}
