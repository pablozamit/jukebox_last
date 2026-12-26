// Each pair runs in ascending street number order on either side of a portal.
// La Catrina is the existing 3D model. Leave unconfirmed units unlabelled.
export const units={
  45:[null,'bodega'],47:['artpel','estacion'],49:['optica','ferranluz'],
  51:['carmen'],53:['tiffany','camilo'],
  50:['bartleby'],52:['jaleo','parking'],54:[null,'bella'],
  56:['king','clinica'],58:['zeus'],60:[null,'petarderia'],62:[null,'farmacia']
}
const styles={
  closed:['','#716561','#3a3640'],
  bodega:['BODEGA RUZAFA','#692d29','#ffe6bc','bold 34px Georgia'],
  artpel:['artpel','#19191f','#efece0','italic 46px Georgia'],
  estacion:['ESTACIÓN CERO','#19191b','#fff5dc','bold 33px Arial'],
  optica:['ÓPTICA','#514541','#58ecde'],
  ferranluz:['FERRANLUZ','#514541','#58ecde'],
  carmen:['Carmen Santamaría','#17141a','#ffe8cb','italic 36px Georgia'],
  tiffany:['tiffany','#e1ceb1','#463636','italic 46px Georgia'],
  camilo:['el café de camilo','#193e30','#ffcf78','bold 34px Georgia'],
  bartleby:['Bartleby','#e5d7c6','#24232a','bold 41px Georgia'],
  jaleo:['JALEO VINTAGE','#631e25','#ffe3bd','900 37px Arial'],
  parking:['PARKING PRIVADO','#dedbd1','#173b77','bold 30px Arial'],
  bella:['La Bella de Cádiz','#14433b','#ffdb95','bold italic 36px Georgia'],
  king:['★ KING CREOLE ★','#79412a','#ffcf7e','bold 35px Georgia'],
  clinica:['Clínica Veterinaria Ruzafa','#e4dfd6','#324449','bold 29px Arial'],
  zeus:['ZEUSTREETWEAR','#141418','#f8f6ec','900 33px Arial'],
  petarderia:['La Petardería','#234a9d','#ffcd37','bold italic 40px Arial'],
  farmacia:["Farmàcia L'Antiga de Russafa",'#152129','#fcf5e8','bold 28px Arial']
}
const keys=Object.keys(styles)
export function shopTile(key){
  const n=keys.indexOf(key||'closed')
  return [n%5*409,768+Math.floor(n/5)*180,409,180]
}
export function storefronts(c,tile,rect,label,gradient,light,r){
  const oval=(x,y,w,h,color)=>{
    c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fillStyle=color;c.fill()
  }
  const shape=(d,color)=>{c.fillStyle=color;c.fill(new Path2D(d))}
  const black='#13121b',gold='#ffd795'
  for(const key of keys)tile(...shopTile(key),()=>{
    const [name,base,ink,font='bold 39px Arial']=styles[key]
    const trim=key==='farmacia'?'#86c7b5':base
    rect(0,0,409,180,trim)
    rect(10,52,389,128,black)
    if(['closed','king','parking','petarderia'].includes(key)){
      const steel={king:'#26242a',parking:'#655e5a',closed:'#605d61',petarderia:'#274c92'}[key]
      for(let y=55;y<180;y+=4)rect(17,y,375,3.4,steel)
      if(key==='parking'){
        for(let x=24;x<390;x+=15)rect(x,56,4,125,'#383740')
        rect(15,76,379,37,black)
        for(let x=17;x<390;x+=7)rect(x,76,2,37,'#696468')
        rect(15,92,379,2,'#696468')
        oval(312,132,22,14,'#dc2f30');oval(312,132,16,10,'#203466')
        shape('M296 125L301 122L329 139L324 142Z','#dc2f30')
      }else if(key==='king'){
        oval(204,107,82,45,'#0e0e14')
        for(let i=0;i<5;i++){
          oval(204,107,78-i*7,43-i*4,'#28252b')
          oval(204,107,76-i*7,42-i*4,black)
        }
        shape('M165 92L186 101L204 84L223 101L244 92L234 114H175Z','#eae1cc')
        label('King Creole',204,130,'bold italic 20px Georgia','#eee4d0',151)
      }else if(key==='petarderia'){
        shape('M72 71L103 90L123 68L129 93L170 79L146 102L177 113L135 114L141 141L111 121L83 144L93 116L52 119L83 103L48 91L90 94Z',ink)
        label('✷',112,115,'bold 32px Arial',base,68)
      }
    }else if(key==='bella'){
      for(const x of [18,142,266]){
        rect(x,54,123,126,'#286251')
        rect(x+7,58,109,117,'#0e302b')
        rect(x+12,62,99,66,'#151921')
        rect(x+12,133,99,37,'#285749')
        for(let j=0;j<3;j++)rect(x+15,63+22*j,94,2,'#487165')
        rect(x+60,63,4,65,'#487165')
        if(x!==18)rect(x+9,118,7,10,'#deb575')
      }
      oval(75,78,18,14,black);oval(79,78,9,7,'#e9b88c')
      shape('M56 87Q76 92 92 85L85 108Q91 125 136 153Q62 167 15 150Q63 128 67 106Z','#b82435')
      shape('M75 110Q61 138 31 149L53 154Z M79 110L96 155L111 152Z','#ef5345')
      for(const x of [203,328])light(c,x,82,54,44,'#ffb44c69')
    }else{
      const opt=key==='optica'||key==='ferranluz',cafe=key==='estacion'||key==='camilo'
      const cool=opt||key==='clinica'||key==='farmacia'
      const glow=cool?'#99ece6':gold
      gradient(c,15,54,379,124,black,cool?'#37616a':'#6c4131')
      for(const x of [79,203,331]){
        light(c,x,84,86,67,glow+'95')
        rect(x-20,61,40,2,glow)
        if(cafe||key==='bodega'||key==='bartleby'||cool){
          for(let j=0;j<3;j++){
            const y=100+22*j
            if(!opt)for(let k=0;k<11;k++){
              const u=x-54+k*10,h=7+r()*11
              const color=['#f5cb92','#a24935','#3c5a57','#47282b','#8e5e37'][Math.floor(r()*5)]
              rect(u,y-h,key==='bartleby'?9:7,h,cool?'#d6d5bd':color)
              if(cafe||key==='bodega')rect(u+2,y-h-4,3,6,color)
            }
            rect(x-57,y,114,3,cool?'#bfb69d':'#3b261e')
          }
        }
        if(key==='zeus'||key==='jaleo'||key==='tiffany'){
          rect(x-58,84,116,3,black)
          for(let j=0;j<4;j++){
            c.save();c.translate(x-37+j*24,84);c.scale(1.5,1)
            shape('M-7 6L0 0L7 6L17 14L12 21L9 18L9 53H-9V18L-12 21L-17 14Z',
              ['#1a1723','#ae4832','#beaf94','#303745'][j]);c.restore()
          }
        }
        if(key==='carmen'||key==='artpel'){
          oval(x,95,34,26,glow);oval(x,95,31,24,'#362a30')
          rect(x-24,118,48,19,black);rect(x-9,137,18,22,black)
        }
        if(opt){
          for(const dx of [-24,24]){
            oval(x+dx,109,24,12,ink);oval(x+dx,109,20,10,'#142d39')
          }
          rect(x-5,106,10,3,ink)
        }
      }
      if(key==='clinica'){
        for(const [x,y] of [[169,97],[189,86],[213,86],[235,97]])oval(x,y,10,7,'#188467')
        oval(202,111,27,15,'#188467')
      }
      for(const x of [13,138,264,390])rect(x,53,6,127,trim)
      for(const x of [15,140,266])rect(x,148,125,32,trim)
      rect(144,54,120,125,'#13132455');rect(249,103,4,26,gold)
      shape('M20 55H68L20 126Z M209 55H244L151 168H145V136Z M319 55H363L273 149H269V114Z','#ebf5ff18')
      if(key==='estacion')for(const x of [12,313]){
        for(let j=0;j<12;j++)rect(x+j*7,54,5,124,'#905435')
        rect(x+9,85,66,50,'#282124')
        for(let j=0;j<8;j++)rect(x+17,92+5*j,28+r()*21,1,'#ffedcb')
      }
    }
    gradient(c,0,50,409,37,'#110e18c0','#110e1800')
    gradient(c,0,133,409,47,'#110e1800','#110e18aa')
    rect(4,4,401,47,base)
    if(key==='bella'||key==='bodega'){
      rect(13,5,383,46,'#522729');rect(18,8,373,40,'#d7ad71');rect(20,9,369,38,'#672529')
    }
    if(key==='parking')rect(6,46,397,5,'#b52e39')
    if(key==='king')for(let j=0;j<6;j++)rect(0,j*9,409,1,'#28141aaa')
    gradient(c,0,0,409,23,'#0d0a1677','#0d0a1600')
    c.save();c.translate(205,29);c.scale(1,.74);c.textBaseline='middle'
    c.shadowColor=ink;c.shadowBlur=3
    label(name,0,0,font,ink,365);c.restore()
  })
}
