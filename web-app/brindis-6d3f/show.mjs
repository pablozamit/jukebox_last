import {coast} from './atlas.mjs'
// La Catrina. Draw with a fixed timeline so the TV and the sound preview stay in sync.
export const duration=25
const full=Math.PI*2,ink='#180f24',gold='#ffbc40',cream='#fff0c3',teal='#42e1cc',coral='#f14252',pink='#ed5993'
const colors=[teal,gold,coral,pink,'#fff1c4','#ff8637']
const sat=n=>Math.min(1,Math.max(0,n))
const reveal=n=>{const x=sat(n)-1;return 1+2.35*x*x*x+1.35*x*x}
function layer(w,h,draw){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'))
  return c
}
function move(c,x,y,angle,scale,fn){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);fn(c);c.restore()
}
function oval(c,x,y,r,s,color,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,s,angle,0,full);c.fill()
}
function path(c,d,fill,stroke,w=1){
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
}
function label(c,value,x,y,px,color,stroke='',weight=1){
  c.font='800 '+px+'px "Barlow Condensed", Impact, sans-serif'
  c.textAlign='center';c.lineJoin='round'
  if(stroke){c.lineWidth=weight;c.strokeStyle=stroke;c.strokeText(value,x,y)}
  c.fillStyle=color;c.fillText(value,x,y)
}
function heart(c,color){
  path(c,'M0 25C-7 14 -31 2 -26 -15Q-19 -34 0 -18Q19 -34 26 -15C31 2 7 14 0 25Z',color,ink,3)
  oval(c,-14,-13,4,6,cream,.6)
}
function flower(c,x,y,s,a,b){
  move(c,x,y,0,s,()=>{
    for(let i=0;i<10;i++){
      c.rotate(full/10)
      oval(c,0,-24,12,19,a);oval(c,0,-20,4,12,b)
    }
    oval(c,0,0,14,14,ink);oval(c,0,0,10,10,gold);oval(c,-2,-2,5,5,cream)
  })
}
function leaves(c,x,y,angle,s){
  move(c,x,y,angle,s,()=>{
    for(let i=-1;i<=1;i++)move(c,0,0,i*.63,1,()=>{
      path(c,'M0 0Q-39 -35 0 -89Q37 -44 0 0','#056660',ink,3)
      path(c,'M0 0Q-10 -52 0 -89Q8 -40 0 0',teal)
    })
  })
}
function skull(c){
  c.lineJoin='round'
  path(c,'M-63 95 L-67 63 Q-108 53 -103 17 C-149 -135 -36 -148 0 -148 C36 -148 149 -135 103 17 Q108 53 67 63 L63 95 Q62 123 0 124 Q-62 123 -63 95 Z','#f5b95f',ink,12)
  path(c,'M-58 91 L-61 55 Q-98 44 -94 13 C-128 -115 -40 -141 0 -132 C40 -141 128 -115 94 13 Q98 44 61 55 L58 91 Q55 111 0 109 Q-55 111 -58 91Z',cream)
  for(const side of [-1,1]){
    move(c,side*52,-12,side*.1,1,()=>{
      for(let j=0;j<14;j++){c.rotate(full/14);oval(c,0,-38,9,10,'#b62955')}
      oval(c,0,0,39,39,ink)
      flower(c,0,0,.72,'#048484',teal)
    })
    move(c,side*58,40,.12*side,.36,k=>heart(k,coral))
    for(let j=0;j<5;j++)oval(c,side*(36+j*10),-70-j*2,3,3,'#932539')
  }
  path(c,'M0 14 C-10 20 -29 56 0 43 C29 56 10 20 0 14Z',ink)
  path(c,'M-49 64 Q0 81 49 64 L47 86 Q0 105 -47 86Z','#fffbea',ink,5)
  for(let i=-2;i<=2;i++)path(c,'M'+i*17+' '+(72-i*i*1.5)+'l0 22',null,ink,3.8)
  move(c,0,-72,0,.8,k=>heart(k,coral))
  for(let i=-1;i<=1;i++){
    leaves(c,i*67,-109,i*.86,.85)
    flower(c,i*74,-114+Math.abs(i)*10,i?.98:1.26,i?coral:gold,i?pink:'#ed6234')
  }
  flower(c,0,-135,.93,gold,'#e54428')
}
function stars(c,x,y,s,a){
  move(c,x,y,0,s,()=>path(c,'M0 -25 Q2 -2 17 0 Q2 2 0 25 Q-2 2 -17 0 Q-2 -2 0 -25',a))
}
function back(c){
  const bg=c.createRadialGradient(800,410,40,800,400,960)
  bg.addColorStop(0,'#a52740');bg.addColorStop(.52,'#48122f');bg.addColorStop(1,'#130d23')
  c.fillStyle=bg;c.fillRect(0,0,1600,900)
  move(c,800,419,0,1,()=>{for(let i=0;i<40;i++){c.rotate(full/40);path(c,'M0 0L-46 -1100L46 -1100Z','#f78a6210')}})
  for(let i=0;i<1900;i++)oval(c,(i*241.933)%1600,(i*155.833)%900,1.3,1.3,'#ffdea92d')
  for(const side of [-1,1]){
    c.save();c.translate(side===1?0:1600,0);c.scale(side,1)
    path(c,'M-20 142 Q250 131 506 -65',null,'#fccc85',3)
    for(let i=0;i<4;i++){
      const x=38+i*98
      move(c,x,139-.00086*x*x,-.0015*x,1,()=>{
        path(c,'M-40 0H40V68Q36 89 21 82Q0 102 -21 82Q-36 89 -40 68Z',colors[[0,2,1,3,0][i]])
        path(c,'M0 12L9 34L29 41L9 49L0 71L-9 49L-29 41L-9 34Z','#4b1939')
        oval(c,0,41,6,6,cream)
        for(const s of [-1,1])for(let n=0;n<3;n++)oval(c,26*s,15+n*25,4,4,'#461d34')
      })
    }
    for(const [x,y,a,s] of [[15,790,.59,1.57],[151,873,.7,1.75],[275,933,.97,1.54],[343,892,1.4,1.08],[1,714,.3,1.5]])leaves(c,x,y,a,s)
    for(const [x,y,s,a,b] of [[9,762,1.7,coral,pink],[59,884,2.4,gold,'#f04322'],[186,854,1.65,'#d41f51',pink],[296,902,1.44,gold,coral]])flower(c,x,y,s,a,b)
    c.restore()
  }
  for(const dx of [-1,1]){
    const x=800+dx*213
    c.fillStyle=gold;c.fillRect(x-65,826,130,2);stars(c,x+dx*82,827,.55,gold)
  }
  label(c,'LA CATRINA',800,842,46,gold)
}
function banner(c){
  c.translate(600,110);c.lineJoin='round'
  const letters=[...'HAPPY BIRTHDAY!']
  c.font='800 113px "Barlow Condensed", Impact, sans-serif'
  const widths=letters.map(ch=>ch===' '?56:c.measureText(ch).width+14)
  let offset=-widths.reduce((x,y)=>x+y)/2
  for(let i=0;i<letters.length;i++){
    const a=(offset+widths[i]*.5)/1450
    offset+=widths[i]
    move(c,Math.sin(a)*1370,71+(1-Math.cos(a))*1370,a,1,()=>{
      const v='HAPPY BIRTHDAY!'[i]
      label(c,v,0,8,113,ink,ink,11)
      label(c,v,0,0,113,cream,'#9b263c',4)
    })
  }
}
function nameArt(c){
  c.translate(550,408)
  const name='ÁLEX',px=395
  const gradient=c.createLinearGradient(0,-306,0,14)
  gradient.addColorStop(0,'#fffeeb');gradient.addColorStop(.5,'#fff2ba');gradient.addColorStop(.52,'#ffdc83');gradient.addColorStop(1,'#ffb341')
  c.scale(1.13,1)
  for(const [y,col,stroke,w] of [[25,ink,ink,39],[16,'#7c182d','#f67231',24],[5,'#8e1739','#8e1739',21],[0,gradient,'#ffef9d',5]])label(c,name,0,y,px,col,stroke,w)
}
function ribbon(c){
  c.translate(600,114);c.lineJoin='round'
  for(const s of [-1,1]){
    c.save();c.scale(s,1)
    path(c,'M361 -27 L550 -29 L500 26 L541 87 L356 88Z','#ad2142',ink,9)
    path(c,'M350 86 L421 48 L363 0Z','#60122e',ink,6)
    c.restore()
  }
  path(c,'M-421 -74 Q0 -42 421 -74 L421 48 Q0 83 -421 48Z','#c82548',ink,11)
  path(c,'M-410 -62 Q0 -31 410 -62 L410 37 Q0 72 -410 37Z',null,'#ffbe60',3)
  label(c,'WE ALL LOVE YOU!',0,31,96,cream,'#80162d',5)
  for(const s of [-1,1])move(c,358*s,-6,.12*s,.99,k=>heart(k,gold))
}

function cake(c){
  c.translate(385,326)
  c.lineJoin='round'
  oval(c,0,124,363,39,ink);oval(c,0,115,358,37,teal);oval(c,0,111,346,32,'#11646c')
  path(c,'M-290 -72L-290 82C-290 148 290 148 290 82L290 -72Z','#b2294a',ink,12)
  path(c,'M-286 45C-280 111 280 111 286 45V82C280 142 -280 142 -286 82Z','#e76436')
  path(c,'M-288 58C-280 120 280 120 288 58',null,gold,10)
  oval(c,0,-75,296,49,cream,0)
  path(c,'M-295 -76C-284 -9 284 -9 295 -76V-19Q285 24 265 -7 L258 -23 Q248 -38 238 -7C217 64 199 -7 173 3Q154 4 148 29Q130 59 115 24Q104 1 77 13Q52 19 41 43Q19 68 8 33Q-5 -3 -48 32Q-75 58 -89 29Q-104 -3 -145 23Q-169 40 -181 9Q-193 -24 -226 5Q-244 23 -256 -4Q-266 -20 -286 -10Q-295 -8 -295 -25Z',cream)
  for(let i=-5;i<=5;i++)move(c,i*51,106-i*i*.94,i*.025,.31,k=>heart(k,cream))
  for(let i=0;i<31;i++){
    const x=(i*173%525)-260
    move(c,x,-86+i*37%47,(i%7)*.6,1,()=>{c.fillStyle=colors[i%4];c.fillRect(-6,-2,14,5)})
  }
  for(const s of [-1,1]){
    flower(c,295*s,70,.85,gold,coral);flower(c,247*s,100,.66,teal,'#187478')
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*122
    label(c,'ÁLEX'[i],x,-62,168,ink,ink,18)
    label(c,'ÁLEX'[i],x,-69,168,i%2?gold:teal,cream,7)
    c.fillStyle=ink;c.fillRect(x-3,i===0?-243:-206,6,20)
  }
}
function candles(c,t,glow){
  const vanish=sat((18.28-t)*3)
  for(let i=0;i<4;i++){
    const x=800+(i-1.5)*122,wind=Math.sin(t*7+i)
    const s=vanish*(.93+.09*wind)
    if(s>0)move(c,x,i===0?304:340,.13*wind+.9*(1-vanish),s,()=>{
      c.drawImage(glow,-78,-88,156,156)
      path(c,'M0 -52 C-9 -32 -36 -6 0 2 C32 -2 9 -34 0 -52',gold)
      oval(c,0,-13,7,14,'#fffde0')
    })
    else if(t<19.2){
      const u=t-18.28
      c.save();c.globalAlpha=.52*(1-u)
      oval(c,x+u*wind*18,(i===0?304:340)-u*90,4+10*u,8+14*u,cream)
      c.restore()
    }
  }
}

// City centres [longitude, latitude] in degrees. Project the markers, route and
// coastlines in one coordinate system throughout both camera moves.
export const route=[[-77.436,37.541],[-.376,39.47]]
const smooth=n=>{const x=sat(n);return x*x*(3-2*x)}
function airplane(c){
  c.lineJoin='round'
  path(c,'M-64 -9 L-85 -44 L-67 -44 L-34 -12 H-12 L-36 -76 L-16 -76 L29 -12 H58 Q102 0 58 12 H29 L-16 76 H-36 L-12 12 H-34 L-67 44 H-85 L-64 9 Q-91 0 -64 -9Z',cream,ink,6)
  path(c,'M-28 -65H-14L-19 -72H-30ZM-28 65H-14L-19 72H-30ZM-77 -39H-68L-39 -11H-57ZM-77 39H-68L-39 11H-57Z',coral)
  path(c,'M47 -9Q69 0 47 9L40 7Q48 0 40 -7Z','#125264')
  for(let i=0;i<8;i++)oval(c,31-i*10,0,3.3,4,'#0e6471')
}
function pin(c,x,y,size,color){
  move(c,x,y,0,size,()=>{
    path(c,'M0 0C-6 -19 -45 -44 -45 -78A45 45 0 1 1 45 -78C45 -44 6 -19 0 0Z',color,ink,6)
    oval(c,0,-78,33,33,cream)
    move(c,0,-77,0,.84,k=>heart(k,coral))
  })
}
function world(){
  const m=11
  const chart=layer(m*360,m*180,c=>{
    const land=new Path2D(coast)
    c.translate(180*m,90*m);c.scale(m,m)
    c.lineJoin='round'
    c.save();c.translate(0,.42);c.fillStyle='#063442';c.fill(land,'evenodd');c.restore()
    const fill=c.createLinearGradient(0,-75,0,55)
    fill.addColorStop(0,'#2ca696');fill.addColorStop(.58,'#147574');fill.addColorStop(1,'#0e4653')
    c.fillStyle=fill;c.strokeStyle='#6cceb1';c.lineWidth=.2
    c.fill(land,'evenodd');c.stroke(land)
    c.strokeStyle='#9ff2dc27';c.lineWidth=.1;c.beginPath()
    for(let i=-180;i<=180;i+=10){c.moveTo(i,-90);c.lineTo(i,90)}
    for(let i=-90;i<=90;i+=10){c.moveTo(-180,i);c.lineTo(180,i)}
    c.stroke()
  })
  return (c,t)=>{
    c.save()
    const zoom=smooth((t-.36)/2.15),pan=smooth((t-4.22)/2.25)
    const unit=4.46+7.82*zoom+5.25*pan
    const center=-38.9*zoom+38.524*pan
    const ox=800-center*unit,oy=450+unit*(8+35*zoom-3.53*pan)
    const project=p=>[ox+unit*p[0],oy-unit*p[1]]
    const [x0,y0]=project(route[0]),[x1,y1]=project(route[1])
    const bg=c.createRadialGradient(800,440,55,800,440,890)
    bg.addColorStop(0,'#133b55');bg.addColorStop(.85,'#0c182f');bg.addColorStop(1,'#0c1224')
    c.fillStyle=bg;c.fillRect(0,0,1600,900)
    const left=ox-180*unit,top=oy-90*unit
    c.drawImage(chart,left,top,360*unit,180*unit)
    if(left>0)c.drawImage(chart,left-360*unit,top,360*unit,180*unit)
    const fade=c.createLinearGradient(0,0,0,900)
    fade.addColorStop(0,'#150c24cc');fade.addColorStop(.28,'#150c2405')
    fade.addColorStop(.58,'#150c2405');fade.addColorStop(1,'#150c24cc')
    c.fillStyle=fade;c.fillRect(0,0,1600,900)
    for(let i=0;i<25;i++){
      const x=(i*873+70)%1600,y=(i*171+50)%900
      if(y<240||y>690)stars(c,x,y,.3+.15*Math.sin(t*3+i),cream)
    }
    const u=smooth((t-1.42)/4.21)
    const arc=unit*16.5
    const point=v=>[x0+(x1-x0)*v,y0+(y1-y0)*v-arc*4*v*(1-v)]
    const [x,y]=point(u)
    c.lineCap='round'
    c.beginPath();c.moveTo(x0,y0)
    c.quadraticCurveTo(x0+(x1-x0)*u*.5,y0+((y1-y0)*.5-2*arc)*u,x,y)
    c.setLineDash([12,18]);c.lineWidth=11;c.strokeStyle='#160f24b0';c.stroke()
    c.lineWidth=6;c.strokeStyle=gold;c.stroke();c.setLineDash([])
    const place=(px,py,name,region,s,col)=>{
      if(s<=.01)return
      move(c,px,py,0,s,()=>{
        const pulse=(t*1.14)%1
        c.beginPath();c.arc(0,0,21+pulse*55,0,full)
        c.save();c.globalAlpha=1-pulse;c.strokeStyle=col;c.lineWidth=4;c.stroke();c.restore()
        oval(c,0,0,14,14,cream);oval(c,0,0,8,8,coral)
        label(c,name,0,82,74,cream,ink,12)
        label(c,region,0,126,40,col,ink,9)
      })
    }
    const first=reveal(t/.65)*(1-smooth((t-4.65)/.81))
    const last=reveal((t-1.66)/.7)*(1+.25*pan)
    const arrival=reveal((t-5.56)/.48)
    place(x0,y0,'RICHMOND','VIRGINIA',first,gold)
    place(x1,y1,'VALENCIA','SPAIN',last,gold)
    if(t<1.6)pin(c,x0,y0,first*(1-smooth((t-1.23)/.37)),gold)
    if(t>=1.13&&t<5.74){
      const size=reveal((t-1.13)/.48)*(1-smooth((t-5.35)/.39))
      move(c,x,y,Math.atan2(y1-y0-4*arc*(1-2*u),x1-x0),size,airplane)
      pin(c,x,y-28*size,size*.79,coral)
    }
    if(t>=5.56){
      pin(c,x1,y1,arrival*1.23,coral)
      const age=t-5.56
      for(let j=0;j<175;j++){
        const a=j*2.39996,life=age-(j%35)*.049
        if(life<=0)continue
        const reach=(106+j*331%825)*(1-Math.exp(-life*1.6))
        const dx=reach*Math.cos(a)*1.25,dy=reach*Math.sin(a)-80-64*life
        if(Math.abs(dx)<215&&dy>-187&&dy<202)continue
        const s=(.42+(j*37%105)/100)*reveal(life/.38)
        move(c,x1+dx,y1+dy,.38*Math.sin(a+life*3),s,k=>heart(k,[coral,pink,gold,'#ff7781'][j%4]))
      }
    }
    if(t<6.2){
      c.globalAlpha=1-smooth((t-5.45)/.75)
      label(c,'LA CATRINA',800,833,44,gold,ink,5)
      stars(c,665,817,.65,gold);stars(c,935,817,.65,gold)
    }
    c.restore()
  }
}

export async function makeShow(canvas){
  const font=new FontFace('Barlow Condensed','url(/type/barlow-condensed-800.woff2)',{weight:'800'})
  try{document.fonts.add(await font.load())}catch{}
  const flight=world()
  const bg=layer(1600,900,back),title=layer(1200,320,banner)
  const main=layer(1100,480,nameArt),message=layer(1200,230,ribbon)
  const face=layer(390,400,c=>{c.translate(195,242);skull(c)})
  const sweet=layer(770,508,cake)
  const ctx=canvas.getContext('2d',{alpha:false})
  const scale=canvas.width/1600
  ctx.scale(scale,scale)
  const spark=layer(100,100,c=>{const g=c.createRadialGradient(50,50,1,50,50,50);g.addColorStop(0,'#fffbd9');g.addColorStop(.18,'#ffda88b3');g.addColorStop(1,'#ff922100');c.fillStyle=g;c.fillRect(0,0,100,100)})
  const pieces=Array.from({length:125},(_,i)=>({x:i*312.419%1640,y:i*741.173%1090,v:66+i*37%124,col:colors[i%6]}))
  const draw=(sprite,x,y,s,r=0)=>move(ctx,x,y,r,s,()=>ctx.drawImage(sprite,-sprite.width/2,-sprite.height/2))
  function firework(x,y,t,col){
    if(t<0||t>1.8)return
    const radius=164*(1-Math.exp(-2.2*t))
    ctx.save();ctx.globalAlpha=sat(1.8-t)
    for(let j=0;j<32;j++){
      const a=j*full/32,r=radius*(j%3===0?.61:1)
      oval(ctx,x+r*Math.cos(a),y+r*Math.sin(a)+26*t*t,10,3,j%2?col:cream,a)
    }
    ctx.restore()
  }
  const party=time=>{
    const t=Math.max(0,time),beat=t*full*1.12
    ctx.drawImage(bg,0,0)
    for(const p of pieces){
      const x=p.x+36*Math.sin(t*2+p.y),y=(p.y+t*p.v)%1090-90
      if(Math.abs(x-800)<435&&y>95&&y<765)continue
      move(ctx,x,y,p.y+t*2.7,1,()=>{ctx.fillStyle=p.col;ctx.fillRect(-6,-3,13,6*Math.cos(t*4+p.x))})
    }
    for(const side of [-1,1]){
      const phase=t+(side>0?1.1:0)
      firework(800+side*570,302,phase%4.5,teal)
      firework(800+side*432,626,(phase+1.8)%5,gold)
      const bounce=Math.sin(beat+side*.65)
      const appear=reveal((t-.52)/.76)
      if(appear>0)draw(face,800+side*(590+320*(1-appear)),426+13*bounce,.91+.022*bounce,side*.17+.095*Math.sin(beat*.5))
      for(let i=0;i<4;i++){
        const a=t*3+i*8+side
        stars(ctx,800+side*(467+103*i),172+i*147,.75+.33*Math.sin(a),i%2?teal:gold)
      }
    }
    draw(title,800,134-285*(1-reveal(t/.79)),1+.009*Math.sin(beat*.5))
    const flip=sat((t-5.8)/.49)-sat((t-13.55)/.49)
    const arrive=reveal((t-.35)/.8)*(1-flip)
    if(flip>0){
      const size=reveal((t-6.1)/.68)*(1-sat((t-13.18)/.53))
      if(size>0){
        ctx.save();ctx.translate(800,410);ctx.scale(size,size);ctx.translate(-800,-410)
        ctx.translate(0,-53)
        draw(sweet,800,476,1)
        candles(ctx,t+5.9,spark)
        ctx.restore()
      }
    }
    if(arrive>.001){
      draw(main,800,400+6*Math.sin(beat*.5),arrive*(1+.012*Math.sin(beat)),.011*Math.sin(beat*.5))
      const x=800+415*Math.sin(t*1.36),y=336+129*Math.cos(t*2.72)
      if(arrive>.9){draw(spark,x,y,.92);stars(ctx,x,y,.97,cream)}
    }
    const love=reveal((t-1.6)/.73)
    if(love>0)draw(message,800,689+(1-love)*250,1+.012*Math.cos(beat),.015*Math.sin(t*2))
    for(let j=0;j<12;j++){
      const a=(t+j*1.88)%5.1
      if(a>3.1)continue
      const side=j%2?1:-1
      ctx.save();ctx.globalAlpha=sat(a*3)*sat((3.1-a)*1.5)
      move(ctx,800+side*(525+j*79%233)+32*Math.sin(a*3+j),840-203*a,side*.24*Math.sin(a*2),.46+.33*Math.sin(a),k=>heart(k,j%3?coral:pink))
      ctx.restore()
    }
    for(let i=0;i<3;i++){
      const a=t-[1.65,6.6,14.4][i]
      if(a<0||a>2.65)continue
      for(const side of [-1,1])for(let j=0;j<54;j++){
        const x=800+side*(766-(105+j*221%388)*a)
        const y=899-(395+j*519%625)*a+366*a*a
        if(y>920||Math.abs(x-800)<330&&y<746)continue
        move(ctx,x,y,j+6*a,1,()=>{ctx.fillStyle=colors[j%6];ctx.fillRect(-8,-4,16,8*Math.cos(a*4+j))})
      }
    }
  }
  return seconds=>{
    if(seconds<7.7){flight(ctx,seconds);return}
    const elapsed=seconds-7.7
    party(elapsed)
    if(elapsed<.82){
      ctx.save()
      ctx.globalAlpha=1-smooth(elapsed/.82)
      flight(ctx,seconds)
      ctx.restore()
    }
  }
}
