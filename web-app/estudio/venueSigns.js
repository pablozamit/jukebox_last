import {barHours} from './venueInfo.mjs'
import {paint} from './art.js'

// Enamel plate with a brass border, integrated in the coin mechanism.
export function coinPlate(football,lang){
  return paint(football?960:480,240,(c,w,h)=>{
    const en=lang==='en'
    c.fillStyle='#15171a';c.fillRect(0,0,w,h)
    c.strokeStyle='#eabe75';c.lineWidth=7;c.strokeRect(7,7,w-14,h-14)
    c.fillStyle='#ffe0a2';c.textAlign='center'
    c.font=football?'bold 104px Arial':'bold 187px Arial'
    c.fillText(football?(en?'€1 = 9 BALLS':'1 € = 9 BOLAS'):(en?'€1':'1 €'),w/2,football?119:184,w-66)
    if(football){
      c.fillStyle='#b8ffdf';c.font='bold 49px Arial'
      c.fillText(en?'Missing balls? Ask at the bar.':'Si faltan bolas, pídelas en barra.',w/2,194,w-60)
    }
  })
}

function rect(c,x,y,w,h,color,line){
  c.strokeStyle=color
  c.lineWidth=line
  c.strokeRect(x,y,w,h)
}

export function poolSign(){
  return paint(800,660,c=>{
    c.fillStyle='#18202a'
    c.fillRect(0,0,800,660)
    rect(c,12,12,776,636,'#edbb6d',10)
    rect(c,30,30,740,600,'#b38954',3)
    const ball=c.createRadialGradient(350,82,12,400,168,122)
    ball.addColorStop(0,'#61606b')
    ball.addColorStop(.74,'#110f16')
    ball.addColorStop(1,'#040309')
    function disc(radius,fill){
      c.beginPath();c.arc(400,165,radius,0,Math.PI*2);c.fillStyle=fill;c.fill()
    }
    disc(124,'#efbf74');disc(118,ball);disc(74,'#fff5d8')
    c.textAlign='center'
    c.fillStyle='#13131a';c.font='bold 131px Arial';c.fillText('8',400,212)
    c.fillStyle='#ffc567';c.font='bold 141px Georgia';c.fillText('RULES',400,429,695)
    c.fillStyle='#fff5e0';c.font='bold 135px Georgia';c.fillText('REGLAS',400,580,687)
    for(const x of [70,550]){
      c.fillStyle='#d99a50'
      c.fillRect(x,157,180,7);c.fillRect(x+32,177,116,3)
    }
  })
}

export function chalkboard(){
  return paint(680,820,c=>{
    c.fillStyle='#0f2926';c.fillRect(0,0,680,820)
    for(let i=0;i<6500;i++){
      c.fillStyle='rgba(245,255,221,.045)'
      c.fillRect((i*71)%680,(i*i*31+i*11)%820,5,2)
    }
    c.textAlign='center'
    c.fillStyle='#ffc76a';c.font='bold 66px Georgia';c.fillText('REY DE LA MESA',340,97,600)
    c.textAlign='left';c.lineWidth=3
    for(const [i,name] of ['Freddie','Janis','Bowie','Tina'].entries()){
      const y=141+i*128
      c.strokeStyle='#88a99a'
      c.beginPath();c.moveTo(32,y);c.lineTo(649,y+3);c.stroke()
      c.fillStyle='#9ce1ce';c.font='italic 73px Georgia';c.fillText(String(i+1),52,y+93)
      c.save();c.translate(143,y+96);c.rotate(-.015-i*.006)
      c.fillStyle='#fbf8dc';c.font='italic bold 90px "Segoe Print",Georgia';c.fillText(name,0,0,470)
      c.restore()
    }
    c.fillStyle='#ffcb73';c.fillRect(22,660,636,132)
    c.fillStyle='#152a27';c.textAlign='center';c.font='bold 83px Arial';c.fillText('+2 VOTOS',340,758,589)
  })
}

export function hoursSign(){
  return paint(512,600,c=>{
    c.fillStyle='#0a2728';c.fillRect(0,0,512,600)
    rect(c,10,10,492,580,'#eabb72',8)
    rect(c,22,22,468,556,'#eabb72',2)
    c.textAlign='center'
    c.fillStyle='#ffce80';c.font='bold 68px Georgia';c.fillText('HORARIO',256,100,426)
    c.font='bold 30px Arial';c.fillText('O P E N I N G   H O U R S',256,144,412)
    for(const [i,row] of barHours.entries()){
      const y=225+i*175
      c.fillStyle='#9af2d7';c.font='bold 54px Arial';c.fillText(row.short,256,y)
      c.fillStyle='#fff2cd';c.font='bold 68px Arial';c.fillText(row.time,256,y+76,432)
    }
    c.fillStyle='#ffce80';c.font='bold 33px Arial';c.fillText('TOCA   /   TAP',256,551)
  })
}

export function exitSign(){
  return paint(1024,214,c=>{
    c.fillStyle='#105249';c.fillRect(0,0,1024,214)
    rect(c,8,8,1008,198,'#bcffdf',8)
    c.fillStyle='#edfff1';c.font='bold 123px Arial';c.textAlign='center'
    c.fillText('SALIDA  /  EXIT',512,153,944)
  })
}
