// Adaptive graphics quality for the 3D bar.
// Picks a starting tier from device signals, then a small FPS governor lowers
// internal resolution and, if needed, the tier when frames run slow.
const PRESETS={
  high:{dpr:1.75,pixels:2350000,env:128,aniso:8,dust:220,cones:true,aa:true},
  medium:{dpr:1.3,pixels:1750000,env:64,aniso:4,dust:110,cones:true,aa:true},
  low:{dpr:1,pixels:1200000,env:32,aniso:2,dust:0,cones:false,aa:false},
}
const ORDER=['low','medium','high']
const listeners=[]
let forced=null
function detect(){
  try{
    const q=new URLSearchParams(location.search).get('quality')
    if(q&&PRESETS[q]){forced=q;return q}
  }catch{}
  const nav=typeof navigator==='object'?navigator:{}
  const mem=nav.deviceMemory||8,cores=nav.hardwareConcurrency||8
  if(nav.connection?.saveData||mem<=2||cores<=2)return 'low'
  if(mem<=3||cores<=4)return 'medium'
  return 'high'
}
let tier=detect()
let scale=1,acc=0,frames=0,fastWindows=0,slowWindows=0,lastRender=0,paused=false
export const quality={
  get tier(){return tier},
  get preset(){return PRESETS[tier]},
  get locked(){return !!forced},
  // Effective pixel-ratio ceiling for the current tier and governor state.
  pixelRatio(devicePR,width,height){
    const p=PRESETS[tier]
    const cap=Math.min(p.dpr*scale,devicePR)
    return Math.max(.5,Math.min(cap,Math.sqrt(p.pixels*scale*scale/(width*height))))
  },
  onChange(fn){listeners.push(fn)},
  set(next){
    if(!PRESETS[next])return
    tier=next;scale=1;acc=0;frames=0;fastWindows=0;slowWindows=0
    listeners.forEach(fn=>fn(quality))
  },
  // Only continuous rendering measures throughput. Sparse guest animations
  // and menus intentionally skip frames, even on a fast GPU.
  noteRender(now,continuous=true){
    if(!continuous){lastRender=0;return}
    if(forced||paused||lastRender===0){lastRender=now;return}
    const dt=now-lastRender
    lastRender=now
    if(dt>120||dt<=0){acc=0;frames=0;return}
    acc+=dt;frames++
    if(frames<30)return
    const avg=acc/frames
    acc=0;frames=0
    if(avg>24){
      fastWindows=0
      if(scale>.68){scale=Math.max(.68,scale-.2);slowWindows=0;listeners.forEach(fn=>fn(quality));return}
      slowWindows++
      if(slowWindows>=2&&tier!=='low'){
        quality.set(tier==='high'?'medium':'low')
      }
      return
    }
    slowWindows=0
    if(avg<17.9&&scale<1){
      if(++fastWindows>=3){fastWindows=0;scale=Math.min(1,scale+.1);listeners.forEach(fn=>fn(quality))}
    }else fastWindows=0
  },
}
if(typeof window!=='undefined'){
  window.catrinaQuality={
    get tier(){return quality.tier},
    get preset(){return {...PRESETS[tier],scale}},
    get locked(){return quality.locked},
    set:t=>{forced=t;quality.set(t)},
    unlock(){forced=null},
  }
}
