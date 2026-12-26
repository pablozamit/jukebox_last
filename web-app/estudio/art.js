import * as T from 'three'

let seed = 116
export const rand = () => (seed = Math.imul(seed,1664525)+1013904223>>>0)/4294967296
export const seedState=()=>seed
export const seedRestore=v=>{seed=v>>>0}
export function paint(w,h,draw) {
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(c)
  tex.anisotropy=4
  return tex
}

export const grain=()=>paint(512,512,(c,w,h)=>{
  const d=c.createImageData(w,h)
  const field=Float32Array.from({length:65536},rand)
  function noise(x,y,n,m=n) {
    x*=n/w;y*=m/h
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
    const f=(i,j)=>field[(i%n)+256*(j%m)]
    return ((1-u)*f(a,b)+u*f(a+1,b))*(1-v)+((1-u)*f(a,b+1)+u*f(a+1,b+1))*v
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(x+y*w),r=rand(),t=noise(x,y,4,8)
    d.data[i]=255*(.25*r+.25*noise(x,y,64)+.22*noise(x,y,16)+.28*t)
    const v=y+9*t+2*noise(x,y,8)
    d.data[i+1]=255*(.17*r+.21*noise(x,v,4,128)+.4*noise(x,v,8,32)+.22*(.5+.5*Math.sin(v*.54+9*noise(x,y,4,12))))
    d.data[i+2]=255*r;d.data[i+3]=255
  }
  c.putImageData(d,0,0)
})

function studio(c){
  const disc=(x,y,r,col,h=r)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);c.fill()}
  const path=(p,col,sw=0)=>{c.fillStyle=c.strokeStyle=col;c.lineWidth=sw||1;const a=new Path2D(p);if(sw)c.stroke(a);else c.fill(a)}
  const text=(s,y,size,col,font='Georgia')=>{
    c.fillStyle=col;c.font='900 '+size+'px '+font;c.textAlign='center';c.fillText(s,0,y,468)
  }
  return {disc,path,text}
}

function skull(c,ink,paper,accent,green){
  const {disc,path}=studio(c)
  function flower(x,y,r,color){
    c.save();c.translate(x,y)
    for(let i=0;i<12;i++){c.rotate(Math.PI/6);disc(0,r*.58,r*.22,color,r*.45)}
    disc(0,0,r*.4,ink);disc(0,0,r*.19,'#ffb438');c.restore()
  }
  path('M0 -148 C-135 -155 -154 -45 -113 32 Q-130 72 -70 82 L-63 116 Q0 164 63 116 L70 82 Q130 72 113 32 C154 -45 135 -155 0 -148',paper)
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1)
    disc(59,7,48,ink,52)
    flower(59,6,40,accent);disc(59,6,20,ink);disc(59,6,6,green)
    path('M0 26 Q21 40 14 54 L0 48',ink)
    path('M9 -25 Q62 -87 105 -46 Q52 -66 9 -25',ink)
    path('M25 67 Q63 90 104 54 Q85 89 25 67',green)
    for(let i=0;i<5;i++){
      disc(5+i*12,98-i*i*.6,5,ink,15)
      disc(5+i*12,98-i*i*.6,3,paper,12)
      disc(31+i*15,60+i*2-i*i*.6,2.4,ink)
    }
    flower(88,-105,47,accent);flower(128,-70,28,green)
    c.restore()
  }
  flower(0,-129,60,'#ffb424');flower(0,-54,18,green)
  path('M-62 87 Q0 109 62 87',ink,4)
}

const colors=[
  ['#171729','#f1d8a0','#ec5041','#43b3a5'],
  ['#203638','#ffc55e','#f06439','#fcdfac'],
  ['#251929','#ff9561','#ea4154','#77cabb'],
  ['#541d26','#ffce83','#e14423','#52aa9b'],
  ['#161e31','#a4d9d4','#ff8050','#fbce61'],
  ['#192539','#ffb33f','#d04537','#7bc1af']
]
export function poster(n){
  return paint(512,768,(c,w,h)=>{
    const [ink,paper,red,green]=colors[n%6],{disc,path,text}=studio(c)
    c.fillStyle=ink;c.fillRect(0,0,w,h);c.translate(256,362)
    c.strokeStyle=paper;c.lineWidth=4;c.strokeRect(-240,-346,480,736)
    c.lineWidth=1;c.strokeRect(-232,-338,464,720)
    c.save()
    for(let i=0;i<56;i++){
      c.rotate(Math.PI/28);path('M0 0 L-4 224 L4 224 Z',n%2?red:paper)
    }
    c.restore()
    disc(0,0,174,n%2?paper:ink)
    if(n%3===0)skull(c,ink,paper,red,green)
    if(n%3===1){
      for(let i=0;i<8;i++){c.fillStyle=red;c.fillRect(-168,-28+i*20,336,3+i)}
      path('M-210 65 L-135 -36 L-102 -8 L-41 -96 L44 14 L107 -53 L210 65 L150 130 L-140 130Z',red)
      path('M-190 100 L-67 29 L-9 70 L88 22 L165 87 V140 H-170Z',ink)
      c.lineCap='round'
      for(const [x,y,s] of [[-98,105,1],[78,156,.7],[133,121,.34]]){
        c.save();c.translate(x,y);c.scale(s,s);path('M0 0V-191 M0 -70Q-48 -70 -48 -115V-134 M0 -108Q39 -108 39 -144V-160',ink,24);c.restore()
      }
    }
    if(n%3===2){
      c.save();c.rotate(.44);disc(0,80,89,red,101);disc(0,0,72,red,82)
      disc(0,29,39,paper);disc(0,29,31,ink)
      c.fillStyle=ink;c.fillRect(-15,-183,30,190);c.fillRect(-40,95,80,12)
      c.fillStyle=green;c.fillRect(-21,-224,42,57)
      for(let i=-2;i<=2;i++){c.fillStyle=paper;c.fillRect(i*5,-205,1.8,310)}
      c.restore()
    }
    text(['LA CATRINA','DESIERTO','ROCK & ROLL','CALAVERA','SONORA','MEZCAL','LA NOCHE','OAXACA','BLUES CLUB'][n],-248,64,paper)
    text('✦    '+['M É X I C O','E N   V I V O','S E S I O N E S'][n%3]+'    ✦',277,30,green)
    text('★    L A   C A T R I N A    ★',344,18,paper,'Arial')
    for(let i=0;i<31000;i++){c.fillStyle=rand()<.5?'#23110946':'#ffe6ac35';c.fillRect(rand()*512-256,rand()*768-362,rand()*3,rand()*3)}
  })
}

export function sign(){
  return paint(1024,450,(c,w,h)=>{
    c.translate(w/2,h/2)
    const {text}=studio(c)
    c.shadowBlur=36;c.shadowColor='#ff4315'
    c.font='italic 900 166px Georgia';c.textAlign='center';c.strokeStyle='#ff5524';c.lineWidth=12;c.strokeText('La Catrina',28,40,914)
    c.strokeStyle='#ffe2a6';c.lineWidth=5;c.strokeText('La Catrina',28,40,914)
    c.shadowColor='#1cfcd5';c.shadowBlur=16
    text('—   M Ú S I C A    &    M E Z C A L   —',143,30,'#82fff2','Arial')
  })
}

export function screen(){
  return paint(1024,576,(c,w,h)=>{
    const {disc,path,text}=studio(c)
    const grad=c.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,'#1c1647');grad.addColorStop(.42,'#e04076');grad.addColorStop(.8,'#ff9944')
    c.fillStyle=grad;c.fillRect(0,0,w,h)
    for(let i=0;i<280;i++)disc(rand()*w,rand()*300,rand()*1.8,'#fff8dd')
    disc(512,310,210,'#ffdb81')
    path('M0 152 L144 314 L223 255 L360 412 L590 380 L830 196 L920 282 L1024 195 V576 H0Z','#57204c')
    path('M0 267 L240 403 L490 436 L664 391 L893 345 L1024 276 V576 H0Z','#151526')
    c.translate(512,245);skull(c,'#301832','#ffecd2','#fc3a48','#1aacaa')
    text('L A   C A T R I N A',257,66,'#ffdfa0')
    c.fillStyle='#100c2025';for(let i=-245;i<331;i+=4)c.fillRect(-512,i,w,2)
  })
}

export function night(){
  return paint(1536,768,(c,w,h)=>{
    const {disc}=studio(c)
    const grad=c.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,'#0e1229');grad.addColorStop(.58,'#224059');grad.addColorStop(.59,'#132231');grad.addColorStop(1,'#15141c')
    c.fillStyle=grad;c.fillRect(0,0,w,h)
    c.save();c.filter='blur(5px)'
    for(let i=0;i<8;i++){
      const x=i*219-38
      c.fillStyle=['#121924','#101821','#182130'][i%3];c.fillRect(x,0,215,455)
      for(let j=0;j<4;j++)for(let k=0;k<3;k++){
        c.fillStyle=['#272b38','#ffc068','#222535','#554655','#ffdfa1','#243448'][Math.floor(rand()*6)]
        c.fillRect(x+48*j+14,115*k-12,31,66)
      }
      c.fillStyle='#0a111c';c.fillRect(x+15,339,180,118)
      c.fillStyle=['#ff5347','#ffc985','#5cddce'][i%3];c.fillRect(x+14,349,180,7)
      for(let j=0;j<14;j++){c.globalAlpha=rand()*.45;c.fillRect(x+j*12,366,11,71)}
      c.globalAlpha=1
    }
    for(let i=0;i<140;i++){
      const x=rand()*w,y=301+rand()*186,col=['#ff427b','#ffd786','#008df1','#70fff2'][i%4]
      c.globalAlpha=.6;c.shadowBlur=27;c.shadowColor=col;disc(x,y,rand()*8,col)
      c.globalAlpha=.19;disc(x,565+rand()*170,rand()*6,col,rand()*130)
    }
    c.restore()
    for(let i=0;i<2000;i++){
      c.fillStyle='#9acde61c';c.fillRect(rand()*w,rand()*h,rand()*1.8,rand()*12)
    }
    for(let j=0;j<4;j++){
      c.strokeStyle='#ffdd9833';c.lineWidth=7;c.beginPath();c.moveTo(20+j*450,109);c.lineTo(400+j*245,261);c.stroke()
    }
  })
}
export function mural(){
  return paint(768,848,(c,w,h)=>{
    const {disc,path}=studio(c)
    c.fillStyle='#201a2a';c.fillRect(0,0,w,h);c.translate(w/2,320)
    for(let i=0;i<74;i++){
      c.save();c.rotate(i*Math.PI/37)
      path('M0 0 L-16 -640 L16 -640 Z',i%2?'#803541':'#462337')
      c.restore()
    }
    disc(0,-9,277,'#ee8537');disc(0,-9,252,'#0d5353')
    for(let i=0;i<2;i++){
      c.save();c.scale(i?1:-1,1)
      path('M0 101 Q265 165 321 543 L0 543 Z','#111c29')
      for(let k=0;k<6;k++){
        c.save();c.translate(0,162+k*45)
        path('M14 0 Q85 -38 135 0 Q82 -10 14 29 Z','#ffdc9c')
        c.restore()
      }
      path('M144 -102 Q212 31 293 130 Q201 142 349 532 L243 532 Q278 320 158 192 Z','#131523')
      for(let k=0;k<5;k++){
        c.save();c.translate(202+Math.cos(k)*47,162+k*87)
        for(let l=0;l<10;l++){c.rotate(Math.PI/5);disc(0,31,16,k%2?'#f1324f':'#fd9035',36)}
        disc(0,0,23,'#551c3a');disc(0,0,12,'#ffc858')
        c.restore()
      }
      c.restore()
    }
    c.save();c.rotate(-.08);c.scale(1.38,1.38);skull(c,'#15192a','#ffdfb0','#e83541','#069e91');c.restore()
    for(let i=0;i<42000;i++){
      c.fillStyle=rand()<.52?'#11142539':'#fbdaae29';c.fillRect(rand()*768-384,rand()*848-320,rand()*4,rand()*5)
    }
  })
}
