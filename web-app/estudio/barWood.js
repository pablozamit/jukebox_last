import {paint} from './art.js'
import {rng} from './barArt.js'

// Dark oak countertop texture, painted once at startup (1024x512).
// Canvas bands (top-down, flipY):
//   y 0.00..0.08  underside + back rim (hidden/dark)
//   y 0.08..0.40  front bullnose (v .92 -> .60)
//   y 0.40..1.00  top board: y 0.40 = front edge, y 1.00 = back edge (v .60 -> 0)
// Horizontal axis = world z (13.58 .. 18.42), so grain runs along the bar.
export function barWood(){
  return paint(1024,512,(c,w,h)=>{
    const R=rng(0x5700D)
    const TAU2=Math.PI*2
    const yF=Math.round(h*.40),yE=Math.round(h*.08),topH=h-yF
    const fill=(col,y0,y1)=>{c.fillStyle=col;c.fillRect(0,y0,w,y1-y0)}
    c.fillStyle='#3f2417';c.fillRect(0,0,w,h)
    // underside / back rim
    fill('#2c180f',0,yE)
    // front bullnose base tone
    fill('#55311d',yE,yF)
    // four planks across the width of the top board
    const cuts=[0,74,154,226,topH],tones=['#482717','#53301c','#422316','#4e2b19']
    for(let i=0;i<4;i++)fill(tones[i],yF+cuts[i],yF+cuts[i+1])

    const grainBand=(y0,y1,count,alphaK=1)=>{
      c.save();c.beginPath();c.rect(0,y0,w,y1-y0);c.clip()
      for(let i=0;i<count;i++){
        const base=y0+R()*(y1-y0),amp=1.2+R()*3.8,freq=.004+R()*.008,ph=R()*TAU2
        const dark=R()<.64,alpha=Math.min(.5,(.035+R()*.13)*alphaK),lw=.5+R()*2
        c.strokeStyle=dark?`rgba(20,9,4,${alpha})`:`rgba(184,122,72,${alpha*.85})`
        c.lineWidth=lw;c.beginPath()
        for(let x=0;x<=w;x+=16){
          const y=base+Math.sin(x*freq+ph)*amp+Math.sin(x*freq*2.6+ph*1.7)*amp*.32
          x?c.lineTo(x,y):c.moveTo(x,y)
        }
        c.stroke()
      }
      c.restore()
    }
    // long grain, continuous in tone across top and bullnose
    grainBand(yE,yF,165,1.35)
    grainBand(yF,h,185,1.35)
    grainBand(0,yE,34,.85)
    // cathedral curls on two planks
    for(const [py,ph,cx,cy,rx,ry] of [[74,205,320,262,92,13],[154,359,655,398,74,11],[226,431,760,468,110,15]]){
      c.save();c.beginPath();c.rect(0,py,w,ph);c.clip()
      for(let k=0;k<5;k++){
        c.strokeStyle=`rgba(20,9,4,${.12+k*.045})`;c.lineWidth=1.4
        c.beginPath();c.ellipse(cx,cy,rx*(.28+k*.2),ry*(.25+k*.2),0,0,TAU2);c.stroke()
        c.strokeStyle=`rgba(200,134,82,${.09-k*.01})`;c.lineWidth=1
        c.beginPath();c.ellipse(cx,cy,rx*(.28+k*.2)+1.5,ry*(.25+k*.2)+1,0,0,TAU2);c.stroke()
      }
      c.restore()
    }
    // fine pores
    for(let i=0;i<1100;i++){
      const x=R()*w,y=R()*h,len=2+R()*9
      c.fillStyle=R()<.58?`rgba(18,9,5,${.06+R()*.14})`:`rgba(206,146,96,${.03+R()*.08})`
      c.fillRect(x,y,len,1)
    }
    // plank seam lines (visible board unions running along the bar)
    for(let i=1;i<4;i++){
      const y=yF+cuts[i]
      c.fillStyle='rgba(14,6,3,.82)';c.fillRect(0,y-1.4,w,2.8)
      c.fillStyle='rgba(218,158,106,.16)';c.fillRect(0,y+1.4,w,1.2)
    }
    c.fillStyle='rgba(14,6,3,.7)';c.fillRect(0,yF-1.3,w,2.4)
    c.fillStyle='rgba(14,6,3,.62)';c.fillRect(0,yE-1,w,2)
    c.fillStyle='rgba(14,6,3,.66)';c.fillRect(0,yE+1,w,1.2)
    // staggered butt joints (second visible union type)
    for(const [pi,x] of [[0,268],[1,716],[2,486],[3,128],[3,884]]){
      const y0=yF+cuts[pi],y1=yF+cuts[pi+1]
      c.fillStyle='rgba(12,5,2,.8)';c.fillRect(x-1.5,y0,3,y1-y0)
      c.fillStyle='rgba(222,162,110,.15)';c.fillRect(x+1.5,y0,1.3,y1-y0)
      c.fillStyle='rgba(0,0,0,.08)';c.fillRect(x+(pi%2?0:0),y0,pi%2?70:w-x,y1-y0)
      c.fillStyle='rgba(0,0,0,.07)';c.fillRect(x+(pi%2?-64:0),y0,64,y1-y0)
    }
    // routed bead line along the bullnose face (moulded edge detail)
    const bead=Math.round(yE+(yF-yE)*.46)
    c.fillStyle='rgba(16,7,3,.62)';c.fillRect(0,bead,w,3)
    c.fillStyle='rgba(226,164,108,.22)';c.fillRect(0,bead+3,w,1.5)
    c.fillStyle='rgba(16,7,3,.28)';c.fillRect(0,bead-2,w,1.2)
    // soft highlight along the shoulder where the bullnose meets the top
    const hi=c.createLinearGradient(0,yF-16,0,yF+14)
    hi.addColorStop(0,'rgba(232,170,112,0)');hi.addColorStop(.55,'rgba(238,178,120,.15)');hi.addColorStop(1,'rgba(232,170,112,0)')
    c.fillStyle=hi;c.fillRect(0,yF-16,w,30)

    // localized wear near the customer edge (rubbed varnish bands)
    const rub=c.createLinearGradient(0,0,w,0)
    for(const [u,a] of [[0,.015],[.06,.06],[.13,.12],[.2,.15],[.27,.09],[.34,.05],[.42,.10],[.5,.13],[.58,.085],[.65,.115],[.72,.09],[.8,.05],[.9,.045],[1,.015]])rub.addColorStop(u,`rgba(226,166,108,${a})`)
    c.save();c.beginPath();c.rect(0,yF+1,w,70);c.clip();c.fillStyle=rub;c.fillRect(0,yF+1,w,70);c.restore()
    const rub2=c.createLinearGradient(0,0,w,0)
    for(const [u,a] of [[0,.02],[.15,.09],[.24,.14],[.3,.07],[.45,.05],[.55,.085],[.68,.045],[.85,.03],[1,.015]])rub2.addColorStop(u,`rgba(226,166,108,${a})`)
    c.save();c.beginPath();c.rect(0,yF-22,w,26);c.clip();c.fillStyle=rub2;c.fillRect(0,yF-22,w,26);c.restore()

    // glass rings (water marks) and small dents on the top board
    const disc=(cc,x,y,r,col)=>{cc.fillStyle=col;cc.beginPath();cc.arc(x,y,r,0,TAU2);cc.fill()}
    const ringMark=(x,y,r,a)=>{
      c.strokeStyle=`rgba(234,194,148,${a})`;c.lineWidth=2.2;c.beginPath();c.arc(x,y,r,0,TAU2);c.stroke()
      c.strokeStyle=`rgba(20,9,5,${a*.7})`;c.lineWidth=1.2;c.beginPath();c.arc(x,y,r+1.8,0,TAU2);c.stroke()
      disc(c,x,y,r-1,`rgba(16,8,4,${a*.24})`)
    }
    ringMark(372,yF+112,16,.34);ringMark(392,yF+128,12,.22)
    ringMark(548,yF+186,15,.3);ringMark(662,yF+84,13,.28)
    ringMark(824,yF+148,17,.24);ringMark(176,yF+62,12,.2)
    // scratches near the service edge and stools
    for(let i=0;i<16;i++){
      const x=40+R()*930,y=yF+14+R()*96,len=14+R()*58,sl=(R()-.5)*10
      c.strokeStyle=`rgba(242,202,154,${.10+R()*.14})`;c.lineWidth=.8+R()*.8
      c.beginPath();c.moveTo(x,y);c.lineTo(x+len,y+sl);c.stroke()
    }
    for(let i=0;i<8;i++){
      const x=100+R()*800,y=yF+90+R()*130,len=10+R()*32
      c.strokeStyle=`rgba(22,10,5,${.10+R()*.08})`;c.lineWidth=1
      c.beginPath();c.moveTo(x,y);c.lineTo(x+len,y+(R()-.5)*8);c.stroke()
    }
    // a couple of shallow dents / blade nicks
    for(const [x,y,r] of [[468,yF+152,4.5],[612,yF+46,3.8],[744,yF+205,4.2]]){
      const gr=c.createRadialGradient(x-r*.3,y-r*.3,0,x,y,r)
      gr.addColorStop(0,'rgba(14,6,3,.42)');gr.addColorStop(.7,'rgba(14,6,3,.2)');gr.addColorStop(1,'rgba(14,6,3,0)')
      c.fillStyle=gr;c.beginPath();c.ellipse(x,y,r*1.7,r,0,0,TAU2);c.fill()
      c.strokeStyle='rgba(232,176,120,.16)';c.lineWidth=1;c.beginPath();c.arc(x+.6,y+.8,r,0,TAU2);c.stroke()
    }
    // darker patina at both ends
    const ends=c.createLinearGradient(0,0,w,0)
    ends.addColorStop(0,'rgba(12,6,3,.4)');ends.addColorStop(.05,'rgba(12,6,3,0)');ends.addColorStop(.95,'rgba(12,6,3,0)');ends.addColorStop(1,'rgba(12,6,3,.36)')
    c.fillStyle=ends;c.fillRect(0,0,w,h)
  })
}
