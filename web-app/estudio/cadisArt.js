import * as T from 'three'
import {paint} from './art.js'
import {storefronts} from './storefronts.js'
import {blocks,trees,parked,tables} from './cadis.mjs'

const gradient=(c,x,y,w,h,top,bottom)=>{
  const g=c.createLinearGradient(x,y,x,y+h)
  g.addColorStop(0,top);g.addColorStop(1,bottom)
  c.fillStyle=g;c.fillRect(x,y,w,h)
}
function light(c,x,y,rx,ry,col){
  c.save();c.translate(x,y);c.scale(rx,ry)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,col);g.addColorStop(1,'transparent')
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
const finish=map=>{map.colorSpace=T.SRGBColorSpace;return map}
function grain(c,w,h,r){
  const pixels=c.getImageData(0,0,w,h),v=pixels.data
  for(let i=0;i<v.length;i+=4){
    const d=(r()-.5)*14
    v[i]+=d;v[i+1]+=d;v[i+2]+=d
  }
  c.putImageData(pixels,0,0)
}
export const lamps=[-31,-20,-8,5.6,17,29,41,53,64,76]
export function paving(r){
  return finish(paint(4096,512,(c,w,h)=>{
    // x from -40 to 88, z from -17 to -1. Road and sidewalk margins
    // are projected from the municipal kerb lines.
    c.fillStyle='#35333a';c.fillRect(0,0,w,h)
    for(const [a,b] of [[0,161],[337,512]]){
      for(let y=a;y<b;y+=15)for(let x=0;x<w;x+=15){
        c.fillStyle=['#726564','#756866','#776c69','#695e60','#716668'][Math.floor(r()*5)]
        c.fillRect(x,y,14.4,14.4)
      }
      const edge=a?337:151
      for(let x=0;x<w;x+=28){
        c.fillStyle='#9b8980';c.fillRect(x,edge,27,10)
      }
      gradient(c,0,a?347:0,w,a?115:110,a?'#16122200':'#130e1cdd',a?'#130e1ccc':'#16122200')
    }
    for(const x of [-23.8,58.4]){
      for(let i=0;i<8;i++){
        c.fillStyle='#b8aaa0';c.fillRect((x+40)*32,165+i*22,98,11)
      }
    }
    c.fillStyle='#549577'
    for(let i=0;i<18;i++)c.fillRect(656+i*148,270,88,2)
    for(let i=0;i<2;i++){
      const sign=i===0?1:-1
      for(const x of lamps){
        const px=(40+x+(sign>0?0:4))*32
        light(c,px,256+sign*116,148,165,'#ffc07574')
        light(c,px,256+sign*144,82,76,'#ffb95259')
      }
    }
    for(const {x,z} of trees){
      light(c,(x+40)*32,(z+17)*32,45,38,'#0e0712f5')
      c.fillStyle='#272027';c.fillRect((x+40)*32-15,(z+17)*32-15,30,30)
      c.fillStyle='#453732';c.fillRect((x+40)*32-13,(z+17)*32-13,26,26)
    }
    for(const {x,z} of [...parked,...tables])light(c,(x+40)*32,(z+17)*32,107,55,'#090815')
    for(let i=0;i<2800;i++){
      c.fillStyle=r()<.5?'#16132624':'#ffb87313'
      c.fillRect(r()*w,162+r()*174,2+r()*13,1)
    }
    light(c,1280,433,120,126,'#dbedff64')
    for(const x of [-1.32,1.6])light(c,(x+40)*32,396,37,42,'#110a1add')
    grain(c,w,h,r)
  }))
}

export function buildings(r){
  const walls=['#ad8367','#917268','#bb9365','#8c695a','#8e8987','#a7816c','#91655e','#bd9574']
  return finish(paint(2048,2048,c=>{
    const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
    const label=(str,x,y,font,col,w)=>{
      c.fillStyle=col;c.textAlign='center';c.font=font;c.fillText(str,x,y,w)
    }
    function tile(x,y,w,h,fn){
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();fn();c.restore()
    }
    for(let i=0;i<16;i++)tile(i%4*512,(i>>2)*192,512,192,()=>{
      rect(0,0,512,192,walls[i%8])
      if(i%3===0)for(let k=0;k<16;k++)rect(0,12*k,512,1,'#29192336')
      gradient(c,0,0,512,192,'#181223b0','#241c2a15')
      for(let col=0;col<3;col++){
        const x=52+col*170,lit=r()<.36
        rect(x-12,13,91,159,'#29202b55')
        rect(x-8,20,83,151,'#c6a782')
        rect(x-4,24,75,142,'#2c2029')
        gradient(c,x,28,67,133,lit?'#ffcf85':'#151526',lit?'#ae6245':'#3e3a48')
        if(lit){
          for(let k=0;k<13;k++)rect(x+k*5,28,3,133,'#ffebb732')
          light(c,x+34,66,73,71,'#ffe9b68c')
        }
        rect(x+31,27,4,137,'#392831');rect(x,69,67,4,'#392831')
        const amount=lit?12:Math.floor(8+r()*109)
        for(let y=29;y<29+amount;y+=5)rect(x,y,67,4,i%2?'#574b50':'#675449')
        rect(x-11,164,89,6,'#ad9080')
        if(i%4===1)rect(x-11,17,89,6,'#e1ba91')
      }
      rect(0,182,512,10,'#4c3b42');rect(0,182,512,3,'#b69072')
      gradient(c,0,0,512,47,'#110c18ac','#17101a00')
    })
    storefronts(c,tile,rect,label,gradient,light,r)
    const numbers=blocks.flat().map(b=>b[2])
    numbers.forEach((n,i)=>tile(i*128,1490,128,256,()=>{
      gradient(c,0,0,128,256,'#503b35','#8e7062')
      rect(6,46,116,210,'#2e2024');rect(11,51,106,197,'#644432')
      if(n===54||n===56){
        rect(6,46,116,210,'#191820')
        for(let x=14;x<120;x+=11)rect(x,49,3,200,'#49464a')
        for(const y of [65,175,185,236])rect(10,y,108,5,'#363338')
        rect(60,47,7,210,'#474249')
        rect(42,8,44,32,'#eee0bd')
        label(n,64,33,'bold 26px Georgia','#292033',42)
        return
      }
      rect(42,8,44,32,'#eee0bd')
      label(n,64,33,'bold 26px Georgia','#292033',42)
      for(const x of [18,70]){
        gradient(c,x,60,40,120,'#302330','#9a683e')
        for(let k=0;k<5;k++)rect(x+k*9,60,3,120,'#2a1921')
        rect(x,186,40,53,'#39232a');rect(x+3,189,34,47,'#50312b')
      }
      rect(60,147,8,18,'#cf9460');light(c,64,26,74,55,'#ffc46e55')
    }))
    ;['CADIS','DELS TOMASOS','DEL LITERAT AZORÍN','REINA NA MARIA'].forEach((s,i)=>tile(i*512,1750,512,144,()=>{
      rect(0,0,512,144,'#e6d9bb');rect(5,5,502,134,'#202e52');rect(9,9,494,126,'#dcd3b9')
      label('C A R R E R',256,51,'bold 31px Georgia','#17223c',425)
      label(s,256,110,'bold 55px Georgia','#182644',470)
    }))
    grain(c,2048,1900,r)
  }))
}
export function leaves(r){
  return finish(paint(256,256,c=>{
    for(let i=0;i<2400;i++){
      const a=r()*Math.PI*2,d=Math.sqrt(r())*115
      const x=128+d*Math.cos(a),y=128+d*Math.sin(a)
      c.fillStyle=['#252c29','#40513a','#51603c','#737442','#778146','#a18a50'][Math.min(5,Math.floor(r()*3+(y/256)*3))]
      c.beginPath();c.ellipse(x,y,3+r()*8,2+r()*3,r()*Math.PI,0,2*Math.PI);c.fill()
    }
  }))
}
