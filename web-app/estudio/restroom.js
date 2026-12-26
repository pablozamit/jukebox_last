import * as T from 'three'
import {paint} from './art.js'

const pi=Math.PI,ink=0x1d1922,china=0xeee9df,metal=0xa9aeb3,red=0xb72635
function sign(){
  return paint(512,160,c=>{
    c.fillStyle='#160f17';c.fillRect(0,0,512,160)
    c.strokeStyle=c.fillStyle='#ffda91';c.lineWidth=7;c.strokeRect(7,7,498,146)
    c.font='900 130px Arial';c.fillText('WC',185,127)
    for(const x of [68,130]){
      c.beginPath();c.arc(x,44,13,0,2*pi);c.fill()
      c.fillRect(x-14,62,28,40)
      for(const s of [-1,1])c.fillRect(x+8*s-5,98,10,31)
      if(x===130){c.beginPath();c.moveTo(107,109);c.lineTo(130,53);c.lineTo(153,109);c.fill()}
    }
    c.beginPath();c.moveTo(411,81);c.lineTo(445,47);c.lineTo(479,81);c.moveTo(445,47);c.lineTo(445,121);c.stroke()
  })
}
function tilework(){
  return paint(1024,576,(c,w,h)=>{
    c.fillStyle='#585052';c.fillRect(0,0,w,h)
    for(let i=0;i<16;i++)for(let j=0;j<9;j++){
      c.fillStyle=j===4?'#a12633':j<4?'#332b32':(i+j)%3?'#e7dacc':'#dccec1'
      c.fillRect(i*64+1,j*64+1,62,62)
    }
    c.translate(736,145);c.rotate(-.11)
    c.lineCap=c.lineJoin='round';c.lineWidth=10;c.strokeStyle='#e53450'
    c.beginPath();c.arc(0,0,92,0,2*pi);c.stroke()
    c.beginPath();c.moveTo(-80,84);c.lineTo(-2,-103);c.lineTo(72,101);c.moveTo(-84,25);c.lineTo(103,6);c.stroke()
    c.fillStyle='#e53450'
    for(const [x,y] of [[-43,78],[66,67],[74,17]])c.fillRect(x,y,3,44)
    c.fillStyle='#fff0c5';c.font='italic 900 38px Arial';c.fillText('★',97,-43)
    c.rotate(.32);c.font='bold 30px monospace';c.fillText('77',100,41)
  })
}
function glass(){
  return paint(512,320,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,h)
    ;['#1b2431','#597381','#273345','#14232e'].forEach((col,i)=>g.addColorStop(i/3,col))
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.fillStyle='#111423';c.fillRect(134,61,170,259)
    c.fillStyle='#7e2534';c.fillRect(151,80,138,240)
    c.fillStyle='#ffdac8';c.fillRect(179,89,82,5)
    c.fillStyle='#b9ffef24';c.transform(1,0,-.52,1,0,0)
    for(const x of [100,167,490])c.fillRect(x,0,x===167?12:50,h)
    c.resetTransform();c.translate(320,216);c.rotate(-.14)
    c.shadowColor='#ff3052';c.shadowBlur=9;c.fillStyle='#ff8296'
    c.font='italic bold 52px cursive';c.fillText('Rock',-20,0);c.fillText('on!',26,49)
  })
}
export function restroom({add,box,cyl,art,obstacle,halo}){
  const wc=sign()
  for(const [z,y] of [[19.91,2.73],[22.87,2.33]]){
    box(1.66,y,z,1.29,.43,.075,ink)
    art(1.66,y,z-.041,1.25,.39,pi,wc,9)
    halo(1.66,y,z-.08,0xff9838,1.53,.1,.76)
  }
  for(const x of [.96,2.35]){
    box(x,2.06,21.54,.02,.99,2.96,china,4)
    box(x,1.58,21.54,.03,.056,2.96,ink)
  }
  box(1.66,2.52,21.55,.14,.05,1.4,china,7)
  box(1.66,2.44,23,1.56,.52,.14,red,4)
  box(-.03,1.35,23,1.98,2.7,.14,red,4)
  box(3.13,1.35,23,1.54,2.7,.14,red,4)
  box(1.42,-.057,25.15,4.84,.11,4.3,0x645c5a,2)
  box(1.42,2.76,25.15,4.84,.12,4.3,ink,4)
  box(1.42,2.674,25.29,1.45,.042,.14,china,7)
  for(const x of [-1,3.85]){
    box(x,1.35,25.1,.14,2.7,4.32,0xc0ad9c,4)
    box(x<0?-.92:3.77,1.37,25.1,.04,.22,4.32,red)
    box(x<0?-.92:3.77,.12,25.1,.04,.24,4.32,ink)
  }
  box(1.42,1.35,27.24,4.94,2.7,.14,ink)
  art(1.42,1.35,27.158,4.8,2.7,pi,tilework())
  // Cubicle, cistern, bowl and seat.
  box(1.19,1.08,26.49,.065,1.92,1.32,0x67212b,4)
  cyl(1.19,1.03,25.82,.042,2.06,metal,3)
  obstacle(1.19,26.49,.1,1.39)
  const x=.52
  box(x,.65,26.98,.49,.59,.22,china,0,.048)
  box(x,.94,26.98,.52,.05,.25,china,0,.02)
  cyl(x,.974,26.98,.04,.02,metal,3)
  cyl(x,.18,26.61,.165,.34,china,0,.126)
  cyl(x,.325,26.61,.14,.224,china,0,.244)
  cyl(x,.433,26.61,.183,.022,0x93969b)
  add(new T.TorusGeometry(.212,.037,8,36),x,.452,26.61,ink,0,pi/2)
  cyl(1.04,.71,26.42,.09,.13,china,0,.09,'x')
  box(1.04,.62,26.33,.12,.17,.01,china)
  obstacle(x,26.72,.53,.9)
  // Backlit vanity, basin, tap, soap and wall-mounted dryer.
  const sink=2.33
  box(sink,1.72,27.075,1.61,1.04,.085,0x6fffe0,7,.035)
  box(sink,1.72,27.023,1.55,.98,.04,ink)
  art(sink,1.72,26.999,1.51,.94,pi,glass(),9)
  halo(sink,1.75,26.95,0x62ffe0,2.17,.13,1.6)
  box(sink,.81,26.83,1.53,.11,.64,ink,0,.027)
  box(sink,.57,26.94,1.35,.42,.41,0x643a2c,1)
  cyl(sink,.933,26.78,.208,.151,china,0,.269)
  cyl(sink,1.011,26.78,.226,.007,0x9b9795)
  cyl(sink,1.02,27.076,.034,.38,metal,3)
  cyl(sink,1.2,26.975,.027,.22,metal,3,.027,'z')
  cyl(2.89,.965,26.77,.068,.207,0x1d8476)
  box(2.89,1.093,26.77,.1,.04,.041,china)
  box(3.51,1.26,27,.39,.45,.27,china,0,.068)
  box(3.51,1.12,26.86,.24,.048,.03,ink)
  obstacle(sink,26.83,1.54,.66)
  obstacle(3.51,27,.39,.27)
}
