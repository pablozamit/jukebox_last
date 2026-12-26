import {paint} from './art.js'

// Original screen prints for the sleeve tables, wall flyers and terrace.
function tools(c){
  const line=(d,col,width=1,fill=null)=>{
    const p=new Path2D(d)
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke(p)}
  }
  const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  const text=(s,y,size,color,w=430,font='Impact, Arial Black, sans-serif')=>{
    c.fillStyle=color;c.font='900 '+size+'px '+font;c.textAlign='center';c.fillText(s,0,y,w)
  }
  c.lineCap=c.lineJoin='round'
  return {line,dot,text}
}
function worn(c,w,h,n){
  let s=77
  const r=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<n;i++){
    c.fillStyle=i%3?'#160a0a30':'#fff1c835'
    c.fillRect(r()*w,r()*h,1+r()*3,1+r()*3)
  }
}
function bones(c,x,y,k,red){
  c.save();c.translate(x,y);c.scale(k,k)
  const {line,dot}=tools(c),ink='#120f13',white='#ffedbb'
  const g=c.createLinearGradient(-94,0,90,25)
  g.addColorStop(0,'#83634a');g.addColorStop(.38,white);g.addColorStop(.78,'#d7ad78');g.addColorStop(1,'#614a3b')
  line('M-88 15C-121 -51 -70 -110 2 -110S113 -54 86 9L90 38L58 53L46 90Q4 114 -46 90L-55 54L-94 36Z',ink,12,g)
  for(const s of [-1,1]){
    c.save();c.scale(s,1)
    line('M16 4Q48 -36 72 -14C92 24 33 60 17 20Z',ink,6,ink)
    dot(43,7,9,red);dot(40,4,3,white)
    line('M22 -23L40 -43L62 -42 M62 39L44 55',ink,5)
    line('M53 62Q47 125 0 121',ink,21)
    line('M53 62Q47 125 0 121','#d9af7a',10)
    c.restore()
  }
  line('M0 26L-14 55L0 49L14 56Z',ink,4,ink)
  line('M-42 73Q0 91 42 73',ink,5)
  for(let i=-3;i<=3;i++)line('M'+i*10+' 65v28',ink,3)
  c.restore()
}
export function guitarist(){
  return paint(896,1024,(c,w,h)=>{
    const {line,dot,text}=tools(c),ink='#100e16',cream='#ecce95'
    c.fillStyle=ink;c.fillRect(0,0,w,h)
    for(let i=0;i<32;i++){
      const x=18+i*28,y=560+240*Math.cos(i*1.6)
      const col=['#dd2a2a','#bc901b','#157578','#5d1b51','#de692c'][i%5]
      line('M'+x+' 1070 q-132 -125 0 -330 t0 -270 t32 -'+(380-y*.38),col,18+i%3*9)
      dot(x,y/3,i%4*4+3,col);dot(x+20,y/3+33,5,cream)
    }
    line('M160 983L230 465Q210 314 452 318T682 564L717 1070Z',ink,34,'#131019')
    c.save();c.translate(476,229);c.rotate(.19);bones(c,0,0,1.52,'#39aba2');c.restore()
    for(const s of [-1,1]){
      c.save();c.translate(464,392);c.scale(s,1)
      for(let i=0;i<7;i++){
        c.save();c.translate(0,i*38)
        line('M8 16Q121 -31 132 34 Q82 4 14 38Z',ink,7,i%2?cream:'#b99e72')
        c.restore()
      }
      line('M145 4 Q181 10 227 189',ink,62)
      line('M145 4 Q181 10 227 189','#bea071',34)
      c.restore()
    }
    // Red solid-body guitar, frets and a bony hand on the neck.
    c.save();c.translate(411,745);c.rotate(-.74)
    line('M-176 -132Q-42 -255 51 -153Q112 -126 204 -168Q172 -86 107 -84L134 -18Q127 19 214 48Q130 125 53 89C-48 38 -83 163 -194 79Q-288 -19 -176 -132Z',ink,20,'#ca3b25')
    line('M-148 -114Q21 -165 63 -114L92 -63Q45 57 -68 39L-135 7Z',ink,6,cream)
    line('M30 -88H444L493 -112L555 -85L514 -36H30Z',ink,10,'#925531')
    for(let k=0;k<23;k++)line('M'+(91+k*15)+' -85v45','#f2ca88',2)
    for(let k=0;k<6;k++)line('M-145 '+(-80+k*7)+'h654','#eeceb0',1.8)
    for(let k=0;k<4;k++)line('M'+(244+k*17)+' -89v43',cream,12)
    dot(-147,38,10,'#f8cf81');dot(-115,48,10,'#f8cf81')
    c.restore()
    line('M228 574Q260 643 386 724',ink,49)
    line('M228 574Q260 643 386 724',cream,21)
    for(let k=0;k<4;k++)line('M367 '+(700+14*k)+'l52 24',cream,9)
    c.save();c.translate(120,130);c.rotate(-.39);text('ROCK',0,50,cream,161,'Georgia');c.restore()
    worn(c,w,h,52000)
  })
}
export function horns(){
  return paint(512,1024,(c,w,h)=>{
    const {line,dot}=tools(c)
    c.fillStyle='#16171b';c.fillRect(0,0,w,h)
    const g=c.createLinearGradient(130,20,390,930)
    for(const [i,col] of ['#fbf8bc','#b3dc48','#ebd947','#e76292','#df3038'].entries())g.addColorStop(i/4,col)
    c.save();c.translate(26,35);c.scale(.88,.9)
    for(let i=0;i<160;i++)dot(256+Math.cos(i)*252,120+(i*61)%786,i%8,i%2?'#de3844':'#e0e999')
    const hand='M123 935Q18 791 32 562L16 105Q48 24 96 114L141 452Q157 349 228 397Q280 310 344 394L417 67Q456 -7 492 86L456 618Q455 742 378 941Z'
    c.shadowBlur=26;c.shadowColor='#dded85';line(hand,'#fffada',25,g);c.shadowBlur=0
    line(hand,'#243038',9)
    line('M142 451L151 598Q199 654 231 593V391 M231 594Q283 662 328 566L347 396 M371 820Q455 596 354 606L158 677Q142 776 290 717Q242 774 265 872 M123 266L65 278M396 251L453 267','#161924',12)
    c.restore();worn(c,w,h,28000)
  })
}
const bands=['METALLICA','RAMONES','PIXIES','THE CLASH','NIRVANA','MOTÖRHEAD','BLACK SABBATH','THE ROLLING STONES','AC/DC','GUNS N’ ROSES','PEARL JAM','RADIOHEAD']
export function gigAtlas(){
  return paint(1536,1536,(c,w,h)=>{
    for(let i=0;i<12;i++){
      c.save();c.translate((i%4)*384+192,Math.floor(i/4)*512)
      c.beginPath();c.rect(-192,0,384,512);c.clip()
      const {line,dot,text}=tools(c)
      const paper=['#e6b672','#d4c7a2','#efd5b6','#b0d1b5'][i%4],red=['#c03a26','#8f3227','#e4812a','#bb1437','#d6ae2b'][i%5]
      c.fillStyle=i===2?'#b72026':i===9?'#b97736':'#19191e';c.fillRect(-192,0,384,512)
      c.lineWidth=4;c.strokeStyle=paper;c.strokeRect(-180,11,360,489)
      if(i%3===0){
        dot(0,257,142,red)
        for(let k=0;k<9;k++)line('M-150 '+(161+k*25)+'h300',paper,2)
        bones(c,0,254,1.03,red)
      }else if(i%3===1){
        c.save();c.translate(0,250)
        for(let j=0;j<20;j++){c.rotate(Math.PI/10);line('M0 68L16 137L-5 156Z',red,0,red)}
        dot(0,0,106,'#15141c');dot(0,0,98,paper);dot(0,0,89,'#181717')
        line('M-21 -81L44 -81L-8 -10H39L-43 92L-17 13H-56Z',paper,5,red)
        c.restore()
      }else{
        line('M0 109V345',paper,11)
        for(const s of [-1,1]){c.save();c.scale(s,1)
          for(let j=0;j<9;j++){c.save();c.translate(0,127+j*23);c.scale(1-Math.abs(3-j)*.07,1);line('M0 16 Q115 -45 133 39 Q88 -4 0 38Z','#29111a',3,paper);c.restore()}
          c.restore()}
        line('M0 321C-157 245 -21 183 0 248C39 177 138 250 0 321',paper,6,red)
      }
      text(bands[i],78,68,paper,333)
      text(i%2?'WORLD TOUR':'ROCK & ROLL',433,38,paper,325,'Georgia')
      text('★    LA CATRINA    ★',474,20,paper,309,'Georgia')
      c.restore()
    }
    worn(c,w,h,94000)
  })
}
export function frontSign(){
  return paint(1536,244,(c,w,h)=>{
    c.fillStyle='#10141d';c.fillRect(0,0,w,h)
    c.strokeStyle='#c19c6e';c.lineWidth=4;c.strokeRect(5,5,w-10,h-10)
    c.translate(686,125);c.shadowColor='#7dc4ff';c.shadowBlur=26
    const {text}=tools(c)
    text('LA CATRINA',36,145,'#f4fcff',1110,'Georgia')
    text('C O C K T A I L S    ·    R O C K',89,32,'#f8ddad',800)
    c.translate(660,0);bones(c,0,-8,.81,'#40b8a4')
  })
}
