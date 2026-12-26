// Simplified local metres from municipal axes and portals 223/217. See /cadis.html.
export const door=47.1
export const beyondCadis=(x,z)=>x>28&&z>=-3.52
export const inCocktailBar=(x,z)=>Math.abs(x-door)<5&&z>101&&z<114.3
export const planters=[]
for(let i=0;i<9;i++)for(const x of [59.65,75.6])planters.push([x,7+i*12+(x>70?5:0)])
export const stools=[44.3,45.65,47,48.35,49.7]
export function suecaClear(x,z,r=.32){
  if(x>58+r&&x<77.9-r&&z<114.3+r&&z>=-3.52&&(z>0||x<65.97)){
    return !planters.some(([a,b])=>Math.abs(a-x)<.59+r&&Math.abs(b-z)<.59+r)
  }
  if(x>30&&x<78&&z>=114.3+r&&z<133.8-r)return true
  if(Math.abs(x-door)<1.32-r&&z>=113.8&&z<115)return true
  if(Math.abs(x-door)>=4.93-r||z<=105.36+r||z>=114.15-r)return false
  if(x<43.18+r||x>51.02-r)return z>111.75+r
  return !stools.some(a=>Math.abs(a-x)<.28+r&&Math.abs(106.2-z)<.28+r)
}

// Route in walking order. Split the long U into sightlines so a tap around
// two corners doesn't expand a metre-by-metre search through the entire block.
export const trail=[[3.6,-4.47],[53,-4.47],[62,-4.47],[62,112],[57,118],[door,118],[door,110.8]]
function sector({x,z}){
  if(x<4&&z>=-3.2)return 0
  if(inCocktailBar(x,z))return 6
  if(z>114)return x<55?5:4
  if(z>=0)return 3
  if(x>56)return 2
  return 1
}
export function viaStreets(from,to){
  const a=sector(from),b=sector(to)
  if(a===b||Math.hypot(to.x-from.x,to.z-from.z)<10||Math.max(a,b)<=1&&Math.max(from.x,to.x)<14||
    from.z< -3.52&&to.z< -3.52&&Math.abs(from.x-to.x)<15)return []
  const out=[]
  for(let i=Math.min(a,b);i<Math.max(a,b);i++){
    if(i===0)out.push({x:0,z:-5.28})
    const [x,z]=trail[i]
    out.push({x,z})
  }
  return b>a?out:out.reverse()
}
