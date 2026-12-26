import {start,end} from './cadis.mjs'

// The kerbs are painted in cadisArt.paving at rows 161 and 337 of 512.
// On Cadis the first strip of asphalt is reserved for parked cars.
const kerb=(a,b,row)=>a+(b-a)*row/512
const edges={
  cadis:[kerb(-17,-1,161),-8.48],
  azorin:[kerb(58,77.9,512-337),kerb(58,77.9,512-161)],
  sueca:[kerb(114.3,134,161),kerb(114.3,134,337)]
}
const inside=([min,max],v)=>v>min&&v<max
export const roadDelay=10
export function roadAt(x,z){
  if(x>start&&x<end&&inside(edges.cadis,z))return 'cadis'
  if(z> -1&&z<114.3&&inside(edges.azorin,x))return 'azorin'
  if(x>30&&x<78&&inside(edges.sueca,z))return 'sueca'
  return null
}

export function roadTimer(){
  let street=null,seconds=0
  return (x,z,dt,paused=false)=>{
    const current=paused?null:roadAt(x,z)
    if(current!==street||!current)seconds=0
    street=current
    if(!current)return null
    seconds+=dt
    if(seconds<roadDelay)return null
    seconds=0
    return current
  }
}

// Local +X is the direction of travel. Keep the tyres and camera inside
// the carriageway, even if the player is standing right by a kerb.
export function lane(street,x,z){
  const alongZ=street==='azorin'
  const [min,max]=edges[street]
  const center=(min+max)/2
  const offset=center-(alongZ?x:z)
  const halfWidth=(max-min)/2
  const shift=Math.sign(offset)*Math.max(0,Math.abs(offset)-halfWidth+.94)
  return {alongZ,shift,side:Math.sign(offset)||1}
}
