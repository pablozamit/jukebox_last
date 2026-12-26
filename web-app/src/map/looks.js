import { panelArt } from '../lookArt.js';
import { dressArt, hemArt } from '../divas.js';

export function printOutfit(T, mesh, item) {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.scale(1.92,1.92);
  ctx.fillStyle = item.color;
  ctx.fillRect(0,0,200,100);
  const back = {
    mariner: panelArt(item).slice(0,1),
    bowling: panelArt(item).slice(0,1),
    rider: [[item.trim,'M0 10L50 40L100 10V24L50 54L0 24ZM0 82H100V91H0Z'],
      ['#fce5b5','M0 29L50 59L100 29V35L50 65L0 35Z']],
    charro: [[item.trim,'M0 7Q50 53 100 7V14Q50 60 0 14ZM0 82H100V90H0Z'],['#b43340','M0 90H100V100H0Z']],
  };
  for (const panel of [panelArt(item), item.cut ? dressArt(item,true) : back[item.style] || panelArt(item)]) {
    for (const [color,d] of panel) {
      ctx.fillStyle=color;
      ctx.fill(new Path2D(d),'evenodd');
    }
    ctx.translate(100,0);
  }
  // Split the front and back at the side seams so the lapels stay on the front.
  const shape=mesh.geometry;
  mesh.geometry=shape.toNonIndexed();
  shape.dispose();
  const { position, uv } = mesh.geometry.attributes;
  for (let i=0;i<position.count;i+=3) {
    const front = position.getZ(i)+position.getZ(i+1)+position.getZ(i+2)>0;
    for(let j=i;j<i+3;j++){
      const y=position.getY(j);
      if(y<-.21) position.setY(j,-.21+(y+.21)*.24);
      uv.setXY(j,(front ? .25 : .75)+position.getX(j)/(front ? .94 : -.94), .5+(position.getY(j)-.03)/.58);
    }
  }
  mesh.material.color.set(0xffffff);
  mesh.material.map = new T.CanvasTexture(canvas);
  mesh.material.map.colorSpace = T.SRGBColorSpace;
}

export function skirt(T,group,item) {
  const [hem,radius,tiers,fold] = ({
    flare:[.17,.314,1,.04], pleats:[.215,.279,1,.09], tutu:[.225,.357,2,.065],
    lace:[.105,.292,2,.041], ruffles:[.103,.339,3,.047], gown:[.07,.327,1,.025],
    fiesta:[.08,.354,2,.037],
  })[item.cut];
  const fabric = new T.MeshStandardMaterial({color:item.trousers,side:T.DoubleSide});
  if(typeof document!=='undefined'){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d');
    ctx.scale(1.28,1.28);ctx.fillStyle=item.trousers;ctx.fillRect(0,0,100,100);
    for(const [color,d] of hemArt(item)){ctx.fillStyle=color;ctx.fill(new Path2D(d),'evenodd')}
    fabric.map=new T.CanvasTexture(canvas);
    fabric.map.wrapS=T.RepeatWrapping;
    fabric.map.repeat.set(6,1);
    fabric.map.offset.x=.5;
    fabric.map.colorSpace=T.SRGBColorSpace;
    fabric.color.set(0xffffff);
  }
  const height=(.472-hem)/tiers;
  for(let i=0;i<tiers;i++){
    const top=.219+(radius-.219)*i/tiers;
    const bottom=.219+(radius-.219)*(i+1)/tiers+(i<tiers-1 ? .026 : 0);
    const h=height+(i>0 ? .02 : 0);
    const shape=new T.CylinderGeometry(top,bottom,h,48,1,true);
    const pos=shape.attributes.position;
    for(let j=0;j<pos.count;j++){
      const t=shape.attributes.uv.getX(j);
      const dr=1+Math.cos(t*24*Math.PI)*fold*(pos.getY(j)>0 ? .25 : 1);
      pos.setXYZ(j,pos.getX(j)*dr,pos.getY(j),pos.getZ(j)*dr*.795);
    }
    shape.computeVertexNormals();
    const layer=new T.Mesh(shape,fabric);
    layer.position.y=.472-height*(i+1)+h/2;
    group.add(layer);
  }
}

export function headgear(T, group, item, hairColor) {
  const c=item.color, dark='#21192c', gold='#ffcb58', white='#fff0c1';
  const materials=new Map();
  function part(geometry, color,x,y,z, sx=1,sy=1,sz=1, angle=0) {
    if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({
      color, roughness:color===gold ? .32 : .63,metalness:color===gold ? .36 : .04,
      emissive:color,emissiveIntensity:color===c ? .22 : .07,
    }));
    const obj=new T.Mesh(geometry,materials.get(color));
    obj.position.set(x,y,z); obj.scale.set(sx,sy,sz); obj.rotation.z=angle;
    group.add(obj);
    return obj;
  }
  const disk=(color,y,r,h,top=r)=>part(new T.CylinderGeometry(top,r,h,20),color,0,y,0,1,1,.97);
  const orb=(color,x,y,z,a,b=a,d=a)=>part(new T.SphereGeometry(1,12,8),color,x,y,z,a,b,d);
  const box=(color,x,y,z,a,b,d,angle)=>part(new T.BoxGeometry(a,b,d),color,x,y,z,1,1,1,angle);
  const sides=[-1,1];
  const blossom=(x,y,z,scale,color)=>{
    for(let k=0;k<5;k++) {
      const a=k*Math.PI*2/5;
      orb(color,x+Math.cos(a)*scale*.55,y+Math.sin(a)*scale*.55,z,scale*.48);
    }
    orb(gold,x,y,z+scale*.36,scale*.39);
  };
  switch(item.style){
    case 'ribbon':
      for(const s of sides){
        orb(c,s*.096,1.389,.084,.112,.082,.069).rotation.z=s*.33;
        box('#d01648',s*.074,1.301,.162,.065,.167,.04,s*.6);
      }
      orb('#ff8c9a',0,1.383,.143,.062);
      break;
    case 'hearts': {
      const heart=new T.Shape();
      heart.moveTo(0,-.077);
      heart.bezierCurveTo(-.18,.047,-.044,.106,0,.048);
      heart.bezierCurveTo(.044,.106,.18,.047,0,-.077);
      const lens=new T.ShapeGeometry(heart,10);
      box(c,0,1.103,.22,.393,.02,.02);
      for(const s of sides){
        part(lens,c,s*.094,1.092,.232);
        part(lens,'#512043',s*.094,1.092,.235,.76,.76,1);
        box(c,s*.193,1.102,.1,.029,.03,.24);
        orb(white,s*.094-.032,1.117,.24,.012);
      }
      break;
    }
    case 'kitty':
      for(const s of sides){
        part(new T.ConeGeometry(.123,.207,4),dark,s*.16,1.369,0,1,1,.8,-s*.33);
        part(new T.ConeGeometry(.069,.129,4),c,s*.161,1.366,.058,1,1,.65,-s*.33);
      }
      break;
    case 'pearls':
      for(let k=-5;k<=5;k++){
        const a=k*.276;
        orb(c,.255*Math.sin(a),1.19+.23*Math.cos(a),.128,.041);
      }
      break;
    case 'cowgirl':
      disk(c,1.285,.36,.044);
      disk(c,1.396,.25,.188,.181);
      disk(white,1.337,.243,.054,.233);
      for(const s of sides)box(c,s*.325,1.327,0,.142,.043,.346,s*.71);
      box(gold,0,1.337,.238,.063,.063,.018,.785);
      break;
    case 'buns':
      for(const s of sides){
        orb(hairColor,s*.218,1.371,-.02,.134);
        part(new T.TorusGeometry(.131,.018,6,16),c,s*.222,1.377,-.02);
        orb(c,s*.22,1.376,.116,.026);
      }
      break;
    case 'fascinator':
      disk(dark,1.353,.22,.035).position.x=-.078;
      disk(c,1.408,.143,.105).position.x=-.078;
      orb('#d13463',-.22,1.475,-.025,.044,.137,.037).rotation.z=.43;
      blossom(-.18,1.359,.145,.081,c);
      break;
    case 'hibiscus':
      blossom(.202,1.295,.124,.155,c);
      for(const s of sides)orb(gold,s*.211,1.009,.079,.031,.061,.031);
      break;
    case 'luna':
      disk(gold,1.265,.258,.047);
      part(new T.TorusGeometry(.076,.023,7,18,Math.PI*1.35),c,0,1.373,.245,1,1,1,.96);
      box(white,.024,1.377,.25,.044,.044,.016,.785);
      for(const s of sides)orb('#77dbea',s*.134,1.277,.214,.038);
      break;
    case 'calaca':
      disk(dark,1.318,.407,.04);
      disk(gold,1.296,.408,.013);
      disk(dark,1.417,.242,.173,.205);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        orb(i%2?c:'#ff8830',.248*Math.sin(a),1.389,.248*Math.cos(a),.085);
      }
      blossom(0,1.397,.297,.093,c);
      break;
    case 'bandana':
      disk(c,1.218,.265,.085);
      for(const s of [-1,0,1])box(white,s*.116,1.22,s?.231:.258,.033,.033,.018,Math.PI/4);
      for(const s of sides)box(c,.238,1.22+s*.039,-.1,.175,.057,.06,s*.53);
      break;
    case 'shades':
      box(c,0,1.108,.211,.392,.028,.024);
      for(const s of sides){
        orb(c,s*.091,1.082,.204,.091,.069,.024);
        orb(dark,s*.091,1.082,.215,.078,.057,.023);
        box(white,s*.091-.023,1.096,.239,.014,.053,.008,-.56);
        box(c,s*.193,1.11,.1,.029,.03,.24);
      }
      break;
    case 'beanie':
      orb(c,0,1.319,0,.266,.21,.26);
      disk('#ac3a25',1.272,.277,.108);
      disk(white,1.292,.28,.018);
      orb(white,0,1.544,0,.08);
      break;
    case 'western':
      disk(c,1.283,.375,.047);
      disk(c,1.385,.245,.19,.19);
      disk(dark,1.333,.246,.06,.231);
      for(const s of sides)box(c,s*.343,1.318,0,.118,.049,.35,s*.57);
      box(gold,0,1.337,.235,.061,.061,.02,.785);
      break;
    case 'phones':
      part(new T.TorusGeometry(.245,.035,6,24,Math.PI),dark,0,1.193,0);
      part(new T.TorusGeometry(.266,.018,6,24,Math.PI),c,0,1.193,0);
      for(const s of sides){
        orb(dark,s*.225,1.115,0,.089,.133,.119);
        orb(c,s*.265,1.116,0,.058,.103,.096);
        orb(dark,s*.29,1.116,0,.038,.071,.071);
      }
      break;
    case 'roses':
      disk('#227348',1.32,.259,.07);
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5, x=Math.sin(a),z=Math.cos(a);
        orb(i%2?c:'#ba183e',x*.245,1.348,z*.245,.092,.102,.089);
        orb(gold,x*.323,1.36,z*.323,.036);
      }
      break;
    case 'visor':
      box(dark,0,1.099,.19,.421,.121,.071);
      for(const s of sides)box(c,s*.201,1.1,.083,.045,.099,.228);
      box(c,0,1.095,.228,.406,.082,.021);
      box(white,0,1.11,.241,.374,.013,.008);
      for(const s of sides)box('#612175',s*.127,1.09,.24,.021,.073,.012,-.5);
      break;
    case 'topper':
      disk(dark,1.28,.334,.048);
      disk(c,1.423,.225,.264,.253);
      disk(dark,1.35,.24,.086);
      disk(gold,1.392,.245,.018);
      box(gold,0,1.347,.234,.071,.065,.018,.785);
      break;
    case 'horns':
      for(const s of sides){
        part(new T.CylinderGeometry(.062,.095,.167,10),c,s*.202,1.36,0,1,1,1,-s*.54);
        part(new T.ConeGeometry(.064,.168,10),c,s*.22,1.504,0,1,1,1,s*.31);
        orb('#97213c',s*.167,1.306,0,.106,.06,.107);
      }
      break;
    case 'crown':
      disk(gold,1.345,.26,.115,.273);
      disk('#a63932',1.337,.27,.039);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,x=Math.sin(a)*.247,z=Math.cos(a)*.247;
        part(new T.ConeGeometry(.109,.17,4),gold,x,1.46,z).rotation.y=a;
        orb(i%2?'#f75666':'#43efe0',x*1.1,1.34,z*1.1,.036);
      }
      break;
  }
}
