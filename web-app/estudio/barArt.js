import {paint} from './art.js'

// Original, locally painted textures for the bar (no external downloads, no
// runtime fetches, so the single-file viewers and srcdoc iframes stay offline).
// A private PRNG keeps bar art independent from the room's global art sequence.
export function rng(seed){
  let a=seed>>>0
  return ()=>{
    a=(a+0x6D2B79F5)>>>0
    let t=a
    t=Math.imul(t^(t>>>15),t|1)
    t^=t+Math.imul(t^(t>>>7),t|61)
    return ((t^(t>>>14))>>>0)/4294967296
  }
}

export const ATLAS={size:1024,labelH:768,cols:8,rows:4,cw:128,ch:192,emb:256,embY:768}

// uv rect [u0,v0,u1,v1] (v up; CanvasTexture flipY) for label cell 0..31.
export function labelUV(i){
  const col=i%ATLAS.cols,row=Math.floor(i/ATLAS.cols)
  const x0=col*ATLAS.cw,y0=row*ATLAS.ch
  return [
    (x0+3)/ATLAS.size,
    1-(y0+ATLAS.ch-3)/ATLAS.size,
    (x0+ATLAS.cw-3)/ATLAS.size,
    1-(y0+3)/ATLAS.size,
  ]
}
// uv rect for emblem cell 0..3 (coasters, tap badges, shelf labels).
export function emblemUV(i){
  const x0=i*ATLAS.emb,y0=ATLAS.embY
  return [
    (x0+2)/ATLAS.size,
    1-(y0+ATLAS.emb-2)/ATLAS.size,
    (x0+ATLAS.emb-2)/ATLAS.size,
    1-(y0+2)/ATLAS.size,
  ]
}

// [title, subtitle, bg, ink, accent, accent2, emblem, layout]
const LABELS=[
  ['MEZCAL','OAXACA · 45°','#efe0be','#2a1a12','#b3341f','#2f7a5e','agave',0],
  ['LA CATRINA','RESERVA','#1a1620','#f3d9a4','#d63b4a','#37a898','skull',1],
  ['OAXACA','SILVER · 40°','#124b4c','#ffe2a8','#ffb347','#e3573c','sun',0],
  ['CALAVERA','AÑEJO','#5a1b25','#ffe4bc','#f6c15a','#2fa093','skull',1],
  ['DESIERTO','REPOSADO','#d9a85e','#3a1f12','#a63a1e','#3f7654','agave',0],
  ['RON AÑEJO','SOLERA · 12 AÑOS','#2b170f','#f5d28a','#c8792c','#e9b85c','moon',1],
  ['GINEBRA','BOTÁNICA','#dfe9e3','#1c3a44','#3f8f7a','#d6a83c','flower',0],
  ['WHISKY','ROBLE · 43°','#3a1d10','#ffd898','#b0521f','#e1a84e','diamond',1],
  ['TEQUILA','BLANCO · 38°','#f1e8cf','#1e3a2a','#a52a2a','#2f7f54','agave',0],
  ['ROSA','LICOR DE PÉTALOS','#f3d7d6','#5a1d2e','#c9425a','#4b8f7a','flower',1],
  ['ANÍS','DULCE · 35°','#f6f1e4','#2f2a4a','#d9a441','#6a8a5a','star',0],
  ['VODKA','CRISTAL · 40°','#e3eef4','#1a3048','#3d7fb0','#d7dee6','diamond',1],
  ['VERMOUTH','ROJO · 18°','#7a1b1b','#ffe1b0','#d9b45a','#2d7f6a','sun',0],
  ['BRANDY','GRAN RESERVA','#b3772c','#2a160a','#5c2412','#f1d089','star',1],
  ['SOL','ORO · 30°','#e8872a','#24130c','#f6d36a','#8f2a17','sun',0],
  ['NOCHE','CREMA DE CAFÉ','#141b33','#f4dfb2','#e0505e','#4fa39e','moon',1],
]
// Alternate colorway for cells 16..31.
const ALT=[
  ['#1c3a2e','#f1dfb5','#e0a63c','#c8442e'],
  ['#f0e2c4','#241722','#b23345','#2c8a7d'],
  ['#e6bd72','#2b1a10','#a4381c','#265f5e'],
  ['#f2e3c8','#521622','#8f2433','#c9952c'],
  ['#1d5250','#ffe7bd','#ffb347','#e3573c'],
  ['#efe1be','#3a2010','#9c3f1c','#c78a2c'],
  ['#164a4a','#ffe7c2','#ef7f8f','#f2c05a'],
  ['#efe0bd','#2a1a12','#b0521f','#8c3a1a'],
  ['#1e3b2b','#f2e1b8','#e2aa3e','#b93127'],
  ['#5b1d30','#f7dfbf','#ef8090','#f0c05a'],
  ['#232447','#f3e1b5','#e2b04a','#4aa79a'],
  ['#1b3550','#e6f0f6','#5bb2dc','#cfd8e2'],
  ['#f1e3c4','#6b1c1c','#b6332c','#2c7a6b'],
  ['#3b1d10','#ffe0a8','#c8792c','#e9b85c'],
  ['#641a1f','#fbe0b2','#eab348','#e07a2c'],
  ['#efe0be','#16203a','#c9952c','#b6332c'],
]

const TAU=Math.PI*2
function disc(c,x,y,r,col,ry=r){
  c.fillStyle=col
  c.beginPath();c.ellipse(x,y,r,ry,0,0,TAU);c.fill()
}
function starPath(c,x,y,r){
  c.beginPath()
  for(let i=0;i<10;i++){
    const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.44:r
    c[i?'lineTo':'moveTo'](x+Math.cos(a)*rr,y+Math.sin(a)*rr)
  }
  c.closePath()
}
function flower(c,x,y,r,petal,core,ink){
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    disc(c,x+Math.cos(a)*r*.56,y+Math.sin(a)*r*.56,r*.34,petal,r*.44)
  }
  disc(c,x,y,r*.34,core)
  disc(c,x,y,r*.15,ink)
}
function emblem(c,kind,x,y,s,ink,ac,ac2,bg){
  c.save()
  if(kind==='skull'){
    disc(c,x,y-s*.04,s*.56,bg,s*.52)
    c.fillStyle=bg
    c.beginPath();c.roundRect(x-s*.27,y+s*.12,s*.54,s*.44,s*.13);c.fill()
    for(const d of [-1,1]){
      disc(c,x+d*s*.22,y+s*.0,s*.17,ink,s*.19)
      flower(c,x+d*s*.22,y-s*.01,s*.14,ac,ink,ac2)
      for(let i=0;i<3;i++)disc(c,x+d*(s*.10+i*s*.065),y+s*.38-i*i*s*.012,s*.035,ink,s*.05)
    }
    c.fillStyle=ink
    c.beginPath();c.moveTo(x,y+s*.12);c.lineTo(x-s*.07,y+s*.25);c.lineTo(x+s*.07,y+s*.25);c.closePath();c.fill()
    flower(c,x,y-s*.48,s*.19,ac,ink,ac2)
  }else if(kind==='agave'){
    for(let i=0;i<11;i++){
      const a=-Math.PI+i*Math.PI/10,len=s*(.52+.14*Math.abs(Math.cos(a)))
      c.save();c.translate(x,y+s*.32);c.rotate(a)
      c.fillStyle=i%2?ac:ac2
      c.beginPath();c.moveTo(-s*.07,0);c.quadraticCurveTo(-s*.03,-len*.6,0,-len);c.quadraticCurveTo(s*.05,-len*.6,s*.07,0);c.closePath();c.fill()
      c.restore()
    }
    disc(c,x,y+s*.34,s*.13,ink)
  }else if(kind==='sun'){
    for(let i=0;i<12;i++){
      const a=i*TAU/12
      c.save();c.translate(x,y);c.rotate(a);c.fillStyle=ac2
      c.beginPath();c.moveTo(-s*.09,-s*.44);c.lineTo(0,-s*.72);c.lineTo(s*.09,-s*.44);c.closePath();c.fill()
      c.restore()
    }
    disc(c,x,y,s*.42,ac)
    disc(c,x+s*.05,y-s*.03,s*.30,bg)
    disc(c,x-s*.05,y+s*.02,s*.30,ac)
  }else if(kind==='moon'){
    disc(c,x,y,s*.5,ac)
    disc(c,x+s*.2,y-s*.12,s*.44,bg)
    for(const [dx,dy,r] of [[-.34,-.32,.07],[.34,-.34,.055],[.4,.18,.06],[-.36,.14,.05]]){
      starPath(c,x+dx*s,y+dy*s,s*r*2.2);c.fillStyle=ac2;c.fill()
    }
  }else if(kind==='flower'){
    flower(c,x,y,s*.52,ac,ac2,ink)
    disc(c,x-s*.38,y-s*.36,s*.10,ac2)
    disc(c,x+s*.4,y+s*.30,s*.08,ac2)
  }else if(kind==='star'){
    starPath(c,x,y,s*.56);c.fillStyle=ac;c.fill()
    c.strokeStyle=ink;c.lineWidth=Math.max(1,s*.05);c.stroke()
    starPath(c,x-s*.42,y-s*.36,s*.16);c.fillStyle=ac2;c.fill()
    starPath(c,x+s*.44,y+s*.28,s*.14);c.fillStyle=ac2;c.fill()
  }else{
    c.save();c.translate(x,y)
    c.fillStyle=ac
    c.beginPath();c.moveTo(0,-s*.62);c.lineTo(s*.48,-s*.05);c.lineTo(0,s*.62);c.lineTo(-s*.48,-s*.05);c.closePath();c.fill()
    c.fillStyle=ac2
    c.beginPath();c.moveTo(0,-s*.62);c.lineTo(0,s*.62);c.lineTo(-s*.48,-s*.05);c.closePath();c.fill()
    c.fillStyle=ink
    c.beginPath();c.moveTo(0,-s*.62);c.lineTo(s*.48,-s*.05);c.lineTo(0,0);c.closePath();c.fill()
    c.strokeStyle=bg;c.lineWidth=Math.max(1,s*.045);c.beginPath();c.moveTo(-s*.48,-s*.05);c.lineTo(s*.48,-s*.05);c.stroke()
    c.restore()
  }
  c.restore()
}

function label(c,x0,y0,[t,s,bg,ink,ac,ac2,em,lay],alt){
  const W=128,H=192,cx=x0+64
  if(alt){bg=alt[0];ink=alt[1];ac=alt[2];ac2=alt[3]}
  c.save();c.beginPath();c.rect(x0,y0,W,H);c.clip()
  c.fillStyle=bg;c.fillRect(x0,y0,W,H)
  // subtle paper shading strips
  c.fillStyle='rgba(255,255,255,.06)';c.fillRect(x0,y0,W,10)
  c.fillStyle='rgba(0,0,0,.10)';c.fillRect(x0,y0+H-9,W,9)
  c.strokeStyle=ac;c.lineWidth=3;c.strokeRect(x0+7.5,y0+7.5,W-15,H-15)
  c.strokeStyle=ink;c.globalAlpha=.5;c.lineWidth=1;c.strokeRect(x0+12.5,y0+12.5,W-25,H-25);c.globalAlpha=1
  c.textAlign='center';c.textBaseline='middle'
  const title=y=>{
    c.fillStyle=ink;c.font='900 25px Georgia'
    c.fillText(t,cx,y0+y,W-30)
  }
  const sub=y=>{
    c.fillStyle=ac;c.font='700 10px Arial'
    c.fillText(s,cx,y0+y,W-38)
  }
  if(lay===0){
    c.fillStyle=ink;c.globalAlpha=.82;c.font='700 9px Arial'
    c.fillText('L A   C A T R I N A',cx,y0+25)
    c.globalAlpha=1
    disc(c,cx,y0+82,39,ac,39)
    disc(c,cx,y0+82,34,bg,34)
    emblem(c,em,cx,y0+82,30,ink,ac,ac2,bg)
    title(146);sub(170)
    disc(c,x0+22,y0+170,3,ac);disc(c,x0+W-22,y0+170,3,ac)
  }else{
    emblem(c,em,cx,y0+60,32,ink,ac,ac2,bg)
    title(116)
    c.fillStyle=ac;c.fillRect(cx-30,y0+134,60,2)
    sub(151)
    c.fillStyle=ink;c.globalAlpha=.75;c.font='700 8px Arial'
    c.fillText('★   L A   C A T R I N A   ★',cx,y0+172)
    c.globalAlpha=1
  }
  c.restore()
}

function bigEmblem(c,x0,y0,kind){
  const cx=x0+128,cy=y0+128
  c.save()
  let bg='#f0dfbd',ink='#1f1614',ac='#c8323f',ac2='#2a9d8f',top='LA CATRINA',bot='MÉXICO'
  if(kind===0){/* defaults */}
  if(kind===1){bg='#123f42';ink='#f8e3b6';ac='#f2b33d';ac2='#e35a3a';top='MEZCAL';bot='OAXACA'}
  if(kind===2){bg='#5a1722';ink='#ffe5c0';ac='#f2b33d';ac2='#39a393';top='CALAVERA';bot='AÑEJO'}
  if(kind===3){bg='#17141b';ink='#f6dfb2';ac='#e04652';ac2='#3cc0ae';top='ROCK & ROLL';bot='LA CATRINA'}
  c.fillStyle='#17131a';c.fillRect(x0,y0,256,256)
  disc(c,cx,cy,125,'#0f0c12')
  disc(c,cx,cy,121,bg)
  c.strokeStyle=ac;c.lineWidth=7;c.beginPath();c.arc(cx,cy,117,0,TAU);c.stroke()
  c.strokeStyle=ink;c.lineWidth=2;c.beginPath();c.arc(cx,cy,106,0,TAU);c.stroke()
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle=ink;c.font='900 25px Georgia';c.fillText(top,cx,y0+40,196)
  c.font='700 19px Arial';c.fillStyle=kind===3?ac2:ink
  c.fillText(bot,cx,y0+220,196)
  if(kind===3){
    // vinyl record + centre label
    disc(c,cx,cy,66,'#0b0a0d')
    c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=2
    for(const r of [54,45,36]){c.beginPath();c.arc(cx,cy,r,0,TAU);c.stroke()}
    disc(c,cx,cy,25,ac);disc(c,cx,cy,4,'#0b0a0d')
    emblem(c,'skull',cx,cy-1,17,bg,ac2,ink,ac)
  }else{
    emblem(c,kind===0?'skull':kind===1?'agave':'skull',cx,cy-2,kind===0?50:54,ink,ac,ac2,bg)
  }
  // decorative stars flanking
  for(const s of [-1,1]){
    starPath(c,cx+s*95,cy+8,8);c.fillStyle=ac;c.fill()
  }
  c.restore()
}

export function barAtlas(){
  return paint(1024,1024,(c)=>{
    c.clearRect(0,0,1024,1024)
    for(let i=0;i<32;i++){
      const cell=LABELS[i%16],alt=i>=16?ALT[i-16]:null
      label(c,(i%8)*128,Math.floor(i/8)*192,cell,alt)
    }
    for(let i=0;i<4;i++)bigEmblem(c,i*256,ATLAS.embY,i)
  })
}
